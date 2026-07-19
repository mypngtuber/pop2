/* App.js — root component, layout, toasts, autosave */
(function () {
  const React = window.React;
  const ReactDOM = window.ReactDOM;
  const h = React.createElement;
  const Store = window.ASS.store;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Toast = window.ASS.toast;
  const PS = window.ASS.projectService;

  const HSplit = window.ASS.HSplit;
  const VSplit = window.ASS.VSplit;

  // ---------- Toast host ----------
  function ToastHost() {
    const [items, setItems] = React.useState([]);
    React.useEffect(function () {
      return Toast.subscribe(function (t) {
        setItems(function (prev) { return prev.concat([t]); });
        setTimeout(function () { setItems(function (prev) { return prev.filter(function (x) { return x.id !== t.id; }); }); }, t.ttl);
      });
    }, []);
    const styles = { info: 'border-accent/40 text-slate-100', success: 'border-ok/50', warn: 'border-warn/50', error: 'border-danger/50' };
    const icons = { info: 'circle-info', success: 'circle-check', warn: 'triangle-exclamation', error: 'circle-xmark' };
    const colors = { info: 'text-accent', success: 'text-ok', warn: 'text-warn', error: 'text-danger' };
    return h('div', { className: 'fixed bottom-4 right-4 z-[100] space-y-2 w-80 max-w-[90vw]' },
      items.map(function (t) {
        return h('div', { key: t.id, className: 'toast-enter flex items-start gap-2.5 bg-panel border rounded-xl px-3.5 py-3 shadow-xl ' + styles[t.type] },
          h(UI.Icon, { name: icons[t.type], className: colors[t.type] + ' mt-0.5' }),
          h('p', { className: 'text-sm flex-1' }, t.message),
          h('button', { onClick: function () { setItems(function (prev) { return prev.filter(function (x) { return x.id !== t.id; }); }); }, className: 'text-muted hover:text-slate-200' }, h(UI.Icon, { name: 'xmark', className: 'text-xs' }))
        );
      })
    );
  }

  // ---------- Editor layout (resizable panels) ----------
  function EditorLayout() {
    const AnalyzePanel = window.ASS.AnalyzePanel;
    const VideoPreview = window.ASS.VideoPreview;
    const Timeline = window.ASS.Timeline;
    const RequiredAssets = window.ASS.RequiredAssets;
    const AssetLibrary = window.ASS.AssetLibrary;
    const CaptionEditor = window.ASS.CaptionEditor;

    // Left panel: assets library + required assets (tabbed)
    const [leftTab, setLeftTab] = React.useState('required');
    const leftPanel = h('div', { className: 'h-full flex flex-col bg-panel border-r border-edge min-h-0' },
      h('div', { className: 'flex border-b border-edge' },
        ['required', 'library'].map(function (t) {
          return h('button', { key: t, onClick: function () { setLeftTab(t); },
            className: 'flex-1 py-2.5 text-xs font-medium ' + (leftTab === t ? 'text-accent border-b-2 border-accent' : 'text-muted hover:text-slate-300') },
            t === 'required' ? 'Required Assets' : 'Library');
        })),
      h('div', { className: 'flex-1 min-h-0' }, leftTab === 'required' ? h(RequiredAssets) : h(AssetLibrary))
    );

    // Right panel: caption editor
    const rightPanel = h('div', { className: 'h-full bg-panel border-l border-edge' }, h(CaptionEditor));

    // Center: analyze bar + preview (top) / timeline (bottom)
    const center = h('div', { className: 'h-full flex flex-col min-h-0' },
      h(AnalyzePanel),
      h('div', { className: 'flex-1 min-h-0' },
        h(VSplit, { initial: 200, min: 120, max: 460, bottom: h(Timeline) }, h(VideoPreview))
      )
    );

    return h(HSplit, { initial: 300, min: 220, max: 460, panel: leftPanel, panelClass: 'bg-panel' },
      h(HSplit, { side: 'right', initial: 300, min: 240, max: 460, panel: rightPanel }, center)
    );
  }

  function WelcomeView() {
    const createNew = function () { Store.set({ view: 'projects' }); };
    return h('div', { className: 'h-full flex items-center justify-center bg-grid p-6' },
      h('div', { className: 'text-center max-w-lg anim-in' },
        h('div', { className: 'w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-accent to-accent2 flex items-center justify-center shadow-xl shadow-accent/30' },
          h(UI.Icon, { name: 'clapperboard', className: 'text-3xl text-white' })),
        h('h1', { className: 'mt-5 text-2xl font-bold' }, 'AI Shorts Studio'),
        h('p', { className: 'mt-2 text-muted' }, 'AI-powered YouTube Shorts editor for your VTuber workflow. Upload a green-screen clip, let Gemini plan the edit, then render vertical Shorts with TikTok captions.'),
        h('div', { className: 'mt-6 flex items-center justify-center gap-3' },
          h(UI.Button, { variant: 'primary', size: 'lg', onClick: createNew }, h(UI.Icon, { name: 'folder-plus' }), 'Open Projects'),
          h(UI.Button, { variant: 'outline', size: 'lg', onClick: function () { Store.set({ view: 'settings' }); } }, h(UI.Icon, { name: 'key' }), 'Add API Key')
        ),
        h('div', { className: 'mt-8 grid grid-cols-3 gap-3 text-left' },
          [['wand-magic-sparkles', 'Gemini analysis'], ['closed-captioning', 'TikTok captions'], ['film', 'FFmpeg render']].map(function (f, i) {
            return h('div', { key: i, className: 'bg-panel border border-edge rounded-lg p-3' },
              h(UI.Icon, { name: f[0], className: 'text-accent mb-1' }),
              h('p', { className: 'text-xs text-slate-300' }, f[1]));
          }))
      )
    );
  }

  function App() {
    const st = Store.useStore();

    // Autosave
    React.useEffect(function () {
      if (!st.settings.autosave || !st.project) return;
      const iv = setInterval(function () {
        const p = Store.getState().project;
        if (p) PS.save(p);
      }, Math.max(5, st.settings.autosaveInterval) * 1000);
      return function () { clearInterval(iv); };
    }, [st.settings.autosave, st.settings.autosaveInterval, st.project && st.project.id]);

    // Keyboard shortcuts: undo/redo, space
    React.useEffect(function () {
      function onKey(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); Store.undo(); }
        else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); Store.redo(); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); const p = Store.getState().project; if (p) { PS.save(p); Toast.success('Saved.'); } }
      }
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, []);

    const TopBar = window.ASS.TopBar;
    const SettingsView = window.ASS.SettingsView;
    const ProjectManager = window.ASS.ProjectManager;
    const ExportWindow = window.ASS.ExportWindow;

    let body;
    if (st.view === 'settings') body = h(SettingsView);
    else if (st.view === 'projects') body = h(ProjectManager);
    else if (st.view === 'export') body = h(ExportWindow);
    else if (st.view === 'editor' && st.project) body = h(EditorLayout);
    else body = h(WelcomeView);

    return h('div', { className: 'h-full flex flex-col' },
      h(TopBar),
      h('main', { className: 'flex-1 min-h-0 overflow-hidden' }, body),
      h(ToastHost)
    );
  }

  window.ASS.mount = function () {
    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(h(App));
  };
})();
