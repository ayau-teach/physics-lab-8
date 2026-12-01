/*
 * Оқушы жұмысын сақтау: IndexedDB (негізгі), қолжетімсіз болса — localStorage.
 * Әр тапсырманың жазбасы:
 *  { id, topic, objective, level, lines:[{t:'m'|'t', v}], answers:{}, board:{items:[]}, mode,
 *    checked, result:[...], self:{}, chat:[...], updatedAt }
 */
window.PL = window.PL || {};
PL.store = (function () {
  const DB = 'physics-lab-8', STORE = 'work', VER = 2;
  const KV = ['outbox', 'meta'];            // outbox — серверге әлі жіберілмеген өзгерістер; meta — профиль/сессия кэші
  const kvCache = { outbox: new Map(), meta: new Map() };
  const cache = new Map();
  let db = null, useLS = false;

  function openDB() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) { useLS = true; return resolve(); }
      let req;
      try { req = indexedDB.open(DB, VER); } catch (e) { useLS = true; return resolve(); }
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' });
        if (!d.objectStoreNames.contains('outbox')) d.createObjectStore('outbox', { keyPath: 'key' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
      };
      req.onsuccess = () => { db = req.result; resolve(); };
      req.onerror = () => { useLS = true; resolve(); };
      req.onblocked = () => { useLS = true; resolve(); };
      // IndexedDB жауап бермесе (мыс., басқа бетте бұғатталған) — сайт қатып қалмауы үшін localStorage-ке көшеміз
      setTimeout(() => { if (!db) { useLS = true; resolve(); } }, 2500);
    });
  }

  const kvKey = (name) => (name === 'outbox' ? 'key' : 'k');
  function kvPersist(name, item, del) {
    if (useLS) {
      try { localStorage.setItem('pl8-kv-' + name, JSON.stringify([...kvCache[name].values()])); return Promise.resolve(true); } catch (e) { return Promise.resolve(false); }
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(name, 'readwrite');
        if (del) tx.objectStore(name).delete(item); else tx.objectStore(name).put(item);
        tx.oncomplete = () => resolve(true); tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }
  async function loadKV() {
    for (const name of KV) {
      if (useLS) { try { JSON.parse(localStorage.getItem('pl8-kv-' + name) || '[]').forEach(x => kvCache[name].set(x[kvKey(name)], x)); } catch (e) {} continue; }
      await new Promise((resolve) => {
        try {
          const req = db.transaction(name, 'readonly').objectStore(name).getAll();
          req.onsuccess = () => { (req.result || []).forEach(x => kvCache[name].set(x[kvKey(name)], x)); resolve(); };
          req.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    }
  }

  async function init() {
    await openDB();
    if (useLS) {
      try {
        const raw = localStorage.getItem('pl8-work');
        if (raw) JSON.parse(raw).forEach(r => cache.set(r.id, r));
      } catch (e) {}
      await loadKV();
      return;
    }
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => { (req.result || []).forEach(r => cache.set(r.id, r)); resolve(); };
        req.onerror = () => resolve();
      } catch (e) { useLS = true; resolve(); }
    });
    await loadKV();
  }

  function persist(rec) {
    if (useLS) {
      try { localStorage.setItem('pl8-work', JSON.stringify([...cache.values()])); return Promise.resolve(true); }
      catch (e) { return Promise.resolve(false); }
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(rec);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  const timers = {};
  return {
    init,
    backend: () => (useLS ? 'localStorage' : 'IndexedDB'),
    get: (id) => cache.get(id),
    all: () => [...cache.values()],
    /* Жазбаны жаңарту; delay > 0 болса — кейінге қалдырып сақтау (автосақтау) */
    put(rec, delay) {
      rec.updatedAt = Date.now();
      cache.set(rec.id, rec);
      clearTimeout(timers[rec.id]);
      const done = (res) => persist(rec).then((ok) => { try { if (PL.sync) PL.sync.onLocalSave(rec); } catch (e) { /* ескермейміз */ } res(ok); });
      if (delay) return new Promise(res => { timers[rec.id] = setTimeout(() => done(res), delay); });
      return new Promise(res => done(res));
    },
    /* Серверден келген жазба: жергілікті сақтаймыз, бірақ қайта серверге жібермейміз */
    putRemote(rec) { cache.set(rec.id, rec); return persist(rec); },
    /* Құрылғыдағы барлық оқушы деректерін тазалау (профильден шығу) */
    async clearAll() {
      const ids = [...cache.keys()]; cache.clear(); Object.values(timers).forEach(clearTimeout);
      for (const n of KV) kvCache[n].clear();
      if (useLS) { try { localStorage.removeItem('pl8-work'); KV.forEach(n => localStorage.removeItem('pl8-kv-' + n)); } catch (e) {} return; }
      await new Promise((resolve) => {
        try { const tx = db.transaction([STORE, ...KV], 'readwrite'); [STORE, ...KV].forEach(n => tx.objectStore(n).clear()); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); } catch (e) { resolve(); }
      });
    },
    outbox: {
      all: () => [...kvCache.outbox.values()].sort((a, b) => a.seq - b.seq),
      put(item) { kvCache.outbox.set(item.key, item); return kvPersist('outbox', item); },
      del(key) { kvCache.outbox.delete(key); return kvPersist('outbox', key, true); },
      get: (key) => kvCache.outbox.get(key),
      size: () => kvCache.outbox.size
    },
    meta: {
      get: (k) => { const x = kvCache.meta.get(k); return x ? x.v : undefined; },
      set(k, v) { const item = { k, v }; kvCache.meta.set(k, item); return kvPersist('meta', item); },
      del(k) { kvCache.meta.delete(k); return kvPersist('meta', k, true); }
    },
    remove(id) {
      cache.delete(id);
      clearTimeout(timers[id]);
      if (useLS) { try { localStorage.setItem('pl8-work', JSON.stringify([...cache.values()])); } catch (e) {} return Promise.resolve(); }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    }
  };
})();
