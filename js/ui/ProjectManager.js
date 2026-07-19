/* ui/ProjectManager.js — create / open / delete projects, recent list */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;
  const Toast = window.ASS.toast;
  const PS = window.ASS.projectService;

  function ProjectManager() {
    const st = Store.useStore();
    const [list, setList] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    async function refresh() {
      setLoading(true);
      const all = await PS.list();
      all.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
      setList(all);
      setLoading(false);
    }
    React.useEffect(function () { refresh(); }, []);

    function createNew() {
      const name = prompt('Project name:', st.settings.project.defaultName);
      if (name == null) return;
      const p = PS.newProject(name.trim() || undefined);
      Store.setProject(p);
      Store.setRuntime({ videoFile: null, videoUrl: null, audio: null, assetFiles: {} });
      Store.set({ view: 'editor', analysis: { status: 'idle', progress: 0, stage: '' } });
      PS.save(p);
      Toast.success('Created “' + p.name + '”.');
    }

    async function open(id) {
      const p = await PS.load(id);
      if (!p) return Toast.error('Project not found.');
      Store.setProject(p);
      Store.setRuntime({ videoFile: null, videoUrl: null, audio: null, assetFiles: {} });
      Store.set({ view: 'editor' });
      Toast.info('Opened “' + p.name + '”. Re-upload media if needed (blobs aren’t persisted).');
    }

    async function del(id, e) {
      e.stopPropagation();
      if (!confirm('Delete this project permanently?')) return;
      await PS.delete(id);
      refresh();
      Toast.info('Project deleted.');
    }

    return h('div', { className: 'h-full overflow-y-auto' },
      h('div', { className: 'max-w-4xl mx-auto p-6' },
        h('div', { className: 'flex items-center justify-between mb-5' },
          h('div', null,
            h('h2', { className: 'text-xl font-bold' }, 'Projects'),
            h('p', { className: 'text-sm text-muted' }, 'Manage your VTuber Shorts projects.')),
          h(UI.Button, { variant: 'primary', onClick: createNew }, h(UI.Icon, { name: 'plus' }), 'New Project')
        ),

        loading ? h('div', { className: 'text-center text-muted py-10' }, h(UI.Icon, { name: 'spinner', className: 'fa-spin mr-2' }), 'Loading…') :
        list.length === 0 ? h(UI.Empty, { icon: 'folder-open', title: 'No projects yet', hint: 'Create your first Shorts project' }) :
        h('div', { className: 'grid sm:grid-cols-2 lg:grid-cols-3 gap-3' }, list.map(function (p) {
          return h('div', { key: p.id, onClick: function () { open(p.id); },
            className: 'group cursor-pointer bg-panel border border-edge rounded-xl p-4 hover:border-accent/50 transition-all' },
            h('div', { className: 'flex items-start justify-between' },
              h('div', { className: 'w-10 h-10 rounded-lg bg-accent/15 flex items-center justify-center' }, h(UI.Icon, { name: 'clapperboard', className: 'text-accent' })),
              h('button', { onClick: function (e) { del(p.id, e); }, className: 'opacity-0 group-hover:opacity-100 text-muted hover:text-danger transition-opacity' }, h(UI.Icon, { name: 'trash' }))),
            h('h3', { className: 'mt-3 font-semibold truncate' }, p.name),
            h('div', { className: 'flex items-center gap-2 mt-1 text-[11px] text-muted' },
              h('span', null, U.fmtDate(p.updatedAt)),
              p.video ? h('span', null, '· ' + U.fmtTime(p.video.duration)) : null),
            h('div', { className: 'flex gap-1.5 mt-3' },
              p.captions && p.captions.length ? h(UI.Badge, { tone: 'accent' }, p.captions.length + ' caps') : null,
              p.assets && p.assets.length ? h(UI.Badge, { tone: 'muted' }, p.assets.length + ' assets') : null,
              p.analysis ? h(UI.Badge, { tone: 'ok' }, 'Analyzed') : null)
          );
        }))
      )
    );
  }

  window.ASS.ProjectManager = ProjectManager;
})();
