/* Word-тан алынған мазмұн блоктарын HTML-ге көрсету (мәтін, кесте, сурет, KaTeX формулалар) */
window.PL = window.PL || {};
PL.render = (function () {
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(c => c != null && e.append(c));
    return e;
  }

  /* «F_теңәсер» → F<sub>теңәсер</sub>: мәтін түрінде сақталатын белгілерде (жауап нұсқалары, бақылау нүктелерінің атаулары)
     астыңғы индекс кириллицамен жазылады. subNodes — DOM түйіндері, subHTML — экрандалған мәтінге қолдануға арналған. */
  const SUB_RE = /([A-Za-z])_([А-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё]+)/g;
  function subNodes(s) {
    s = String(s == null ? '' : s);
    const out = []; let pos = 0, m;
    SUB_RE.lastIndex = 0;
    while ((m = SUB_RE.exec(s))) {
      out.push(document.createTextNode(s.slice(pos, m.index) + m[1]), el('sub', { text: m[2] }));
      pos = m.index + m[0].length;
    }
    out.push(document.createTextNode(s.slice(pos)));
    return out;
  }
  const subHTML = (h) => String(h == null ? '' : h).replace(SUB_RE, '$1<sub>$2</sub>');

  function stripTags(h) {
    const d = document.createElement('div');
    d.innerHTML = h;
    d.querySelectorAll('.tex').forEach(t => t.replaceWith(' ' + (t.dataset.tex || '') + ' '));
    d.querySelectorAll('.fr').forEach(f => { const n = f.querySelector('.fn'), m = f.querySelector('.fd'); f.replaceWith(' ' + (n ? n.textContent : '') + ' / ' + (m ? m.textContent : '') + ' '); });   // бөлшек → «a / b» (AI/мәтіндік пайдалану үшін)
    return d.textContent.replace(/\s+/g, ' ').trim();
  }

  /* Шешу жолындағы бөлім атауларын (Берілгені, Шешуі, Жауабы…) белгілеу */
  // Бөлім белгілері қазақша, орысша және ағылшынша (аударылған мәтін де осылай безендіріледі)
  const TAGS = [
    [/^(<b>)?(Берілгені:|Дано:|Given:)/, ''], [/^(<b>)?(ХБЖ-да:|В СИ:|In SI:)/, ''], [/^(<b>)?(Табу керек:|Найти:|Find:)/, ''],
    [/^(<b>)?(Формуланы түрлендіру:|Преобразование формулы:|Rearranging the formula:)/, 't-formula'], [/^(<b>)?(Формула:|Formula:)/, 't-formula'],
    [/^(<b>)?(Есептеу:|Вычисление:|Calculation:)/, 't-calc'], [/^(<b>)?(Шешуі \(үлгі жауап\):|Шешуі:|Решение \(образец ответа\):|Решение:|Solution \(sample answer\):|Solution:)/, ''],
    [/^(<b>)?(Салыстыру:|Сравнение:|Comparison:)/, 't-concl'], [/^(<b>)?(Қорытынды:|Вывод:|Conclusion:)/, 't-concl'], [/^(<b>)?((?:Тексеру|Проверка|Check)[^:]*:)/, 't-calc'],
    [/^(<b>)?(Жауабы:|Ответ:|Answer:)/, 't-ans'], [/^(<b>)?(Ескерту:|Примечание:|Note:)/, 't-concl']
  ];
  // Формулалардағы «/» — экранда бөлшек (PL.frac); деректер өзгермейді
  const frac = (h) => (window.PL && PL.frac ? PL.frac.convert(h) : h);
  function decorateSolution(h) {
    for (const [re, cls] of TAGS) {
      const m = h.match(re);
      if (m) {
        const rest = h.slice(m[0].length).replace(/^<\/b>/, '');
        return '<span class="sol-tag ' + cls + '">' + m[2].replace(/:$/, '') + '</span>' + frac(rest);
      }
    }
    return frac(h);
  }

  function paragraph(b, opts) {
    let h = b.h;
    const txt = stripTags(h);
    if (opts && opts.solution) h = decorateSolution(h);
    let cls;
    if (/^(Есте сақта|Запомните|Remember)/.test(txt)) cls = 'remember';
    else if (/^(Көмек:|Подсказка:|Hint:)/.test(txt)) cls = 'helper';
    else if (/^(\d-қадам\.|Шаг \d\.|Step \d\.)/.test(txt)) cls = 'step-head';
    const isArt = /\n/.test(b.h) && /[↑↓↖↗↙↘←→]/.test(b.h);
    if (!isArt) h = frac(h);   // «a / b» → бөлшек (ASCII-суреттен басқа)
    // бос орындар ______ көрнекі болсын
    h = h.replace(/_{2,}/g, m => '<span class="blank" aria-label="' + PL.t('ebqBlank') + '">' + m + '</span>');
    // Көп жолды кескін (күш сызықтарының «ASCII» суреті): жол үзілістері мен бос орындар сақталады
    if (/\n/.test(b.h) && /[↑↓↖↗↙↘←→]/.test(b.h)) cls = ((cls || '') + ' pre-art').trim();
    return el('p', { class: cls, html: h });
  }

  function figure(b) {
    const img = el('img', {
      src: b.src, class: 'task-img', loading: 'lazy', alt: PL.t('imgAlt'),
      style: b.w ? 'width:' + Math.min(b.w, 760) + 'px' : null
    });
    img.addEventListener('click', () => PL.app && PL.app.zoomImage(b.src));
    // орыс/ағылшын режимінде суреттегі қазақша жазулар аударылады (img-tr.js)
    const shown = (PL.getLang() !== 'kk' && PL.imgTr && PL.imgTr.wrap(img, b.src, PL.getLang())) || img;
    return el('figure', { class: 'fig' }, [shown, el('div', { class: 'img-off', text: PL.t('imgHidden') })]);
  }

  function table(b, opts) {
    const rows = b.rows;
    // vMerge → rowspan есептеу
    const grid = rows.map(r => r.map(c => ({ c, rs: 1, skip: false })));
    for (let ri = 0; ri < grid.length; ri++) {
      let col = 0;
      grid[ri].forEach(cell => {
        cell.col = col; col += cell.c.cs || 1;
      });
    }
    for (let ri = 0; ri < grid.length; ri++) {
      grid[ri].forEach(cell => {
        if (cell.c.vm === 'cont') {
          // жоғарыдағы сол бағандағы ұяшықты табу
          for (let up = ri - 1; up >= 0; up--) {
            const above = grid[up].find(x => x.col === cell.col);
            if (above && !above.skip) { above.rs++; break; }
          }
          cell.skip = true;
        }
      });
    }
    const t = el('table');
    grid.forEach(r => {
      const tr = el('tr');
      r.forEach(cell => {
        if (cell.skip) return;
        const td = el('td', { colspan: cell.c.cs > 1 ? cell.c.cs : null, rowspan: cell.rs > 1 ? cell.rs : null });
        cell.c.b.forEach(x => td.append(block(x, opts)));
        tr.append(td);
      });
      t.append(tr);
    });
    return el('div', { class: 'table-wrap' }, [t]);
  }

  function box(b, opts) {
    const first = b.b[0] && b.b[0].t === 'p' ? stripTags(b.b[0].h) : '';
    let cls = 'box';
    if (/^(Көмекші|Дайын сөздер|Карта-подсказка|Формулы-подсказки|Готовые слова|Help card|Help formulas|Given words)/.test(first)) cls += ' box-help';
    else if (/^(Контекст|Context)/.test(first)) cls += ' box-context';
    const d = el('div', { class: cls });
    b.b.forEach(x => d.append(block(x, opts)));
    return d;
  }

  function block(b, opts) {
    switch (b.t) {
      case 'p': return paragraph(b, opts);
      case 'img': return figure(b);
      case 'tbl': return table(b, opts);
      case 'box': return box(b, opts);
      default: return document.createTextNode('');
    }
  }

  function blocks(list, opts) {
    const wrap = el('div', { class: 'content' });
    (list || []).forEach(b => wrap.append(block(b, opts)));
    tex(wrap);
    return wrap;
  }

  /* Формулалардағы қазақша жазулар (астыңғы индекстер, өлшем бірліктері, тармақ әріптері) мен ондық үтір — таңдалған тілде.
     Формуланың өзі (сандар, амалдар) өзгермейді; тек \text{…} ішіндегі сөздер мен «{,}» ауыстырылады. */
  const TEX_WORD = {
    ru: { 'ауыр': 'тяж', 'серп': 'упр', 'Ж': 'З', 'Ай': 'Л', 'мыс': 'медь' },
    en: { 'ауыр': 'g', 'серп': 'el', 'Юп': 'J', 'Пл': 'Pl', 'Ж': 'E', 'Ай': 'M', 'б': 'p', 'бензин': 'petrol', 'мыс': 'copper', 'Н': 'N', 'кг': 'kg', 'мм': 'mm', 'см': 'cm', 'м': 'm' }
  };
  const TEX_ENUM = { ru: { 'ә': 'б' }, en: { 'а': 'a', 'ә': 'b', 'б': 'c' } };
  function texTr(src) {
    const lang = PL.getLang();
    if (lang === 'kk') return src;
    const W = TEX_WORD[lang] || {}, E = TEX_ENUM[lang] || {};
    let x = src.replace(/\\text\{([^{}]*)\}(\))?/g, (m, w, paren) => {
      const to = paren ? E[w] : W[w];
      return to != null ? '\\text{' + to + '}' + (paren || '') : m;
    });
    if (lang === 'en') x = x.replace(/(\d)\{,\}(\d)/g, '$1.$2');
    return x;
  }

  /* KaTeX арқылы формулаларды көрсету */
  function tex(root) {
    if (!window.katex) return;
    root.querySelectorAll('.tex').forEach(s => {
      if (s.dataset.done) return;
      try {
        katex.render(texTr(s.dataset.tex), s, { throwOnError: false, strict: 'ignore', displayMode: s.classList.contains('tex-d') });
        s.dataset.done = '1';
      } catch (e) { s.textContent = s.dataset.tex; }
    });
  }

  function latexToHTML(latex, display) {
    if (!window.katex) return document.createTextNode(latex);
    const s = document.createElement('span');
    try { katex.render(latex, s, { throwOnError: false, strict: 'ignore', displayMode: !!display }); }
    catch (e) { s.textContent = latex; }
    return s;
  }

  /* AI мен PDF үшін блоктарды жай мәтінге айналдыру */
  function plain(list) {
    const out = [];
    (list || []).forEach(b => {
      if (b.t === 'p') out.push(stripTags(b.h));
      else if (b.t === 'img') out.push('[сурет]');
      else if (b.t === 'box') out.push(plain(b.b));
      else if (b.t === 'tbl') out.push(b.rows.map(r => '| ' + r.map(c => plain(c.b).replace(/\n/g, ' ')).join(' | ') + ' |').join('\n'));
    });
    return out.join('\n');
  }

  return { el, blocks, tex, plain, stripTags, latexToHTML, decorateSolution, subNodes, subHTML, frac };
})();
