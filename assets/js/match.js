/*
 * Интерактивті сәйкестендіру / топтау (Wordwall үлгісіндегі): карточканы сүйреп апарып, орнына қоясыз.
 *  • mode «match» — карточкалар (атаулар) мәтіні бар жолдағы бос шаршыға қойылады (мыс., тұжырым ↔ атауы);
 *  • mode «sort»  — карточкалар (жағдайлар, заттар) екі топтың біріне қойылады (пайдалы/зиянды, өткізгіш/диэлектрик).
 * Тексеру БІРДЕН: дұрыс қойылса — карточка орнында қалады (жасыл), қате болса — қызыл жыпылықтап, орнына қайтады.
 * Қолданылуы: сүйреу (тышқан/саусақ), немесе карточканы басып таңдап, содан кейін орынды басу (пернетақтамен — Enter).
 * Нәтиже (оқушы дұрыс қойғандары) жазбаға rec.match = {placed, errors} ретінде сақталады және «Жауапты тексеру» кезінде
 * шешу мәтініне автоматты қосылатын жолға айналады (PL.match.lines): сондықтан дескриптор бойынша бағалау өзгермейді.
 * Деректер — assets/js/match-data.js (PHYS_MATCH), мәтіндер Word-тан алынған.
 */
window.PL = window.PL || {};
PL.match = (function () {
  const CFG = () => window.PHYS_MATCH || {};
  const el = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v; else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); });
    (kids || []).forEach(c => n.append(c));
    return n;
  };
  const T = (k, p) => (PL.t ? PL.t(k, p) : k);

  function has(taskId) { return !!CFG()[taskId]; }

  /* Сақталған жағдайдан шешу мәтінінің жолы: сәйкестендіру/топтау нәтижесі */
  function lines(taskId, rec) {
    const cfg = CFG()[taskId], m = rec && rec.match;
    if (!cfg || !m || !m.placed) return [];
    const placed = m.placed; // {chipK: targetK}
    const chipOf = (k) => cfg.chips.find(c => c.k === k);
    let out = '';
    if (cfg.mode === 'match') {
      const parts = cfg.targets.map(t => { const ck = Object.keys(placed).find(c => placed[c] === t.k); return ck ? t.k + ' – ' + chipOf(ck).k : null; }).filter(Boolean);
      if (parts.length) out = cfg.prefix + parts.join('; ') + '.';
    } else {
      const parts = cfg.targets.map(t => {
        let cs = cfg.chips.filter(c => placed[c.k] === t.k).map(c => c.out || c.text);
        if (cfg.numeric) cs = cs.map(Number).sort((a, b) => a - b).map(String);
        return cs.length ? t.out + ': ' + cs.join(', ') : null;
      }).filter(Boolean);
      if (parts.length) out = parts.join('; ') + '.';
    }
    return out ? [{ t: 't', v: out }] : [];
  }
  const hasContent = (rec) => !!(rec && rec.match && rec.match.placed && Object.keys(rec.match.placed).length);

  function render(taskId, rec, onChange) {
    const cfg = CFG()[taskId];
    const root = el('section', { class: 'match', 'aria-label': T('matchTitle') });
    rec.match = rec.match || { placed: {}, errors: 0 };
    const st = rec.match;
    st.placed = st.placed || {}; st.errors = st.errors || 0;
    let selected = null;        // таңдалған карточка (басып-орналастыру тәсілі)
    const total = cfg.chips.length;

    const TT = (x) => (typeof x === 'string' && window.PL && PL.tr && PL.getLang && PL.getLang() !== 'kk' ? PL.tr.text(x) : x);
    const head = el('div', { class: 'match-head' }, [
      el('div', { class: 'match-title', text: cfg.title ? TT(cfg.title) : T('matchTitle') }),
      el('div', { class: 'match-hint', text: cfg.mode === 'match' ? T('matchHintMatch') : T('matchHintSort') })
    ]);
    const tray = el('div', { class: 'match-tray', 'aria-label': T('matchTray') });
    const board = el('div', { class: 'match-board match-' + cfg.mode });
    const status = el('div', { class: 'match-status', 'aria-live': 'polite' });
    const resetBtn = el('button', { class: 'btn btn-outline match-reset', type: 'button', text: T('matchReset') });
    root.append(head, tray, board, el('div', { class: 'match-foot' }, [status, resetBtn]));

    const chipEls = {}, dropEls = {};
    cfg.chips.forEach(c => {
      const b = el('button', { class: 'match-chip', type: 'button', 'data-chip': c.k, text: TT(c.text), 'aria-label': TT(c.text) });
      if (c.color != null) b.style.setProperty('--chip', 'var(--mc' + (c.color % 6) + ')');
      chipEls[c.k] = b;
    });
    cfg.targets.forEach((t, i) => {
      if (cfg.mode === 'match') {
        const box = el('button', { class: 'match-box', type: 'button', 'data-target': t.k, 'aria-label': T('matchBoxLabel', { n: t.k }) });
        const row = el('div', { class: 'match-row' }, [box, el('div', { class: 'match-text', text: TT(t.text) })]);
        board.append(row); dropEls[t.k] = box;
      } else {
        const zone = el('div', { class: 'match-zone', 'data-target': t.k, role: 'group', 'aria-label': TT(t.text) });
        const drop = el('div', { class: 'match-zone-body', 'data-target': t.k, tabindex: '0', role: 'button', 'aria-label': T('matchZoneLabel', { n: TT(t.text) }) });
        zone.append(el('div', { class: 'match-zone-title', text: TT(t.text) }), drop);
        board.append(zone); dropEls[t.k] = drop;
      }
    });

    function paint() {
      tray.innerHTML = '';
      const placedN = Object.keys(st.placed).length;
      cfg.targets.forEach(t => { if (cfg.mode === 'sort') dropEls[t.k].innerHTML = ''; else dropEls[t.k].innerHTML = ''; dropEls[t.k].classList.remove('ok'); });
      cfg.chips.forEach(c => {
        const tk = st.placed[c.k];
        const b = chipEls[c.k]; b.classList.remove('sel', 'placed', 'shake'); b.disabled = false;
        if (tk) { b.classList.add('placed'); b.disabled = true; dropEls[tk].append(b); dropEls[tk].classList.add('ok'); }
        else { tray.append(b); if (selected === c.k) b.classList.add('sel'); }
      });
      const done = placedN === total;
      root.classList.toggle('done', done);
      status.textContent = done
        ? (st.errors ? T('matchDoneErr', { n: st.errors }) : T('matchDone'))
        : T('matchProgress', { a: placedN, b: total }) + (st.errors ? ' · ' + T('matchErrors', { n: st.errors }) : '');
      if (!placedN && !st.errors) status.textContent = T('matchProgress', { a: 0, b: total });
    }

    function tryPlace(chipK, targetK) {
      if (st.placed[chipK]) return;
      const c = cfg.chips.find(x => x.k === chipK);
      const targetEl = dropEls[targetK];
      const right = cfg.answer[chipK] === targetK;
      const occupied = cfg.mode === 'match' && Object.values(st.placed).includes(targetK);
      if (occupied) return;
      if (right) {
        st.placed[chipK] = targetK; selected = null; paint();
        if (onChange) onChange();
      } else {
        st.errors++; selected = null; paint();
        targetEl.classList.add('bad'); const ce = chipEls[chipK]; ce.classList.add('shake');
        status.textContent = T('matchWrong');
        setTimeout(() => { targetEl.classList.remove('bad'); ce.classList.remove('shake'); paint(); }, 650);
        if (onChange) onChange();
      }
    }

    // басып таңдау
    root.addEventListener('click', (e) => {
      if (root._dragged) { root._dragged = false; return; }
      const chip = e.target.closest('.match-chip');
      if (chip && !chip.disabled) { selected = selected === chip.dataset.chip ? null : chip.dataset.chip; paint(); return; }
      const tg = e.target.closest('[data-target]');
      if (tg && selected) tryPlace(selected, tg.dataset.target);
    });
    root.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.match-zone-body') && selected) { e.preventDefault(); tryPlace(selected, e.target.dataset.target); }
    });

    // сүйреу (Pointer Events: тышқан, сенсорлы экран, қалам)
    let drag = null;
    root.addEventListener('pointerdown', (e) => {
      const chip = e.target.closest('.match-chip');
      if (!chip || chip.disabled || e.button > 0) return;
      drag = { k: chip.dataset.chip, el: chip, x0: e.clientX, y0: e.clientY, ghost: null, id: e.pointerId };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
        const r = drag.el.getBoundingClientRect();
        drag.ghost = drag.el.cloneNode(true); drag.ghost.classList.add('match-ghost'); drag.ghost.style.width = r.width + 'px';
        drag.dx = e.clientX - r.left; drag.dy = e.clientY - r.top;
        document.body.append(drag.ghost); drag.el.classList.add('lifting');
        root.classList.add('dragging');
      }
      e.preventDefault();
      drag.ghost.style.left = (e.clientX - drag.dx) + 'px'; drag.ghost.style.top = (e.clientY - drag.dy) + 'px';
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const tg = under && under.closest('[data-target]');
      Object.values(dropEls).forEach(d => d.classList.remove('hover'));
      if (tg && root.contains(tg) && dropEls[tg.dataset.target]) dropEls[tg.dataset.target].classList.add('hover');
    }, { passive: false });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (d.ghost) {
        root._dragged = true; setTimeout(() => { root._dragged = false; }, 50);
        const under = document.elementFromPoint(e.clientX, e.clientY);
        d.ghost.remove(); d.el.classList.remove('lifting'); root.classList.remove('dragging');
        Object.values(dropEls).forEach(x => x.classList.remove('hover'));
        const tg = under && under.closest('[data-target]');
        if (tg && root.contains(tg)) tryPlace(d.k, tg.dataset.target);
      }
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    // сенсорлы экранда сүйреген кезде бет айналмауы үшін
    root.addEventListener('touchmove', (e) => { if (drag && drag.ghost) e.preventDefault(); }, { passive: false });

    resetBtn.addEventListener('click', () => { st.placed = {}; st.errors = 0; selected = null; paint(); if (onChange) onChange(); });
    paint();
    return { node: root, reset: () => { st.placed = {}; st.errors = 0; paint(); } };
  }

  return { has, render, lines, hasContent };
})();
