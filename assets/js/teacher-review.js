/*
 * Мұғалім панелі: «Тексеруге түскен жұмыстар» және жұмысты тексеру беті (екі панель: оқушы жұмысы | дескриптор баллдары).
 * Барлық деректер сервер арқылы (t_review_list / t_review_get / t_save_review / t_publish / t_return). localStorage — тек
 * желі үзілгенде черновиктің сақтық көшірмесі; ол ешқашан «жарияланды» деп көрсетілмейді (күйі: «Синхрондауды күтуде»).
 * Баға тек t_publish сервер растағаннан кейін ғана «жарияланды» болады.
 */
(function () {
  const { el } = PL.render;
  const t = (k, v) => PL.t(k, v);
  let C = null;                                   // teacher.js контексті
  const R = { sid: null, d: null, ans: {}, draft: {}, lc: '', show: false, dirty: new Set(), lessonDirty: false, active: null, view: 'live', st: 'saved', stAt: null, timer: null, retry: null, saving: false, sig: '', loading: false };
  const KEY = (sid) => 'pl8-rv-' + sid;
  const fmt = (n) => C.fmt(n);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rich = (s) => PL.render.frac ? PL.render.frac(esc(s)) : esc(s);       // бөлшек/дәреже оқуға жайлы түрде
  const stripCls = { new: 'st-submitted', draft: 'st-review', graded: 'st-graded', returned: 'st-in_progress', working: 'st-in_progress' };
  const stateChip = (s) => el('span', { class: 'status-chip lesson-st rv-st ' + (stripCls[s] || ''), text: t('rvState_' + s) });
  const ERR = (e) => { const m = String(e && e.message || ''); if (e && e.offline) return t('tpErrOffline'); if (m.startsWith('unscored:')) return t('rvErr_unscored', { n: m.split(':')[1] }); return t('rvErr_' + m) !== 'rvErr_' + m ? t('rvErr_' + m) : t('tpErrGeneric') + m; };

  function init(ctx) { C = ctx; }

  // ───────────────────────── Тізім ─────────────────────────
  function setCount(n) {
    C.S.rvCount = n;
    const b = document.querySelector('.tp-tabs [data-tab="review"]');
    if (b) b.textContent = t('tpTabReview') + (n ? ' (' + n + ')' : '');
  }
  async function view() {
    const S = C.S, f = S.rf || (S.rf = { q: '', lesson: '', obj: '', state: '' });
    const r = await C.api('t_review_list', { p_class: S.cls || null, p_lesson: f.lesson || null, p_objective: f.obj || null, p_state: f.state || null, p_q: null });
    let rows = r.rows;
    if (f.q.trim()) { const q = f.q.trim().toLowerCase(); rows = rows.filter(x => x.student.toLowerCase().includes(q)); }
    const all = (await C.api('t_review_list', { p_class: S.cls || null })).rows;
    setCount(all.filter(x => x.state === 'new').length);
    // жаңа түскен жұмыстарды анықтау (беттегі автоматты жаңарту кезінде)
    const seen = S.rvSeen || null, next = new Map(), fresh = new Set();
    all.forEach(x => { const k = x.session_id + '|' + x.submitted_at + '|' + x.attempts; next.set(x.session_id, k); if (seen && seen.get(x.session_id) !== k && x.state === 'new') fresh.add(x.session_id); });
    S.rvSeen = next;
    if (fresh.size) C.toast(t('rvNewWork', { n: fresh.size }));
    const w = el('div', {});
    w.append(el('h2', { text: t('tpTabReview') }));
    const mk = (key, ph, opts) => { const s = el('select', { 'aria-label': ph }, [el('option', { value: '', text: ph }), ...opts.map(([v, l]) => el('option', { value: v, text: l, selected: f[key] === v ? '' : null }))]); s.addEventListener('change', () => { f[key] = s.value; C.refresh(); }); return s; };
    const q = el('input', { type: 'search', placeholder: t('tpSearch'), value: f.q, class: 'tp-q' });
    q.addEventListener('input', () => { f.q = q.value; clearTimeout(q._t); q._t = setTimeout(async () => { await C.refresh(); const nq = document.querySelector('.tp-q'); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } }, 350); });
    w.append(el('div', { class: 'tp-filters' }, [q, mk('lesson', t('tpAllLessons'), C.LESSONS.map(l => [l.id, '№' + l.label + ' ' + l.title.slice(0, 50)])),
      mk('obj', t('tpAllObjectives'), Object.keys(C.OBJ).sort().map(c => [c, c])), mk('state', t('rvAllStates'), ['new', 'draft', 'returned', 'graded'].map(s => [s, t('rvState_' + s)]))]));
    const heads = ['tpColNo', 'tpColName', 'tpColClass', 'tpColLesson', 'rvColObjective', 'tpColDone', 'rvColSent', 'rvColAuto', 'rvColMax', 'rvColTeacher', 'rvColStatus', 'tpColAct'];
    const tb = el('table', { class: 'grade-table tp-table rv-list', id: 'rvList' }, [el('tr', {}, heads.map(k => el('th', { text: t(k) })))]);
    rows.forEach((x, i) => tb.append(el('tr', { class: fresh.has(x.session_id) ? 'rv-fresh' : '', 'data-session': x.session_id }, [
      el('td', { text: String(i + 1) }), el('td', {}, [el('button', { class: 'link-btn', text: x.student, onclick: () => { S.student = x.student_id; S.review = null; C.refresh(); } })]), el('td', { text: x.class }),
      el('td', { text: C.lessonLabel(x.lesson_id) }), el('td', { text: (x.objectives || []).join(', ') }), el('td', { text: x.tasks_done + ' / ' + x.tasks_total }),
      el('td', { text: C.dt(x.submitted_at) + (x.attempts > 1 ? ' · ' + t('rvAttemptN', { n: x.attempts }) : '') }),
      el('td', { text: fmt(x.auto_points) }), el('td', { text: fmt(x.max_points) }),
      el('td', { class: 'g-got', text: x.teacher_points == null ? '—' : fmt(x.teacher_points) + (x.state === 'draft' ? ' *' : '') }),
      el('td', {}, [stateChip(x.state)]),
      el('td', {}, [el('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-open': x.session_id, text: x.state === 'graded' ? t('rvOpenGraded') : t('rvOpen'), onclick: () => open(x.session_id) })])])));
    w.append(el('div', { class: 'table-wrap' }, [rows.length ? tb : el('p', { class: 'kbd-hint', text: t('rvEmpty') })]));
    w.append(el('p', { class: 'kbd-hint', text: t('rvDraftNote') }));
    return w;
  }
  function open(sid) { C.S.review = sid; C.S.tab = 'review'; R.sid = null; C.refresh(); }
  function close() { flush().then(() => { C.S.review = null; R.sid = null; C.refresh(); }); }

  // ───────────────────────── Бет: жүктеу ─────────────────────────
  const sigOf = (d) => d.submissions.length + '|' + d.session.status + '|' + (d.session.published_version || 0) + '|' + ((d.session.returned_at) || '');
  async function page(sid) {
    if (R.sid !== sid) {                                      // жаңа жұмыс ашылды
      Object.assign(R, { sid, active: null, view: 'live', dirty: new Set(), lessonDirty: false, st: 'saved', stAt: null });
      clearTimeout(R.timer); clearTimeout(R.retry);
      await load();
    }
    return build();
  }
  async function load() {
    R.loading = true;
    try {
      const d = await C.api('t_review_get', { p_session: R.sid });
      R.d = d; R.sig = sigOf(d); R.ans = {}; d.answers.forEach(a => { R.ans[a.task_id] = a; });
      R.draft = {}; R.lc = ''; R.show = false;
      d.tasks.forEach(k => { R.draft[k.id] = { desc: {}, comment: '' }; });
      d.draft.forEach(f => {
        if (!f.task_id) { R.lc = f.comment || ''; R.show = !!f.show_solutions; return; }
        if (R.draft[f.task_id]) R.draft[f.task_id] = { desc: Object.assign({}, f.desc_points || {}), comment: f.comment || '' };
      });
      Object.keys(R.draft).forEach(k => { const o = {}; Object.entries(R.draft[k].desc).forEach(([i, v]) => { o[+i] = +v; }); R.draft[k].desc = o; });
      if (!R.active || !R.draft[R.active]) R.active = (d.tasks.find(k => R.ans[k.id]) || d.tasks[0] || {}).id;
      restore();
    } catch (e) { R.sid = null; throw e; }
    finally { R.loading = false; }
  }

  // ───────────────────────── Есептеулер ─────────────────────────
  const tasks = () => (R.d ? R.d.tasks : []);
  const rowOf = (tid, i) => { const a = R.ans[tid]; return a ? (a.rows.find(r => r.i === i) || null) : null; };
  const autoOf = (tid, i) => { const r = rowOf(tid, i); return r && ['ok', 'part', 'fail'].includes(r.s) ? +r.p : 0; };
  const draftOf = (tid, i) => { const v = R.draft[tid] && R.draft[tid].desc[i]; return v == null || v === '' ? null : +v; };
  const effOf = (tid, d) => Math.min(+d.m, Math.max(0, draftOf(tid, d.i) != null ? draftOf(tid, d.i) : autoOf(tid, d.i)));
  const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);
  const taskTot = (k) => ({ auto: sum(k.descriptors, d => autoOf(k.id, d.i)), teacher: sum(k.descriptors, d => effOf(k.id, d)), max: sum(k.descriptors, d => +d.m) });
  const total = (list) => list.reduce((a, k) => { const x = taskTot(k); return { auto: a.auto + x.auto, teacher: a.teacher + x.teacher, max: a.max + x.max }; }, { auto: 0, teacher: 0, max: 0 });
  const unscored = () => sum(tasks().filter(k => R.ans[k.id]), k => k.descriptors.filter(d => draftOf(k.id, d.i) == null).length);
  const pct = (a, m) => m ? Math.round(a / m * 1000) / 10 : 0;

  // ───────────────────────── Черновик: сақтау ─────────────────────────
  function setSt(st, at) { R.st = st; if (at) R.stAt = at; const c = document.getElementById('rvSaveChip'); if (c) paintChip(c); }
  function paintChip(c) {
    const m = { saved: ['rvSaved', 'ok'], saving: ['rvSaving', 'wait'], edit: ['rvUnsaved', 'wait'], offline: ['rvPendingSync', 'warn'], error: ['rvSaveError', 'bad'] }[R.st] || ['rvSaved', 'ok'];
    c.className = 'status-chip rv-chip ' + m[1];
    c.textContent = t(m[0]) + (R.st === 'saved' && R.stAt ? ' · ' + new Date(R.stAt).toLocaleTimeString() : '');
  }
  const cleanDesc = (o) => { const r = {}; Object.entries(o || {}).forEach(([i, v]) => { if (v != null && v !== '') r[i] = +v; }); return r; };
  function backup() {
    try {
      const ids = [...R.dirty]; if (!ids.length && !R.lessonDirty) return localStorage.removeItem(KEY(R.sid));
      const tk = {}; ids.forEach(id => { tk[id] = { desc: cleanDesc(R.draft[id].desc), comment: R.draft[id].comment }; });
      localStorage.setItem(KEY(R.sid), JSON.stringify({ at: Date.now(), tasks: tk, lc: R.lc, show: R.show, lessonDirty: R.lessonDirty }));
    } catch (e) { /* сақтық көшірме міндетті емес */ }
  }
  function restore() {
    let b = null; try { b = JSON.parse(localStorage.getItem(KEY(R.sid)) || 'null'); } catch (e) { /* ескермейміз */ }
    if (!b) return;
    Object.entries(b.tasks || {}).forEach(([id, v]) => { if (!R.draft[id]) return; const o = {}; Object.entries(v.desc || {}).forEach(([i, x]) => { o[+i] = +x; }); R.draft[id] = { desc: o, comment: v.comment || '' }; R.dirty.add(id); });
    if (b.lessonDirty) { R.lc = b.lc || ''; R.show = !!b.show; R.lessonDirty = true; }
    if (R.dirty.size || R.lessonDirty) { R.st = 'offline'; setTimeout(() => flush(), 600); }
  }
  function mark(tid) {
    if (tid) R.dirty.add(tid); else R.lessonDirty = true;
    backup(); setSt('edit'); clearTimeout(R.timer); R.timer = setTimeout(() => flush(), 1200);
  }
  async function flush(force) {
    if (!R.sid) return true;
    if (R.saving) { R.again = true; return R.savingP; }
    if (!R.dirty.size && !R.lessonDirty && !force) return true;
    clearTimeout(R.timer); clearTimeout(R.retry);
    const ids = new Set(R.dirty), ld = R.lessonDirty; R.dirty = new Set(); R.lessonDirty = false;
    const items = [...ids].map(id => ({ task: id, desc: cleanDesc(R.draft[id].desc), comment: R.draft[id].comment || '' }));
    R.saving = true; setSt('saving');
    R.savingP = (async () => {
      try {
        const r = await C.api('t_save_review', { p_session: R.sid, p_items: items, p_comment: R.lc, p_show_solutions: R.show });
        R.saving = false;
        if (R.dirty.size || R.lessonDirty || R.again) { R.again = false; backup(); return flush(); }
        try { localStorage.removeItem(KEY(R.sid)); } catch (e) { /* ескермейміз */ }
        setSt('saved', r.saved_at ? Date.parse(r.saved_at) || Date.now() : Date.now()); return true;
      } catch (e) {
        R.saving = false; ids.forEach(id => R.dirty.add(id)); if (ld) R.lessonDirty = true; backup();
        if (e.offline) { setSt('offline'); R.retry = setTimeout(() => flush(), 5000); }
        else { setSt('error'); C.toast(ERR(e), true); }
        return false;
      }
    })();
    return R.savingP;
  }
  window.addEventListener('online', () => { if (R.sid && (R.dirty.size || R.lessonDirty)) flush(); });

  // ───────────────────────── Баллдарды өзгерту ─────────────────────────
  function setScore(tid, i, v) { R.draft[tid].desc[i] = v; mark(tid); paintSide(); }
  function clearScore(tid, i) { delete R.draft[tid].desc[i]; mark(tid); paintSide(); }
  function acceptAuto(onlyTid) {
    let n = 0;
    tasks().filter(k => (!onlyTid || k.id === onlyTid)).forEach(k => { k.descriptors.forEach(d => { if (draftOf(k.id, d.i) == null && (R.ans[k.id] || onlyTid)) { R.draft[k.id].desc[d.i] = Math.min(+d.m, autoOf(k.id, d.i)); n++; mark(k.id); } }); });
    paintSide(); C.toast(n ? t('rvAutoAccepted', { n }) : t('rvNothingToAccept'));
  }
  function setAll(tid, mode) { tasks().find(k => k.id === tid).descriptors.forEach(d => { R.draft[tid].desc[d.i] = mode === 'max' ? +d.m : 0; }); mark(tid); paintSide(); }

  // ───────────────────────── Оқушы жұмысы (ортақ көрсету: work-view.js) ─────────────────────────
  const fixImgs = (node) => PL.workView.fixImgs(node, '../');
  const workOf = (tid, rec) => PL.workView.render(tid, rec, (C.TASKS[tid] || {}).task);
  const stText = (s) => ({ ok: t('tpSt_ok'), part: t('rvSt_part'), fail: t('tpSt_fail'), pending: t('tpSt_pending'), none: t('rvSt_none') }[s] || t('rvSt_none'));
  function autoBlock(k, rec) {
    const box = el('div', { class: 'rv-auto' });
    const a = taskTot(k);
    box.append(el('div', { class: 'rv-auto-h', text: t('rvAutoResult') + ': ' + fmt(a.auto) + ' / ' + fmt(a.max) + (rec ? ' · ' + (rec.checked ? t('rvChecked') : t('rvNotChecked')) + ' · ' + t('tpAttempts') + ': ' + rec.attempts : '') }));
    box.append(el('div', { class: 'rv-auto-l' }, k.descriptors.map(d => { const r = rowOf(k.id, d.i); const s = r ? r.s : 'none'; return el('span', { class: 'status-chip rv-ds ds-' + s, title: d.t, text: (d.i + 1) + ': ' + stText(s) }); })));
    return box;
  }
  function refBlock(k) {
    const ti = C.TASKS[k.id]; if (!ti) return el('span');
    const box = el('div', { class: 'rv-ref' });
    if (ti.task.answer) box.append(el('details', { class: 'tp-cond' }, [el('summary', { text: t('rvCorrect') }), fixImgs(PL.render.blocks([{ t: 'p', h: ti.task.answer }], { solution: true }))]));
    if (ti.task.solution) box.append(el('details', { class: 'tp-cond' }, [el('summary', { text: t('rvReference') }), fixImgs(PL.render.blocks(ti.task.solution, { solution: true }))]));
    return box;
  }
  function leftPane(k) {
    const ti = C.TASKS[k.id], isLive = R.view === 'live';
    const snap = isLive ? null : R.d.submissions.find(s => s.attempt_no === R.view);
    const rec = isLive ? (R.ans[k.id] || null) : ((snap && snap.snapshot && snap.snapshot[k.id]) || null);
    const pane = el('div', { class: 'rv-left card' });
    pane.append(el('div', { class: 'rv-task-h' }, [el('b', { text: k.id }), document.createTextNode(' · ' + k.level + ' · ' + k.objective + ' · ' + fmt(k.max) + ' ' + t('rvPtsShort'))]));
    const ot = PL.tx(C.OBJ[k.objective]); if (ot) pane.append(el('div', { class: 'rv-goal' }, [el('span', { class: 'sec-label', text: t('rvGoal') + ': ' }), document.createTextNode(ot)]));
    if (ti) pane.append(el('div', { class: 'rv-sec' }, [el('div', { class: 'sec-label', text: t('tpCondition') }), fixImgs(PL.render.blocks(ti.task.condition))]));
    pane.append(el('div', { class: 'sec-label', text: t('tpSolution') }), workOf(k.id, rec), autoBlock(k, rec), refBlock(k));
    return pane;
  }

  // ───────────────────────── Оң панель: дескрипторлар ─────────────────────────
  function scorer(tid, d) {
    const cur = draftOf(tid, d.i), vals = []; for (let v = 0; v <= +d.m; v++) vals.push(v);
    if (cur != null && !vals.includes(cur)) { vals.push(cur); vals.sort((a, b) => a - b); }
    const wrap = el('div', { class: 'rv-seg', role: 'group', 'aria-label': t('rvScoreFor', { n: d.i + 1 }) });
    vals.forEach(v => wrap.append(el('button', { type: 'button', class: 'rv-b' + (cur === v ? ' on' : ''), 'aria-pressed': String(cur === v), 'data-v': String(v), 'data-d': String(d.i), text: fmt(v), onclick: () => setScore(tid, d.i, v) })));
    wrap.append(el('button', { type: 'button', class: 'rv-b rv-clear', title: t('rvResetScore'), 'aria-label': t('rvResetScore'), text: '↺', disabled: cur == null ? '' : null, onclick: () => clearScore(tid, d.i) }));
    return wrap;
  }
  function rightPane(k) {
    const pane = el('div', { class: 'rv-right card' }), a = taskTot(k), rec = R.ans[k.id];
    pane.append(el('div', { class: 'rv-task-h' }, [el('b', { text: t('rvDescriptors') }), document.createTextNode(' · ' + k.id)]));
    if (!rec) pane.append(el('div', { class: 'kbd-hint', text: t('rvNoAnswerScore') }));
    const tb = el('table', { class: 'grade-table tp-desc rv-desc' }, [el('tr', {}, ['tpDescriptor', 'tpMax', 'tpAuto', 'rvTeacherScore', 'tpEff'].map(x => el('th', { text: t(x) })))]);
    k.descriptors.forEach(d => {
      const r = rowOf(k.id, d.i), cur = draftOf(k.id, d.i), eff = effOf(k.id, d);
      tb.append(el('tr', { class: cur == null && rec ? 'rv-unscored' : '' }, [el('td', { html: rich(d.t) }), el('td', { text: fmt(d.m) }),
        el('td', { text: fmt(autoOf(k.id, d.i)) + ' · ' + stText(r ? r.s : 'none') }), el('td', {}, [scorer(k.id, d)]), el('td', { class: 'g-got', text: fmt(eff) })]));
    });
    pane.append(el('div', { class: 'table-wrap' }, [tb]));
    pane.append(el('div', { class: 'rv-task-tot' }, [el('span', { text: t('rvTaskTotal') }), el('b', { class: 'rv-tt', text: fmt(a.teacher) + ' / ' + fmt(a.max) }), el('span', { class: 'kbd-hint', text: t('tpAuto') + ': ' + fmt(a.auto) })]));
    pane.append(el('div', { class: 'tp-bar' }, [
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: t('rvAcceptTask'), onclick: () => acceptAuto(k.id) }),
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: t('rvAllMax'), onclick: () => setAll(k.id, 'max') }),
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: t('rvAllZero'), onclick: () => setAll(k.id, 'zero') })]));
    const cm = el('textarea', { rows: 3, placeholder: t('rvTaskComment'), maxlength: 4000, 'aria-label': t('rvTaskComment'), id: 'rvTaskComment' }); cm.value = R.draft[k.id].comment || '';
    cm.addEventListener('input', () => { R.draft[k.id].comment = cm.value; mark(k.id); });
    pane.append(cm, el('p', { class: 'kbd-hint', text: t('tpOverrideNote') }));
    return pane;
  }

  // ───────────────────────── Бет: құрастыру ─────────────────────────
  function build() {
    const d = R.d, s = d.session, st = d.student, w = el('div', { class: 'rv-page', id: 'rvPage' });
    w.append(el('div', { class: 'rv-top' }, [
      el('button', { class: 'btn btn-outline', type: 'button', text: t('rvBackList'), onclick: close }),
      el('div', { class: 'rv-who' }, [el('h2', { text: st.last_name + ' ' + st.first_name + ' · ' + st.class }),
        el('div', { class: 'kbd-hint', text: '№' + d.lesson.label + ' · ' + PL.tx(d.lesson.title) + ' · ' + (d.lesson.objectives || []).join(', ') })]),
      el('span', { class: 'spacer' }), stateChip(s.review_state), el('span', { id: 'rvSaveChip' })]));
    paintChip(w.querySelector('#rvSaveChip'));
    w.append(el('div', { id: 'rvBanner' }));
    if (s.review_state === 'returned') w.append(el('div', { class: 'notice warn', text: t('rvBannerReturned', { r: s.returned_reason || '' }) }));
    // әрекеттер (бастапқы / түзетілген нұсқа)
    if (d.submissions.length > 1 || d.publications.length) {
      const sel = el('select', { 'aria-label': t('rvVersion') }, [el('option', { value: 'live', text: t('rvCurrent') }), ...d.submissions.map(b => el('option', { value: String(b.attempt_no), text: t('rvAttemptN', { n: b.attempt_no }) + ' · ' + C.dt(b.submitted_at), selected: R.view === b.attempt_no ? '' : null }))]);
      sel.addEventListener('change', () => { R.view = sel.value === 'live' ? 'live' : +sel.value; paintSide(); });
      w.append(el('div', { class: 'tp-bar rv-versions' }, [el('label', { class: 'tp-inline' }, [document.createTextNode(t('rvVersion') + ': '), sel]),
        el('span', { class: 'kbd-hint', text: d.publications.length ? t('rvPublished') + ': ' + d.publications.map(g => 'v' + g.version + ' ' + fmt(g.final_points) + '/' + fmt(g.max_points)).join(' · ') : t('rvNotPublished') })]));
    }
    w.append(el('div', { id: 'rvTabs', class: 'rv-tabs' }), el('div', { class: 'rv-grid', id: 'rvGrid' }), el('div', { id: 'rvFoot' }));
    // жалпы пікір + көрсету опциясы
    const lc = el('textarea', { rows: 2, placeholder: t('rvLessonComment'), maxlength: 4000, id: 'rvLessonComment', 'aria-label': t('rvLessonComment') }); lc.value = R.lc || '';
    lc.addEventListener('input', () => { R.lc = lc.value; mark(null); });
    const sh = el('input', { type: 'checkbox', id: 'rvShowSol', checked: R.show ? '' : null }); sh.addEventListener('change', () => { R.show = sh.checked; mark(null); });
    w.append(el('div', { class: 'card rv-lesson' }, [el('div', { class: 'sec-label', text: t('rvLessonComment') }), lc, el('label', { class: 'tp-inline' }, [sh, document.createTextNode(' ' + t('rvShowSolutions'))])]));
    w.append(history(d));
    w.append(el('div', { class: 'rv-actions', role: 'toolbar' }, [
      el('button', { class: 'btn btn-outline', type: 'button', id: 'rvAcceptAll', text: t('rvAcceptAll'), onclick: () => acceptAuto() }),
      el('button', { class: 'btn btn-outline', type: 'button', id: 'rvSaveDraft', text: t('rvSaveDraft'), onclick: async () => { const ok = await flush(true); if (ok) C.toast(t('rvDraftSaved')); } }),
      el('button', { class: 'btn btn-outline', type: 'button', id: 'rvReturn', text: t('rvReturn'), onclick: returnDialog }),
      el('button', { class: 'btn btn-primary', type: 'button', id: 'rvPublish', text: t('rvPublish'), onclick: publishDialog })]));
    setTimeout(paintSide, 0);
    return w;
  }
  function history(d) {
    const box = el('details', { class: 'card rv-history' }, [el('summary', { text: t('rvHistory') })]);
    const list = el('ul', { class: 'rv-hist' });
    d.events.forEach(e => { const x = e.data || {}; const txt = { published: t('rvEv_published', { v: x.version, f: fmt(x.final), m: fmt(x.max) }), republished: t('rvEv_republished', { v: x.version, f: fmt(x.final), m: fmt(x.max) }), returned: t('rvEv_returned', { r: x.reason || '' }), edit: t('rvEv_edit') }[e.kind] || e.kind; list.append(el('li', { text: C.dt(e.at) + ' — ' + txt })); });
    box.append(d.events.length ? list : el('p', { class: 'kbd-hint', text: t('tpNoRows') }));
    return box;
  }
  // оң жағы мен қойындыларды қайта салу (черновик күйін жоғалтпай)
  function paintSide() {
    const g = document.getElementById('rvGrid'); if (!g || !R.d) return;
    const tabs = document.getElementById('rvTabs'), list = tasks(); if (!list.length) return;
    const k = list.find(x => x.id === R.active) || list[0];
    const focusId = document.activeElement && document.activeElement.id;
    tabs.replaceChildren(...objectiveGroups(list));
    const left = leftPane(k), right = rightPane(k);
    if (R.view !== 'live') left.prepend(el('div', { class: 'notice warn', text: t('rvOldVersion') }));
    g.replaceChildren(left, right);
    if (focusId === 'rvTaskComment') { const c = document.getElementById('rvTaskComment'); if (c) c.focus(); }
    const all = total(list), un = unscored();
    const foot = document.getElementById('rvFoot');
    foot.replaceChildren(el('div', { class: 'rv-totals card' }, [
      objTotals(list),
      el('div', { class: 'rv-lesson-tot' }, [el('span', { text: t('rvLessonTotal') }), el('b', { id: 'rvTotal', text: fmt(all.teacher) + ' / ' + fmt(all.max) }), el('span', { id: 'rvPct', text: pct(all.teacher, all.max).toString().replace('.', ',') + '%' }),
        el('span', { class: 'kbd-hint', text: t('tpAuto') + ': ' + fmt(all.auto) }), un ? el('span', { class: 'status-chip rv-chip warn', id: 'rvUnscored', text: t('rvUnscoredN', { n: un }) }) : el('span', { class: 'status-chip rv-chip ok', id: 'rvUnscored', text: t('rvAllScored') })])]));
    const nav = el('div', { class: 'tp-bar rv-nav' }, [
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', id: 'rvPrev', text: '← ' + t('rvPrevTask'), disabled: list.indexOf(k) === 0 ? '' : null, onclick: () => go(list[list.indexOf(k) - 1].id) }),
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', id: 'rvNext', text: t('rvNextTask') + ' →', disabled: list.indexOf(k) === list.length - 1 ? '' : null, onclick: () => go(list[list.indexOf(k) + 1].id) })]);
    foot.append(nav);
  }
  function go(id) { R.active = id; paintSide(); const g = document.getElementById('rvTabs'); if (g) g.scrollIntoView({ block: 'nearest' }); }
  function objectiveGroups(list) {
    const by = new Map(); list.forEach(k => { if (!by.has(k.objective)) by.set(k.objective, []); by.get(k.objective).push(k); });
    return [...by].map(([obj, ks]) => el('div', { class: 'rv-tabgroup' }, [el('span', { class: 'code', text: obj }), ...ks.map(k => { const a = taskTot(k), done = !!R.ans[k.id];
      return el('button', { type: 'button', class: 'rv-tab' + (k.id === R.active ? ' active' : '') + (done ? '' : ' na'), 'data-task': k.id, 'aria-pressed': String(k.id === R.active), title: done ? '' : t('rvNoAnswer'),
        onclick: () => go(k.id) }, [el('b', { text: k.level }), el('span', { text: ' ' + fmt(a.teacher) + '/' + fmt(a.max) })]); })]));
  }
  function objTotals(list) {
    const by = new Map(); list.forEach(k => { if (!by.has(k.objective)) by.set(k.objective, []); by.get(k.objective).push(k); });
    const tb = el('table', { class: 'grade-table rv-obj' }, [el('tr', {}, ['tpObjective', 'tpAuto', 'rvColTeacher', 'rvColMax', 'tpColPct'].map(x => el('th', { text: t(x) })))]);
    by.forEach((ks, obj) => { const a = total(ks); tb.append(el('tr', {}, [el('td', { text: obj }), el('td', { text: fmt(a.auto) }), el('td', { class: 'g-got', text: fmt(a.teacher) }), el('td', { text: fmt(a.max) }), el('td', { text: String(pct(a.teacher, a.max)).replace('.', ',') + '%' })])); });
    return el('div', { class: 'table-wrap' }, [tb]);
  }

  // ───────────────────────── Диалогтар ─────────────────────────
  function dialog(title, body, buttons) {
    const ov = el('div', { class: 'pf-overlay rv-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    const close = () => ov.remove();
    ov.append(el('div', { class: 'pf-box' }, [el('h2', { text: title }), ...body, el('div', { class: 'pf-actions' }, buttons(close))]));
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.body.append(ov); const f = ov.querySelector('textarea,button.btn-primary'); if (f) f.focus();
    return ov;
  }
  async function publishDialog() {
    if (R.pubBusy) return;
    if (!(await flush(true))) { C.toast(R.st === 'offline' ? t('rvOfflinePublish') : t('rvSaveFirst'), true); return; }
    const all = total(tasks()), un = unscored();
    const chk = el('input', { type: 'checkbox', id: 'rvDlgShow', checked: R.show ? '' : null });
    const body = [el('p', { text: t('rvPublishAsk', { f: fmt(all.teacher), m: fmt(all.max), a: fmt(all.auto), p: String(pct(all.teacher, all.max)).replace('.', ',') }) })];
    if (un) body.push(el('div', { class: 'notice warn', id: 'rvUnscoredWarn', text: t('rvPublishUnscored', { n: un }) }));
    body.push(el('label', { class: 'tp-inline' }, [chk, document.createTextNode(' ' + t('rvShowSolutions'))]));
    dialog(t('rvPublish'), body, (close) => [
      el('button', { class: 'btn btn-outline', type: 'button', text: t('rvCancel'), onclick: close }),
      el('button', { class: 'btn btn-primary', type: 'button', id: 'rvConfirmPublish', text: un ? t('rvPublishConfirmAuto') : t('rvPublishConfirm'), onclick: async (ev) => {
        const b = ev.currentTarget; b.disabled = true; R.pubBusy = true;
        try {
          R.show = chk.checked; mark(null); if (!(await flush(true))) throw Object.assign(new Error('save'), { offline: R.st === 'offline' });
          const r = await C.api('t_publish', { p_session: R.sid, p_confirm_auto: un > 0, p_show_solutions: chk.checked });
          close(); await load(); C.toast(t('rvPublished_ok', { f: fmt(r.final_points), m: fmt(r.max_points) })); C.refresh();
        } catch (e) { b.disabled = false; C.toast(e.message === 'save' ? (e.offline ? t('rvOfflinePublish') : t('rvSaveFirst')) : ERR(e), true); }
        finally { R.pubBusy = false; }
      } })]);
  }
  async function returnDialog() {
    if (!(await flush(true))) { C.toast(R.st === 'offline' ? t('rvOfflinePublish') : t('rvSaveFirst'), true); return; }
    const reason = el('textarea', { rows: 3, maxlength: 2000, placeholder: t('rvReturnReason'), id: 'rvReturnReason', 'aria-label': t('rvReturnReason') });
    const boxes = tasks().map(k => { const cb = el('input', { type: 'checkbox', value: k.id, checked: k.id === R.active ? '' : null }); return [cb, el('label', { class: 'tp-inline rv-rt' }, [cb, document.createTextNode(' ' + k.objective + ' · ' + k.level + (R.ans[k.id] ? '' : ' (' + t('rvNoAnswer') + ')'))])]; });
    const err = el('div', { class: 'pf-status err', role: 'alert', id: 'rvReturnErr' });
    dialog(t('rvReturn'), [el('p', { text: t('rvReturnAsk') }), reason, el('div', { class: 'rv-rtlist' }, boxes.map(x => x[1])), err], (close) => [
      el('button', { class: 'btn btn-outline', type: 'button', text: t('rvCancel'), onclick: close }),
      el('button', { class: 'btn btn-primary', type: 'button', id: 'rvConfirmReturn', text: t('rvReturnConfirm'), onclick: async (ev) => {
        const sel = boxes.filter(x => x[0].checked).map(x => x[0].value);
        if (!reason.value.trim()) { err.textContent = t('rvErr_reason_required'); return; }
        if (!sel.length) { err.textContent = t('rvErr_tasks_required'); return; }
        const b = ev.currentTarget; b.disabled = true;
        try { await C.api('t_return', { p_session: R.sid, p_tasks: sel, p_reason: reason.value.trim() }); close(); await load(); C.toast(t('rvReturned_ok')); C.refresh(); }
        catch (e) { b.disabled = false; err.textContent = ERR(e); }
      } })]);
  }

  // ───────────────────────── Автоматты жаңарту: оқушы жұмысты өзгертсе ─────────────────────────
  async function poll() {
    if (!R.sid || R.loading || R.pubBusy) return;
    try {
      const d = await C.api('t_review_get', { p_session: R.sid });
      if (sigOf(d) === R.sig) return;
      const b = document.getElementById('rvBanner'); if (!b || b.firstChild) return;
      b.append(el('div', { class: 'notice warn rv-changed' }, [document.createTextNode(t('rvChanged') + ' '), el('button', { class: 'btn btn-outline btn-sm', type: 'button', id: 'rvReload', text: t('rvReload'), onclick: async () => { await flush(); await load(); C.refresh(); } })]));
    } catch (e) { /* келесі циклде қайталанады */ }
  }

  PL.teacherReview = { init, view, page, open, poll, setCount, state: R };
})();
