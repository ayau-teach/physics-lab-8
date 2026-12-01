/*
 * Формулалардағы бөлу белгісін («/») бөлшекке («a над b») айналдыру — ТЕК экранда көрсету кезінде.
 * Деректер файлдары (tasks-data.js, аудармалар, бақылау нүктелері) өзгермейді: PL.frac.convert(html) → html.
 * Түрлендірілмейді: өлшем бірліктері (Дж/кг, Н/Кл, м/с), балама сөздер («артады / кемиді»), «а / б / в» тізімдері.
 * Операнд ережесі: алым — «·» арқылы жалғанған көбейткіштер тізбегі (сан, айнымалы, жақшалы өрнек, |q|), бөлім — бір көбейткіш (+ «·10ⁿ»).
 */
window.PL = window.PL || {};
PL.frac = (function () {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺', SUB = '₀₁₂₃₄₅₆₇₈₉₊₋';
  const M_SUB0 = '\uE000', M_SUB1 = '\uE001', M_SUP0 = '\uE002', M_SUP1 = '\uE003', M_TAG = '\uE010', M_BLK = '\uE011';
  const UNITS = ['МДж', 'кДж', 'Дж', 'кВт', 'Вт', 'кПа', 'Па', 'мкКл', 'нКл', 'Кл', 'кг', 'мм', 'см', 'км', 'г', 'м', 'с', 'К', 'Н', 'В', 'А', 'Ом', 'Ф', 'Гц', 'л', '%', '°C',
    'MJ', 'kJ', 'kW', 'kPa', 'kg', 'mm', 'cm', 'km', 'nC', 'μC', 'mC', 'Pa', 'Hz', 'J', 'W', 'C', 'N', 'V', 'K', 'g', 'm', 's', 'h'].sort((a, b) => b.length - a.length);
  // Бірлік деп танылатын сөздер: екі жағы да тек бірліктерден тұрса (J/kg, N·m²/C², m/s), бұл формула емес
  const UNITSET = new Set(UNITS.concat(['мин', 'min', 'Ω', 'ohm', 'L', 'l', 'C', '°']));
  const UNIT_END = new RegExp('(?:^|[\\d' + SUP + '\\uE003\\uE011\\s])(' + UNITS.map(u => u.replace(/[°%]/g, '\\$&')).join('|') + ')$');
  const UNIT_AFTER = new RegExp('^ ?(?:' + UNITS.map(u => u.replace(/[°%]/g, '\\$&')).join('|') + ')(?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]|\\uE002[^\\uE000-\\uE003]*\\uE003)*(?![A-Za-zА-Яа-яәіңғүұқөһӘІҢҒҮҰҚӨҺ0-9])');
  const SS = '(?:[' + SUB + SUP + '′]|\\uE000[^\\uE000-\\uE003]*\\uE001|\\uE002[^\\uE000-\\uE003]*\\uE003)';   // индекс/дәреже белгілері (Unicode және <sub>/<sup>)
  const VAR_L = new RegExp('[A-Za-zΑ-Ωα-ω][A-Za-zа-яәіңғүұқөһ]{0,5}(?:' + SS + ')*$');
  const VAR_R = new RegExp('^[A-Za-zΑ-Ωα-ω][A-Za-zа-яәіңғүұқөһ]{0,5}(?:' + SS + ')*');
  const NUM_L = new RegExp('\\d+(?:[.,]\\d+)?(?:' + SS + ')*$');
  const NUM_R = new RegExp('^\\d+(?:[.,]\\d+)?(?:' + SS + ')*');
  const SCI_R = new RegExp('^\\s?[·×]\\s?10(?:' + SS + ')+');
  const isSS = (c) => !!c && (SUB + SUP + '′\uE000\uE001\uE002\uE003').includes(c);

  // «<sub>x</sub>/<sup>x</sup>» → маркерлер; қалған тегтер — тосқауыл. Қайтару: {s, tags}
  function mask(h) {
    const tags = [];
    let s = h.replace(/<sub>([^<]*)<\/sub>/g, (m, x) => M_SUB0 + x + M_SUB1).replace(/<sup>([^<]*)<\/sup>/g, (m, x) => M_SUP0 + x + M_SUP1);
    s = s.replace(/<span class="ebq-f"[^>]*><\/span>|<[^>]*>/g, (t) => { tags.push(t); return t.indexOf('ebq-f') > 0 ? M_BLK : M_TAG; });   // ЕБҚБ бос орны — көбейткіш ретінде
    return { s, tags };
  }
  const unmask = (s, tags) => { let i = 0; return s.replace(/[\uE010\uE011]/g, () => tags[i++]).replace(/\uE000/g, '<sub>').replace(/\uE001/g, '</sub>').replace(/\uE002/g, '<sup>').replace(/\uE003/g, '</sup>'); };

  // ")" → сәйкес "(" индексі (артқа қарай); табылмаса -1
  function openLeft(s, close) { let d = 0; for (let k = close; k >= 0; k--) { if (s[k] === ')') d++; else if (s[k] === '(') { d--; if (!d) return k; } if (s[k] === M_TAG) return -1; } return -1; }
  function closeRight(s, open) { let d = 0; for (let k = open; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')') { d--; if (!d) return k; } if (s[k] === M_TAG) return -1; } return -1; }

  // Бір көбейткішті артқа қарай оқу: [start, end) қайтарады
  function factorLeft(s, end) {
    let k = end;
    const supM = s.slice(0, end).match(new RegExp('(?:[' + SUP + ']|\\uE002[^\\uE000-\\uE003]*\\uE003)+$'));
    if (supM) k -= supM[0].length;
    if (s[end - 1] === M_BLK) return { start: end - 1, end, kind: 'num', digit: true };
    if (s[k - 1] === ')') { const o = openLeft(s, k - 1); return o < 0 ? null : { start: o, end, kind: 'paren' }; }
    if (s[k - 1] === '|') { const o = s.lastIndexOf('|', k - 2); return o < 0 || end - o > 20 ? null : { start: o, end, kind: 'abs' }; }
    const head = s.slice(0, end);
    { const b = head.match(/_{2,}$/); if (b) return { start: end - b[0].length, end, kind: 'num', digit: true }; }
    let m = head.match(NUM_L); if (m) return { start: end - m[0].length, end, kind: 'num', digit: true };
    m = head.match(VAR_L); if (m && /^[A-Za-zΑ-Ωα-ω]/.test(m[0])) return { start: end - m[0].length, end, kind: 'var', digit: /\d|[₀-₉⁰-⁹\uE000-\uE003′]/.test(m[0]) };
    return null;
  }
  function factorRight(s, st) {
    if (s[st] === M_BLK) { const e = st + 1, um = s.slice(e).match(UNIT_AFTER); return { start: st, end: e + (um ? um[0].length : 0), kind: 'num', digit: true }; }
    if (s[st] === '(') { const c = closeRight(s, st); if (c < 0) return null; let e = c + 1; const sm = s.slice(e).match(new RegExp('^(?:' + SS + ')+')); if (sm) e += sm[0].length; return { start: st, end: e, kind: 'paren' }; }
    if (s[st] === '|') { const c = s.indexOf('|', st + 1); return c < 0 || c - st > 20 ? null : { start: st, end: c + 1, kind: 'abs' }; }
    const rest = s.slice(st);
    { const b = rest.match(/^_{2,}/); if (b) return { start: st, end: st + b[0].length, kind: 'num', digit: true }; }
    let m = rest.match(NUM_R);
    if (m) { let e = st + m[0].length; const sc = s.slice(e).match(SCI_R); if (sc) e += sc[0].length; const um = s.slice(e).match(UNIT_AFTER); if (um) e += um[0].length; return { start: st, end: e, kind: 'num', digit: true }; }
    m = rest.match(VAR_R); if (m) return { start: st, end: st + m[0].length, kind: 'var', digit: /\d|[₀-₉⁰-⁹\uE000-\uE003′]/.test(m[0]) };
    return null;
  }

  // Алымды артқа қарай жинау: көбейткіштер «·» арқылы; соңында өлшем бірлігі болуы мүмкін («280 К», «2·10⁷ Дж»)
  function numeratorLeft(s, slashAt, spaced) {
    let end = slashAt - (spaced ? 1 : 0), start = end, hasDigit = false, simple = true, n = 0;
    const um = s.slice(0, end).match(UNIT_END);
    let unitLen = 0;
    if (um && /[\d⁰¹²³⁴⁵⁶⁷⁸⁹\uE003\uE011]\s?$/.test(s.slice(0, end - um[1].length))) { unitLen = um[1].length; end -= unitLen; if (s[end - 1] === ' ') end--; else if (um[0].length > um[1].length) end = end; }
    let cur = end;
    for (;;) {
      const f = factorLeft(s, cur); if (!f) break;
      start = f.start; n++; hasDigit = hasDigit || !!f.digit || f.kind === 'paren'; simple = simple && ((f.kind === 'var' && !f.digit) || f.kind === 'abs');
      const pre = s.slice(0, f.start).match(/\s?[·×*]\s?$/);
      if (!pre) break; cur = f.start - pre[0].length;
    }
    if (!n) return null;
    return { start, end: slashAt - (spaced ? 1 : 0), hasDigit, simple, n, unitLen };
  }

  const strip = (x) => { if (x[0] === '(' && x[x.length - 1] === ')' && closeRight(x, 0) === x.length - 1) return x.slice(1, -1); return x; };

  function convertMasked(s) {
    let out = '', i = 0, last = 0;
    while (i < s.length) {
      const c = s[i];
      if (c !== '/') { i++; continue; }
      const spaced = s[i - 1] === ' ' && s[i + 1] === ' ' && s[i - 2] !== ' ' && s[i + 2] !== ' ';
      const tight = s[i - 1] !== ' ' && s[i + 1] !== ' ';
      if ((!spaced && !tight) || s[i + 1] === '/' || s[i - 1] === '/' || s[i - 1] === M_TAG || s[i + 1] === M_TAG) { i++; continue; }
      const num = numeratorLeft(s, i, spaced);
      const den = factorRight(s, i + (spaced ? 2 : 1));
      if (!num || !den || num.start < last) { i++; continue; }
      // Тізімдер: «A / B / C» — көрші бөлу белгісі бар болса, бұл балама тізімі
      const after = s.slice(den.end).match(/^\s*\//), before = s.slice(0, num.start).match(/\/\s*$/);
      if (after || before) { i++; continue; }
      const denSimple = (den.kind === 'var' && !den.digit) || den.kind === 'abs';
      // Тек әріптерден тұратын бөлшек («A / Q», «F/q») — тек «=», «~», «≈» оң жағында
      if (num.simple && num.n === 1 && denSimple) {
        const left = s.slice(0, num.start).replace(/\s+$/, '');
        if (!/[=~≈]$/.test(left)) { i++; continue; }
      }
      // Бір жағында сан/индекс/жақша болмаса және бөлім әріп болса — формула емес
      if (!num.hasDigit && !den.digit && !(num.simple && denSimple)) { i++; continue; }
      { // Бірлік бөлшегі («J/kg», «N·m²/C²», «Дж/(кг·°C)») — «=» тікелей алдында болмаса, тұрғаны сол күйі қалады
        const tok = (x) => x.replace(/[\uE000-\uE003]/g, ' ').match(/[A-Za-zΑ-Ωα-ωа-яА-ЯәӘіІңҢғҒүҮұҰқҚөӨһҺ°%]+/g) || [];
        const unitish = (x) => { const t = tok(x); return t.length > 0 && t.every(w => UNITSET.has(w)); };
        const lft = s.slice(0, num.start).replace(/\s+$/, '');
        const denTxt = s.slice(den.start, den.end).replace(/\uE002[^\uE000-\uE003]*\uE003|\uE000[^\uE000-\uE003]*\uE001/g, '');
        // «5 Н/Кл», «Дж/кг» — бірлік бөлшегі (бөлімде сан жоқ); «100 Дж / 5 с» — есептеу, бөлшек болады
        if (unitish(s.slice(num.start, num.end)) && unitish(s.slice(den.start, den.end)) && !/\d/.test(denTxt) && (/\d/.test(s.slice(num.start, num.end)) || !/[=~≈]$/.test(lft))) { i++; continue; }
      }
      let A = s.slice(num.start, num.end), unit = s.slice(num.end, i).replace(/^\s+/, '').replace(/\s+$/, '');
      const B = s.slice(den.start, den.end);
      // unit: numeratorLeft бірлікті «unitLen» арқылы шығарған болса, ол алымға кіреді
      if (num.unitLen) { A = s.slice(num.start, i - (spaced ? 1 : 0)); }
      out += s.slice(last, num.start) + '<span class="fr"><span class="fn">' + strip(A) + '</span><span class="fd">' + strip(B) + '</span></span>';
      last = den.end; i = den.end;
    }
    return out + s.slice(last);
  }

  // «ПӘК = пайдалы жұмыс / қыздырғыштан алынған жылу»: «=» оң жағындағы сөзбен жазылған формула
  const W = '[а-яәіңғүұқөһёa-z]+';
  const WORDS = new RegExp('(=\\s)(' + W + '(?: ' + W + '){0,2}) / (' + W + '(?: ' + W + '){0,4})(?=[.;,)]|$| \\()', 'g');
  const wordsFrac = (s) => s.replace(WORDS, (m, eq, a, b) => eq + '<span class="fr"><span class="fn">' + a + '</span><span class="fd">' + b + '</span></span>');

  function convert(h) {
    if (typeof h !== 'string' || h.indexOf('/') < 0) return h;
    const { s, tags } = mask(h);
    if (s.indexOf('/') < 0) return h;
    const r = wordsFrac(convertMasked(s));
    return r === s ? h : unmask(r, tags);
  }
  return { convert, _mask: mask };
})();
