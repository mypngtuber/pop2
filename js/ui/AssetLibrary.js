/* ui/AssetLibrary.js — uploaded media library + pop effects palette */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const D = window.ASS.defaults;
  const Store = window.ASS.store;
  const Toast = window.ASS.toast;

  function AssetLibrary() {
    const st = Store.useStore();
    const proj = st.project;
    const rt = st.runtime;
    const fileRef = React.useRef(null);

    function onUpload(e) {
      const files = Array.from(e.target.files || []);
      if (!files.length || !proj) return;
      const map = Object.assign({}, rt.assetFiles);
      Store.commitProject(function (p) {
        files.forEach(function (f) {
          const id = U.uid('lib');
          const type = f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : f.type.startsWith('image') ? 'image' : 'other';
          p.assets.push({ id: id, name: f.name, type: type, uploaded: true, library: true, fileMeta: { name: f.name, size: f.size } });
          map[id] = { url: URL.createObjectURL(f), file: f };
        });
        return p;
      });
      Store.setRuntime({ assetFiles: map });
      Toast.success(files.length + ' asset(s) added.');
      e.target.value = '';
    }

    const libAssets = proj ? proj.assets.filter(function (a) { return a.library; }) : [];

    return h('div', { className: 'h-full flex flex-col min-h-0' },
      h('div', { className: 'flex items-center justify-between px-3 py-2 border-b border-edge' },
        h('div', { className: 'flex items-center gap-2 text-sm font-semibold' }, h(UI.Icon, { name: 'photo-film', className: 'text-accent text-xs' }), 'Asset Library'),
        h(UI.Button, { variant: 'outline', size: 'sm', onClick: function () { fileRef.current.click(); } }, h(UI.Icon, { name: 'plus' }), 'Add'),
        h('input', { ref: fileRef, type: 'file', multiple: true, accept: 'image/*,video/*,audio/*', className: 'hidden', onChange: onUpload })
      ),

      h('div', { className: 'flex-1 overflow-y-auto p-3 min-h-0' },
        libAssets.length === 0 ?
          h(UI.Empty, { icon: 'photo-film', title: 'No assets yet', hint: 'Add images, video, audio or SFX' }) :
          h('div', { className: 'grid grid-cols-2 gap-2' }, libAssets.map(function (a) {
            const rf = rt.assetFiles[a.id];
            return h('div', { key: a.id, className: 'group relative bg-panel2 border border-edge rounded-lg overflow-hidden' },
              h('div', { className: 'aspect-video bg-black/40 flex items-center justify-center' },
                a.type === 'image' && rf ? h('img', { src: rf.url, className: 'w-full h-full object-cover' }) :
                a.type === 'video' && rf ? h('video', { src: rf.url, className: 'w-full h-full object-cover', muted: true }) :
                h(UI.Icon, { name: a.type === 'audio' ? 'music' : 'file', className: 'text-2xl text-muted' })),
              h('div', { className: 'p-1.5' },
                h('p', { className: 'text-[11px] truncate' }, a.name),
                h('p', { className: 'text-[9px] text-muted' }, a.type + (a.fileMeta ? ' · ' + U.fmtBytes(a.fileMeta.size) : '')))
            );
          }))
      ),

      // Pop effects palette
      h('div', { className: 'border-t border-edge p-3' },
        h('p', { className: 'text-[10px] uppercase tracking-wide text-muted mb-2' }, 'Pop Effects'),
        h('div', { className: 'flex flex-wrap gap-1.5' }, D.POP_EFFECTS.map(function (fx) {
          return h('span', { key: fx.id, title: fx.desc, className: 'text-[10px] px-2 py-1 rounded-md bg-panel3 border border-edge text-slate-300 cursor-grab' },
            h(UI.Icon, { name: 'bolt', className: 'text-warn mr-1 text-[9px]' }), fx.name);
        }))
      )
    );
  }

  window.ASS.AssetLibrary = AssetLibrary;
})();
