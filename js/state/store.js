/* state/store.js — central app store with undo/redo history + React hook */
(function () {
  const U = window.ASS.utils;
  const S = window.ASS.storage;
  const D = window.ASS.defaults;

  function loadSettings() {
    const saved = S.get('settings', null);
    if (!saved) return U.deepClone(D.SETTINGS);
    // shallow-merge to pick up new default keys across versions
    const merged = Object.assign({}, U.deepClone(D.SETTINGS), saved);
    ['gemini', 'caption', 'audio', 'render', 'vtuber', 'project'].forEach(function (k) {
      merged[k] = Object.assign({}, D.SETTINGS[k], saved[k] || {});
    });
    return merged;
  }

  const Store = {
    _state: {
      settings: loadSettings(),
      project: null,
      // runtime-only (not persisted): media object urls / files
      runtime: { videoFile: null, videoUrl: null, audio: null, assetFiles: {}, backgroundFile: null, backgroundUrl: null, modelGroups: null },
      view: 'welcome', // welcome | editor | settings | projects | export
      analysis: { status: 'idle', progress: 0, stage: '' }, // idle|extracting|uploading|analyzing|done|error
      render: { status: 'idle', progress: 0, log: [], resultUrl: null },
      playhead: 0,
      selectedCaptionId: null
    },
    _subs: new Set(),
    _history: [],
    _future: [],

    getState: function () { return Store._state; },

    subscribe: function (fn) { Store._subs.add(fn); return function () { Store._subs.delete(fn); }; },

    _emit: function () { Store._subs.forEach(function (fn) { fn(Store._state); }); },

    set: function (patch) {
      Store._state = Object.assign({}, Store._state, typeof patch === 'function' ? patch(Store._state) : patch);
      Store._emit();
    },

    // Merge into nested settings and persist
    setSettings: function (patch) {
      const s = Object.assign({}, Store._state.settings, patch);
      Store._state = Object.assign({}, Store._state, { settings: s });
      S.set('settings', s);
      Store._emit();
    },

    setNestedSetting: function (group, patch) {
      const s = Object.assign({}, Store._state.settings);
      s[group] = Object.assign({}, s[group], patch);
      Store._state = Object.assign({}, Store._state, { settings: s });
      S.set('settings', s);
      Store._emit();
    },

    setRuntime: function (patch) {
      Store._state = Object.assign({}, Store._state, { runtime: Object.assign({}, Store._state.runtime, patch) });
      Store._emit();
    },

    // ---- project mutation with undo history ----
    commitProject: function (mutator, opts) {
      const prev = Store._state.project;
      if (prev && (!opts || opts.history !== false)) {
        Store._history.push(U.deepClone({ project: prev }));
        if (Store._history.length > 60) Store._history.shift();
        Store._future = [];
      }
      const next = U.deepClone(prev) || null;
      const result = mutator(next);
      Store._state = Object.assign({}, Store._state, { project: result || next });
      Store._emit();
    },

    setProject: function (proj) {
      Store._history = []; Store._future = [];
      Store._state = Object.assign({}, Store._state, { project: proj });
      Store._emit();
    },

    canUndo: function () { return Store._history.length > 0; },
    canRedo: function () { return Store._future.length > 0; },

    undo: function () {
      if (!Store._history.length) return;
      Store._future.push({ project: U.deepClone(Store._state.project) });
      const snap = Store._history.pop();
      Store._state = Object.assign({}, Store._state, { project: snap.project });
      Store._emit();
    },

    redo: function () {
      if (!Store._future.length) return;
      Store._history.push({ project: U.deepClone(Store._state.project) });
      const snap = Store._future.pop();
      Store._state = Object.assign({}, Store._state, { project: snap.project });
      Store._emit();
    }
  };

  // React hook
  Store.useStore = function () {
    const React = window.React;
    const sub = React.useCallback(function (cb) { return Store.subscribe(cb); }, []);
    const get = React.useCallback(function () { return Store._state; }, []);
    return React.useSyncExternalStore(sub, get);
  };

  window.ASS.store = Store;
})();
