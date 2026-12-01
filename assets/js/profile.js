/*
 * Оқушы профилі: тіркелу формасы, код арқылы кіру, «Менің профилім» түймесі, жеке кабинет, синхрондау индикаторы.
 * Профиль деректері — тек Тегі, Аты, Сыныбы (телефон/email сұралмайды). Басқа құрылғыдан кіру — жеке код (сервер хэшін ғана сақтайды).
 */
window.PL = window.PL || {};
PL.profile = (function () {
  const { el } = PL.render;
  const t = (k, v) => PL.t(k, v);
  const sync = () => PL.sync;
  const $ = (id) => document.getElementById(id);
  let overlay = null;

  // ── Модаль қабат (тіркелу кезінде жабылмайды) ──
  function openOverlay(title, nodes, closable) {
    closeOverlay();
    const box = el('div', { class: 'pf-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [el('h2', { text: title }), ...nodes]);
    if (closable) box.prepend(el('button', { class: 'icon-btn pf-x', type: 'button', 'aria-label': t('close'), onclick: closeOverlay }, [PL.icon('x', 16)]));
    overlay = el('div', { class: 'pf-overlay' }, [box]);
    if (closable) overlay.addEventListener('click', (e) => { if (e.target === overlay) closeOverlay(); });
    document.body.append(overlay);
    setTimeout(() => { const f = box.querySelector('input,select,button'); if (f) f.focus(); }, 30);
    return box;
  }
  function closeOverlay() { if (overlay) overlay.remove(); overlay = null; }

  const errText = (e) => {
    if (e.offline) return t('regErrOffline');
    const m = e.code || e.message;
    return ({ bad_name: t('regErrName'), bad_class: t('regErrClass'), already_registered: t('regErrAlready'), bad_code: t('regErrCode'), too_many_attempts: t('regErrMany') })[m] || (t('regErrGeneric') + m);
  };

  async function classSelect(sel, status, selected) {
    sel.innerHTML = ''; sel.append(el('option', { value: '', text: t('classesLoading') }));
    try {
      const list = await sync().classes();
      sel.innerHTML = ''; sel.append(el('option', { value: '', text: t('classPick') }));
      list.forEach(c => sel.append(el('option', { value: c.id, text: c.name, selected: c.id === selected ? '' : null })));
    } catch (e) { sel.innerHTML = ''; sel.append(el('option', { value: '', text: t('classPick') })); status.textContent = t('classesFail'); status.className = 'pf-status err'; }
  }
  const field = (label, input) => el('label', { class: 'pf-field' }, [el('span', { text: label }), input]);

  // ── Тіркелу / кодпен кіру ──
  function showRegistration(mode) {
    const status = el('div', { class: 'pf-status', role: 'alert' });
    const mk = mode === 'code' ? codeForm : regForm;
    const box = openOverlay(mode === 'code' ? t('haveCode') : t('regTitle'), [], false);
    box.append(...mk(status, (m) => showRegistration(m)), status);
  }
  function regForm(status, switchTo) {
    const last = el('input', { type: 'text', autocomplete: 'family-name', maxlength: 60, required: '' });
    const first = el('input', { type: 'text', autocomplete: 'given-name', maxlength: 60, required: '' });
    const cls = el('select', { required: '' });
    classSelect(cls, status);
    const btn = el('button', { class: 'btn btn-primary', type: 'button', text: t('saveProfile') });
    const go = async () => {
      status.className = 'pf-status'; status.textContent = '';
      if (!last.value.trim() || !first.value.trim()) { status.textContent = t('regErrName'); status.className = 'pf-status err'; return; }
      if (!cls.value) { status.textContent = t('regErrClass'); status.className = 'pf-status err'; return; }
      btn.disabled = true;
      try {
        const code = await sync().register(first.value, last.value, cls.value, cls.options[cls.selectedIndex].text);
        showCode(code);
      } catch (e) {
        if (e.message === 'already_registered') { try { await sync().restore(); closeOverlay(); paint(); PL.app.rerender(); return; } catch (e2) { /* төменде қате көрсетіледі */ } }
        status.textContent = errText(e); status.className = 'pf-status err'; btn.disabled = false;
      }
    };
    btn.addEventListener('click', go);
    return [el('p', { class: 'pf-intro', text: t('regIntro') }), field(t('lastNameLbl'), last), field(t('firstNameLbl'), first), field(t('classLbl'), cls), el('div', { class: 'pf-actions' }, [btn]),
      el('button', { class: 'link-btn', type: 'button', text: t('haveCode'), onclick: () => switchTo('code') })];
  }
  function codeForm(status, switchTo) {
    const code = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 14, placeholder: 'ABCDE-23456', class: 'pf-code-in' });
    const btn = el('button', { class: 'btn btn-primary', type: 'button', text: t('codeEnter') });
    const go = async () => {
      status.className = 'pf-status'; status.textContent = '';
      if (!code.value.trim()) return;
      btn.disabled = true;
      try { await sync().link(code.value); closeOverlay(); paint(); PL.app.rerender(); }
      catch (e) { status.textContent = errText(e); status.className = 'pf-status err'; btn.disabled = false; }
    };
    btn.addEventListener('click', go); code.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    return [field(t('codeLbl'), code), el('p', { class: 'kbd-hint', text: t('codeHint') }), el('div', { class: 'pf-actions' }, [btn]),
      sync().registered() ? el('span') : el('button', { class: 'link-btn', type: 'button', text: t('newReg'), onclick: () => switchTo('reg') })];
  }
  function showCode(code) {
    const copy = el('button', { class: 'btn btn-outline', type: 'button', text: t('codeCopy'), onclick: () => { try { navigator.clipboard.writeText(code); } catch (e) { /* ескермейміз */ } copy.textContent = t('codeCopied'); } });
    const box = openOverlay(t('codeShownTitle'), [el('p', { text: t('codeShownText') }), el('div', { class: 'pf-code' }, [el('code', { text: code }), copy]),
      el('div', { class: 'pf-actions' }, [el('button', { class: 'btn btn-primary', type: 'button', text: t('codeSaved'), onclick: () => { closeOverlay(); paint(); PL.app.rerender(); } })])], false);
    return box;
  }
  function showRelink() {
    const status = el('div', { class: 'pf-status', role: 'alert' });
    const code = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', maxlength: 14, placeholder: 'ABCDE-23456', class: 'pf-code-in' });
    const btn = el('button', { class: 'btn btn-primary', type: 'button', text: t('codeEnter') });
    const go = async () => { btn.disabled = true; try { await sync().link(code.value); closeOverlay(); paint(); } catch (e) { status.textContent = errText(e); status.className = 'pf-status err'; btn.disabled = false; } };
    btn.addEventListener('click', go); code.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    openOverlay(t('relinkTitle'), [el('p', { text: t('relinkText') }), field(t('codeLbl'), code), el('div', { class: 'pf-actions' }, [btn]), status], false);
  }
  function showEdit() {
    const p = sync().profile() || {};
    const status = el('div', { class: 'pf-status', role: 'alert' });
    const last = el('input', { type: 'text', value: p.last_name || '', maxlength: 60 }), first = el('input', { type: 'text', value: p.first_name || '', maxlength: 60 });
    const cls = el('select'); classSelect(cls, status, p.class_id);
    const btn = el('button', { class: 'btn btn-primary', type: 'button', text: t('saveProfile') });
    btn.addEventListener('click', async () => {
      if (!last.value.trim() || !first.value.trim()) { status.textContent = t('regErrName'); status.className = 'pf-status err'; return; }
      if (!cls.value) { status.textContent = t('regErrClass'); status.className = 'pf-status err'; return; }
      btn.disabled = true;
      try { await sync().updateProfile(first.value.trim(), last.value.trim(), cls.value, cls.options[cls.selectedIndex].text); closeOverlay(); paint(); PL.app.rerender(); PL.app.toast(t('cabSaved')); }
      catch (e) { status.textContent = errText(e); status.className = 'pf-status err'; btn.disabled = false; }
    });
    openOverlay(t('cabEdit'), [field(t('lastNameLbl'), last), field(t('firstNameLbl'), first), field(t('classLbl'), cls), el('div', { class: 'pf-actions' }, [btn]), status], true);
  }
  function confirmLogout() {
    const n = sync().pending();
    const box = openOverlay(t('cabLogout'), [el('p', { text: n ? t('cabLogoutPending', { n }) : t('cabLogoutAsk') }), el('div', { class: 'pf-actions' }, [
      el('button', { class: 'btn btn-outline', type: 'button', text: t('cancel'), onclick: closeOverlay }),
      el('button', { class: 'btn btn-danger', type: 'button', text: t('cabLogout'), onclick: async () => { try { await sync().flush(); } catch (e) { /* ескермейміз */ } await sync().logout(); location.hash = ''; location.reload(); } })])], true);
    return box;
  }

  // ── Жоғарғы панель: түйме + индикатор ──
  const STATE_TXT = { saving: 'syncSaving', saved: 'syncSaved', offline: 'syncOffline', pending: 'syncPending', local: 'syncLocal', relink: 'syncRelink', unregistered: 'syncLocal' };
  function paintChip(st) {
    const c = $('syncChip'); if (!c) return;
    st = st || sync().state();
    c.className = 'sync-chip sync-' + st; c.textContent = t(STATE_TXT[st] || 'syncSaved'); c.title = t('syncHint');
    c.hidden = false;
  }
  function paint() {
    const p = sync().profile(), lab = $('pfLabel'), nm = $('studentName');
    if (lab) lab.textContent = p ? (p.last_name + ' ' + p.first_name + (p.class_name ? ' · ' + p.class_name : '')) : t('myProfile');
    const b = $('btnProfile'); if (b) { b.title = t('myProfile'); b.setAttribute('aria-label', t('myProfile')); b.classList.toggle('has-profile', !!p); }
    if (nm && p) { nm.value = p.last_name + ' ' + p.first_name; nm.readOnly = true; try { localStorage.setItem('pl8-name', nm.value); } catch (e) { /* ескермейміз */ } }
    if (b) b.classList.toggle('has-notify', sync().enabled && sync().registered() && sync().unread().length > 0);
    paintChip();
  }
  function init() {
    const b = $('btnProfile');
    if (b) b.addEventListener('click', () => { if (sync().enabled && !sync().registered()) showRegistration(); else PL.app.openProfile(); });
    sync().onState(paintChip);
    sync().onChange((ev) => { if (ev.kind === 'profile') paint(); if (ev.kind === 'relink') showRelink(); });
    paint();
    const teacher = PL.guard && PL.guard.teacher;
    if (sync().enabled && !teacher) { if (!sync().registered()) showRegistration(); else if (sync().needRelink()) showRelink(); }
  }

  // ── Жеке кабинет ──
  function stat(label, value, sub) { return el('div', { class: 'pf-stat' }, [el('div', { class: 'pf-stat-v', text: value }), el('div', { class: 'pf-stat-l', text: label }), sub ? el('div', { class: 'pf-stat-s', text: sub }) : null]); }
  function cabinet() {
    const A = PL.app, p = sync().profile();
    const all = A.allTasks();
    let tasksDone = 0, earned = 0, max = 0;
    const byObj = {};
    all.forEach(x => {
      const sc = A.taskScore(x.task); const code = x.obj.code;
      const o = byObj[code] || (byObj[code] = { code, earned: 0, max: 0, done: 0, total: 0 });
      o.max += sc.max; o.earned += sc.earned; o.total++; if (sc.checked) { o.done++; tasksDone++; }
      earned += sc.earned; max += sc.max;
    });
    const lessons = A._lessons.filter(l => A.lessonTasks(l).length);
    const stOf = (l) => sync().lessonStatus(l.id);
    const started = lessons.filter(l => stOf(l) !== 'none').length;
    const finished = lessons.filter(l => ['submitted', 'review', 'graded'].includes(stOf(l))).length;
    const pct = all.length ? Math.round(tasksDone / all.length * 100) : 0;
    const wrap = el('section', { class: 'card pf-cab fade-in' });
    wrap.append(el('div', { class: 'eyebrow', text: t('cabTitle') }));
    wrap.append(el('h1', { text: p ? p.last_name + ' ' + p.first_name : t('cabTitle') }));
    if (p) wrap.append(el('p', { class: 'pf-sub' }, [el('span', { class: 'status-chip', text: t('cabClass') + ': ' + (p.class_name || '—') }), document.createTextNode(' '), el('span', { class: 'sync-chip sync-' + sync().state(), text: t(STATE_TXT[sync().state()]) })]));
    else wrap.append(el('div', { class: 'notice info', text: t('cabLocalOnly') }));
    const acts = el('div', { class: 'pf-actions' }, [el('button', { class: 'btn btn-outline', type: 'button', text: t('cabBack'), onclick: () => PL.app.goHome() })]);
    if (p) acts.append(el('button', { class: 'btn btn-outline', type: 'button', text: t('cabEdit'), onclick: showEdit }), el('button', { class: 'btn btn-outline', type: 'button', text: t('cabLogout'), onclick: confirmLogout }));
    wrap.append(acts);
    wrap.append(el('div', { class: 'pf-stats' }, [
      stat(t('cabStarted'), String(started), '/ ' + lessons.length), stat(t('cabFinished'), String(finished), '/ ' + lessons.length),
      stat(t('cabTasks'), String(tasksDone), '/ ' + all.length), stat(t('cabPoints'), A.fmtPts(earned), '/ ' + A.fmtPts(max)), stat(t('cabPercent'), pct + '%')]));
    // Менің бағаларым: тек мұғалім ЖАРИЯЛАҒАН бағалар (сервер деректері)
    if (sync().enabled && p) wrap.append(gradesSection());
    // оқу мақсаттары бойынша прогресс
    wrap.append(el('h2', { class: 'section-title', text: t('cabObjectives') }));
    const list = el('div', { class: 'pf-objs' });
    Object.values(byObj).sort((a, b) => a.code.localeCompare(b.code)).forEach(o => {
      const w = o.max ? Math.round(o.earned / o.max * 100) : 0;
      list.append(el('div', { class: 'pf-obj' }, [
        el('div', { class: 'pf-obj-head' }, [el('span', { class: 'code', text: o.code }), el('span', { class: 'pf-obj-text', text: A.objText(o.code) }), el('span', { class: 'pf-obj-pts', text: A.fmtPts(o.earned) + ' / ' + A.fmtPts(o.max) + ' · ' + o.done + '/' + o.total })]),
        el('div', { class: 'pf-bar', role: 'progressbar', 'aria-valuenow': String(w), 'aria-valuemin': '0', 'aria-valuemax': '100' }, [el('span', { style: 'width:' + w + '%' })])]));
    });
    wrap.append(list);
    // тарих
    wrap.append(el('h2', { class: 'section-title', text: t('cabHistory') }));
    const hist = lessons.filter(l => stOf(l) !== 'none');
    if (!hist.length) wrap.append(el('p', { class: 'kbd-hint', text: t('cabNoHistory') }));
    else {
      const tb = el('table', { class: 'grade-table pf-hist' });
      tb.append(el('tr', {}, [el('th', { text: '№' }), el('th', { text: t('cabLesson') }), el('th', { text: t('sbStatus') }), el('th', { text: t('gGot') }), el('th', { text: '' })]));
      hist.forEach(l => {
        const st = stOf(l), sc = A.lessonScore(l);
        tb.append(el('tr', {}, [el('td', { text: l.label || String(l.no) }), el('td', { text: A.lessonTitle(l) }), el('td', {}, [el('span', { class: 'status-chip lesson-st st-' + st, text: t('ls_' + st) })]),
          el('td', { class: 'g-got', text: A.fmtPts(sc.earned) + '/' + A.fmtPts(sc.max) + ' · ' + sc.done + '/' + sc.total }),
          el('td', {}, [el('button', { class: 'btn btn-outline', type: 'button', text: ['submitted', 'review', 'graded'].includes(st) ? t('viewResult') : t('continueLesson'), onclick: () => A.openLesson(l.id) })])]));
      });
      wrap.append(el('div', { class: 'table-wrap' }, [tb]));
    }
    // мұғалім пікірлері
    wrap.append(el('h2', { class: 'section-title', text: t('cabComments') }));
    const fbs = sync().feedbackList().filter(f => f.comment);
    if (!fbs.length) wrap.append(el('p', { class: 'kbd-hint', text: t('cabNoComments') }));
    else fbs.forEach(f => {
      const l = A._lessons.find(x => x.id === f.lesson_id);
      wrap.append(el('div', { class: 'pf-comment' }, [el('div', { class: 'pf-comment-h', text: (l ? '№' + (l.label || l.no) + ' ' + A.lessonTitle(l) : f.lesson_id) + (f.task_id ? ' · ' + f.task_id : '') }), el('p', { text: f.comment })]));
    });
    return wrap;
  }

  // ═════════ Менің бағаларым ═════════
  const A_ = () => PL.app;
  const pctTxt = (v) => String(Math.round((+v || 0) * 10) / 10).replace('.', ',') + '%';
  const dateTxt = (x) => x ? new Date(x).toLocaleString(PL.getLang() === 'kk' ? 'kk-KZ' : PL.getLang() === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  function gradesSection() {
    const A = A_(), box = el('section', { class: 'pf-grades', id: 'pfGrades' });
    box.append(el('h2', { class: 'section-title', text: t('cabGrades') }));
    const gs = sync().grades();
    if (!gs.length) { box.append(el('p', { class: 'kbd-hint', text: t('gvEmpty') })); return box; }
    const unreadSess = new Set(sync().unread().filter(n => n.kind === 'graded').map(n => n.session_id));
    const tb = el('table', { class: 'grade-table pf-grades-t' });
    tb.append(el('tr', {}, ['gvColLesson', 'gvColObjective', 'gvColDate', 'gvColAuto', 'gvColFinal', 'gvColMax', 'gvColPct', 'gvColStatus', 'gvColComment', ''].map(k => el('th', { text: k ? t(k) : '' }))));
    gs.forEach(g => {
      const l = A._lessons.find(x => x.id === g.lesson_id);
      const cm = g.comment ? (g.comment.length > 90 ? g.comment.slice(0, 90) + '…' : g.comment) : '';
      tb.append(el('tr', { 'data-session': g.session_id, class: unreadSess.has(g.session_id) ? 'pf-new' : '' }, [
        el('td', { text: l ? '№' + (l.label || l.no) + ' ' + A.lessonTitle(l) : g.lesson_id }), el('td', { text: (g.objectives || []).map(o => o.objective).join(', ') }), el('td', { text: dateTxt(g.published_at) }),
        el('td', { class: 'g-auto', text: A.fmtPts(g.auto_points) }), el('td', { class: 'g-got', text: A.fmtPts(g.final_points) }), el('td', { text: A.fmtPts(g.max_points) }), el('td', { text: pctTxt(g.percent) }),
        el('td', {}, [el('span', { class: 'status-chip lesson-st st-graded', text: t('gvStatusGraded') }), g.rechecking ? el('span', { class: 'status-chip lesson-st st-review', text: ' ' + t('gvRechecking') }) : null, unreadSess.has(g.session_id) ? el('span', { class: 'status-chip lesson-st st-submitted', text: ' ' + t('gvNew') }) : null]),
        el('td', { class: 'pf-gc', text: cm }),
        el('td', {}, [el('button', { class: 'btn btn-outline', type: 'button', 'data-grade': g.session_id, text: t('gvOpen'), onclick: () => A.openGrade(g.session_id) })])]));
    });
    box.append(el('div', { class: 'table-wrap' }, [tb]));
    return box;
  }

  // ═════════ Тексерілген жұмыс (оқушы жағы) ═════════
  function gradeView(sid) {
    const A = A_(), wrap = el('section', { class: 'card pf-cab pf-gradeview fade-in', id: 'gradeView' });
    wrap.append(el('div', { class: 'eyebrow', text: t('gvTitle') }));
    wrap.append(el('div', { class: 'pf-actions' }, [el('button', { class: 'btn btn-outline', type: 'button', id: 'gvBack', text: t('gvBack'), onclick: () => A.openProfile() })]));
    const body = el('div', { class: 'gv-body' }, [el('p', { class: 'kbd-hint', text: t('gvLoading') })]); wrap.append(body);
    sync().loadGrade(sid).then(d => { body.replaceChildren(gradeBody(d)); markSessionRead(sid); })
      .catch(e => { body.replaceChildren(el('div', { class: 'notice warn', role: 'alert', text: e.offline ? t('gvOffline') : (e.message === 'not_graded' ? t('gvNotGraded') : t('gvLoadErr')) }), el('button', { class: 'btn btn-outline', type: 'button', text: t('gvRetry'), onclick: () => A.openGrade(sid) })); });
    return wrap;
  }
  function markSessionRead(sid) { const ids = sync().notifs().filter(n => n.session_id === sid && !n.read).map(n => n.id); if (ids.length) sync().markRead(ids).then(paint); }
  function gradeBody(d) {
    const A = A_(), pub = d.publication, box = el('div', {});
    const les = d.lesson || {};
    box.append(el('h1', { text: '№' + (les.label || '') + ' ' + (PL.tx(les.title) || '') }));
    box.append(el('p', { class: 'pf-sub' }, [el('span', { class: 'status-chip lesson-st st-graded', text: t('gvStatusGraded') }), document.createTextNode('  ' + t('gvPublishedAt', { d: dateTxt(pub.published_at) }) + ' · ' + t('gvVersion', { v: pub.version }))]));
    box.append(el('div', { class: 'pf-stats' }, [stat(t('gvAuto'), A.fmtPts(pub.auto_points), '/ ' + A.fmtPts(pub.max_points)), stat(t('gvTeacher'), A.fmtPts(pub.final_points), '/ ' + A.fmtPts(pub.max_points)), stat(t('gvColPct'), pctTxt(pub.percent)), stat(t('gvColStatus'), t('gvStatusGraded'))]));
    if (pub.comment) box.append(el('div', { class: 'notice teacher-fb-note' }, [el('b', { text: t('gvLessonComment') + ': ' }), document.createTextNode(pub.comment)]));
    if ((pub.objectives || []).length) {
      box.append(el('h2', { class: 'section-title', text: t('gvByObjective') }));
      const tb = el('table', { class: 'grade-table' }, [el('tr', {}, ['gvColObjective', 'gvColAuto', 'gvColFinal', 'gvColMax', 'gvColPct'].map(k => el('th', { text: t(k) })))]);
      pub.objectives.forEach(o => tb.append(el('tr', {}, [el('td', {}, [el('span', { class: 'code', text: o.objective }), el('div', { class: 'kbd-hint', text: A.objText(o.objective) })]), el('td', { text: A.fmtPts(o.auto) }), el('td', { class: 'g-got', text: A.fmtPts(o.final) }), el('td', { text: A.fmtPts(o.max) }), el('td', { text: pctTxt(o.max ? o.final / o.max * 100 : 0) })])));
      box.append(el('div', { class: 'table-wrap' }, [tb]));
    }
    box.append(el('h2', { class: 'section-title', text: t('gvTasks') }));
    (pub.tasks || []).forEach(k => box.append(gradeTask(k, d)));
    if ((d.history || []).length > 1) {
      box.append(el('h2', { class: 'section-title', text: t('gvHistoryTitle') }));
      box.append(el('ul', { class: 'gv-hist' }, d.history.map(h => el('li', { text: 'v' + h.version + ' · ' + dateTxt(h.published_at) + ' · ' + A.fmtPts(h.final_points) + ' / ' + A.fmtPts(h.max_points) + ' (' + pctTxt(h.percent) + ')' }))));
    }
    return box;
  }
  function gradeTask(k, d) {
    const A = A_(), pub = d.publication, info = (A._taskIndex || {})[k.task_id], rec = (d.answers || {})[k.task_id];
    const card = el('article', { class: 'card gv-task', 'data-task': k.task_id });
    card.append(el('div', { class: 'gv-task-h' }, [el('b', { text: k.objective + ' · ' + k.level }), document.createTextNode('  ' + t('gvTaskTotal', { a: A.fmtPts(k.final), b: A.fmtPts(k.max) }))]));
    if (info) card.append(el('details', { class: 'gv-cond' }, [el('summary', { text: t('gvCondition') }), PL.render.blocks(info.task.condition)]));
    card.append(el('div', { class: 'sec-label', text: t('gvMyAnswer') }), PL.workView.render(k.task_id, k.answered ? rec : null, info && info.task));
    const tb = el('table', { class: 'grade-table gv-desc' }, [el('tr', {}, ['gvDescriptor', 'gvMax', 'gvAutoShort', 'gvTeacherShort'].map(x => el('th', { text: t(x) })))]);
    (k.desc || []).forEach(x => tb.append(el('tr', {}, [el('td', { html: PL.workView.rich(x.text) }), el('td', { text: A.fmtPts(x.max) }), el('td', { text: A.fmtPts(x.auto) }), el('td', { class: 'g-got', text: A.fmtPts(x.teacher) })])));
    card.append(el('div', { class: 'table-wrap' }, [tb]));
    if (k.comment) card.append(el('div', { class: 'tf-comment' }, [el('b', { text: t('gvTaskComment') + ': ' }), document.createTextNode(k.comment)]));
    // дұрыс жауап/үлгі шешім — тек мұғалім рұқсат бергенде (қазіргі нұсқа бойынша)
    if (pub.show_solutions && info) {
      if (info.task.answer) card.append(el('details', { class: 'gv-cond' }, [el('summary', { text: t('gvCorrect') }), PL.render.blocks([{ t: 'p', h: info.task.answer }], { solution: true })]));
      if (info.task.solution) card.append(el('details', { class: 'gv-cond' }, [el('summary', { text: t('gvReference') }), PL.render.blocks(info.task.solution, { solution: true })]));
    }
    return card;
  }

  // ═════════ Хабарландыру (бетті жаңартқанда қайталанбайды: sync.notifyNew + серверде «оқылды») ═════════
  function noticeText(n) {
    const p = n.params || {};
    const f = (x) => String(Math.round((+x || 0) * 100) / 100).replace('.', PL.getLang() === 'en' ? '.' : ',');
    if (n.kind === 'graded') return t('ntGraded', { p: f(p.points), m: f(p.max) });
    if (n.kind === 'returned') return t('ntReturned', { r: p.reason || '', n: (p.tasks || []).length });
    return '';
  }
  function showNotice(items) {
    let host = $('pfNotices'); if (!host) { host = el('div', { id: 'pfNotices', class: 'pf-notices', role: 'region', 'aria-live': 'polite', 'aria-label': t('ntTitle') }); document.body.append(host); }
    (items || []).forEach(n => {
      const txt = noticeText(n); if (!txt) return;
      const card = el('div', { class: 'pf-notice pf-notice-' + n.kind, 'data-notice': n.id, role: 'status' });
      const go = () => { card.remove(); sync().markRead([n.id]).then(paint); if (n.kind === 'graded') PL.app.openGrade(n.session_id); else if (n.lesson_id) PL.app.openLesson(n.lesson_id); };
      card.append(el('div', { class: 'pf-notice-t', text: txt }), el('div', { class: 'pf-notice-a' }, [
        el('button', { class: 'btn btn-primary', type: 'button', 'data-notice-open': n.id, text: n.kind === 'graded' ? t('ntOpen') : t('ntOpenLesson'), onclick: go }),
        el('button', { class: 'btn btn-outline', type: 'button', text: t('close'), onclick: () => { card.remove(); sync().markRead([n.id]).then(paint); } })]));
      host.append(card);
    });
    paint();
  }
  return { init, cabinet, paint, showRegistration, showRelink, gradeView, showNotice };
})();
