/*
 * ҚОРҒАНЫС (бақылау режимі):
 *  1) Қойынды/терезе ауысқанда сайт құлыпталады (PL.guard.init);
 *  2) «Есте сақта» блогы сабақ басталғаннан кейін 180 секундқа ашылады (сервер уақыты, sync.js; PL.guard.refTimer);
 *  3) сабақ бастапқыда жабық, «Сабақты бастау» түймесінен кейін ашылады (PL.guard.lessonStarted / startLesson; config: startGate).
 * Баптау — config.js (PHYS_CONFIG: tabLock, tabLockNeedsPin, refSeconds).
 * Мұғалімге: сайт мекенжайына ?teacher=1 қосылса, екі шектеу де өшеді.
 */
window.PL = window.PL || {};
PL.guard = (function () {
  const CFG = window.PHYS_CONFIG || {};
  const qs = new URLSearchParams(location.search);
  const teacher = qs.get('teacher') === '1';
  const LS = (() => { try { const k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
  const get = (k) => { try { return LS ? LS.getItem(k) : null; } catch (e) { return null; } };
  const set = (k, v) => { try { if (LS) LS.setItem(k, v); } catch (e) { /* ескермейміз */ } };
  const t = (k, v) => (PL.t ? PL.t(k, v) : k);

  if (qs.get('resetref') === '1' && LS) {
    try { Object.keys(LS).filter(k => k.indexOf('pl8-ref') === 0).forEach(k => LS.removeItem(k)); } catch (e) { /* ескермейміз */ }
  }

  // ── 1. Қойынды ауысқанда құлыптау ──
  let overlay = null, suppressUntilFocus = false, locked = false;
  function leaves() { return parseInt(get('pl8-leaves') || '0', 10) || 0; }
  function lock(reason) {
    if (locked || teacher || CFG.tabLock === false) return;
    locked = true;
    const n = leaves() + 1; set('pl8-leaves', String(n));
    try { const log = JSON.parse(get('pl8-leaves-log') || '[]'); log.push({ t: new Date().toISOString(), r: reason }); set('pl8-leaves-log', JSON.stringify(log.slice(-50))); } catch (e) { /* ескермейміз */ }
    overlay = document.createElement('div');
    overlay.className = 'guard-lock'; overlay.setAttribute('role', 'alertdialog'); overlay.setAttribute('aria-modal', 'true');
    const box = document.createElement('div'); box.className = 'guard-box';
    const h = document.createElement('h2'); h.textContent = t('tabLockTitle');
    const p = document.createElement('p'); p.textContent = t('tabLockText');
    const c = document.createElement('p'); c.className = 'guard-count'; c.textContent = t('tabLockCount', { n });
    const needPin = CFG.tabLockNeedsPin !== false && !!CFG.teacherPin;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-primary';
    b.textContent = needPin ? t('tabLockOpen') : t('tabLockBtn');
    let inp = null, err = null;
    if (needPin) {
      inp = document.createElement('input'); inp.type = 'password'; inp.className = 'guard-pin'; inp.autocomplete = 'off';
      inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('aria-label', t('tabLockPin')); inp.placeholder = t('tabLockPin');
      err = document.createElement('p'); err.className = 'guard-err'; err.setAttribute('role', 'alert');
    }
    const submit = () => {
      if (needPin) {
        if (String(inp.value).trim() !== String(CFG.teacherPin)) { err.textContent = t('tabLockWrong'); inp.value = ''; inp.focus(); return; }
      }
      unlock();
    };
    b.addEventListener('click', submit);
    if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    if (needPin) { const pp = document.createElement('p'); pp.textContent = t('tabLockAsk'); box.append(h, p, c, pp, inp, err, b); } else box.append(h, p, c, b); overlay.append(box); document.body.append(overlay);
    document.documentElement.classList.add('guard-locked');
    setTimeout(() => { try { (inp || b).focus(); } catch (e) { /* ескермейміз */ } }, 50);
  }
  function unlock() {
    locked = false;
    if (overlay) overlay.remove(); overlay = null;
    document.documentElement.classList.remove('guard-locked');
  }
  function init() {
    if (teacher || CFG.tabLock === false) return;
    document.addEventListener('visibilitychange', () => { if (document.hidden) lock('hidden'); });
    window.addEventListener('blur', () => {
      if (suppressUntilFocus) return;
      // iframe-ге/әдеттегі диалогқа фокус кеткенде емес, нақты терезе ауысқанда ғана
      setTimeout(() => { if (!document.hasFocus() && !suppressUntilFocus) lock('blur'); }, 150);
    });
    // Файл таңдау терезесі (қолжазба суреті) фокусты алады — құлыптамаймыз
    document.addEventListener('click', (e) => {
      const el = e.target && e.target.closest && e.target.closest('input[type=file], label');
      if (el && (el.matches('input[type=file]') || el.querySelector('input[type=file]'))) {
        suppressUntilFocus = true;
        const off = () => { setTimeout(() => { suppressUntilFocus = false; }, 800); window.removeEventListener('focus', off); };
        window.addEventListener('focus', off);
        setTimeout(() => { suppressUntilFocus = false; }, 120000);
      }
    }, true);
  }

  // ── 2. «Есте сақта» блогы: сабақ басталғаннан кейін 180 секунд (3 минут) ──
  /* Таймер СТЕНА УАҚЫТЫНА байланған: дедлайн = сабақтың бірінші басталған уақыты + 180 с (сервер уақыты, sync.js).
     Бет жаңартылса, браузер жабылса, басқа тақырыпқа/құрылғыға/қойындыға өтсе де уақыт тоқтамайды және сброс болмайды.
     Бір сабақтағы барлық «Есте сақта» блоктары (және «Қосымша») бір таймерді бөліседі.
     Мұғалім теорияны қайта ашса, сервердегі дедлайн жаңарады — келесі тексеруде блок қайта ашылады. */
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const runs = {};   // lesson id → { iv, items: [{ details, badge, done }] }
  function refTimer(details, key) {
    const secs = CFG.refSeconds != null ? +CFG.refSeconds : 180;
    if (teacher || !(secs > 0) || !PL.sync) return;
    const summary = details.querySelector('summary'); if (!summary) return;
    const badge = document.createElement('span'); badge.className = 'ref-timer';
    summary.append(badge); details.classList.add('timed');
    const item = { details, badge, done: false, born: Date.now() };
    const close = (it) => { it.done = true; it.details.open = false; it.details.classList.add('ref-done'); it.badge.textContent = t('refTimeUp'); };
    const open = (it) => { it.done = false; it.details.classList.remove('ref-done'); it.details.open = true; };
    summary.addEventListener('click', (e) => { if (item.done) e.preventDefault(); });
    const run = runs[key] || (runs[key] = { iv: null, items: [] });
    run.items.push(item);
    const tick = () => {
      run.items = run.items.filter(it => it.details.isConnected || Date.now() - it.born < 3000);   // әлі DOM-ға қосылмаған блок (бет салынып жатыр) бірден өшпейді
      if (!run.items.length) { clearInterval(run.iv); delete runs[key]; return; }
      const left = PL.sync.theoryLeft(key);
      if (left == null) return;                                     // сабақ әлі басталмаған
      run.items.forEach(it => {
        if (left <= 0) { if (!it.done) close(it); }
        else { if (it.done) open(it); it.badge.textContent = t('refTimeLeft', { t: mmss(left) }); }
      });
    };
    const first = PL.sync.theoryLeft(key);
    if (first != null && first > 0) details.open = true;            // ашылатыны: тек уақыт өтіп кетпеген жағдайда
    tick(); setTimeout(tick, 50);
    if (!run.iv) run.iv = setInterval(tick, 1000);
  }

  // ── 3. Сабақты бастау ──
  const legacyKey = (id) => 'pl8-refstart-' + id;
  function lessonStarted(id) {
    if (teacher || CFG.startGate === false) return true;
    if (PL.sync && !PL.sync.session(id) && get(legacyKey(id)) === '1') {          // бұрынғы нұсқадағы жергілікті белгіні көшіру
      const left = parseFloat(get('pl8-refleft-' + id)); const total = CFG.refSeconds != null ? +CFG.refSeconds : 180;
      PL.sync.importLegacy(id, Date.now() - (left >= 0 ? Math.max(0, total - Math.min(left, total)) : 0) * 1000);
    }
    return !!(PL.sync && PL.sync.session(id));
  }
  function startLesson(id) { if (PL.sync) PL.sync.startLesson(id); }

  init();
  return { init, refTimer, unlock, leaves, teacher, lessonStarted, startLesson };
})();
