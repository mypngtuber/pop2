/* ui/TopBar.js — top navigation / toolbar */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const Store = window.ASS.store;
  const PS = window.ASS.projectService;
  const Toast = window.ASS.toast;

  function TopBar() {
    const st = Store.useStore();
    const proj = st.project;

    function nav(view) { Store.set({ view: view }); }

    async function saveNow() {
      if (!proj) return Toast.warn('No project open.');
      await PS.save(proj);
      Toast.success('Project saved.');
    }

    const NavBtn = function (p) {
      const active = st.view === p.view;
      return h('button', {
        onClick: function () { nav(p.view); },
        className: 'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ' +
          (active ? 'bg-accent/15 text-accent' : 'text-slate-300 hover:bg-panel3')
      }, h(UI.Icon, { name: p.icon, className: 'text-xs' }), h('span', { className: 'hidden md:inline' }, p.label));
    };

    return h('header', { className: 'h-14 shrink-0 flex items-center justify-between px-4 border-b border-edge bg-panel/80 backdrop-blur' },
      h('div', { className: 'flex items-center gap-3' },
        h('div', { className: 'w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent2 flex items-center justify-center shadow-lg shadow-accent/30' },
          h(UI.Icon, { name: 'clapperboard', className: 'text-white' })),
        h('div', { className: 'leading-tight' },
          h('h1', { className: 'text-sm font-bold' }, 'AI Shorts Studio'),
          h('p', { className: 'text-[10px] text-muted' }, proj ? proj.name : 'VTuber Shorts Editor')
        )
      ),

      h('nav', { className: 'flex items-center gap-1' },
        h(NavBtn, { view: 'editor', icon: 'wand-magic-sparkles', label: 'Editor' }),
        h(NavBtn, { view: 'projects', icon: 'folder-open', label: 'Projects' }),
        h(NavBtn, { view: 'export', icon: 'file-export', label: 'Export' }),
        h(NavBtn, { view: 'settings', icon: 'gear', label: 'Settings' })
      ),

      h('div', { className: 'flex items-center gap-1.5' },
        h(UI.Button, { variant: 'ghost', size: 'icon', title: 'Undo', disabled: !Store.canUndo(), onClick: Store.undo }, h(UI.Icon, { name: 'rotate-left' })),
        h(UI.Button, { variant: 'ghost', size: 'icon', title: 'Redo', disabled: !Store.canRedo(), onClick: Store.redo }, h(UI.Icon, { name: 'rotate-right' })),
        h('div', { className: 'w-px h-6 bg-edge mx-1' }),
        h(UI.Button, { variant: 'outline', size: 'sm', onClick: saveNow }, h(UI.Icon, { name: 'floppy-disk' }), 'Save')
      )
    );
  }

  window.ASS.TopBar = TopBar;
})();
