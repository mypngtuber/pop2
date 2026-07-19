/* core/storage.js — persistence layer
 * Settings & light metadata live in localStorage (small, synchronous).
 * Large project blobs use IndexedDB (media stays in-memory / object URLs at runtime).
 */
(function () {
  const NS = 'ass:';
  const S = {};

  S.get = function (key, fallback) {
    try {
      const raw = localStorage.getItem(NS + key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  };

  S.set = function (key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); return true; }
    catch (e) { console.warn('storage.set failed', e); return false; }
  };

  S.remove = function (key) { localStorage.removeItem(NS + key); };

  // ---------- IndexedDB for project persistence ----------
  const DB_NAME = 'ass_db';
  const DB_VER = 1;
  let _dbPromise = null;

  function openDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(function (resolve, reject) {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return _dbPromise;
  }

  S.idbPut = async function (store, value) {
    const db = await openDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(value);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  };

  S.idbGet = async function (store, key) {
    const db = await openDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = function () { resolve(req.result || null); };
      req.onerror = function () { reject(req.error); };
    });
  };

  S.idbAll = async function (store) {
    const db = await openDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  };

  S.idbDelete = async function (store, key) {
    const db = await openDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  };

  window.ASS.storage = S;
})();
