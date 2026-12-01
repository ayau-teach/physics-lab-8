/*
 * Оқушының сақталған жұмысын оқуға ыңғайлы түрде көрсету (мұғалімнің тексеру беті мен оқушының «Тексерілген жұмыс» беті ортақ қолданады).
 * Тек ШЫНЫМЕН сақталған әрекеттер көрсетіледі (шешім қадамдары, енгізілген мәндер, ЕБҚ бос орындары, сәйкестендіру, график, тақтадағы сызба).
 * Ештеңе жоқ болса — «Жауап берілмеген». Формулалар KaTeX арқылы, «a / b» мәтіндері бөлшек түрінде (PL.render.frac).
 */
window.PL = window.PL || {};
PL.workView = (function () {
  const { el } = PL.render;
  const t = (k, v) => PL.t(k, v);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rich = (s) => PL.render.frac ? PL.render.frac(esc(s)) : esc(s);
  const has = (v) => String(v == null ? '' : v).trim() !== '';
  const fmtN = (n) => (n == null || n === '') ? '' : String(Math.round(+n * 100) / 100).replace('.', ',');
  /* Суреттердің салыстырмалы жолы (assets/img/…) теоремалық /teacher/ бетінде бұзылмауы үшін префикс қосылады */
  function fixImgs(node, prefix) {
    prefix = prefix == null ? '' : prefix;
    if (prefix) node.querySelectorAll('img').forEach(i => { const s = i.getAttribute('src'); if (s && !/^(https?:|data:|\.\.\/|\/)/.test(s)) i.setAttribute('src', prefix + s); });
    return node;
  }
  function mathLine(v) { const sp = el('div', { class: 'tp-line m' }); try { katex.render(String(v), sp, { throwOnError: false, strict: 'ignore' }); } catch (e) { sp.innerHTML = rich(v); } return sp; }
  function boardImage(b) {
    try {
      if (!PL.Board || !b || !b.items || !b.items.length) return null;
      const host = document.createElement('div'), bd = new PL.Board(host, JSON.parse(JSON.stringify(b)), () => {}, { readonly: true });
      const url = bd.toDataURL({ crop: true }); if (!url) return null;
      return el('img', { class: 'rv-board', src: url, alt: t('wvBoardAlt') });
    } catch (e) { return null; }
  }
  function render(taskId, rec, taskObj) {
    const box = el('div', { class: 'tp-work rv-work' });
    if (!rec) { box.append(el('div', { class: 'rv-noans', text: t('wvNoAnswer') })); return box; }
    const p = rec.payload || rec, sect = (label, node) => box.append(el('div', { class: 'rv-sec' }, [el('div', { class: 'sec-label', text: label }), node]));
    const lines = (p.lines || []).filter(l => has(l.v));
    if (lines.length) sect(t('wvSteps'), el('div', {}, lines.map(l => l.t === 'm' ? mathLine(l.v) : el('div', { class: 'tp-line', html: rich(l.v) }))));
    const ans = p.answers && Object.keys(p.answers).filter(k => has(p.answers[k]));
    if (ans && ans.length) sect(t('wvEntered'), el('div', { class: 'tp-fill' }, ans.map(k => el('span', { class: 'tp-fill-i', html: (+k + 1) + ') ' + rich(p.answers[k]) }))));
    if (p.fill && taskObj && PL.ebq && PL.ebq.hasContent(p.fill)) {
      let txt = ''; try { txt = PL.ebq.text(taskObj, p.fill); } catch (e) { txt = ''; }
      if (!txt) txt = Object.keys(p.fill).filter(k => has(p.fill[k])).map(k => (+k + 1) + ') ' + p.fill[k]).join('\n');
      sect(t('wvFilled'), el('div', { class: 'tp-fill rv-lines' }, txt.split('\n').map(x => el('div', { html: rich(x) }))));
    }
    if (PL.match && PL.match.hasContent(p)) sect(t('wvMatch'), el('div', {}, PL.match.lines(taskId, p).map(l => el('div', { class: 'tp-line', html: rich(l.v) }))));
    if (p.graph && p.graph.points && p.graph.points.length) {
      const tb = el('table', { class: 'grade-table rv-pts' }, [el('tr', {}, [el('th', { text: '№' }), el('th', { text: 'x' }), el('th', { text: 'y' })]),
        ...p.graph.points.map((q, i) => el('tr', {}, [el('td', { text: String(i + 1) }), el('td', { text: fmtN(Array.isArray(q) ? q[0] : q.x) }), el('td', { text: fmtN(Array.isArray(q) ? q[1] : q.y) })]))]);
      sect(t('wvGraph'), tb);
    }
    if (p.board && p.board.items && p.board.items.length) { const bi = boardImage(p.board); sect(t('wvBoard'), bi || el('div', { class: 'kbd-hint', text: t('wvBoardItems', { n: p.board.items.length }) })); }
    if (!box.querySelector('.rv-sec')) box.append(el('div', { class: 'rv-noans', text: t('wvNoAnswer') }));
    return box;
  }
  return { render, fixImgs, mathLine, boardImage, rich, esc };
})();
