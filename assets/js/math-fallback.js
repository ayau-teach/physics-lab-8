/*
 * math.js жүктелмесе (интернет жоқ / мектеп желісі CDN-ді жауып тастаған) калькулятор істей беруі үшін қысқа өзіндік есептегіш.
 * Тек window.math жоқ болғанда іске қосылады. Қолдайды: + − × ÷ ^, жақша, n!, функциялар (sqrt, cbrt, abs, sin/cos/tan, asin/acos/atan,
 * sind/cosd/tand/asind/acosd/atand, log10, log, exp), pi, e, Ans, 1e-5 жазылуы. Интерфейс: math.evaluate / math.format / math.import.
 */
(function () {
  if (window.math) return;
  const fns = {
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan, log10: Math.log10, log: Math.log, exp: Math.exp
  };
  const consts = { pi: Math.PI, e: Math.E };
  function fact(n) { if (n < 0 || Math.floor(n) !== n || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  function evaluate(src, scope) {
    scope = scope || {};
    const s = String(src).replace(/\s+/g, '');
    let i = 0;
    const peek = () => s[i];
    function err() { throw new Error('syntax'); }
    function expr() {
      let v = term();
      while (peek() === '+' || peek() === '-') { const o = s[i++]; const r = term(); v = o === '+' ? v + r : v - r; }
      return v;
    }
    function term() {
      let v = unary();
      while (peek() === '*' || peek() === '/') { const o = s[i++]; const r = unary(); v = o === '*' ? v * r : v / r; }
      return v;
    }
    function unary() {
      if (peek() === '-') { i++; return -unary(); }
      if (peek() === '+') { i++; return unary(); }
      return power();
    }
    function power() {
      let b = postfix();
      if (peek() === '^') { i++; const e = unary(); b = Math.pow(b, e); }
      return b;
    }
    function postfix() {
      let v = primary();
      while (peek() === '!') { i++; v = fact(v); }
      return v;
    }
    function primary() {
      const c = peek();
      if (c === '(') { i++; const v = expr(); if (peek() !== ')') err(); i++; return v; }
      if (c >= '0' && c <= '9' || c === '.') {
        const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) err();
        i += m[0].length; return parseFloat(m[0]);
      }
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i)); if (!m) err();
      i += m[0].length; const name = m[0];
      if (peek() === '(') { i++; const a = expr(); if (peek() !== ')') err(); i++; const f = fns[name]; if (!f) err(); return f(a); }
      if (name in scope) return +scope[name];
      if (name in consts) return consts[name];
      err();
    }
    const v = expr();
    if (i < s.length) err();
    return v;
  }
  // math.format(v, {precision:12, lowerExp:-9, upperExp:15}) — math.js-ке ұқсас
  function format(v, o) {
    o = o || {}; const p = o.precision || 12, lo = o.lowerExp != null ? o.lowerExp : -3, up = o.upperExp != null ? o.upperExp : 5;
    if (v === 0) return '0';
    const a = Math.abs(v), e = Math.floor(Math.log10(a));
    if (e < lo || e >= up) {
      const m = +(v / Math.pow(10, e)).toPrecision(p);
      return String(m) + 'e' + (e < 0 ? '-' : '+') + Math.abs(e);
    }
    return String(+v.toPrecision(p));
  }
  function imp(obj) { Object.keys(obj).forEach(k => { fns[k] = obj[k]; }); }
  window.math = { evaluate, format, import: imp, _fallback: true };
})();
