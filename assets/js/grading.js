/*
 * КРИТЕРИАЛДЫ БАҒАЛАУ — әр тапсырма ӨЗ дескрипторлары бойынша бағаланады.
 * Дескрипторлардың мәтіні descriptors.js файлында (Word кестесімен бірдей реті мен балы сақталған).
 *
 * Әр дескриптор (Word кестесінің жолы, «Барлығы» жолынан басқа) үшін төмендегі PHYS_GRADING картасы
 * қай жауап өрістері (checks.js элементтері) және шешу жолындағы қандай дәлелдер сол дескрипторды
 * растайтынын көрсетеді. Балл дескриптор бойынша беріледі (дұрыс жауаптар санына қарап емес).
 *
 * Дескриптор өрістері:
 *   c   — жауап өрістерінің нөмірлері (checks.js). Бәрі дұрыс болса ғана дескриптор автоматты орындалады.
 *   u   — өлшем бірлігіне қойылатын талап:
 *           'conv' — ХБЖ-ға/басқа бірлікке КЕЛТІРУ керек: мәні басқа бірлікте берілсе — орындалмады;
 *           'unit' — өлшем бірлігін ЖАЗУ керек: бірлік жоқ болса — орындалмады (басқа дұрыс бірлік — қабылданады);
 *           'si'   — ХБЖ-ға келтіріп, бірлігін жазу керек: екеуі де тексеріледі.
 *         Көрсетілмесе — мәні дұрыс болса жеткілікті (бірлік туралы тек ескерту беріледі).
 *   w   — шешу жолынан (теңдеу редакторы жолдарынан) іздейтін дәлелдер: {f:'rho'} формула, {n:0.054} сан,
 *         {re:/…/} үлгі. Табылса — орындалды; табылмаса — АЙЫППҰЛ ЖОҚ, «Мұғалім тексеруі қажет».
 *   t   — автоматты тексеруге келмейтін бөлік (түсіндірме, сызба, мысал). Бар болса, дескриптор
 *         «Мұғалім тексеруі қажет» күйінде қалады (AI бапталса — оқушының рұқсатымен AI алдын ала бағалай алады).
 *   lst — тізім жауабында белгілі бір мәндердің болуы: {i:0, has:[8]}.
 *   rule— ерекше ереже (Word дескрипторында бөлек көрсетілген балдар).
 *
 * Тексерілген бөлік қате болса — дескриптор орындалмады (0 балл). Тексерілмеген бөлік үшін балл автоматты
 * түрде НЕ қосылмайды, НЕ алынбайды.
 */
window.PL = window.PL || {};

window.PHYS_GRADING = (function () {
  const T = (t) => ({ t });
  return {
    // ── 1-тақырып: термодинамика және жылу машиналары ──
    t1o1A: [{ w: [{ f: 'first' }] }, { c: [0, 1, 2, 3], u: 'conv' }],
    t1o1B: [{ w: [{ f: 'workP' }] }, { c: [0, 1], u: 'conv' }, { c: [2], u: 'unit' }],
    t1o1C: [{ c: [0], u: 'conv' }, { c: [1], u: 'conv' }, { c: [2], u: 'unit' }, { w: [{ f: 'first' }] }, { c: [3], u: 'unit' }],
    t1o1EBQ: [{ c: [0,1] }, { c: [2,3] }, { c: [4,5] }, { c: [6,7] }, { c: [8,9] }],
    t1o2A: [{ c: [0, 1] }, { c: [2] }],
    t1o2B: [{ c: [0], u: 'unit' }, { c: [1], u: 'unit' }, { t: 'жылудың толық жұмысқа айналмау себебін екінші заң бойынша түсіндіру' }],
    t1o2C: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { t: 'ПӘК-тің 100 %-ға тең болмау себебін тоңазытқышқа берілетін жылу арқылы негіздеу' }],
    t1o2EBQ: [{ c: [0,1] }, { c: [2,8] }, { c: [3,4] }, { c: [5,6] }, { c: [7,9] }],
    t1o3A: [{ c: [0] }, { c: [1] }],
    t1o3B: [{ c: [0], u: 'conv' }, { c: [1] }, { c: [2], u: 'unit' }],
    t1o3C: [{ c: [0], u: 'conv' }, { c: [1], u: 'unit' }, { c: [2] }, { c: [3], u: 'unit' }, { c: [4], u: 'unit' }],
    t1o3EBQ: [{ c: [0,5], u: 'conv' }, { c: [1,2] }, { c: [3,4] }, { c: [6,7] }, { c: [8,9] }],
    t1o4A: [{ c: [0] }, { c: [1] }],
    t1o4B: [{ c: [0] }, { t: 'қыздырғыштың және жұмыс денесінің қызметін сипаттау' }, { t: 'тоңазытқыштың қызметін сипаттау' }],
    t1o4C: [{ c: [0, 1, 2], u: 'conv' }, { c: [3], u: 'unit' }, { c: [4, 5], u: 'unit' }, { c: [6], u: 'unit' }, { c: [7] }],
    t1o4EBQ: [{ c: [0,1], u: 'conv' }, { c: [2,3] }, { c: [4,5] }, { c: [6,7] }, { c: [8,9] }],
    t1o5A: [{ w: [{ f: 'etaDef' }] }, { c: [0, 1, 2, 3], u: 'conv' }],
    t1o5B: [{ c: [0], u: 'conv' }, { c: [1], u: 'unit' }, { c: [2, 3] }],
    t1o5C: [{ c: [0], u: 'conv' }, { c: [1] }, { w: [{ f: 'carnot' }] }, { c: [2], u: 'unit' }, { c: [3], u: 'unit' }],
    t1o5EBQ: [{ c: [0,1], u: 'conv' }, { c: [2,3] }, { c: [4,5] }, { c: [6,7] }, { c: [8,9] }],
    t1o6A: [{ t: 'ПӘК-тің анықтамасын жазу' }, { c: [0] }],
    t1o6B: [{ w: [{ f: 'etaCarnot' }] }, { c: [0], u: 'conv' }, { c: [1, 2] }],
    t1o6C: [{ c: [0, 1] }, { w: [{ f: 'carnot' }] }, { c: [2], u: 'unit' }, { c: [3], u: 'unit' }, { c: [4, 5], u: 'unit' }],
    t1o6EBQ: [{ c: [0,1], u: 'conv' }, { c: [2,3] }, { c: [4,9] }, { c: [5,6] }, { c: [7,8] }],
    // ── 2-тақырып: электрлену, заряд, Кулон заңы ──
    t2o1A: [{ c: [0] }, { c: [1] }],
    t2o1B: [{ c: [0] }, { c: [1] }, { c: [2, 3] }],
    t2o1C: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }],
    t2o1EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }, { c: [5] }, { c: [6] }, { c: [7] }, { c: [8, 9] }, { c: [10, 11] }],
    t2o2A: [{ c: [0] }, { c: [1] }],
    t2o2B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t2o2C: [{ c: [0] }, { c: [1] }, { c: [2, 3] }, { c: [4] }, { c: [5] }],
    t2o2EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }, { c: [5] }, { c: [6] }, { c: [7] }, { c: [8] }, { c: [9] }],
    t2o3A: [{ c: [0] }, { c: [1] }],
    t2o3B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t2o3C: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }],
    t2o3EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }, { c: [5] }, { c: [6] }, { c: [7] }, { c: [8] }, { c: [9] }],
    t2o4A: [{ c: [0] }, { c: [1] }],
    t2o4B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t2o4C: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }],
    t2o4EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }, { c: [5] }, { c: [6] }, { c: [7] }, { c: [8] }, { c: [9] }],
    t2o5A: [{ c: [0] }, { c: [1] }],
    t2o5B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t2o5C: [{ c: [0] }, { c: [1] }, { c: [2, 3] }, { c: [4] }, { c: [5] }],
    t2o5EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }, { c: [5] }, { c: [6] }, { c: [7] }, { c: [8] }, { c: [9, 10] }],
    t2o6A: [{ c: [0] }, { c: [1] }],
    t2o6B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t2o6C: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4, 5, 6] }],
    t2o6EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }, { c: [3] }, { c: [4] }, { c: [5] }, { c: [6] }, { c: [7] }, { c: [8] }, { c: [9, 10] }],
    // ── 3-тақырып: электр өрісі, кернеулік ──
    t3o1A: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t3o1B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t3o1C: [{ c: [0] }, { c: [1] }, { c: [2], w: [{ f: 'fqE' }] }, { c: [3] }],
    t3o1EBQ: [{ c: [0, 1, 2] }, { c: [3] }, { c: [4] }, { c: [4], u: 'unit' }],
    t3o2A: [{ c: [0, 1] }, { c: [2] }],
    t3o2B: [{ c: [0], u: 'conv' }, { c: [1] }, { c: [2] }],
    t3o2C: [{ c: [0], w: [{ f: 'fqEi' }] }, { c: [1], w: [{ f: 'fqEi' }] }],
    t3o2EBQ: [{ c: [0] }, { c: [1, 2] }, { c: [3] }],
    t3o3A: [{ c: [0] }, { c: [1] }],
    t3o3B: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t3o3C: [{ c: [0] }, { c: [1] }, { c: [2] }],
    t3o3EBQ: [{ c: [0] }, { c: [1] }, { c: [2] }],
    // ── 4-тақырып: потенциал, кернеу, конденсатор ──
    t4o1A: [{ w: [{ f: 'workQU' }] }, { c: [0, 1], u: 'conv' }],
    t4o1B: [{ w: [{ f: 'UEd' }] }, { c: [0, 1], u: 'conv' }, { c: [2, 3], u: 'conv' }],
    t4o1C: [{ c: [0, 1], u: 'conv' }, { c: [2] }, { c: [3] }, { c: [4] }],
    t4o1EBQ: [{ c: [0] }, { c: [1, 2] }, { c: [3, 4] }, { c: [5] }, { c: [6] }],
    t4o2A: [{ c: [0], u: 'conv' }, { c: [1] }],
    t4o2B: [{ c: [0, 1], u: 'conv' }, { c: [2, 3], u: 'conv' }, { c: [4] }],
    t4o2C: [{ c: [0, 1], u: 'conv' }, { c: [2] }, { c: [3, 4] }, { c: [5] }],
    t4o2EBQ: [{ c: [0] }, { c: [1] }, { c: [2, 3] }, { c: [4] }, { c: [5] }],
    t4o3A: [{ w: [{ f: 'capPar' }] }, { c: [0], u: 'conv' }],
    t4o3B: [{ c: [0], u: 'conv' }, { c: [0] }, { c: [1] }],
    t4o3EBQ: [{ c: [0] }, { c: [1, 2, 3] }, { c: [4] }, { c: [5] }, { c: [6] }]
  };
})();

PL.grading = (function () {
  const t = (k, v) => PL.t(k, v);
  const SPEC = window.PHYS_GRADING || {};
  const cellText = (c) => PL.render.plain(c.b);

  /* Word дескриптор кестесінен жолдар: [{ri, crit, text, max}] («Барлығы» және тақырып жолдарынсыз) */
  /* view — аударылған көшірме болса (орысша/ағылшынша), әр жолға textT/critT (аударылған мәтін) қосылады; құрылым бірдей */
  function descriptorRows(task, view) {
    if (!task.descriptors || !task.descriptors.rows || task.descriptors.rows.length < 2) return [];
    const rows = task.descriptors.rows;
    const vrows = view && view.descriptors && view.descriptors.rows && view.descriptors.rows.length === rows.length ? view.descriptors.rows : null;
    const vcell = (ri, cell, rw) => { if (!vrows || !cell) return ''; const vr = vrows[ri]; const ci = rw.indexOf(cell); return vr && vr.length === rw.length && vr[ci] ? cellText(vr[ci]) : ''; };
    const colsOf = (rw) => { const out = []; let p = 0; rw.forEach(c => { out.push(p); p += c.cs || 1; }); return out; };
    const hdr = rows[0], hpos = colsOf(hdr);
    const htext = hdr.map(cellText);
    let dCol = htext.findIndex(h => /дескриптор/i.test(h)); if (dCol < 0) dCol = Math.min(1, hdr.length - 1);
    let pCol = htext.findIndex(h => /^Балл/i.test(h)); if (pCol < 0) pCol = hdr.length - 1;
    let cCol = htext.findIndex((h, i) => i !== dCol && i !== pCol && /деңгей|критерий|дағды|блум/i.test(h));
    const at = (rw, pos) => { const ps = colsOf(rw); const i = ps.indexOf(pos); return i >= 0 ? rw[i] : null; };
    const out = [];
    let lastCrit = '', lastCritT = '';
    rows.forEach((rw, ri) => {
      if (ri === 0) return;
      if (rw.some(c => /^Барлығы/i.test(cellText(c)))) return;
      const dc = at(rw, hpos[dCol]) || rw[Math.min(dCol, rw.length - 1)];
      const pc = at(rw, hpos[pCol]) || rw[rw.length - 1];
      const max = pc ? parseFloat(cellText(pc).replace(',', '.')) : NaN;
      if (!dc || isNaN(max)) return;
      const cc = cCol >= 0 ? at(rw, hpos[cCol]) : null;
      const crit = cc && cellText(cc) ? cellText(cc) : lastCrit;
      lastCrit = crit;
      const critT = cc && cellText(cc) ? vcell(ri, cc, rw) : lastCritT; lastCritT = critT;
      out.push({ ri, crit, text: cellText(dc), max, textT: vcell(ri, dc, rw), critT });
    });
    return out;
  }

  // ── Шешу жолын (теңдеу редакторы жолдары) қалыпқа келтіру ──
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
  const SUBS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  function normWork(lines) {
    return (lines || []).map(l => String(l.v || '')).join(' ; ')
      .replace(/\\text\{([^}]*)\}|\\mathrm\{([^}]*)\}|\\operatorname\{([^}]*)\}/g, (m, a, b, c) => a || b || c || '')
      .replace(/\{,\}/g, ',')
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
      .replace(/\\rho|ρ/g, 'ρ').replace(/\\Delta|Δ|\\delta/g, 'δ')
      .replace(/\\cdot|\\times|·|×|⋅|∙/g, '*').replace(/\\left|\\right|\\[,;! ]|~/g, '')
      .replace(/−|–|—/g, '-').replace(/[₀-₉]/g, ch => SUBS[ch])
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^' + m.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, ch => SUP[ch]))
      .replace(/[{}()\s]/g, '').replace(/:/g, '/')
      .toLowerCase();
  }
  const FORMULA = {
    // термодинамика: Q = ΔU + A
    first: { re: /q=δu\+a|q=a\+δu|δu=q-a|a=q-δu/, d: 'Q = ΔU + A' },
    // тұрақты қысымдағы газдың жұмысы: A = p·ΔV
    workP: { re: /a[a-zа-я0-9]*=p\*(δ|\|δ)?v|a[a-zа-я0-9]*=p\*\(?v2-v1\)?|a=pδv/, d: 'A = p·ΔV' },
    // ПӘК-тің анықтамасы: η = A/Q₁
    etaDef: { re: /η[a-zа-я0-9]*=a[a-zа-я0-9]*\/q1|η[a-zа-я0-9]*=1-q2\/q1|η[a-zа-я0-9]*=\(q1-q2\)\/q1|η[a-zа-я0-9]*=q1-q2\/q1/, d: 'η = A / Q₁' },
    // идеал жылу машинасы: η = (T₁ − T₂)/T₁
    carnot: { re: /η[a-zа-я0-9]*=t1-t2\/t1|η[a-zа-я0-9]*=1-t2\/t1|t1=t2\/1-η|t1\*1-η[a-zа-я0-9]*=t2|t2\/t1=1-η/, d: 'η = (T₁ − T₂)/T₁' },
    etaCarnot: { re: /η[a-zа-я0-9]*=t1-t2\/t1|η[a-zа-я0-9]*=1-t2\/t1/, d: 'η = (T₁ − T₂)/T₁' },
    // электр заряды және Кулон заңы
    chargeLaw2: { re: /q1\+q2=q1[′'’]?\+q2[′'’]?|q1\+q2=const|q1\+q2=q1\+q2|∑q=const/, d: 'q₁ + q₂ = q₁′ + q₂′' },
    chargeLaw3: { re: /q1\+q2\+q3=q1[′'’]?\+q2[′'’]?\+q3[′'’]?|q1\+q2\+q3=const|∑q=const/, d: 'q₁ + q₂ + q₃ = q₁′ + q₂′ + q₃′' },
    coulomb: { re: /f=k\*?\|?q1\|?\*?\|?q2\|?\/r\^?2|f=k\*?\|?q\|?\*?\|?q\|?\/r\^?2/, d: 'F = k·|q₁|·|q₂| / r²' },
    coulombBalance: { re: /f1=f2|k\*?q1\*?q\/r1\^?2=k\*?q2\*?q|q1\/r1\^?2=q2\/r-r1\^?2|q1\*?q\/r1\^?2=q2\*?q/, d: 'F₁ = F₂' },
    r1expr: { re: /r1=r\*?√?q1\/√?q1\+√?q2|√q1\*?r-r1=√q2\*?r1|r1=r\/1\+√?q2\/√?q1/, d: 'r₁ = r·√q₁ / (√q₁ + √q₂)' },
    // электр өрісі және потенциал
    fqEi: { re: /f[a-zа-я0-9]*=\|?q[a-zа-я0-9]*\|?\*?e/, d: 'F = |q|·E' },
    fqE: { re: /f[a-zа-я0-9]*=\|?q\|?\*?e|f[a-zа-я0-9]*=e\*?\|?q\|?/, d: 'F = |q|·E' },
    balanceQE: { re: /\|?q\|?\*?e=m\*?g|m\*?g=\|?q\|?\*?e|f[a-zа-я]*=f[a-zа-я]*|f[a-zа-я]*=m\*?g/, d: '|q|E = mg' },
    workQU: { re: /a[a-zа-я0-9]*=\|?q\|?\*?u|a[a-zа-я0-9]*=u\*?\|?q\|?/, d: 'A = q·U' },
    UEd: { re: /e[a-zа-я0-9]*=u\/d|u=e\*?d|e[a-zа-я0-9]*=δ?φ\/d/, d: 'E = U / d' },
    capPar: { re: /c[a-zа-я0-9]*=c1\+c2\+c3/, d: 'C = C₁ + C₂ + C₃' }
  };
  function numbersIn(s) {
    const out = [];
    const re = /(\d+(?:[.,]\d+)?)(?:\*10\^(-?\d+))?/g;
    let m;
    while ((m = re.exec(s))) {
      let v = parseFloat(m[1].replace(',', '.'));
      if (m[2]) v *= Math.pow(10, parseInt(m[2], 10));
      out.push(v);
    }
    return out;
  }
  const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 1e-6;
  function evidence(ev, work, nums) {
    if (ev.f) return { ok: FORMULA[ev.f].re.test(work), d: FORMULA[ev.f].d };
    if (ev.n != null) return { ok: nums.some(x => near(x, ev.n)), d: String(ev.n).replace('.', ',') };
    if (ev.re) return { ok: ev.re.test(work), d: ev.d };
    return { ok: false, d: '?' };
  }

  function listValues(v) {
    if (!v || !String(v).trim()) return null;
    return String(v).split(/[;\n]+|,\s+/).map(s => PL.checker.parseQuantity(s)).filter(q => q && !isNaN(q.num)).map(q => q.num);
  }

  const short = (s) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 48 ? s.slice(0, 46) + '…' : s; };

  /* Бір тапсырманы дескрипторлар бойынша бағалау.
     results — solcheck.analyze() нәтижелері, lines — шешу жолдары, hasWork — шешу тек тақтада (мәтін жоқ),
     teacher — мұғалім қойған балдар {ri: балл}, ai — AI алдын ала бағасы {ri: {pts, comment}} */
  function grade(task, items, results, lines, hasWork, teacher, ai) {
    const lang = PL.getLang();
    const rows = descriptorRows(task, lang === 'kk' ? null : PL.tr.cached(task.id, Object.assign({}, task, { checks: [] }), 'task', lang));
    const spec = SPEC[task.id];
    if (!rows.length || !spec) return null;
    if (spec.length !== rows.length) console.warn('[grading] ' + task.id + ': дескриптор саны (' + rows.length + ') мен карта (' + spec.length + ') сәйкес емес');
    // results — solcheck.js: оқушының шешу мәтінінен табылған әр бақылау нүктесінің күйі
    const res = results || [];
    const work = normWork(lines), nums = numbersIn(work);
    const out = rows.map((row, k) => {
      const s = spec[k] || { t: row.text };
      const g = { ri: row.ri, crit: row.critT || row.crit, text: row.textT || row.text, max: row.max, earned: 0, status: 'pending', fb: '' };
      // Түсіндірме ережесі бар болса (explain-rules.js), сөз/ашық жауап өрістерін ереже өзі тексереді
      const xr = (window.PHYS_EXPLAIN || {})[task.id] && window.PHYS_EXPLAIN[task.id][k];
      const auto = (s.c || []).filter(i => !xr || !items[i] || (items[i].k !== 'word' && items[i].k !== 'open')).map(i => ({ i, r: res[i] || { status: 'unsure' }, l: items[i] ? PL.tr.text(items[i].l) : '' }));
      const fail = [], unit = [], empty = [], unsure = [], unitNote = [], failFb = [];
      auto.forEach(a => {
        const st = a.r.status;
        if (st === 'wrong') { fail.push(a.l); if (a.r.fb) failFb.push(a.r.fb); }
        else if (st === 'empty') empty.push(a.l);
        else if (st === 'unsure' || st === 'open') unsure.push(a.l + (a.r.board ? ' (' + t('onBoard') + ')' : ''));
        else if (st === 'partial') {
          if (s.u === 'si' || (s.u === 'unit' && a.r.reason === 'nounit') || (s.u === 'conv' && a.r.reason === 'conv')) unit.push(a.l);
          else unitNote.push(a.l);
        }
      });
      // ерекше ереже: «үш сұрақтың кемінде екеуіне — 1 балл, үшеуіне — 2 балл»
      if (s.rule === 'twoOfThree') {
        const okN = auto.filter(a => a.r.status === 'ok').length;
        const emptyN = auto.filter(a => a.r.status === 'empty').length;
        if (emptyN === auto.length && hasWork) { g.status = 'pending'; g.fb = t('gfEmptyWork'); }
        else {
          g.earned = okN >= 3 ? 2 : okN >= 2 ? 1 : 0;
          g.status = g.earned === row.max ? 'ok' : g.earned > 0 ? 'part' : 'fail';
          g.fb = t('gfTwoOfThree', { n: okN });
        }
        return applyOverrides(g, teacher, ai);
      }
      if (s.lst) {
        const vals = (res[s.lst.i] && res[s.lst.i].values && res[s.lst.i].values.length) ? res[s.lst.i].values : null;
        if (!vals) { g.status = hasWork ? 'pending' : 'fail'; g.fb = hasWork ? t('gfEmptyWork') : t('gfEmpty', { l: short(PL.tr.text(items[s.lst.i].l)) }); }
        else if (s.lst.has.every(v => vals.some(x => near(x, v)))) { g.status = 'ok'; g.earned = row.max; g.fb = t('gfOk'); }
        else { g.status = 'fail'; g.fb = t('gfListMiss', { v: s.lst.has.join('; ') }); }
        return applyOverrides(g, teacher, ai);
      }
      if (xr && !fail.length && !unit.length && !empty.length) {
        if (res.some(r => r && r.copy) || (hasWork && !(lines || []).some(l => String(l.v || '').trim()))) { g.status = 'pending'; g.fb = t('gfTeacher') + '.'; return applyOverrides(g, teacher, ai); }
        const ev = PL.explain.evaluate(xr, lines);
        if (ev.st === 'ok' && !unsure.length) { g.status = 'ok'; g.earned = row.max; g.fb = PL.tr.text(xr.ok) || t('gfOk'); }
        else if (ev.st === 'ok') { g.status = 'pending'; g.fb = t('gfTeacher') + ': ' + t('gfUnsure', { l: unsure.map(short).join('», «') }) + '.'; }
        else if (ev.st === 'pending') { g.status = 'pending'; g.fb = t('gfTeacherExpl'); }
        else if (ev.st === 'part') { g.status = 'fail'; g.partial = true; g.fb = PL.tr.text(xr.part) || t('gfPartial'); }
        else if (ev.st === 'contra') { g.status = 'fail'; g.fb = PL.tr.text(xr.contra) || t('gfContra'); }
        else { g.status = 'fail'; g.fb = PL.tr.text(xr.none) || t('gfNone'); }
        return applyOverrides(g, teacher, ai);
      }
      if (fail.length) { g.status = 'fail'; g.fb = failFb.length ? failFb.join(' ') : t('gfWrong', { l: fail.map(short).join('», «') }); return applyOverrides(g, teacher, ai); }
      if (unit.length) { g.status = 'fail'; g.fb = t(s.u === 'conv' || (s.u === 'si' && auto.some(a => a.r.reason === 'conv')) ? 'gfConv' : 'gfUnit', { l: unit.map(short).join('», «') }); return applyOverrides(g, teacher, ai); }
      if (empty.length) {
        if (hasWork) { g.status = 'pending'; g.fb = t('gfEmptyWork'); }
        else { g.status = 'fail'; g.fb = t('gfEmpty', { l: empty.map(short).join('», «') }); }
        return applyOverrides(g, teacher, ai);
      }
      const reasons = [];
      if (unsure.length) reasons.push(t('gfUnsure', { l: unsure.map(short).join('», «') }));
      (s.w || []).forEach(ev => { const e = evidence(ev, work, nums); if (!e.ok) reasons.push(t('gfNoEvidence', { d: PL.getLang() === 'en' ? e.d.replace(/кг/g, 'kg').replace(/Н/g, 'N') : e.d })); });
      if (s.t) reasons.push(row.textT || s.t);
      if (reasons.length) { g.status = 'pending'; g.fb = t('gfTeacher') + ': ' + reasons.join('; ') + '.'; g.teacherPart = s.t || ''; }
      else { g.status = 'ok'; g.earned = row.max; g.fb = unitNote.length ? t('gfOkUnitNote') : (s.w ? t('gfOkWork') : t('gfOk')); }
      return applyOverrides(g, teacher, ai);
    });
    const sum = (f) => out.reduce((a, g) => a + f(g), 0);
    return {
      rows: out,
      max: sum(g => g.max),
      earned: sum(g => (g.status === 'pending' ? 0 : g.earned)),
      pending: sum(g => (g.status === 'pending' ? g.max : 0)),
      aiPts: sum(g => (g.status === 'ai' ? g.earned : 0)),
      teacherPts: sum(g => (g.status === 'teacher' ? g.earned : 0))
    };
  }
  function applyOverrides(g, teacher, ai) {
    if (teacher && teacher[g.ri] != null && teacher[g.ri] !== '') {
      g.auto = { status: g.status, earned: g.earned };
      g.earned = Math.max(0, Math.min(g.max, +teacher[g.ri]));
      g.status = 'teacher'; g.fb = t('gfTeacherSet');
    } else if (g.status === 'pending' && ai && ai[g.ri] && ai[g.ri].local) {
      // Жергілікті модельдің бағасы сенімсіз: ұпай қосылмайды, тек ұсыныс ретінде көрсетіледі
      g.suggest = Math.max(0, Math.min(g.max, +ai[g.ri].pts || 0));
      g.fb += ' ' + t('gfLocal', { n: g.suggest, m: g.max }) + (ai[g.ri].comment ? ' — ' + ai[g.ri].comment : '');
    } else if (g.status === 'pending' && ai && ai[g.ri]) {
      g.earned = Math.max(0, Math.min(g.max, +ai[g.ri].pts || 0));
      g.status = 'ai'; g.fb = t('gfAi') + (ai[g.ri].comment ? ': ' + ai[g.ri].comment : '');
    }
    return g;
  }

  return { grade, descriptorRows, normWork, numbersIn };
})();
