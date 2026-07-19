/* ui/Timeline.js — multi-track timeline editor with drag + scrub */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;

  const TYPE_COLORS = {
    hook: '#22d3ee', talk: '#7c5cff', punchline: '#f59e0b', cta: '#22c55e', broll: '#ec4899'
  };

  function Timeline() {
    const st = Store.useStore();
    const proj = st.project;
    const trackRef = React.useRef(null);
    const dur = (proj && proj.video && proj.video.duration) || 60;
    const [zoom, setZoom] = React.useState(1);
    const pxPerSec = 12 * zoom;

    function seekFromEvent(e) {
      const rect = trackRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) + trackRef.current.scrollLeft;
      const t = U.clamp(x / pxPerSec, 0, dur);
      Store.set({ playhead: t });
    }

    if (!proj) {
      return h('div', { className: 'h-full flex items-center justify-center text-muted text-sm' }, 'Open a project to edit the timeline.');
    }

    const clips = proj.timeline || [];
    const caps = proj.captions || [];

    function ruler() {
      const marks = [];
      for (let s = 0; s <= dur; s += (zoom < 1 ? 5 : 1)) {
        marks.push(h('div', { key: s, className: 'absolute top-0 h-full border-l border-edge/40', style: { left: (s * pxPerSec) + 'px' } },
          h('span', { className: 'absolute top-0.5 left-1 text-[9px] text-muted mono' }, U.fmtTime(s))));
      }
      return marks;
    }

    function clipEl(c) {
      const left = c.start * pxPerSec;
      const width = Math.max(8, (c.end - c.start) * pxPerSec);
      const color = TYPE_COLORS[c.type] || '#7c5cff';
      return h('div', {
        key: c.id,
        draggable: true,
        onClick: function () { Store.set({ playhead: c.start }); },
        className: 'tl-clip absolute top-1 h-9 rounded-md px-2 flex items-center overflow-hidden text-[11px] font-medium text-white/90 border border-white/10',
        style: { left: left + 'px', width: width + 'px', background: color + '33', borderLeft: '3px solid ' + color },
        title: c.type + ' — ' + (c.note || '')
      }, h('span', { className: 'truncate' }, c.type.toUpperCase()), c.note ? h('span', { className: 'truncate opacity-60 ml-1' }, '· ' + c.note) : null);
    }

    function capEl(c) {
      const left = c.start * pxPerSec;
      const width = Math.max(6, (c.end - c.start) * pxPerSec);
      const sel = st.selectedCaptionId === c.id;
      return h('div', {
        key: c.id,
        onClick: function () { Store.set({ selectedCaptionId: c.id, playhead: c.start }); },
        className: 'tl-clip absolute top-1 h-7 rounded px-1.5 flex items-center overflow-hidden text-[10px] cursor-pointer border ' + (sel ? 'border-accent bg-accent/25' : 'border-edge bg-panel3'),
        style: { left: left + 'px', width: width + 'px' }
      }, h('span', { className: 'truncate text-slate-200' }, c.text));
    }

    return h('div', { className: 'h-full flex flex-col bg-panel min-h-0' },
      h('div', { className: 'flex items-center justify-between px-3 py-2 border-b border-edge' },
        h('div', { className: 'flex items-center gap-2 text-sm font-semibold' }, h(UI.Icon, { name: 'timeline', className: 'text-accent text-xs' }), 'Timeline'),
        h('div', { className: 'flex items-center gap-2' },
          h('span', { className: 'text-[10px] text-muted' }, 'Zoom'),
          h('input', { type: 'range', min: 0.5, max: 4, step: 0.25, value: zoom, onChange: function (e) { setZoom(parseFloat(e.target.value)); }, className: 'w-24' })
        )
      ),

      h('div', { ref: trackRef, className: 'flex-1 overflow-auto relative min-h-0', onClick: seekFromEvent },
        h('div', { className: 'relative', style: { width: (dur * pxPerSec + 60) + 'px', minWidth: '100%' } },
          // ruler
          h('div', { className: 'relative h-5 border-b border-edge' }, ruler()),
          // Scene / timeline track
          h('div', { className: 'relative h-11 border-b border-edge/60' },
            h('div', { className: 'absolute left-1 top-0.5 text-[9px] text-muted uppercase tracking-wide z-10' }, 'Scenes'),
            clips.map(clipEl)),
          // Caption track
          h('div', { className: 'relative h-9 border-b border-edge/60' },
            h('div', { className: 'absolute left-1 top-0.5 text-[9px] text-muted uppercase tracking-wide z-10' }, 'Captions'),
            caps.map(capEl)),
          // playhead
          h('div', { className: 'absolute top-0 bottom-0 w-0.5 bg-accent2 z-20 pointer-events-none', style: { left: (st.playhead * pxPerSec) + 'px' } },
            h('div', { className: 'w-2.5 h-2.5 -ml-1 rounded-full bg-accent2' }))
        )
      )
    );
  }

  window.ASS.Timeline = Timeline;
})();
