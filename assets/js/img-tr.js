/*
 * Тапсырма суреттеріндегі жазуларды (қазақша) орыс/ағылшын тіліне аудару.
 * Сурет файлы өзгермейді: үстіне SVG қабат салынады — қазақша жазудың орны фон түсімен жабылады да, аударылған мәтін жазылады.
 * Ешқандай пиксел оқылмайды (file:// режимінде де жұмыс істейді); жазулардың орны мен түстері алдын ала есептелген
 * (assets/js/img-tr-data.js; 8-сыныпта бос — суреттегі жазулар аударылмаған).
 * Көрсеткіш: PL.imgTr.wrap(img, src, lang) → <div class="imgtr"> (img + svg) немесе null (бұл тілге аударма жоқ).
 */
window.PL = window.PL || {};
PL.imgTr = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const FONT = {
    sans: "'DejaVu Sans', Verdana, 'Segoe UI', Arial, sans-serif",
    serif: "'Times New Roman', Times, 'Liberation Serif', Georgia, serif"
  };
  let gid = 0;
  const se = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const entry = (src) => (window.PHYS_IMG_TR || {})[src];
  function opsFor(src, lang) {
    const e = entry(src); if (!e) return null;
    const o = e.o.filter(x => x[lang] != null);
    return o.length ? { e, o } : null;
  }
  const has = (src, lang) => !!opsFor(src, lang);

  /* «F_{1} = 5 N» → [{t:'F'},{t:'1',sub:1},{t:' = 5 N'}]; массив — түрлі түсті бөліктер; '\n' — жол үзу */
  function lines(v) {
    const parts = Array.isArray(v) ? v : [v];
    const out = [[]];
    parts.forEach(p => {
      const seg = typeof p === 'string' ? { t: p } : p;
      String(seg.t).split('\n').forEach((chunk, li) => {
        if (li > 0) out.push([]);
        chunk.split(/(_\{[^}]*\})/).forEach(x => {
          if (!x) return;
          const m = x.match(/^_\{([^}]*)\}$/);
          out[out.length - 1].push(m ? Object.assign({}, seg, { t: m[1], sub: 1 }) : Object.assign({}, seg, { t: x }));
        });
      });
    });
    return out;
  }

  function build(src, lang) {
    const r = opsFor(src, lang); if (!r) return null;
    const svg = se('svg', { viewBox: '0 0 ' + r.e.w + ' ' + r.e.h, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    const defs = se('defs', {}); svg.append(defs);
    const fits = [];
    r.o.forEach(op => {
      let fill = op.f;
      if (Array.isArray(fill)) {
        const id = 'imgtr' + (++gid);
        const g = se('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
        g.append(se('stop', { offset: '0', 'stop-color': fill[0] }), se('stop', { offset: '1', 'stop-color': fill[1] }));
        defs.append(g); fill = 'url(#' + id + ')';
      }
      svg.append(se('rect', { x: op.x, y: op.y, width: op.w, height: op.h, fill }));
      const L = lines(op[lang]), s = op.s || 20, lh = s * 1.2;
      const anchor = op.a === 'l' ? 'start' : op.a === 'r' ? 'end' : 'middle';
      const tx = op.a === 'l' ? op.x : op.a === 'r' ? op.x + op.w : op.x + op.w / 2;
      const cy = op.y + op.h / 2;
      const t = se('text', {
        'font-family': FONT[op.k] || FONT.sans, 'font-size': s, 'text-anchor': anchor, fill: op.c,
        'font-weight': op.b ? 700 : 400, 'font-style': op.i ? 'italic' : 'normal', style: 'white-space:pre'
      });
      L.forEach((ln, li) => {
        const row = se('tspan', li === 0 ? { x: tx, y: cy, dy: -(L.length - 1) * lh / 2 + s * 0.35 } : { x: tx, dy: lh });
        ln.forEach(sg => {
          const sp = se('tspan', {});
          if (sg.sub) { sp.setAttribute('font-size', '68%'); sp.setAttribute('baseline-shift', '-22%'); }
          if (sg.c) sp.setAttribute('fill', sg.c);
          if (sg.b) sp.setAttribute('font-weight', 700);
          sp.textContent = sg.t;
          row.append(sp);
        });
        t.append(row);
      });
      if (op.rot) t.setAttribute('transform', 'rotate(' + op.rot + ' ' + (op.x + op.w / 2) + ' ' + cy + ')');
      svg.append(t);
      fits.push({ t, s, max: op.fw || Math.max(op.w * 1.5, 30), rows: t.querySelectorAll('tspan[x]') });
    });
    return { svg, fits };
  }

  /* Мәтін көрсетілген енінен ұзын болса, қаріпті кішірейту (SVG DOM-ға қосылғаннан кейін ғана өлшенеді) */
  function fit(fits, tries) {
    const first = fits[0];
    if (!first) return;
    let ok = true;
    fits.forEach(f => {
      if (!f.t.isConnected) { ok = false; return; }
      let w = 0; try { w = f.t.getBBox().width; } catch (e) { ok = false; return; }
      if (!w) { ok = false; return; }
      if (w > f.max) f.t.setAttribute('font-size', Math.max(8, f.s * f.max / w));
    });
    if (!ok && tries > 0) requestAnimationFrame(() => fit(fits, tries - 1));
  }

  function wrap(img, src, lang) {
    const b = build(src, lang); if (!b) return null;
    const box = document.createElement('div'); box.className = 'imgtr';
    box.append(img, b.svg);
    requestAnimationFrame(() => fit(b.fits, 40));
    return box;
  }

  return { wrap, has };
})();
