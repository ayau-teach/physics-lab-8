/*
 * Оқушы профилі, сабақ сессиялары және жұмысты орталық дерекқормен (Supabase) синхрондау.
 *
 *  • Әр өзгеріс алдымен жергілікті сақталады (IndexedDB, store.js), содан кейін outbox кезегіне түседі (ключ = тапсырма →
 *    бір тапсырманың ең соңғы нұсқасы ғана; дубликат болмайды). Интернет қайта қосылғанда кезек өзі жіберіледі.
 *  • Сервер — ақиқат көзі: сабақ басталған уақыт, «Есте сақта» дедлайны (теор. 180 с), мұғалімнің бағасы мен пікірі.
 *  • Серверге жалғанбаса (config.js: supabaseUrl бос) — платформа бұрынғыдай жергілікті жұмыс істейді; бұл «синхрондау» емес.
 *
 * Күй индикаторы: saving | saved | offline | pending  (local — сервер қосылмаған, unregistered — профиль жоқ, relink — код қажет).
 */
window.PL = window.PL || {};
PL.sync = (function () {
  const CFG = window.PHYS_CONFIG || {};
  const cloud = PL.cloud;
  const enabled = !!cloud.enabled;
  const THEORY_MS = (CFG.refSeconds != null ? +CFG.refSeconds : 180) * 1000;
  const store = () => PL.store;
  const listeners = [], stateListeners = [];
  let seq = Date.now();
  let flushing = false, flushTimer = null, offline = false, needRelink = false, lastError = '', lastSavedAt = 0;
  let pulling = false, started = false;

  const meta = { get: (k) => store().meta.get(k), set: (k, v) => store().meta.set(k, v), del: (k) => store().meta.del(k) };
  const emit = (kind, extra) => listeners.forEach(f => { try { f(Object.assign({ kind }, extra || {})); } catch (e) { console.warn(e); } });
  function state() {
    if (!enabled) return 'local';
    if (!registered()) return 'unregistered';
    if (needRelink) return 'relink';
    if (offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'offline';
    if (flushing) return 'saving';
    if (store().outbox.size() > 0) return 'pending';
    return 'saved';
  }
  const emitState = () => { const s = state(); stateListeners.forEach(f => { try { f(s); } catch (e) { /* ескермейміз */ } }); };

  // ── Профиль ──
  const registered = () => !enabled ? false : !!meta.get('profile');
  const profile = () => meta.get('profile') || null;
  const lessonOf = (rec) => 'L' + rec.lesson;

  // ── Сабақ сессиялары (жергілікті кэш; серверден жаңарады) ──
  const sessions = () => meta.get('sessions') || {};
  function putSession(id, s) { const all = Object.assign({}, sessions()); if (s) all[id] = s; else delete all[id]; return meta.set('sessions', all); }
  function session(id) { return sessions()[id] || null; }
  function applyServerSession(j) {
    if (!j || !j.lesson_id) return;
    const prev = session(j.lesson_id) || {};
    const off = cloud.offset();
    const next = {
      status: j.status, started: Date.parse(j.started_at) || prev.started, deadline: Date.parse(j.theory_deadline) || prev.deadline,
      edit_allowed: !!j.edit_allowed, finished_at: j.finished_at || null, result: j.result || null, reopens: j.theory_reopens || 0,
      pendingFinish: prev.pendingFinish && j.status === 'in_progress', local: false, server: true,
      returned_at: j.returned_at || null, returned_reason: j.returned_reason || null, returned_tasks: j.returned_tasks || [],
      published_version: j.published_version || 0, published_at: j.published_at || null
    };
    if (prev.deadline !== next.deadline || prev.status !== next.status || prev.edit_allowed !== next.edit_allowed || (prev.result && prev.result.final_points) !== (next.result && next.result.final_points) || prev.returned_at !== next.returned_at || prev.published_version !== next.published_version) { putSession(j.lesson_id, next); emit('session', { lesson: j.lesson_id }); }
    else putSession(j.lesson_id, Object.assign({}, prev, next));
  }

  /* Сабақ басталды ма / күйі / теория уақыты */
  const lessonStatus = (id) => { const s = session(id); return s ? (s.pendingFinish ? 'in_progress' : s.status) : 'none'; };
  const theoryLeft = (id) => { const s = session(id); if (!s) return null; return Math.max(0, Math.ceil((s.deadline - cloud.now()) / 1000)); };
  /* «Түзетуге қайтарылған» жұмыс: тек мұғалім таңдаған тапсырмалар өзгертіледі, қалғандары құлыпталады (сервер де тексереді) */
  const returnedInfo = (id) => { const s = session(id); return s && s.status === 'in_progress' && s.returned_at && (s.returned_tasks || []).length ? { at: s.returned_at, reason: s.returned_reason || '', tasks: s.returned_tasks } : null; };
  const isTaskLocked = (lessonId, taskId) => { if (!enabled) return false; const r = returnedInfo(lessonId); return !!r && !r.tasks.includes(taskId); };
  const isLocked = (id) => { if (!enabled) return false; const s = session(id); return !!s && s.status !== 'in_progress' && !s.edit_allowed; };
  function importLegacy(id, startedMs) {
    if (session(id)) return;
    putSession(id, { status: 'in_progress', started: startedMs, deadline: startedMs + THEORY_MS, edit_allowed: false, finished_at: null, result: null, local: true });
    if (enabled && registered()) { enqueue({ key: 'start:' + id, kind: 'start', lesson: id, ms: startedMs }); flushSoon(0); }
  }
  function startLesson(id) {
    if (session(id)) return session(id);
    const now = cloud.now();
    const s = { status: 'in_progress', started: now, deadline: now + THEORY_MS, edit_allowed: false, finished_at: null, result: null, local: true };
    putSession(id, s);
    if (enabled && registered()) { enqueue({ key: 'start:' + id, kind: 'start', lesson: id, ms: Date.now() }); flushSoon(0); }
    emit('session', { lesson: id });
    return s;
  }

  // ── Кезек (outbox) ──
  function enqueue(item) {
    item.seq = (store().outbox.get(item.key) || {}).seq || ++seq;
    item.ts = item.ts || Date.now();
    store().outbox.put(item); emitState();
  }
  const cleanPayload = (rec) => { const p = JSON.parse(JSON.stringify(rec)); delete p.chat; delete p.cloudRows; return p; };
  const lastSig = new Map();     // тапсырма → соңғы кезекке қойылған мазмұн қолтаңбасы (өзгермесе қайта жібермейміз)
  function queueTask(rec) {
    if (!enabled || !registered() || !rec || rec.lesson == null) return;
    const key = 'task:' + rec.id, payload = cleanPayload(rec), rows = rec.cloudRows || [];
    const sig = JSON.stringify([payload.lines, payload.fill, payload.answers, payload.graph, payload.board, rec.attempts || 0, !!rec.checked, rows]);
    const prev = store().outbox.get(key);
    if (!prev && lastSig.get(key) === sig) return;               // өзгеріс жоқ — артық сұраныс жоқ
    lastSig.set(key, sig);
    // «Тазалау» әлі жіберілмеген болса, оның reset белгісі жоғалмайды (әйтпесе серверде ескі тексеру нәтижесі қалып қояды)
    const keepReset = !!(prev && prev.reset && !rec.checked);
    enqueue({ key, kind: 'task', lesson: lessonOf(rec), task: rec.id, payload, ts: rec.updatedAt || Date.now(),
      attempts: rec.attempts || 0, checked: !!rec.checked, rows, reset: keepReset });
  }
  function onLocalSave(rec) { if (!enabled || !registered()) return; if (isLocked(lessonOf(rec)) || isTaskLocked(lessonOf(rec), rec.id)) return; queueTask(rec); flushSoon(+CFG.syncDelayMs || 1200); }
  function onClear(taskId, lessonNo) {
    if (!enabled || !registered()) return;
    lastSig.delete('task:' + taskId);
    enqueue({ key: 'task:' + taskId, kind: 'task', lesson: 'L' + lessonNo, task: taskId, payload: { id: taskId, lesson: lessonNo, cleared: true }, ts: Date.now(), attempts: 0, checked: false, rows: [], reset: true });
    flushSoon(300);
  }
  function flushSoon(ms) { clearTimeout(flushTimer); flushTimer = setTimeout(() => flush(), ms); emitState(); }

  async function send(item) {
    if (item.kind === 'start') { const j = await cloud.rpc('start_lesson', { p_lesson: item.lesson, p_client_started_ms: item.ms }); applyServerSession(j); return; }
    if (item.kind === 'finish') { const j = await cloud.rpc('finish_lesson', { p_lesson: item.lesson }); applyServerSession(j); return j; }
    if (item.kind === 'task') {
      const args = { p_lesson: item.lesson, p_task: item.task, p_payload: item.payload, p_client_ts: item.ts, p_attempts: item.attempts, p_checked: item.checked, p_rows: item.rows, p_reset: !!item.reset };
      try { await cloud.rpc('save_task', args); }
      catch (e) {
        if (e.message === 'no_session') { const s = session(item.lesson); const j = await cloud.rpc('start_lesson', { p_lesson: item.lesson, p_client_started_ms: (s && s.started) || Date.now() }); applyServerSession(j); await cloud.rpc('save_task', args); }
        else throw e;
      }
    }
  }
  // Жіберу бір мезгілде бір ғана: егер қазір жіберу жүріп жатса, жаңа сұраныс оны КҮТЕДІ (бұрын бірден «расталмады» деп қайтатын еді)
  // да, кезекте әлі қалғаны болса, қайта жібереді. «Сабақты аяқтау» осыған сүйенеді.
  let flushP = null;
  function flush() {
    if (!enabled || !registered()) return Promise.resolve();
    if (!flushP) { flushP = flushOnce().finally(() => { flushP = null; }); return flushP; }
    return flushP.then((r) => (store().outbox.size() && !offline && !needRelink) ? flush() : r);
  }
  async function flushOnce() {
    if (!enabled || !registered()) return;
    clearTimeout(flushTimer);
    flushing = true; emitState();
    const out = { sent: 0, finish: null };
    try {
      for (const it of store().outbox.all()) {
        try {
          const res = await send(it);
          offline = false; lastError = '';
          const cur = store().outbox.get(it.key);
          if (cur && cur.ts === it.ts && cur.seq === it.seq) await store().outbox.del(it.key);   // жіберу кезінде жаңарған болса — кезекте қалады
          out.sent++; if (it.kind === 'finish') out.finish = res;
          lastSavedAt = Date.now();
        } catch (e) {
          if (e.offline) { offline = true; break; }
          if (e.auth || e.message === 'not_authenticated' || e.message === 'not_registered' || e.status === 401) { needRelink = true; emit('relink'); break; }
          if (['locked', 'bad_task', 'bad_payload', 'too_large', 'bad_lesson'].includes(e.message)) {
            console.warn('[sync] жазба қабылданбады:', it.key, e.message); await store().outbox.del(it.key);
            if (e.message === 'locked') { emit('locked', { lesson: it.lesson }); pull(); }
            continue;
          }
          lastError = e.message; console.warn('[sync]', it.key, e.message); break;    // күтеміз, кейін қайталаймыз
        }
      }
    } finally { flushing = false; emitState(); }
    return out;
  }

  // ── Серверден алу (басқа құрылғы, мұғалім бағасы, теорияны қайта ашу) ──
  async function pull(full) {
    if (!enabled || !registered() || pulling || needRelink) return;
    pulling = true;
    try {
      const since = full ? 0 : (meta.get('since') || 0);
      const res = await cloud.rpc('pull_work', { p_since: since });
      offline = false;
      if (res.profile) { const p = profile() || {}; if (JSON.stringify(p) !== JSON.stringify(Object.assign({}, p, res.profile))) { await meta.set('profile', Object.assign({}, p, res.profile)); emit('profile'); } }
      (res.sessions || []).forEach(applyServerSession);
      const fb = res.feedback || [];
      if (JSON.stringify(fb) !== JSON.stringify(meta.get('feedback') || [])) { await meta.set('feedback', fb); emit('feedback'); }
      // жарияланған бағалар (қысқаша) және хабарландырулар: сервер — ақиқат көзі, жергілікті кэш тек офлайн көру үшін
      if (Array.isArray(res.grades) && JSON.stringify(res.grades) !== JSON.stringify(meta.get('grades') || [])) { await meta.set('grades', res.grades); emit('grades'); }
      if (Array.isArray(res.notifications)) { await meta.set('notifs', res.notifications); notifyNew(res.notifications); }
      let changed = 0;
      for (const a of (res.answers || [])) {
        const id = a.task_id, local = store().get(id), dirty = store().outbox.get('task:' + id);
        if (dirty) continue;                                      // жергілікті өзгеріс әлі жіберілмеген — жергілікті жеңеді
        if (local && (local.updatedAt || 0) >= a.client_ts) continue;
        const rec = Object.assign({}, a.payload, { id, updatedAt: a.client_ts, attempts: a.attempts, checked: !!a.checked || !!(a.payload && a.payload.checked) });
        if (local && local.chat) rec.chat = local.chat; else if (!rec.chat) rec.chat = [];
        await store().putRemote(rec); changed++;
      }
      await meta.set('since', Math.max(0, (res.server_ms || 0) - 10000));
      if (changed) emit('answers', { n: changed });
    } catch (e) {
      if (e.offline) offline = true;
      else if (e.message === 'not_registered' || e.message === 'not_authenticated' || e.status === 401) { needRelink = true; emit('relink'); }
      else console.warn('[sync] pull:', e.message);
    } finally { pulling = false; emitState(); }
  }

  // ── Тіркелу / кіру / шығу ──
  async function classes() { return cloud.rpc('list_classes', {}); }
  function adoptLocal() {
    // профильге дейін құрылғыда жасалған жұмыс жаңа профильге байланады
    const seen = new Set();
    store().all().forEach(rec => {
      if (rec.lesson == null) return;
      const lid = lessonOf(rec);
      if (!seen.has(lid)) { seen.add(lid); if (!session(lid)) startLesson(lid); else enqueue({ key: 'start:' + lid, kind: 'start', lesson: lid, ms: session(lid).started || Date.now() }); }
      queueTask(rec);
    });
    // жергілікті старт-белгілері бар (бірақ жазбасы жоқ) сабақтар
    Object.keys(sessions()).forEach(lid => { if (!seen.has(lid) && sessions()[lid].local) enqueue({ key: 'start:' + lid, kind: 'start', lesson: lid, ms: sessions()[lid].started || Date.now() }); });
  }
  async function register(first, last, classId, className) {
    const res = await cloud.rpc('register_student', { p_first: first, p_last: last, p_class: classId });
    await meta.set('profile', { student_id: res.student_id, first_name: first.trim(), last_name: last.trim(), class_id: classId, class_name: className });
    needRelink = false; adoptLocal(); flush(); started && pull(true);
    emit('profile'); emitState();
    return res.code;
  }
  async function link(code) {
    const res = await cloud.rpc('link_device', { p_code: code });
    if (res && res.error) throw Object.assign(new Error(res.error), { code: res.error });
    await meta.set('profile', { student_id: res.student_id, first_name: res.first_name, last_name: res.last_name, class_id: res.class_id, class_name: res.class_name });
    needRelink = false; adoptLocal(); await pull(true); flush();
    emit('profile'); emitState();
  }
  async function restore() {        // құрылғы серверде байланған, бірақ жергілікті профиль кэші жоқ (мыс., IndexedDB тазаланған)
    const res = await cloud.rpc('get_profile', {});
    await meta.set('profile', { student_id: res.student_id, first_name: res.first_name, last_name: res.last_name, class_id: res.class_id, class_name: res.class_name });
    needRelink = false; await pull(true); emit('profile'); emitState();
  }
  async function updateProfile(first, last, classId, className) {
    const res = await cloud.rpc('update_profile', { p_first: first, p_last: last, p_class: classId });
    await meta.set('profile', { student_id: res.student_id, first_name: res.first_name, last_name: res.last_name, class_id: res.class_id, class_name: res.class_name });
    emit('profile');
  }
  async function logout() {
    await store().clearAll();
    cloud.signOut();
    try { Object.keys(localStorage).filter(k => /^pl8-(ref|lstart|nav|name)/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { /* ескермейміз */ }
  }

  // ── Сабақты аяқтау: серверден растау алынғанша «жіберілді» деп айтпаймыз ──
  async function finishLesson(id) {
    const s = session(id) || startLesson(id);
    if (!enabled) { await putSession(id, Object.assign({}, s, { status: 'submitted', finished_at: new Date().toISOString(), local: true })); emit('session', { lesson: id }); return { confirmed: false, local: true }; }
    await putSession(id, Object.assign({}, s, { pendingFinish: true }));
    enqueue({ key: 'finish:' + id, kind: 'finish', lesson: id, ts: Date.now() });
    const out = await flush();
    const still = store().outbox.get('finish:' + id);
    emit('session', { lesson: id });
    if (still) return { confirmed: false, offline: offline, error: lastError };
    return { confirmed: true, result: out && out.finish };
  }

  // ── Жарияланған бағалар және хабарландырулар ──
  const grades = () => meta.get('grades') || [];
  const notifs = () => meta.get('notifs') || [];
  const unread = () => notifs().filter(n => !n.read);
  const SEEN = 'pl8-nseen';
  const seenIds = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')); } catch (e) { return new Set(); } };
  const saveSeen = (set) => { try { localStorage.setItem(SEEN, JSON.stringify([...set].slice(-300))); } catch (e) { /* ескермейміз */ } };
  // Хабарландыру бір рет көрсетіледі: жергілікті «көрілді» белгісі + серверде «оқылды» (бетті жаңартқанда қайталанбайды)
  function notifyNew(list) {
    const seen = seenIds(), fresh = list.filter(n => !n.read && !seen.has(n.id));
    emit('notifs');
    if (!fresh.length) return;
    fresh.forEach(n => seen.add(n.id)); saveSeen(seen);
    emit('notify', { items: fresh });
  }
  async function markRead(ids) {
    if (!enabled || !ids || !ids.length) return;
    const seen = seenIds(); ids.forEach(i => seen.add(i)); saveSeen(seen);
    try {
      await cloud.rpc('my_notifications_read', { p_ids: ids });
      await meta.set('notifs', notifs().map(n => ids.includes(n.id) ? Object.assign({}, n, { read: true }) : n)); emit('notifs');
    } catch (e) { /* офлайн: келесі pull кезінде қайта көрсетілмейді (жергілікті белгі) */ }
  }
  async function loadGrade(sessionId) { return cloud.rpc('my_grade', { p_session: sessionId }); }

  // ── Мұғалімнің пікірлері ──
  const feedbackList = () => meta.get('feedback') || [];
  const feedbackFor = (taskId) => feedbackList().find(f => f.task_id === taskId) || null;
  const lessonFeedback = (lessonId) => feedbackList().find(f => f.lesson_id === lessonId && !f.task_id) || null;

  async function init() {
    if (!enabled) { emitState(); return; }
    window.addEventListener('online', () => { offline = false; emitState(); flush(); pull(); });
    window.addEventListener('offline', () => { offline = true; emitState(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { flush(); pull(); } });
    setInterval(() => { if (document.hidden) return; if (store().outbox.size()) flush(); }, 8000);
    setInterval(() => { if (!document.hidden) pull(); }, +CFG.pullMs || 20000);
    started = true;
    if (!registered() && cloud.hasAuth() && cloud.isAnon()) { try { await restore(); } catch (e) { /* профиль жоқ — тіркелу көрсетіледі */ } }
    if (registered()) { emitState(); flush(); await pull(); }
    emitState();
  }

  return {
    enabled, init, state, onState: (f) => stateListeners.push(f), onChange: (f) => listeners.push(f),
    registered, profile, classes, register, link, restore, updateProfile, logout, pull, flush,
    onLocalSave, onClear, queueTask, startLesson, importLegacy, finishLesson, session, lessonStatus, theoryLeft, isLocked,
    feedbackFor, lessonFeedback, feedbackList, grades, notifs, unread, markRead, loadGrade, returnedInfo, isTaskLocked, pending: () => store().outbox.size(), lastSavedAt: () => lastSavedAt, lastError: () => lastError,
    needRelink: () => needRelink, clearRelink() { needRelink = false; emitState(); }, THEORY_MS
  };
})();
