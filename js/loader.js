/*
 * AI Shorts Studio — module loader
 * Loads JSX/ES modules in dependency order, transpiles with Babel standalone,
 * and evaluates them. Each module attaches its exports onto window.ASS (namespace).
 */
(function () {
  window.ASS = window.ASS || {};

  // Modules in strict dependency order (bottom-up).
  const MODULES = [
    // --- core / infrastructure ---
    'js/core/utils.js',
    'js/core/storage.js',
    'js/core/toast.js',
    'js/core/defaults.js',
    // --- domain services ---
    'js/services/geminiModels.js',
    'js/services/geminiClient.js',
    'js/services/ffmpegService.js',
    'js/services/projectService.js',
    // --- state ---
    'js/state/store.js',
    // --- ui primitives ---
    'js/ui/primitives.js',
    'js/ui/ResizablePanels.js',
    // --- feature panels ---
    'js/ui/TopBar.js',
    'js/ui/VideoPreview.js',
    'js/ui/Timeline.js',
    'js/ui/AssetLibrary.js',
    'js/ui/RequiredAssets.js',
    'js/ui/CaptionEditor.js',
    'js/ui/SettingsView.js',
    'js/ui/GeminiSettings.js',
    'js/ui/ProjectManager.js',
    'js/ui/ExportWindow.js',
    'js/ui/AnalyzePanel.js',
    // --- root ---
    'js/App.js'
  ];

  async function fetchText(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load ' + url + ' (' + res.status + ')');
    return res.text();
  }

  function transpile(code, filename) {
    return Babel.transform(code, {
      presets: [['react', { runtime: 'classic' }], 'typescript'],
      filename,
      sourceMaps: 'inline',
      sourceFileName: filename
    }).code;
  }

  async function boot() {
    try {
      for (const mod of MODULES) {
        const src = await fetchText(mod);
        const compiled = transpile(src, mod);
        // Evaluate in global scope. Modules reference window.ASS.* directly.
        // eslint-disable-next-line no-eval
        (0, eval)(compiled + '\n//# sourceURL=' + mod);
      }
      const splash = document.getElementById('boot-splash');
      if (splash) splash.remove();
      window.ASS.mount();
    } catch (err) {
      console.error(err);
      const splash = document.getElementById('boot-splash');
      if (splash) {
        splash.innerHTML =
          '<div class="max-w-md text-center px-6">' +
          '<i class="fa-solid fa-triangle-exclamation text-3xl text-danger"></i>' +
          '<h1 class="mt-4 text-lg font-bold">Failed to start</h1>' +
          '<p class="mt-2 text-sm text-muted">' + (err && err.message ? err.message : err) + '</p>' +
          '</div>';
      }
    }
  }

  boot();
})();
