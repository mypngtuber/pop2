/* ui/AnalyzePanel.js — upload video → extract audio → Gemini analysis pipeline */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;
  const Toast = window.ASS.toast;
  const FF = window.ASS.ffmpeg;
  const GC = window.ASS.geminiClient;
  const PS = window.ASS.projectService;
  const GM = window.ASS.geminiModels;

  function activeKey(st) {
    const g = st.settings.gemini;
    const k = g.keys.find(function (x) { return x.id === g.activeKeyId; });
    return k ? k.key : null;
  }

  function AnalyzePanel() {
    const st = Store.useStore();
    const proj = st.project;
    const fileRef = React.useRef(null);
    const an = st.analysis;

    async function ensureModelValid() {
      // If auto-fetch on and we have model groups, verify current model still exists.
      const g = st.settings.gemini;
      if (!g.autoFetchModels) return g.model;
      const key = activeKey(st);
      if (!key) return g.model;
      let groups = st.runtime.modelGroups;
      if (!groups) {
        try { groups = await GM.fetchModels(key); Store.setRuntime({ modelGroups: groups }); } catch (e) { return g.model; }
      }
      if (!GM.hasModel(groups, g.model)) {
        Store.setNestedSetting('gemini', { model: GM.DEFAULT });
        Toast.warn('Model "' + g.model + '" is unavailable. Switched to default (' + GM.DEFAULT + ').');
        return GM.DEFAULT;
      }
      return g.model;
    }

    async function onVideo(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      e.target.value = '';

      // Create project if none
      let p = proj;
      if (!p) { p = PS.newProject(file.name.replace(/\.[^.]+$/, '')); Store.setProject(p); }

      const duration = await FF.probeDuration(file);
      const url = URL.createObjectURL(file);
      Store.setRuntime({ videoFile: file, videoUrl: url });
      Store.commitProject(function (pp) { pp.video = { name: file.name, size: file.size, duration: duration }; return pp; }, { history: false });
      Toast.success('Loaded ' + file.name + ' (' + U.fmtTime(duration) + ')');
    }

    async function runAnalysis() {
      const key = activeKey(st);
      if (!key) { Toast.error('Add & select a Gemini API key in Settings first.'); Store.set({ view: 'settings' }); return; }
      if (!st.runtime.videoFile) { Toast.error('Upload a video first.'); return; }

      try {
        Store.set({ analysis: { status: 'extracting', progress: 0, stage: 'Loading FFmpeg…' } });
        await FF.load();

        Store.set({ analysis: { status: 'extracting', progress: 0.1, stage: 'Extracting & compressing audio…' } });
        const audio = await FF.extractAudio(st.runtime.videoFile, st.settings.audio, function (r) {
          Store.set({ analysis: { status: 'extracting', progress: 0.1 + r * 0.4, stage: 'Extracting audio… ' + Math.round(r * 100) + '%' } });
        });
        Store.setRuntime({ audio: audio });

        const model = await ensureModelValid();

        Store.set({ analysis: { status: 'analyzing', progress: 0.6, stage: 'Gemini analyzing speech (' + model + ')…' } });
        const result = await GC.analyzeAudio({
          apiKey: key, model: model,
          audioBase64: audio.base64, mimeType: audio.mimeType,
          durationSec: proj && proj.video ? Math.round(proj.video.duration) : undefined
        });

        Store.set({ analysis: { status: 'done', progress: 1, stage: 'Analysis complete.' } });
        Store.commitProject(function (pp) { return PS.applyAnalysis(pp, result); }, { history: false });
        Toast.success('Analysis complete — ' + (result.requiredAssets || []).length + ' assets, ' + (result.captions || []).length + ' captions.');
      } catch (err) {
        console.error(err);
        Store.set({ analysis: { status: 'error', progress: 0, stage: (err && err.message) || 'Analysis failed.' } });
        Toast.error((err && err.message) || 'Analysis failed.');
      }
    }

    const busy = an.status === 'extracting' || an.status === 'analyzing';
    const hasVideo = !!st.runtime.videoUrl;

    return h('div', { className: 'p-3 border-b border-edge bg-panel2/40' },
      h('div', { className: 'flex items-center gap-2' },
        h(UI.Button, { variant: hasVideo ? 'outline' : 'primary', size: 'sm', onClick: function () { fileRef.current.click(); }, disabled: busy },
          h(UI.Icon, { name: 'upload' }), hasVideo ? 'Replace Video' : 'Upload VTuber Video'),
        h(UI.Button, { variant: 'primary', size: 'sm', onClick: runAnalysis, disabled: busy || !hasVideo },
          h(UI.Icon, { name: busy ? 'spinner' : 'wand-magic-sparkles', className: busy ? 'fa-spin' : '' }), 'Analyze with AI'),
        h('input', { ref: fileRef, type: 'file', accept: 'video/*', className: 'hidden', onChange: onVideo })
      ),
      busy || an.status === 'done' || an.status === 'error' ?
        h('div', { className: 'mt-2' },
          h('div', { className: 'flex items-center justify-between text-[11px] mb-1' },
            h('span', { className: an.status === 'error' ? 'text-danger' : 'text-muted' }, an.stage),
            h('span', { className: 'text-muted mono' }, Math.round(an.progress * 100) + '%')),
          h('div', { className: 'h-1.5 rounded-full bg-panel3 overflow-hidden' },
            h('div', { className: 'h-full rounded-full transition-all ' + (an.status === 'error' ? 'bg-danger' : 'bg-accent'), style: { width: (an.progress * 100) + '%' } }))
        ) : null
    );
  }

  window.ASS.AnalyzePanel = AnalyzePanel;
})();
