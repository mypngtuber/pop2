/* ui/CaptionEditor.js — edit caption text & timing for the selected segment */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;

  function CaptionEditor() {
    const st = Store.useStore();
    const proj = st.project;
    const caps = (proj && proj.captions) || [];
    const sel = caps.find(function (c) { return c.id === st.selectedCaptionId; });

    function update(id, patch) {
      Store.commitProject(function (p) {
        const c = p.captions.find(function (x) { return x.id === id; });
        if (c) {
          Object.assign(c, patch);
          if (patch.text != null) {
            c.words = patch.text.split(/\s+/).filter(Boolean).map(function (w, i, arr) {
              const span = (c.end - c.start) / Math.max(1, arr.length);
              return { w: w, start: +(c.start + i * span).toFixed(2), end: +(c.start + (i + 1) * span).toFixed(2) };
            });
          }
        }
        return p;
      });
    }

    function addCaption() {
      Store.commitProject(function (p) {
        const t = st.playhead;
        const nc = { id: U.uid('cap'), start: +t.toFixed(2), end: +(t + 1.5).toFixed(2), text: 'New caption', words: [{ w: 'New', start: t, end: t + 0.7 }, { w: 'caption', start: t + 0.7, end: t + 1.5 }] };
        p.captions.push(nc);
        p.captions.sort(function (a, b) { return a.start - b.start; });
        return p;
      });
    }

    function removeCaption(id) {
      Store.commitProject(function (p) { p.captions = p.captions.filter(function (c) { return c.id !== id; }); return p; });
      Store.set({ selectedCaptionId: null });
    }

    return h('div', { className: 'h-full flex flex-col min-h-0' },
      h('div', { className: 'flex items-center justify-between px-3 py-2 border-b border-edge' },
        h('div', { className: 'flex items-center gap-2 text-sm font-semibold' }, h(UI.Icon, { name: 'closed-captioning', className: 'text-accent text-xs' }), 'Caption Editor'),
        h(UI.Button, { variant: 'outline', size: 'sm', onClick: addCaption, disabled: !proj }, h(UI.Icon, { name: 'plus' }), 'Add')
      ),

      h('div', { className: 'flex-1 overflow-y-auto p-3 min-h-0' },
        !sel ?
          h(UI.Empty, { icon: 'hand-pointer', title: 'Select a caption', hint: 'Click a caption on the timeline to edit' }) :
          h('div', { className: 'space-y-3' },
            h(UI.Field, { label: 'Text (Arabic & English supported)' },
              h('textarea', {
                dir: U.isArabic(sel.text) ? 'rtl' : 'ltr',
                value: sel.text, rows: 3,
                onChange: function (e) { update(sel.id, { text: e.target.value }); },
                className: 'w-full bg-panel2 border border-edge rounded-lg px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none'
              })),
            h('div', { className: 'grid grid-cols-2 gap-2' },
              h(UI.Field, { label: 'Start (s)' }, h(UI.Input, { type: 'number', step: 0.05, value: sel.start, onChange: function (e) { update(sel.id, { start: parseFloat(e.target.value) || 0 }); } })),
              h(UI.Field, { label: 'End (s)' }, h(UI.Input, { type: 'number', step: 0.05, value: sel.end, onChange: function (e) { update(sel.id, { end: parseFloat(e.target.value) || 0 }); } }))
            ),
            h('div', { className: 'text-[11px] text-muted' }, sel.words.length + ' word(s) · ' + U.fmtTime(sel.end - sel.start) + ' duration'),
            h(UI.Button, { variant: 'danger', size: 'sm', onClick: function () { removeCaption(sel.id); } }, h(UI.Icon, { name: 'trash' }), 'Delete Caption')
          )
      ),

      caps.length ? h('div', { className: 'border-t border-edge p-2 max-h-40 overflow-y-auto' },
        caps.map(function (c) {
          return h('button', { key: c.id, onClick: function () { Store.set({ selectedCaptionId: c.id, playhead: c.start }); },
            className: 'w-full text-left px-2 py-1.5 rounded text-[11px] mb-1 flex items-center gap-2 ' + (c.id === st.selectedCaptionId ? 'bg-accent/15 text-accent' : 'hover:bg-panel3 text-slate-300') },
            h('span', { className: 'mono text-muted' }, U.fmtTime(c.start)),
            h('span', { className: 'truncate flex-1' }, c.text));
        })
      ) : null
    );
  }

  window.ASS.CaptionEditor = CaptionEditor;
})();
