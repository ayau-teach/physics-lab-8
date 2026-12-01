/*
 * Орталық дерекқорға (Supabase) жалғау: GoTrue (auth) + PostgREST (RPC) — SDK-сыз, тек fetch.
 *   PL.cloud.make(storageKey)  — клиент жасау (оқушы беті: 'pl8-auth', мұғалім беті: 'pl8-tauth').
 * Кілттер: config.js ішіндегі supabaseUrl және supabaseAnonKey (anon/publishable кілт ашық болуға арналған; қорғаныс — RLS пен RPC тексерістері).
 * service_role кілті бұл жерге ЕШҚАШАН жазылмайды.
 */
window.PL = window.PL || {};
PL.cloud = (function () {
  const CFG = window.PHYS_CONFIG || {};
  const URL_ = String(CFG.supabaseUrl || '').replace(/\/+$/, ''), KEY = String(CFG.supabaseAnonKey || '');
  const enabled = !!(URL_ && KEY);

  function make(storageKey) {
    let auth = null;
    try { auth = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (e) { auth = null; }
    let offsetMs = 0;         // сервер уақыты − клиент уақыты
    let refreshing = null;
    const save = () => { try { auth ? localStorage.setItem(storageKey, JSON.stringify(auth)) : localStorage.removeItem(storageKey); } catch (e) { /* ескермейміз */ } };
    const err = (message, extra) => Object.assign(new Error(message), extra || {});

    async function http(path, { method = 'POST', body, token, timeout = 15000 } = {}) {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), timeout);
      let r;
      try {
        r = await fetch(URL_ + path, { method, signal: ctl.signal, headers: { apikey: KEY, 'content-type': 'application/json', authorization: 'Bearer ' + (token || KEY) }, body: body === undefined ? undefined : JSON.stringify(body) });
      } catch (e) { throw err('offline', { offline: true }); } finally { clearTimeout(to); }
      if (r.status >= 500 || r.status === 0) throw err('server_' + r.status, { offline: true, status: r.status });
      let j = null; try { j = await r.json(); } catch (e) { j = null; }
      if (!r.ok) throw err((j && (j.message || j.msg || j.error_description || j.error)) || ('http_' + r.status), { status: r.status, body: j });
      return j;
    }
    function setSession(j, extra) {
      auth = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user && j.user.id, email: j.user && j.user.email, anon: !!(j.user && j.user.is_anonymous), ...(extra || {}) };
      save(); return auth;
    }
    async function refresh() {
      if (!auth || !auth.refresh_token) return null;
      if (refreshing) return refreshing;
      refreshing = (async () => {
        try { const j = await http('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: auth.refresh_token } }); setSession(j); return auth; }
        catch (e) { if (!e.offline) { auth = null; save(); } throw e; }
        finally { refreshing = null; }
      })();
      return refreshing;
    }
    async function token(allowAnon) {
      if (auth && auth.expires_at - Date.now() < 60000) await refresh();
      if (!auth && allowAnon) { const j = await http('/auth/v1/signup', { body: { data: {} } }); setSession(j); }
      if (!auth) throw err('not_authenticated', { auth: true });
      return auth.access_token;
    }
    function noteServer(res) {
      const iso = res && typeof res === 'object' && !Array.isArray(res) && res.server_now;
      const t = iso && Date.parse(iso); if (t) offsetMs = t - Date.now();
    }
    async function rpc(fn, args, opts) {
      const o = opts || {};
      let tok = await token(o.anon !== false);
      let j;
      try { j = await http('/rest/v1/rpc/' + fn, { body: args || {}, token: tok }); }
      catch (e) {
        if (e.status === 401 && auth) { await refresh(); tok = auth.access_token; j = await http('/rest/v1/rpc/' + fn, { body: args || {}, token: tok }); }
        else throw e;
      }
      noteServer(j); return j;
    }
    async function signInPassword(email, password) {
      const j = await http('/auth/v1/token?grant_type=password', { body: { email, password } });
      return setSession(j, { anon: false });
    }
    return {
      enabled, rpc, signInPassword, refresh,
      signOut() { auth = null; save(); },
      hasAuth: () => !!auth, isAnon: () => !!(auth && auth.anon), uid: () => auth && auth.uid, email: () => auth && auth.email,
      now: () => Date.now() + offsetMs,                  // сервер уақыты (мс)
      offset: () => offsetMs, setOffset(v) { offsetMs = v; }
    };
  }
  return Object.assign(make('pl8-auth'), { make, enabled });
})();
