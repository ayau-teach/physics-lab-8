/*
 * Мұғалім панелі (teacher/index.html). Серверлік авторизация: Supabase Auth (email + құпиясөз) + teachers кестесі.
 * Барлық деректер SECURITY DEFINER функциялары (t_*) арқылы келеді; құқықты сервер тексереді (мұғалім тек өз сыныптарын көреді).
 * Деректер ~10 секунд сайын автоматты жаңарады (бет қолмен жаңартылмайды).
 */
(function () {
  const { el } = PL.render;
  const t = (k, v) => PL.t(k, v);
  const cloud = PL.cloud.make('pl8-tauth');
  const CFG = window.PHYS_CONFIG || {};
  const root = document.getElementById('tpRoot');
  const S = { me: null, tab: 'overview', review: null, rvCount: 0, cls: '', f: { q: '', lesson: '', obj: '', status: '', sort: 'activity' }, student: null, rows: [], timer: null, updated: 0 };
  const OBJ = window.PHYS_OBJECTIVES || {};
  const LESSONS = [];
  (window.PHYS_SECTIONS || []).forEach(s => s.lessons.forEach(l => LESSONS.push({ id: 'L' + l.no, label: l.label || String(l.no), title: PL.tx(l.title), objectives: l.objectives || [] })));
  const TASKS = {};
  (window.PHYS_TOPICS || []).forEach(tp => tp.objectives.forEach(o => o.tasks.forEach(k => { TASKS[k.id] = { task: k, obj: o }; })));
  const fmt = (n) => (n == null || n === '') ? '' : String(Math.round(+n * 100) / 100).replace('.', ',');
  const dt = (x) => x ? new Date(x).toLocaleString(PL.getLang() === 'kk' ? 'kk-KZ' : PL.getLang() === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  const lsLabel = (s) => t('ls_' + s);
  const lessonLabel = (id) => { const l = LESSONS.find(x => x.id === id); return l ? '№' + l.label + ' · ' + l.title : id; };
  const objectives = () => [...new Set(Object.keys(OBJ))].sort();

  // ── API ──
  const ERR = { forbidden: 'tpErrForbidden' };
  const errMsg = (e) => e.offline ? t('tpErrOffline') : (ERR[e.message] ? t(ERR[e.message]) : t('tpErrGeneric') + e.message);
  async function api(fn, args) {
    try { return await cloud.rpc(fn, args || {}, { anon: false }); }
    catch (e) { if (e.auth || e.status === 401) { signOut(); } throw e; }
  }
  const toastEl = el('div', { class: 'tp-toast', role: 'status' }); document.body.append(toastEl);
  let toastT; const toast = (m, bad) => { toastEl.textContent = m; toastEl.className = 'tp-toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 3200); };
  const fail = (e) => toast(errMsg(e), true);

  // ── Кіру ──
  function renderLogin(msg) {
    clearInterval(S.timer); root.innerHTML = '';
    const em = el('input', { type: 'email', autocomplete: 'username', required: '' }), pw = el('input', { type: 'password', autocomplete: 'current-password', required: '' });
    const err = el('div', { class: 'pf-status err', role: 'alert', text: msg || '' });
    const go = async () => {
      err.textContent = '';
      try { await cloud.signInPassword(em.value.trim(), pw.value); await boot(); }
      catch (e) { err.textContent = e.offline ? t('tpErrOffline') : t('tpLoginBad'); }
    };
    pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    root.append(el('div', { class: 'tp-login card' }, [
      el('h1', { text: t('tpTitle') }), el('h2', { text: t('tpLoginTitle') }),
      !PL.cloud.enabled ? el('div', { class: 'notice warn', text: t('tpNoServer') }) : el('span'),
      el('label', { class: 'pf-field' }, [el('span', { text: t('tpEmail') }), em]), el('label', { class: 'pf-field' }, [el('span', { text: t('tpPassword') }), pw]),
      err, el('button', { class: 'btn btn-primary', type: 'button', text: t('tpLogin'), onclick: go }), langSwitch()]));
  }
  function signOut() { cloud.signOut(); S.me = null; renderLogin(); }
  function langSwitch() {
    return el('div', { class: 'lang-switch', role: 'group' }, ['kk', 'ru', 'en'].map(l => el('button', { class: PL.getLang() === l ? 'active' : '', text: { kk: 'ҚАЗ', ru: 'РУС', en: 'ENG' }[l], onclick: () => { PL.setLang(l); if (S.me) shell(); else renderLogin(); } })));
  }
  async function boot() {
    if (!PL.cloud.enabled) return renderLogin();
    if (!cloud.hasAuth()) return renderLogin();
    try { S.me = await api('t_me'); }
    catch (e) { if (e.message === 'forbidden') { cloud.signOut(); return renderLogin(t('tpNotTeacher')); } if (e.offline) { toast(t('tpErrOffline'), true); } return renderLogin(); }
    shell();
    clearInterval(S.timer); S.timer = setInterval(() => { if (!document.hidden) refresh(true); }, 10000);
  }

  // ── Қабық: тақырып, қойындылар ──
  const TABS = [['overview', 'tpTabOverview'], ['review', 'tpTabReview'], ['results', 'tpTabResults'], ['analytics', 'tpTabAnalytics'], ['classes', 'tpTabClasses'], ['export', 'tpTabExport']];
  function shell() {
    root.innerHTML = '';
    const clsSel = el('select', { 'aria-label': t('tpColClass') }, [el('option', { value: '', text: t('tpAllClasses') }), ...S.me.classes.filter(c => c.active || true).map(c => el('option', { value: c.id, text: c.name + (c.active ? '' : ' ✕'), selected: S.cls === c.id ? '' : null }))]);
    clsSel.addEventListener('change', () => { S.cls = clsSel.value; S.student = null; S.review = null; refresh(); });
    root.append(el('header', { class: 'tp-head' }, [
      el('div', {}, [el('div', { class: 'eyebrow', text: 'PHYSICS · 8' }), el('h1', { text: t('tpTitle') })]), el('span', { class: 'spacer' }),
      clsSel, el('span', { class: 'tp-user', text: S.me.name || S.me.email }), langSwitch(),
      el('a', { class: 'btn btn-outline', href: '../app.html', text: t('tpBackSite') }), el('button', { class: 'btn btn-outline', type: 'button', text: t('tpLogout'), onclick: signOut })]));
    root.append(el('nav', { class: 'tp-tabs', role: 'tablist' }, TABS.map(([k, lab]) => el('button', { role: 'tab', 'aria-selected': String(S.tab === k), class: S.tab === k ? 'active' : '', 'data-tab': k, text: t(lab) + (k === 'review' && S.rvCount ? ' (' + S.rvCount + ')' : ''), onclick: () => { S.tab = k; S.student = null; S.review = null; shell(); } }))));
    root.append(el('div', { class: 'tp-meta', id: 'tpMeta' }));
    root.append(el('main', { id: 'tpMain', class: 'tp-main' }));
    refresh();
  }
  function stamp() { S.updated = Date.now(); const m = document.getElementById('tpMeta'); if (m) m.textContent = t('tpAutoRefresh') + ' · ' + t('tpUpdated', { t: new Date(S.updated).toLocaleTimeString() }); }
  function busyEditing() { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('#tpMain')); }
  async function refresh(auto) {
    if (auto && S.review && S.tab === 'review') { PL.teacherReview.poll(); return; }   // жұмыс тексеру бетін автожаңарту қайта салмайды (черновик жоғалмайды)
    if (auto && busyEditing()) return;
    const main = document.getElementById('tpMain'); if (!main) return;
    try {
      let node;
      if (S.review && S.tab === 'review') node = await PL.teacherReview.page(S.review);
      else if (S.tab === 'review') node = await PL.teacherReview.view();
      else if (S.student) node = await viewStudent(S.student);
      else if (S.tab === 'overview') node = await viewOverview();
      else if (S.tab === 'results') node = await viewResults();
      else if (S.tab === 'analytics') node = await viewAnalytics();
      else if (S.tab === 'classes') node = viewClasses();
      else node = await viewExport();
      const y = window.scrollY; main.replaceChildren(node); if (auto) window.scrollTo(0, y); stamp();
    } catch (e) { if (!auto) fail(e); }
  }

  // ── 7.1 Басты бет ──
  const stat = (l, v, s) => el('div', { class: 'pf-stat' }, [el('div', { class: 'pf-stat-v', text: String(v == null ? '—' : v) }), el('div', { class: 'pf-stat-l', text: l }), s ? el('div', { class: 'pf-stat-s', text: s }) : null]);
  async function viewOverview() {
    const o = await api('t_overview', { p_class: S.cls || null });
    PL.teacherReview.setCount(o.pending_review);
    const w = el('div', {});
    w.append(el('div', { class: 'pf-stats' }, [stat(t('tpStudents'), o.students), stat(t('tpStarted'), o.started), stat(t('tpFinished'), o.finished), stat(t('tpPendingReview'), o.pending_review), stat(t('tpAvgPts'), fmt(o.avg_points)), stat(t('tpAvgPct'), o.avg_percent == null ? '—' : fmt(o.avg_percent) + '%')]));
    w.append(el('h2', { text: t('tpByClass') }));
    w.append(el('div', { class: 'tp-chips' }, o.by_class.map(c => el('span', { class: 'status-chip tp-chip', text: c.name + ': ' + c.n }))));
    w.append(el('h2', { text: t('tpRecent') }));
    const tb = el('table', { class: 'grade-table tp-table' }, [el('tr', {}, [t('tpColName'), t('tpColClass'), t('tpColLesson'), t('tpColPct'), t('tpColStatus'), t('tpColAct')].map(x => el('th', { text: x })))]);
    o.recent.forEach(r => tb.append(el('tr', {}, [el('td', {}, [el('button', { class: 'link-btn', text: r.student, onclick: () => { S.student = r.student_id; refresh(); } })]), el('td', { text: r.class }), el('td', { text: lessonLabel(r.lesson_id) }),
      el('td', { text: r.percent == null ? '' : fmt(r.percent) + '%' }), el('td', {}, [statusChip(r.status)]), el('td', { text: dt(r.last_activity) })])));
    w.append(el('div', { class: 'table-wrap' }, [o.recent.length ? tb : el('p', { class: 'kbd-hint', text: t('tpNoRows') })]));
    return w;
  }
  const statusChip = (s) => el('span', { class: 'status-chip lesson-st st-' + s, text: lsLabel(s) });

  // ── 7.2 Нәтижелер кестесі ──
  async function loadResults() {
    const f = S.f;
    const r = await api('t_results', { p_class: S.cls || null, p_lesson: f.lesson || null, p_objective: f.obj || null, p_status: f.status || null, p_q: null, p_sort: f.sort });
    let rows = r.rows;
    if (f.q.trim()) { const q = f.q.trim().toLowerCase(); rows = rows.filter(x => x.student.toLowerCase().includes(q)); }   // іздеу браузерде: регистр/тіл локаліне тәуелсіз
    S.rows = rows; return rows;
  }
  async function viewResults() {
    const rows = await loadResults();
    const f = S.f, w = el('div', {});
    const mk = (key, ph, opts) => { const s = el('select', { 'aria-label': ph }, [el('option', { value: '', text: ph }), ...opts.map(([v, l]) => el('option', { value: v, text: l, selected: f[key] === v ? '' : null }))]); s.addEventListener('change', () => { f[key] = s.value; refresh(); }); return s; };
    const q = el('input', { type: 'search', placeholder: t('tpSearch'), value: f.q, class: 'tp-q' }); q.addEventListener('input', () => { f.q = q.value; clearTimeout(q._t); q._t = setTimeout(async () => { await refresh(); const nq = document.querySelector('.tp-q'); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } }, 350); });
    const sortSel = el('select', { 'aria-label': 'sort' }, [['activity', 'tpSortAct'], ['points', 'tpSortPts'], ['name', 'tpSortName']].map(([v, l]) => el('option', { value: v, text: t(l), selected: f.sort === v ? '' : null })));
    sortSel.addEventListener('change', () => { f.sort = sortSel.value; refresh(); });
    w.append(el('div', { class: 'tp-filters' }, [q, mk('lesson', t('tpAllLessons'), LESSONS.map(l => [l.id, '№' + l.label + ' ' + l.title.slice(0, 50)])), mk('obj', t('tpAllObjectives'), objectives().map(c => [c, c])),
      mk('status', t('tpAllStatuses'), ['none', 'in_progress', 'submitted', 'review', 'graded'].map(s => [s, lsLabel(s)])), sortSel]));
    // теорияны қайта ашу
    const secIn = el('input', { type: 'number', min: 30, max: 3600, value: 180, class: 'tp-num', 'aria-label': t('tpTheorySec') });
    w.append(el('div', { class: 'tp-bar' }, [el('button', { class: 'btn btn-outline', type: 'button', text: t('tpReopenClass'), onclick: async () => {
      if (!S.cls || !f.lesson) return toast(t('tpReopenNeed'), true);
      try { const r = await api('t_reopen_theory', { p_lesson: f.lesson, p_class: S.cls, p_seconds: +secIn.value || 180 }); toast(t('tpReopened', { n: r.reopened })); } catch (e) { fail(e); }
    } }), el('label', { class: 'tp-inline' }, [document.createTextNode(t('tpTheorySec') + ': '), secIn])]));
    const tb = el('table', { class: 'grade-table tp-table', id: 'tpResults' }, [el('tr', {}, ['tpColNo', 'tpColName', 'tpColClass', 'tpColLesson', 'tpColDone', 'tpColAuto', 'tpColPubPts', 'tpColPubPct', 'tpColStatus', 'tpColAct'].map(k => el('th', { text: t(k) })))]);
    rows.forEach((r, i) => tb.append(el('tr', {}, [el('td', { text: String(i + 1) }), el('td', {}, [el('button', { class: 'link-btn', text: r.student, onclick: () => { S.student = r.student_id; refresh(); } })]), el('td', { text: r.class }), el('td', { text: lessonLabel(r.lesson_id) }),
      el('td', { text: r.session_id ? String(r.done) : '—' }), el('td', { class: 'tp-auto-cell', text: r.session_id ? fmt(r.auto) + ' / ' + fmt(r.max) + ' (' + fmt(r.auto_percent) + '%)' : '—' }), el('td', { class: 'tp-pub-cell' }, [r.published ? document.createTextNode(fmt(r.pub_points) + ' / ' + fmt(r.max)) : r.session_id ? el('span', { class: 'tp-unpub', text: t('tpNotPub') }) : document.createTextNode('—')]), el('td', { class: 'tp-pubpct-cell', text: r.published ? fmt(r.pub_percent) + '%' : '—' }), el('td', {}, [statusChip(r.status)]), el('td', { text: dt(r.last_activity) })])));
    w.append(el('div', { class: 'table-wrap' }, [rows.length ? tb : el('p', { class: 'kbd-hint', text: t('tpNoRows') })]));
    return w;
  }

  // ── 7.3 Оқушы карточкасы ──
  function renderWork(a) {
    const p = a.payload || {}, box = el('div', { class: 'tp-work' });
    const lines = (p.lines || []).filter(l => String(l.v || '').trim());
    lines.forEach(l => { if (l.t === 'm' && window.katex) { const sp = el('div', { class: 'tp-line m' }); try { katex.render(String(l.v), sp, { throwOnError: false }); } catch (e) { sp.textContent = l.v; } box.append(sp); } else box.append(el('div', { class: 'tp-line', text: l.v })); });
    const fill = p.fill && Object.keys(p.fill).length ? p.fill : null;
    if (fill) box.append(el('div', { class: 'tp-fill' }, Object.keys(fill).sort((x, y) => (+x) - (+y)).filter(k => String(fill[k] ?? '').trim()).map(k => el('span', { class: 'tp-fill-i', text: (+k + 1) + ') ' + fill[k] }))));
    const ans = p.answers && Object.values(p.answers).some(v => String(v || '').trim()) ? p.answers : null;
    if (ans) box.append(el('div', { class: 'tp-fill' }, Object.keys(ans).filter(k => String(ans[k] || '').trim()).map(k => el('span', { class: 'tp-fill-i', text: (+k + 1) + ') ' + ans[k] }))));
    if (p.graph && p.graph.points && p.graph.points.length) box.append(el('div', { class: 'tp-line', text: '📈 ' + p.graph.points.length + ' · graph' }));
    if (p.board && p.board.items && p.board.items.length) box.append(el('div', { class: 'tp-line', text: '✏️ ' + t('tpSolution') + ' (board: ' + p.board.items.length + ')' }));
    if (!box.children.length) box.append(el('div', { class: 'kbd-hint', text: t('tpNoAnswer') }));
    return box;
  }
  async function viewStudent(id) {
    const d = await api('t_student', { p_student: id });
    const st = d.student, w = el('div', { class: 'tp-student' });
    w.append(el('button', { class: 'btn btn-outline', type: 'button', text: t('tpBack'), onclick: () => { S.student = null; refresh(); } }));
    w.append(el('h2', { text: st.last_name + ' ' + st.first_name + ' · ' + st.class }));
    w.append(el('p', { class: 'kbd-hint', text: t('tpRegistered') + ': ' + dt(st.created_at) + ' · ' + t('tpLastSeen') + ': ' + dt(st.last_seen_at) + ' · ' + t('tpDevices') + ': ' + st.devices }));
    const moveSel = el('select', {}, [el('option', { value: '', text: t('tpMove') }), ...S.me.classes.filter(c => c.id !== st.class_id).map(c => el('option', { value: c.id, text: c.name }))]);
    moveSel.addEventListener('change', async () => { if (!moveSel.value) return; try { await api('t_move_student', { p_student: id, p_class: moveSel.value }); toast(t('tpSaved')); S.me = await api('t_me'); refresh(); } catch (e) { fail(e); } });
    w.append(el('div', { class: 'tp-bar' }, [
      el('button', { class: 'btn btn-outline', type: 'button', text: t('tpResetCode'), onclick: async () => { try { const r = await api('t_reset_code', { p_student: id }); modalMsg(t('tpResetCode'), t('tpNewCode', { c: r.code }), r.code); } catch (e) { fail(e); } } }), moveSel,
      el('button', { class: 'btn btn-danger', type: 'button', text: t('tpDelete'), onclick: () => { if (confirm(t('tpDeleteAsk'))) api('t_delete_student', { p_student: id }).then(() => { S.student = null; refresh(); }).catch(fail); } })]));
    // оқу мақсаттары бойынша прогресс
    w.append(el('h3', { text: t('tpProgress') }));
    const list = el('div', { class: 'pf-objs' });
    d.objectives.forEach(o => { const pc = o.max ? Math.round(o.earned / o.max * 100) : 0; list.append(el('div', { class: 'pf-obj' }, [el('div', { class: 'pf-obj-head' }, [el('span', { class: 'code', text: o.objective }), el('span', { class: 'pf-obj-text', text: PL.tx(OBJ[o.objective]) || '' }), el('span', { class: 'pf-obj-pts', text: fmt(o.earned) + ' / ' + fmt(o.max) + ' · ' + o.done })]), el('div', { class: 'pf-bar' }, [el('span', { style: 'width:' + pc + '%' })])])); });
    w.append(list);
    // қателер
    const errs = [];
    d.answers.forEach(a => a.rows.forEach(r => { if (a.checked && r.eff < r.max) errs.push({ task: a.task_id, text: r.text, eff: r.eff, max: r.max }); }));
    w.append(el('h3', { text: t('tpErrors') }));
    w.append(errs.length ? el('ul', { class: 'tp-errs' }, errs.map(e => el('li', {}, [el('code', { text: e.task }), document.createTextNode(' ' + e.text + ' — ' + fmt(e.eff) + '/' + fmt(e.max))]))) : el('p', { class: 'kbd-hint', text: t('tpNoErrors') }));
    // сабақтар
    w.append(el('h3', { text: t('tpSessions') }));
    d.sessions.forEach(s => {
      const res = s.result || {}, fbL = d.feedback.find(f => f.session_id === s.session_id && !f.task_id);
      const box = el('details', { class: 'card tp-session', open: '' });
      box.append(el('summary', {}, [el('b', { text: '№' + s.lesson.label + ' ' + s.lesson.title }), document.createTextNode('  '), statusChip(s.status), document.createTextNode('  ' + t('tpTotal') + ': ' + fmt(res.final_points) + ' / ' + fmt(res.max_points) + ' (' + fmt(res.percent) + '%)')]));
      const secIn = el('input', { type: 'number', min: 30, max: 3600, value: 180, class: 'tp-num', 'aria-label': t('tpTheorySec') });
      box.append(el('div', { class: 'tp-bar' }, [
        el('button', { class: 'btn btn-primary', type: 'button', 'data-review': s.session_id, text: t('rvOpen'), disabled: s.status === 'in_progress' && !s.finished_at && !s.returned_at ? '' : null, onclick: () => { S.student = null; PL.teacherReview.open(s.session_id); } }),
        el('button', { class: 'btn btn-outline', type: 'button', text: s.edit_allowed ? t('tpDenyEdit') : t('tpAllowEdit'), onclick: () => api('t_set_edit', { p_session: s.session_id, p_allowed: !s.edit_allowed }).then(() => { toast(t('tpSaved')); refresh(); }).catch(fail) }),
        el('button', { class: 'btn btn-outline', type: 'button', text: t('tpReopenStudent'), onclick: () => api('t_reopen_theory', { p_lesson: s.lesson_id, p_student: id, p_seconds: +secIn.value || 180 }).then(() => toast(t('tpSaved'))).catch(fail) }), secIn]));
      if (fbL && fbL.comment) box.append(el('p', { class: 'kbd-hint', text: t('tpLessonComment') + ': ' + fbL.comment }));
      w.append(box);
    });
    return w;
  }
  function modalMsg(title, text, code) {
    const ov = el('div', { class: 'pf-overlay' }, [el('div', { class: 'pf-box' }, [el('h2', { text: title }), el('p', { text }), el('div', { class: 'pf-code' }, [el('code', { text: code })]), el('div', { class: 'pf-actions' }, [el('button', { class: 'btn btn-primary', type: 'button', text: 'OK', onclick: () => ov.remove() })])])]);
    document.body.append(ov);
  }

  // ── 8. Аналитика ──
  const heatCls = (v) => v == null ? 'h-none' : v < 40 ? 'h-red' : v < 60 ? 'h-orange' : v < 80 ? 'h-yellow' : 'h-green';
  async function viewAnalytics() {
    const [an, hm] = await Promise.all([api('t_analytics', { p_class: S.cls || null }), api('t_heatmap', { p_class: S.cls || null })]);
    const w = el('div', {});
    const tb = el('table', { class: 'grade-table tp-table', id: 'tpAnalytics' }, [el('tr', {}, ['tpObjective', 'tpMaxPts', 'tpAvgClass', 'tpAchPct', 'tpAnGraded', 'tpAnAutoPct', 'tpStudentsDone', 'tpHard', 'tpErrCommon'].map(k => el('th', { text: t(k) })))]);
    an.objectives.forEach(o => tb.append(el('tr', {}, [el('td', {}, [el('span', { class: 'code', text: o.objective }), el('div', { class: 'kbd-hint', text: PL.tx(OBJ[o.objective]) || '' })]), el('td', { text: fmt(o.max) }), el('td', { text: o.students ? fmt(o.avg) : '—' }),
      el('td', {}, [o.percent == null ? document.createTextNode('—') : el('span', { class: 'tp-pct ' + heatCls(o.percent), text: fmt(o.percent) + '%' })]), el('td', { class: 'tp-graded-n', text: String(o.graded_students || 0) }),
      el('td', { class: 'tp-auto-pct', text: o.auto_percent == null ? '—' : fmt(o.auto_percent) + '%' }), el('td', { text: String(o.auto_students || 0) }),
      el('td', {}, o.hard.map(h => el('div', { class: 'tp-mini', text: h.task_id + ' (' + h.level + ') — ' + fmt(h.percent) + '%' }))),
      el('td', {}, o.errors.map(e => el('div', { class: 'tp-mini', text: e.task_id + ': ' + String(e.text || '').slice(0, 70) + ' — ' + e.fail + '/' + e.n }))) ])));
    w.append(el('h2', { text: t('tpTabAnalytics') }), el('p', { class: 'kbd-hint', text: t('tpAnNote') }), el('div', { class: 'table-wrap' }, [tb]));
    w.append(el('h2', { text: t('tpHeatmap') }));
    w.append(el('div', { class: 'tp-legend' }, [['h-red', 'tpLegRed'], ['h-orange', 'tpLegOrange'], ['h-yellow', 'tpLegYellow'], ['h-green', 'tpLegGreen'], ['h-auto', 'tpLegAuto'], ['h-none', 'tpLegGrey']].map(([c, l]) => el('span', {}, [el('i', { class: 'tp-sw ' + c }), document.createTextNode(t(l))]))));
    const ht = el('table', { class: 'tp-heat', id: 'tpHeat' }, [el('tr', {}, [el('th', { text: t('tpColName') }), ...hm.objectives.map(c => el('th', { text: c, title: PL.tx(OBJ[c]) || '' }))])]);
    hm.students.forEach(s => ht.append(el('tr', {}, [el('th', { class: 'tp-heat-n' }, [el('button', { class: 'link-btn', text: s.name + ' · ' + s.class, onclick: () => { S.student = s.id; refresh(); } })]), ...hm.objectives.map(c => { const v = s.cells[c], a = s.cells_auto ? s.cells_auto[c] : null; if (v == null && a != null) return el('td', { class: 'tp-cell h-auto', text: Math.round(a) + '*', title: c + ' · ' + t('tpNotPub') + ' (' + t('tpAutoOnly') + ')' }); return el('td', { class: 'tp-cell ' + heatCls(v), text: v == null ? '' : String(Math.round(v)), title: c }); })])));
    w.append(el('div', { class: 'table-wrap' }, [hm.students.length ? ht : el('p', { class: 'kbd-hint', text: t('tpNoRows') })]));
    return w;
  }

  // ── Сыныптар ──
  function viewClasses() {
    const w = el('div', {});
    w.append(el('h2', { text: t('tpClassesTitle') }));
    const mkRow = (c) => {
      const nm = el('input', { type: 'text', value: c ? c.name : '', placeholder: t('tpClassName'), maxlength: 20 }), ac = el('input', { type: 'checkbox', checked: !c || c.active ? '' : null });
      const save = el('button', { class: 'btn btn-outline', type: 'button', text: c ? t('tpSave') : t('tpAddClass'), onclick: async () => { try { S.me = await api('t_save_class', { p_id: c ? c.id : null, p_name: nm.value, p_active: ac.checked }); toast(t('tpSaved')); shell(); } catch (e) { fail(e); } } });
      return el('div', { class: 'tp-bar' }, [nm, el('label', { class: 'tp-inline' }, [ac, document.createTextNode(' ' + t('tpActive'))]), save]);
    };
    S.me.classes.forEach(c => w.append(mkRow(c)));
    w.append(mkRow(null));
    if (S.me.is_admin) {
      w.append(el('h2', { text: t('tpLinkTeacher') }), el('p', { class: 'kbd-hint', text: t('tpLinkHint') }));
      const em = el('input', { type: 'email', placeholder: t('tpEmail') }), nm = el('input', { type: 'text', placeholder: t('tpLinkName') });
      const sel = el('select', { multiple: '', size: 6, 'aria-label': t('tpColClass') }, S.me.classes.map(c => el('option', { value: c.id, text: c.name })));
      w.append(el('div', { class: 'tp-bar' }, [em, nm, sel, el('button', { class: 'btn btn-primary', type: 'button', text: t('tpLinkTeacher'), onclick: async () => {
        try { await api('t_link_teacher', { p_email: em.value, p_name: nm.value || null, p_class_ids: [...sel.selectedOptions].map(o => o.value) }); toast(t('tpLinked')); } catch (e) { fail(e); } } })]));
    }
    return w;
  }

  // ── 10. Экспорт ──
  async function viewExport() {
    const w = el('div', {});
    w.append(el('h2', { text: t('tpExportTitle' ) }), el('p', { class: 'kbd-hint', text: t('tpPdfNote') }));
    const opts = (arr) => arr.map(([v, l]) => el('option', { value: v, text: l }));
    const rowsAll = await api('t_results', { p_class: S.cls || null, p_sort: 'name' });
    const stu = new Map(); rowsAll.rows.forEach(r => stu.set(r.student_id, r.student + ' · ' + r.class));
    const stuSel = el('select', {}, [el('option', { value: '', text: t('tpPickStudent') }), ...opts([...stu].map(([v, l]) => [v, l]))]);
    const lesSel = el('select', {}, [el('option', { value: '', text: t('tpPickLesson') }), ...opts(LESSONS.map(l => [l.id, '№' + l.label + ' ' + l.title.slice(0, 50)]))]);
    const line = (label, extra, builder) => el('div', { class: 'tp-export card' }, [el('b', { text: label }), extra || el('span'), el('div', { class: 'tp-bar' }, [['xlsx', 'Excel (.xlsx)'], ['csv', 'CSV'], ['pdf', 'PDF']].map(([f, l]) => el('button', { class: 'btn btn-outline', type: 'button', 'data-fmt': f, text: l, onclick: async () => { try { const out = await builder(); if (out) { exportData(out.name, out.sheets, f); toast(t('tpExported')); } } catch (e) { fail(e); } } }))) ]);
    w.append(line(t('tpExpResults'), null, async () => ({ name: 'results', sheets: [{ name: 'results', rows: resultRows(await loadResults()) }] })));
    w.append(line(t('tpExpStudent'), stuSel, async () => { if (!stuSel.value) { toast(t('tpPickStudent'), true); return null; } return studentReport(await api('t_student', { p_student: stuSel.value })); }));
    w.append(line(t('tpExpClass'), null, async () => { if (!S.cls) { toast(t('tpPickClass'), true); return null; } const [r, h] = await Promise.all([api('t_results', { p_class: S.cls, p_sort: 'name' }), api('t_heatmap', { p_class: S.cls })]); return { name: 'class', sheets: [{ name: 'results', rows: resultRows(r.rows) }, { name: 'heatmap', rows: heatRows(h) }] }; }));
    w.append(line(t('tpExpLesson'), lesSel, async () => { if (!lesSel.value) { toast(t('tpPickLesson'), true); return null; } const r = await api('t_results', { p_class: S.cls || null, p_lesson: lesSel.value, p_sort: 'name' }); return { name: 'lesson_' + lesSel.value, sheets: [{ name: lesSel.value, rows: resultRows(r.rows) }] }; }));
    w.append(line(t('tpExpObj'), null, async () => { const a = await api('t_analytics', { p_class: S.cls || null }); return { name: 'objectives', sheets: [{ name: 'objectives', rows: analyticsRows(a) }] }; }));
    return w;
  }
  const resultRows = (rows) => [[t('tpColNo'), t('tpColName'), t('tpColClass'), t('tpColLesson'), t('tpColDone'), t('tpColAuto'), t('tpColPubPts'), t('tpMax'), t('tpColPubPct'), t('tpColStatus'), t('tpColAct')]].concat(rows.map((r, i) => [i + 1, r.student, r.class, lessonLabel(r.lesson_id), r.done, r.auto, r.published ? r.pub_points : t('tpNotPub'), r.max, r.published ? r.pub_percent : '', lsLabel(r.status), r.last_activity ? dt(r.last_activity) : '']));
  const heatRows = (h) => [[t('tpColName'), t('tpColClass'), ...h.objectives.map(c => c + ' (' + t('tpColPubPct') + ')'), ...h.objectives.map(c => c + ' (' + t('tpColAuto') + ' %)')]].concat(h.students.map(s => [s.name, s.class, ...h.objectives.map(c => s.cells[c] == null ? '' : s.cells[c]), ...h.objectives.map(c => !s.cells_auto || s.cells_auto[c] == null ? '' : s.cells_auto[c])]));
  const analyticsRows = (a) => [[t('tpObjective'), t('tpMaxPts'), t('tpAvgClass'), t('tpAchPct'), t('tpAnGraded'), t('tpAnAutoPct'), t('tpStudentsDone'), t('tpHard'), t('tpErrCommon')]].concat(a.objectives.map(o => [o.objective, o.max, o.avg, o.percent == null ? '' : o.percent, o.graded_students || 0, o.auto_percent == null ? '' : o.auto_percent, o.auto_students || 0, o.hard.map(h => h.task_id + ' ' + h.percent + '%').join('; '), o.errors.map(e => e.task_id + ': ' + String(e.text || '').slice(0, 60) + ' (' + e.fail + '/' + e.n + ')').join('; ')]));
  function studentReport(d) {
    const s = d.student;
    const sum = [[t('tpPersonal'), ''], [t('tpColName'), s.last_name + ' ' + s.first_name], [t('tpColClass'), s.class], [t('tpRegistered'), dt(s.created_at)], [], [t('tpObjective'), t('tpColPts'), t('tpColAuto'), t('tpMaxPts'), t('tpColDone')]].concat(d.objectives.map(o => [o.objective, o.earned, o.auto, o.max, o.done]));
    sum.push([], [t('tpSessions'), t('tpColStatus'), t('tpColAuto'), t('tpColPubPts'), t('tpMaxPts')]); d.sessions.forEach(x => sum.push([x.lesson.label + ' ' + x.lesson.title, lsLabel(x.status), x.result ? x.result.auto_points : '', x.published_version > 0 && x.result ? x.result.final_points : t('tpNotPub'), x.result ? x.result.max_points : '']));
    const det = [['Task', 'Level', t('tpObjective'), t('tpAttempts'), t('tpDescriptor'), t('tpMax'), t('tpAuto'), t('tpTeacherPts'), t('tpEff'), t('tpComment')]];
    d.answers.forEach(a => { const fb = d.feedback.find(f => f.session_id === a.session_id && f.task_id === a.task_id); a.rows.forEach(r => det.push([a.task_id, a.level, a.objective, a.attempts, r.text, r.max, r.auto, r.teacher == null ? '' : r.teacher, r.eff, (fb && fb.comment) || ''])); });
    return { name: 'student_' + (s.last_name + '_' + s.first_name).replace(/\s+/g, '_'), sheets: [{ name: 'summary', rows: sum }, { name: 'tasks', rows: det }] };
  }
  function exportData(name, sheets, fmtId) {
    const stamp = new Date().toISOString().slice(0, 10), base = String(name).replace(/[^\p{L}\p{N}_-]+/gu, '_') + '_' + stamp;
    if (fmtId === 'xlsx') PL.xlsx.download(PL.xlsx.build(sheets), base + '.xlsx');
    else if (fmtId === 'csv') { const rows = []; sheets.forEach((sh, i) => { if (sheets.length > 1) { if (i) rows.push([]); rows.push(['# ' + sh.name]); } sh.rows.forEach(r => rows.push(r)); }); PL.xlsx.download(PL.xlsx.csv(rows), base + '.csv'); }
    else {
      const win = window.open('', '_blank'); if (!win) return toast('Pop-up blocked', true);
      const esc = (v) => String(v == null ? '' : v).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      win.document.write('<!doctype html><meta charset="utf-8"><title>' + esc(base) + '</title><style>body{font:12px Arial,sans-serif;margin:18px}table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border:1px solid #888;padding:3px 6px;text-align:left}th{background:#eee}h2{margin:16px 0 4px}</style>' +
        sheets.map(sh => '<h2>' + esc(sh.name) + '</h2><table>' + sh.rows.map((r, i) => '<tr>' + r.map(c => (i === 0 ? '<th>' : '<td>') + esc(c) + (i === 0 ? '</th>' : '</td>')).join('') + '</tr>').join('') + '</table>').join(''));
      win.document.close(); setTimeout(() => { try { win.focus(); win.print(); } catch (e) { /* ескермейміз */ } }, 400);
    }
  }
  PL.teacherReview.init({ S, api, toast, fail, fmt, dt, LESSONS, TASKS, OBJ, lessonLabel, refresh, statusChip });
  window.PL_TEACHER = { S, api, boot, exportData };
  document.addEventListener('DOMContentLoaded', () => { PL.applyI18n && PL.applyI18n(); boot(); });
})();
