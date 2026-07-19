/* ui/SettingsView.js — all non-Gemini settings tabs */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const Store = window.ASS.store;

  const TABS = [
    { id: 'gemini', label: 'Gemini', icon: 'robot' },
    { id: 'caption', label: 'Captions', icon: 'closed-captioning' },
    { id: 'audio', label: 'Audio', icon: 'volume-high' },
    { id: 'vtuber', label: 'VTuber', icon: 'user-astronaut' },
    { id: 'render', label: 'Render', icon: 'film' },
    { id: 'project', label: 'Project', icon: 'folder' }
  ];

  function Row(props) {
    return h('div', { className: 'grid grid-cols-2 gap-3 items-center' },
      h('span', { className: 'text-sm text-slate-300' }, props.label), h('div', null, props.children));
  }

  function num(v) { return parseFloat(v); }

  function SettingsView() {
    const st = Store.useStore();
    const [tab, setTab] = React.useState('gemini');
    const s = st.settings;

    function setGroup(group, patch) { Store.setNestedSetting(group, patch); }

    function captionTab() {
      const c = s.caption;
      return h(UI.Panel, { title: 'Caption Style (TikTok)', icon: 'closed-captioning' },
        h('div', { className: 'space-y-3' },
          h(Row, { label: 'All words color (muted yellow)' }, h('input', { type: 'color', value: c.allWordsColor, onChange: function (e) { setGroup('caption', { allWordsColor: e.target.value }); }, className: 'h-9 w-full bg-panel2 rounded border border-edge' })),
          h(Row, { label: 'Active word color (bright yellow)' }, h('input', { type: 'color', value: c.activeWordColor, onChange: function (e) { setGroup('caption', { activeWordColor: e.target.value }); }, className: 'h-9 w-full bg-panel2 rounded border border-edge' })),
          h(Row, { label: 'Active word scale' }, h(UI.Input, { type: 'number', step: 0.01, value: c.activeScale, onChange: function (e) { setGroup('caption', { activeScale: num(e.target.value) }); } })),
          h(Row, { label: 'Font size' }, h(UI.Input, { type: 'number', value: c.fontSize, onChange: function (e) { setGroup('caption', { fontSize: num(e.target.value) }); } })),
          h(Row, { label: 'Font family (system fonts)' }, h(UI.Input, { value: c.fontFamily, onChange: function (e) { setGroup('caption', { fontFamily: e.target.value }); } })),
          h(Row, { label: 'Stroke width' }, h(UI.Input, { type: 'number', value: c.strokeWidth, onChange: function (e) { setGroup('caption', { strokeWidth: num(e.target.value) }); } })),
          h(Row, { label: 'Stroke color' }, h('input', { type: 'color', value: c.strokeColor, onChange: function (e) { setGroup('caption', { strokeColor: e.target.value }); }, className: 'h-9 w-full bg-panel2 rounded border border-edge' })),
          h(Row, { label: 'Position' }, h(UI.Select, { value: c.position, onChange: function (e) { setGroup('caption', { position: e.target.value }); } }, ['upper', 'center', 'lower'].map(function (p) { return h('option', { key: p, value: p }, p); }))),
          h(Row, { label: 'Max words / line' }, h(UI.Input, { type: 'number', value: c.maxWordsPerLine, onChange: function (e) { setGroup('caption', { maxWordsPerLine: num(e.target.value) }); } })),
          h(Row, { label: 'Support Arabic (RTL)' }, h(UI.Toggle, { checked: c.supportArabic, onChange: function (v) { setGroup('caption', { supportArabic: v }); } }))
        ));
    }

    function audioTab() {
      const a = s.audio;
      return h(UI.Panel, { title: 'Audio Settings', icon: 'volume-high' },
        h('div', { className: 'space-y-3' },
          h(Row, { label: 'BGM Treble (dB)' }, h(UI.Input, { type: 'number', value: a.bgmTreble, onChange: function (e) { setGroup('audio', { bgmTreble: num(e.target.value) }); } })),
          h(Row, { label: 'BGM Volume (dB)' }, h(UI.Input, { type: 'number', value: a.bgmVolume, onChange: function (e) { setGroup('audio', { bgmVolume: num(e.target.value) }); } })),
          h(Row, { label: 'BGM Volume range' }, h('span', { className: 'text-xs text-muted' }, a.bgmVolumeMin + ' to ' + a.bgmVolumeMax + ' dB')),
          h(Row, { label: 'Normalize voice' }, h(UI.Toggle, { checked: a.voiceNormalize, onChange: function (v) { setGroup('audio', { voiceNormalize: v }); } })),
          h('div', { className: 'border-t border-edge pt-3 mt-1' }, h('p', { className: 'text-[11px] text-muted mb-2' }, 'Audio sent to Gemini (compressed to reduce bandwidth)')),
          h(Row, { label: 'Sample rate (Hz)' }, h(UI.Input, { type: 'number', value: a.geminiSampleRate, onChange: function (e) { setGroup('audio', { geminiSampleRate: num(e.target.value) }); } })),
          h(Row, { label: 'Codec' }, h(UI.Select, { value: a.geminiCodec, onChange: function (e) { setGroup('audio', { geminiCodec: e.target.value }); } }, [['libopus', 'Opus'], ['aac', 'AAC'], ['libmp3lame', 'MP3']].map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); }))),
          h(Row, { label: 'Bitrate' }, h(UI.Input, { value: a.geminiBitrate, onChange: function (e) { setGroup('audio', { geminiBitrate: e.target.value }); } }))
        ));
    }

    function vtuberTab() {
      const v = s.vtuber;
      return h(UI.Panel, { title: 'VTuber Position & Chroma Key', icon: 'user-astronaut' },
        h('div', { className: 'space-y-3' },
          h(Row, { label: 'X' }, h(UI.Input, { type: 'number', step: 0.1, value: v.x, onChange: function (e) { setGroup('vtuber', { x: num(e.target.value) }); } })),
          h(Row, { label: 'Y' }, h(UI.Input, { type: 'number', step: 0.1, value: v.y, onChange: function (e) { setGroup('vtuber', { y: num(e.target.value) }); } })),
          h(Row, { label: 'Scale' }, h(UI.Input, { type: 'number', step: 0.1, value: v.scale, onChange: function (e) { setGroup('vtuber', { scale: num(e.target.value) }); } })),
          h(Row, { label: 'Chroma color' }, h(UI.Input, { value: v.chromaColor, onChange: function (e) { setGroup('vtuber', { chromaColor: e.target.value }); } })),
          h(Row, { label: 'Chroma similarity' }, h(UI.Input, { type: 'number', step: 0.01, value: v.chromaSimilarity, onChange: function (e) { setGroup('vtuber', { chromaSimilarity: num(e.target.value) }); } })),
          h(Row, { label: 'Chroma blend' }, h(UI.Input, { type: 'number', step: 0.01, value: v.chromaBlend, onChange: function (e) { setGroup('vtuber', { chromaBlend: num(e.target.value) }); } }))
        ));
    }

    function renderTab() {
      const r = s.render;
      return h(UI.Panel, { title: 'Render Settings', icon: 'film' },
        h('div', { className: 'space-y-3' },
          h(Row, { label: 'Resolution' }, h(UI.Select, { value: r.resolution, onChange: function (e) { setGroup('render', { resolution: e.target.value }); } }, ['1080x1920', '720x1280', '1080x1350'].map(function (o) { return h('option', { key: o, value: o }, o); }))),
          h(Row, { label: 'FPS' }, h(UI.Select, { value: r.fps, onChange: function (e) { setGroup('render', { fps: num(e.target.value) }); } }, [24, 30, 60].map(function (o) { return h('option', { key: o, value: o }, o + ' fps'); }))),
          h(Row, { label: 'Video bitrate' }, h(UI.Input, { value: r.videoBitrate, onChange: function (e) { setGroup('render', { videoBitrate: e.target.value }); } })),
          h(Row, { label: 'Preset' }, h(UI.Select, { value: r.preset, onChange: function (e) { setGroup('render', { preset: e.target.value }); } }, ['ultrafast', 'veryfast', 'faster', 'medium'].map(function (o) { return h('option', { key: o, value: o }, o); }))),
          h(Row, { label: 'Format' }, h('span', { className: 'text-xs text-muted' }, 'MP4 (H.264 + AAC)'))
        ));
    }

    function projectTab() {
      return h(UI.Panel, { title: 'Project & App', icon: 'folder' },
        h('div', { className: 'space-y-3' },
          h(Row, { label: 'Autosave' }, h(UI.Toggle, { checked: s.autosave, onChange: function (v) { Store.setSettings({ autosave: v }); } })),
          h(Row, { label: 'Autosave interval (s)' }, h(UI.Input, { type: 'number', value: s.autosaveInterval, onChange: function (e) { Store.setSettings({ autosaveInterval: num(e.target.value) }); } })),
          h(Row, { label: 'Theme' }, h(UI.Select, { value: s.theme, onChange: function (e) { Store.setSettings({ theme: e.target.value }); } }, [['dark', 'Dark'], ['midnight', 'Midnight']].map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); }))),
          h(Row, { label: 'Default project name' }, h(UI.Input, { value: s.project.defaultName, onChange: function (e) { setGroup('project', { defaultName: e.target.value }); } }))
        ));
    }

    const GeminiSettings = window.ASS.GeminiSettings;
    const content = tab === 'gemini' ? h(GeminiSettings) :
      tab === 'caption' ? captionTab() :
      tab === 'audio' ? audioTab() :
      tab === 'vtuber' ? vtuberTab() :
      tab === 'render' ? renderTab() : projectTab();

    return h('div', { className: 'h-full overflow-y-auto' },
      h('div', { className: 'max-w-3xl mx-auto p-6' },
        h('h2', { className: 'text-xl font-bold mb-1' }, 'Settings'),
        h('p', { className: 'text-sm text-muted mb-5' }, 'Configure Gemini, captions, audio, VTuber style, rendering and projects.'),
        h('div', { className: 'flex flex-wrap gap-1.5 mb-5' }, TABS.map(function (t) {
          const active = tab === t.id;
          return h('button', { key: t.id, onClick: function () { setTab(t.id); },
            className: 'flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm transition-colors ' + (active ? 'bg-accent text-white' : 'bg-panel3 text-slate-300 hover:bg-edge') },
            h(UI.Icon, { name: t.icon, className: 'text-xs' }), t.label);
        })),
        content
      )
    );
  }

  window.ASS.SettingsView = SettingsView;
})();
