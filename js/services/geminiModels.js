/* services/geminiModels.js — live model discovery + Stable/Preview grouping
 * Uses the Gemini REST models.list endpoint. Never hardcodes the live list;
 * falls back to defaults registry only when auto-fetch is off or the call fails.
 */
(function () {
  const D = window.ASS.defaults;
  const BASE = 'https://generativelanguage.googleapis.com/v1beta';

  const M = {};

  // Determine if a model supports content generation.
  function supportsGenerate(model) {
    const methods = model.supportedGenerationMethods || [];
    return methods.indexOf('generateContent') !== -1;
  }

  // Classify a model id as preview or stable.
  function isPreview(id) {
    return /preview|exp|experimental/i.test(id);
  }

  // Strip the "models/" prefix.
  function cleanId(name) {
    return String(name || '').replace(/^models\//, '');
  }

  /**
   * Fetch the live model list for a key.
   * @returns {stable:[], preview:[], raw:[]}
   */
  M.fetchModels = async function (apiKey) {
    if (!apiKey) throw new Error('No API key provided.');
    const res = await fetch(BASE + '/models?key=' + encodeURIComponent(apiKey) + '&pageSize=200');
    if (!res.ok) {
      const txt = await res.text().catch(function () { return ''; });
      throw new Error('Model fetch failed (' + res.status + '): ' + txt.slice(0, 200));
    }
    const json = await res.json();
    const models = (json.models || []).filter(supportsGenerate);

    const stable = [];
    const preview = [];
    models.forEach(function (m) {
      const id = cleanId(m.name);
      const entry = {
        id: id,
        label: id,
        display: m.displayName || id,
        description: m.description || '',
        inputTokenLimit: m.inputTokenLimit,
        outputTokenLimit: m.outputTokenLimit
      };
      if (isPreview(id)) preview.push(entry); else stable.push(entry);
    });

    // Sort newest-ish first (rough: reverse alpha keeps 3.x above 2.x)
    const byId = function (a, b) { return b.id.localeCompare(a.id); };
    stable.sort(byId); preview.sort(byId);

    return { stable: stable, preview: preview, raw: models };
  };

  /** Merge live + fallback so the user's spec models always appear as options. */
  M.mergeWithFallback = function (live) {
    const seen = {};
    function merge(liveArr, fbArr) {
      const out = [];
      (liveArr || []).forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; out.push(m); } });
      (fbArr || []).forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; out.push(Object.assign({ fallback: true }, m)); } });
      return out;
    }
    return {
      stable: merge(live && live.stable, D.FALLBACK_MODELS.stable),
      preview: merge(live && live.preview, D.FALLBACK_MODELS.preview)
    };
  };

  M.fallbackGroups = function () {
    return {
      stable: D.FALLBACK_MODELS.stable.map(function (m) { return Object.assign({ fallback: true }, m); }),
      preview: D.FALLBACK_MODELS.preview.map(function (m) { return Object.assign({ fallback: true }, m); })
    };
  };

  /** Is a model id present in the given groups? */
  M.hasModel = function (groups, id) {
    if (!groups) return false;
    const all = (groups.stable || []).concat(groups.preview || []);
    return all.some(function (m) { return m.id === id; });
  };

  M.DEFAULT = D.DEFAULT_MODEL;

  window.ASS.geminiModels = M;
})();
