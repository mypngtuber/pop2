/* ui/RequiredAssets.js — Gemini-suggested required assets with upload buttons */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;
  const Toast = window.ASS.toast;
  const PS = window.ASS.projectService;

  function AssetRow(props) {
    const a = props.asset;
    const rt = Store.getState().runtime;
    const inputRef = React.useRef(null);
    const rf = rt.assetFiles[a.id];

    function onFile(e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const map = Object.assign({}, Store.getState().runtime.assetFiles);
      if (map[a.id] && map[a.id].url) URL.revokeObjectURL(map[a.id].url);
      map[a.id] = { url: URL.createObjectURL(f), file: f };
      Store.setRuntime({ assetFiles: map });
      Store.commitProject(function (p) {
        const t = p.assets.find(function (x) { return x.id === a.id; });
        if (t) { t.uploaded = true; t.fileMeta = { name: f.name, size: f.size }; }
        return p;
      });
      Toast.success('Uploaded: ' + a.name);
      e.target.value = '';
    }

    function search() {
      window.open('https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(a.searchQuery || a.name), '_blank');
    }

    return h('div', { className: 'bg-panel2 border rounded-lg p-3 ' + (a.uploaded ? 'border-ok/40' : a.confident ? 'border-edge' : 'border-warn/40') },
      h('div', { className: 'flex items-start justify-between gap-2' },
        h('div', { className: 'min-w-0' },
          h('div', { className: 'flex items-center gap-2 flex-wrap' },
            h('span', { className: 'text-sm font-semibold truncate' }, a.name),
            h(UI.Badge, { tone: 'accent' }, a.type),
            a.uploaded ? h(UI.Badge, { tone: 'ok' }, 'Uploaded') : (a.confident ? null : h(UI.Badge, { tone: 'warn' }, 'Manual'))
          ),
          a.searchQuery ? h('p', { className: 'text-[11px] text-muted mt-1' }, h('span', { className: 'text-slate-400' }, 'Query: '), a.searchQuery) : null,
          a.reason ? h('p', { className: 'text-[11px] text-muted/80 mt-0.5 italic' }, a.reason) : null,
          a.uploaded && a.fileMeta ? h('p', { className: 'text-[10px] text-ok mt-1' }, h(UI.Icon, { name: 'check' }), ' ' + a.fileMeta.name + ' · ' + U.fmtBytes(a.fileMeta.size)) : null
        )
      ),
      h('div', { className: 'flex gap-1.5 mt-2.5' },
        h(UI.Button, { variant: a.uploaded ? 'outline' : 'primary', size: 'sm', onClick: function () { inputRef.current.click(); } },
          h(UI.Icon, { name: 'upload' }), a.uploaded ? 'Replace' : 'Upload'),
        a.searchQuery ? h(UI.Button, { variant: 'ghost', size: 'sm', onClick: search }, h(UI.Icon, { name: 'magnifying-glass' }), 'Find') : null,
        h('input', { ref: inputRef, type: 'file', className: 'hidden', accept: 'image/*,video/*,audio/*', onChange: onFile })
      )
    );
  }

  function RequiredAssets() {
    const st = Store.useStore();
    const proj = st.project;
    const assets = proj ? proj.assets.filter(function (a) { return !a.library; }) : [];
    const pending = assets.filter(function (a) { return !a.uploaded; });
    const uncertain = assets.filter(function (a) { return !a.confident && !a.uploaded; });

    function autoGenerateTimeline() {
      if (pending.length) return Toast.warn(pending.length + ' asset(s) still need uploading.');
      Toast.success('Timeline generated from assets & analysis.');
      Store.set({ view: 'editor' });
    }

    return h('div', { className: 'h-full flex flex-col min-h-0' },
      h('div', { className: 'flex items-center justify-between px-3 py-2 border-b border-edge' },
        h('div', { className: 'flex items-center gap-2 text-sm font-semibold' }, h(UI.Icon, { name: 'clipboard-list', className: 'text-accent text-xs' }), 'Required Assets'),
        assets.length ? h(UI.Badge, { tone: pending.length ? 'warn' : 'ok' }, (assets.length - pending.length) + '/' + assets.length) : null
      ),

      h('div', { className: 'flex-1 overflow-y-auto p-3 space-y-2 min-h-0' },
        assets.length === 0 ?
          h(UI.Empty, { icon: 'clipboard-list', title: 'No required assets', hint: 'Run AI analysis to detect needed assets' }) :
          [
            uncertain.length ? h('div', { key: 'warn', className: 'text-[11px] text-warn bg-warn/10 border border-warn/25 rounded-lg p-2 mb-1' },
              h(UI.Icon, { name: 'triangle-exclamation' }), ' ' + uncertain.length + ' asset(s) require manual upload (Gemini was not confident).') : null,
            assets.map(function (a) { return h(AssetRow, { key: a.id, asset: a }); })
          ]
      ),

      assets.length ? h('div', { className: 'border-t border-edge p-3' },
        h(UI.Button, { variant: 'primary', className: 'w-full', disabled: pending.length > 0, onClick: autoGenerateTimeline },
          h(UI.Icon, { name: 'wand-magic-sparkles' }), pending.length ? (pending.length + ' remaining') : 'Auto-Generate Timeline')
      ) : null
    );
  }

  window.ASS.RequiredAssets = RequiredAssets;
})();
