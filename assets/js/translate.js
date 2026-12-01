/*
 * Тапсырма мәтінін (Word-тан алынған) орыс/ағылшын тіліне аудару.
 *
 * 1) ЕҢ АЛДЫМЕН — ЖЕРГІЛІКТІ АУДАРМА СӨЗДІГІ (tr-ru.js, tr-en.js → window.PHYS_TR): әр қазақша жолдың (формулалары ⟦n⟧
 *    белгісімен ауыстырылған) хэш-кілті бойынша дайын аударма. Интернет пен API кілті қажет емес, GitHub Pages-те жұмыс істейді.
 *    Жол өзгерсе (мұғалім Word мәтінін түзетсе), оның кілті өзгереді де, сөздіктен табылмай қалады — сол жол қазақша
 *    көрсетіледі (немесе ИИ бапталған болса, тек сол жол Claude арқылы аударылады). 8-сыныпта tr-ru.js толық
 *    (барлық тапсырма, дескриптор, ЕБҚ нұсқалары, түсіндірме ескертпелері, сәйкестендіру мәтіндері); tr-en.js де толық.
 * 2) Сөздікте жоқ жолдар — Claude арқылы (ИИ көмекші), нәтижесі осы браузерде кэштеледі.
 * Формулалар (KaTeX), сандар мен HTML құрылымы сақталады.
 */
window.PL = window.PL || {};
PL.tr = (function () {
  const TEX_RE = /<span class="tex( tex-d)?" data-tex="[^"]*"><\/span>/g;
  const inflight = {};

  function collect(src, kind) {
    const copy = JSON.parse(JSON.stringify(src));
    const refs = [];
    const addHTML = (o, k) => { if (o && typeof o[k] === 'string' && /[A-Za-zЀ-ӿ]/.test(o[k].replace(TEX_RE, '').replace(/<[^>]+>/g, ''))) refs.push({ o, k, html: true }); };
    const addText = (o, k) => { if (o && typeof o[k] === 'string' && /[A-Za-zЀ-ӿ]/.test(o[k])) refs.push({ o, k, html: false }); };
    const walk = (blocks) => (blocks || []).forEach(b => {
      if (b.t === 'p') addHTML(b, 'h');
      else if (b.t === 'box') walk(b.b);
      else if (b.t === 'tbl') b.rows.forEach(r => r.forEach(c => walk(c.b)));
    });
    if (kind === 'task') {
      walk(copy.condition); walk(copy.solution);
      addHTML(copy, 'answer'); addText(copy, 'criterion'); addText(copy, 'crit_note'); addHTML(copy, 'source_html');
      if (copy.descriptors) copy.descriptors.rows.forEach(r => r.forEach(c => walk(c.b)));
      (copy.checks || []).forEach(it => {
        addText(it, 'l');
        if (Array.isArray(it.o)) { it.od = it.o.slice(); it.od.forEach((_, i) => addText(it.od, i)); }
      });
    } else {
      walk(copy.preamble);
    }
    // HTML ішіндегі формулаларды ⟦n⟧ белгілерімен ауыстыру
    const items = refs.map(r => {
      if (!r.html) return r.o[r.k];
      r.tex = [];
      return r.o[r.k].replace(TEX_RE, m => { r.tex.push(m); return '⟦' + (r.tex.length - 1) + '⟧'; });
    });
    function apply(arr) {
      refs.forEach((r, i) => {
        let s = arr[i];
        if (typeof s !== 'string' || !s.trim()) return;
        if (r.html) {
          const ok = r.tex.every((_, n) => s.includes('⟦' + n + '⟧'));
          if (!ok) return; // формула жоғалса — түпнұсқа қалады
          s = s.replace(/⟦(\d+)⟧/g, (m, n) => r.tex[+n] || '');
          if (/<script|on\w+=/i.test(s)) return; // қауіпсіздік
        }
        r.o[r.k] = s;
      });
      return copy;
    }
    return { items, apply };
  }

  /* ── Жергілікті сөздік ── */
  function strKey(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length.toString(36); }
  const dict = (lang) => (window.PHYS_TR && window.PHYS_TR[lang]) || {};
  function dictArr(items, lang) { const d = dict(lang); return items.map(s => { const v = d[strKey(s)]; return typeof v === 'string' && v.trim() ? (v === '=' ? s : v) : null; }); }  // «=» — аударылмайды (бірлік, ортақ сөз)
  /* Бір жолды (мыс., дескриптор пікірі, белгі) аудару: сөздікте болса — аударма, әйтпесе түпнұсқа */
  function text(s, lang) {
    lang = lang || PL.getLang();
    if (lang === 'kk' || typeof s !== 'string') return s;
    const v = dict(lang)[strKey(s)];
    return typeof v === 'string' && v.trim() ? (v === '=' ? s : v) : s;
  }

  /* Таңдау нұсқасының басқа тілдегі жазылуы: сөздіктегі аударма + PHYS_OPT_ALIAS (ebq-map.js) баламалары.
     Оқушы орысша/ағылшынша жазғанда нұсқаны тануға керек (solcheck.js, ebq.js). */
  function alts(s, lang) {
    lang = lang || PL.getLang();
    if (lang === 'kk' || typeof s !== 'string') return [];
    const out = [], t = text(s, lang);
    if (t && t !== s) out.push(t);
    (((window.PHYS_OPT_ALIAS || {})[lang]) || {})[s] && window.PHYS_OPT_ALIAS[lang][s].forEach(x => { if (x !== s && !out.includes(x)) out.push(x); });
    return out;
  }

  function cacheKey(lang, id) { return 'pl8-tr:' + lang + ':' + id; }
  /* Бастапқы мәтіннің хэші: тапсырма мәтіні өзгерсе (task-text-fixes.js), ескі аударма қолданылмай, қайта аударылады */
  function hashItems(items) {
    let h = 5381;
    const s = items.join('\u0001');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function readCache(lang, id, items) {
    try {
      const v = JSON.parse(localStorage.getItem(cacheKey(lang, id)) || 'null');
      return v && v.h === hashItems(items) && Array.isArray(v.t) && v.t.length === items.length ? v.t : null;
    } catch (e) { return null; }
  }
  function writeCache(lang, id, items, arr) {
    try { localStorage.setItem(cacheKey(lang, id), JSON.stringify({ h: hashItems(items), t: arr })); } catch (e) {}
  }

  async function translateItems(items, lang) {
    // ұзын мәтінді бөліктерге бөлу
    const chunks = []; let cur = [], size = 0;
    items.forEach(s => {
      if (size + s.length > 7000 && cur.length) { chunks.push(cur); cur = []; size = 0; }
      cur.push(s); size += s.length;
    });
    if (cur.length) chunks.push(cur);
    const out = [];
    for (const ch of chunks) out.push(...(await PL.ai.translate(ch, lang)));
    return out;
  }

  /* Сөздік + кэш бойынша аударманың массивін құру: [{s: аударма|null}] және жетіспейтін жолдардың индекстері */
  function resolve(id, c, lang) {
    const arr = dictArr(c.items, lang);
    const missing = []; arr.forEach((v, i) => { if (v == null) missing.push(i); });
    if (missing.length) {
      const miss = missing.map(i => c.items[i]);
      const ai = readCache(lang, id, miss);
      if (ai) missing.forEach((i, n) => { arr[i] = ai[n]; });
    }
    const left = arr.filter(v => v == null).length;
    return { arr, left, builtin: arr.length - left > 0 };
  }

  /* id — кэш кілті; src — тапсырма (checks қосылған) немесе оқу мақсаты; kind — 'task' | 'obj'.
     Кем дегенде бір жол аударылса — аударылған көшірме қайтарылады (аударылмағандары түпнұсқа күйінде). */
  function cached(id, src, kind, lang) {
    const c = collect(src, kind);
    if (!c.items.length) return null;
    const r = resolve(id, c, lang);
    return r.arr.some(v => v != null) ? c.apply(r.arr) : null;
  }
  /* Аударма толық па (барлық жол сөздікте/кэште бар) */
  function complete(id, src, kind, lang) {
    const c = collect(src, kind);
    return !c.items.length || resolve(id, c, lang).left === 0;
  }
  function get(id, src, kind, lang) {
    const c = collect(src, kind);
    if (!c.items.length) return Promise.resolve(c.apply([]));
    const r = resolve(id, c, lang);
    if (r.left === 0) return Promise.resolve(c.apply(r.arr));
    // тек сөздікте/кэште жоқ жолдарды ғана Claude-қа жібереміз
    const missIdx = []; r.arr.forEach((v, i) => { if (v == null) missIdx.push(i); });
    const miss = missIdx.map(i => c.items[i]);
    const key = lang + ':' + id;
    if (!inflight[key]) {
      inflight[key] = translateItems(miss, lang).then(res => {
        writeCache(lang, id, miss, res);
        return res;
      }).finally(() => { delete inflight[key]; });
    }
    return inflight[key].then(res => {
      missIdx.forEach((i, n) => { r.arr[i] = res[n]; });
      return collect(src, kind).apply(r.arr);
    });
  }

  /* Сөздікте аудармасы жоқ жолдар тізімі (мұғалім Word мәтінін өзгерткеннен кейін): PL.tr.missing('ru') → [{id, key, text}].
     Аударма қосу керек болса: кілт пен мәтінді осы тізімнен алып, assets/js/tr-ru.js / tr-en.js ішіндегі
     window.PHYS_TR.ru / .en нысанына «кілт: аударма» түрінде қосыңыз. */
  function missing(lang) {
    const d = dict(lang), out = [], seen = new Set();
    const add = (id, items) => items.forEach(s => { const k = strKey(s); if (!seen.has(k) && !(typeof d[k] === 'string' && d[k].trim())) { seen.add(k); out.push({ id, key: k, text: s.replace(/\s*\n\s*/g, ' ') }); } });
    (window.PHYS_TOPICS || []).forEach(tp => tp.objectives.forEach(ob => {
      add('OBJ ' + ob.id, collect({ preamble: ob.preamble }, 'obj').items);
      ob.tasks.forEach(k => add(k.id, collect(Object.assign({}, k, { checks: (window.PHYS_CHECKS || {})[k.id] || [] }), 'task').items));
    }));
    return out;
  }

  return { get, cached, complete, text, alts, missing, key: strKey, items: (src, kind) => collect(src, kind).items, dictSize: (lang) => Object.keys(dict(lang)).length };
})();
