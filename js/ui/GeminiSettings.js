/* ui/GeminiSettings.js — full Gemini settings: keys CRUD, test, model select, auto-fetch */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;
  const Toast = window.ASS.toast;
  const GM = window.ASS.geminiModels;
  const GC = window.ASS.geminiClient;

  function GeminiSettings() {
    const st = Store.useStore();
    const g = st.settings.gemini;
    const [newName, setNewName] = React.useState('');
    const [newKey, setNewKey] = React.useState('');
    const [testing, setTesting] = React.useState(null);
    const [fetching, setFetching] = React.useState(false);
    const [groups, setGroups] = React.useState(st.runtime.modelGroups ? GM.mergeWithFallback(st.runtime.modelGroups) : GM.fallbackGroups());

    const activeKey = g.keys.find(function (k) { return k.id === g.activeKeyId; });

    function saveGemini(patch) { Store.setNestedSetting('gemini', patch); }

    function addKey() {
      if (!newKey.trim()) return Toast.warn('Enter an API key.');
      const key = { id: U.uid('key'), name: newName.trim() || ('Key ' + (g.keys.length + 1)), key: newKey.trim(), createdAt: Date.now() };
      const keys = g.keys.concat([key]);
      saveGemini({ keys: keys, activeKeyId: g.activeKeyId || key.id });
      setNewName(''); setNewKey('');
      Toast.success('API key added.');
    }

    function renameKey(id) {
      const name = prompt('Rename API key:');
      if (name == null) return;
      saveGemini({ keys: g.keys.map(function (k) { return k.id === id ? Object.assign({}, k, { name: name.trim() || k.name }) : k; }) });
    }

    function deleteKey(id) {
      if (!confirm('Delete this API key?')) return;
      const keys = g.keys.filter(function (k) { return k.id !== id; });
      const activeId = g.activeKeyId === id ? (keys[0] ? keys[0].id : null) : g.activeKeyId;
      saveGemini({ keys: keys, activeKeyId: activeId });
      Toast.info('API key deleted.');
    }

    async function testKey(k) {
      setTesting(k.id);
      try { await GC.testConnection(k.key); Toast.success('“' + k.name + '” connected successfully.'); }
      catch (e) { Toast.error('“' + k.name + '” failed: ' + e.message); }
      finally { setTesting(null); }
    }

    async function fetchModels() {
      if (!activeKey) return Toast.warn('Select an active API key first.');
      setFetching(true);
      try {
        const live = await GM.fetchModels(activeKey.key);
        Store.setRuntime({ modelGroups: live });
        const merged = GM.mergeWithFallback(live);
        setGroups(merged);
        // Keep user's model if still available; else fallback to default
        if (!GM.hasModel(merged, g.model)) {
          saveGemini({ model: GM.DEFAULT });
          Toast.warn('Selected model unavailable — switched to ' + GM.DEFAULT + '.');
        } else {
          Toast.success('Loaded ' + (live.stable.length + live.preview.length) + ' available models.');
        }
      } catch (e) { Toast.error('Fetch failed: ' + e.message); setGroups(GM.fallbackGroups()); }
      finally { setFetching(false); }
    }

    React.useEffect(function () {
      if (g.autoFetchModels && activeKey && !st.runtime.modelGroups) { fetchModels(); }
    }, [g.activeKeyId, g.autoFetchModels]);

    function ModelGroup(props) {
      return h('div', { className: 'mb-3' },
        h('div', { className: 'flex items-center gap-2 mb-1.5' },
          h(UI.Badge, { tone: props.tone }, props.title),
          h('span', { className: 'text-[10px] text-muted' }, props.list.length + ' models')),
        h('div', { className: 'space-y-1' }, props.list.map(function (m) {
          const active = g.model === m.id;
          return h('button', { key: m.id, onClick: function () { saveGemini({ model: m.id }); },
            className: 'w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-colors ' +
              (active ? 'border-accent bg-accent/10 text-accent' : 'border-edge bg-panel2 hover:border-accent/40') },
            h('span', { className: 'flex items-center gap-2' },
              h(UI.Icon, { name: active ? 'circle-check' : 'circle', className: 'text-xs' }),
              h('span', { className: 'font-mono text-[13px]' }, m.label || m.id),
              m.note ? h(UI.Badge, { tone: 'accent' }, m.note) : null,
              m.fallback ? h('span', { className: 'text-[9px] text-muted' }, '(fallback)') : null),
            active ? h('span', { className: 'text-[10px]' }, 'Active') : null);
        })));
    }

    return h('div', { className: 'space-y-5' },
      // ---- API Keys ----
      h(UI.Panel, { title: 'API Keys', icon: 'key' },
        h('div', { className: 'space-y-2 mb-4' },
          g.keys.length === 0 ? h(UI.Empty, { icon: 'key', title: 'No API keys', hint: 'Add a Gemini API key to begin' }) :
          g.keys.map(function (k) {
            const isActive = k.id === g.activeKeyId;
            return h('div', { key: k.id, className: 'flex items-center gap-2 p-2.5 rounded-lg border ' + (isActive ? 'border-accent/50 bg-accent/5' : 'border-edge bg-panel2') },
              h('button', { onClick: function () { saveGemini({ activeKeyId: k.id }); }, title: 'Set active',
                className: 'shrink-0 ' + (isActive ? 'text-accent' : 'text-muted hover:text-slate-300') },
                h(UI.Icon, { name: isActive ? 'circle-dot' : 'circle' })),
              h('div', { className: 'flex-1 min-w-0' },
                h('div', { className: 'flex items-center gap-2' }, h('span', { className: 'text-sm font-medium truncate' }, k.name), isActive ? h(UI.Badge, { tone: 'ok' }, 'Active') : null),
                h('p', { className: 'text-[11px] text-muted mono' }, k.key.slice(0, 6) + '••••••••' + k.key.slice(-4))),
              h(UI.Button, { variant: 'ghost', size: 'icon', title: 'Test', onClick: function () { testKey(k); }, disabled: testing === k.id },
                h(UI.Icon, { name: testing === k.id ? 'spinner' : 'plug', className: testing === k.id ? 'fa-spin' : '' })),
              h(UI.Button, { variant: 'ghost', size: 'icon', title: 'Rename', onClick: function () { renameKey(k.id); } }, h(UI.Icon, { name: 'pen' })),
              h(UI.Button, { variant: 'ghost', size: 'icon', title: 'Delete', onClick: function () { deleteKey(k.id); } }, h(UI.Icon, { name: 'trash', className: 'text-danger' }))
            );
          })
        ),
        h('div', { className: 'grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-end' },
          h(UI.Field, { label: 'Name' }, h(UI.Input, { value: newName, placeholder: 'My key', onChange: function (e) { setNewName(e.target.value); } })),
          h(UI.Field, { label: 'API Key' }, h(UI.Input, { value: newKey, type: 'password', placeholder: 'AIza…', onChange: function (e) { setNewKey(e.target.value); } })),
          h(UI.Button, { variant: 'primary', onClick: addKey }, h(UI.Icon, { name: 'plus' }), 'Add')
        ),
        h('p', { className: 'text-[11px] text-muted mt-2' }, h(UI.Icon, { name: 'shield-halved', className: 'mr-1' }),
          'Keys are stored locally in your browser and sent only to Google. This is a personal browser tool.')
      ),

      // ---- Model selection ----
      h(UI.Panel, { title: 'Gemini Model', icon: 'microchip',
        actions: h(UI.Button, { variant: 'outline', size: 'sm', onClick: fetchModels, disabled: fetching || !activeKey },
          h(UI.Icon, { name: fetching ? 'spinner' : 'rotate', className: fetching ? 'fa-spin' : '' }), 'Refresh') },
        h('label', { className: 'flex items-center justify-between p-3 rounded-lg bg-panel2 border border-edge mb-4' },
          h('div', null,
            h('span', { className: 'text-sm font-medium' }, 'Automatically fetch latest models'),
            h('p', { className: 'text-[11px] text-muted mt-0.5' }, 'Loads live models from the API, grouped Stable / Preview, hides unsupported, keeps your selection.')),
          h(UI.Toggle, { checked: g.autoFetchModels, onChange: function (v) { saveGemini({ autoFetchModels: v }); if (v) fetchModels(); } })
        ),
        h(ModelGroup, { title: 'Stable', tone: 'ok', list: groups.stable }),
        h(ModelGroup, { title: 'Preview', tone: 'warn', list: groups.preview }),
        h('p', { className: 'text-[11px] text-muted mt-2' },
          'Current: ', h('span', { className: 'font-mono text-slate-300' }, g.model),
          '. If it becomes unavailable, the app auto-switches to ', h('span', { className: 'font-mono' }, GM.DEFAULT), ' and notifies you.')
      )
    );
  }

  window.ASS.GeminiSettings = GeminiSettings;
})();
