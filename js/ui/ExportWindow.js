/* ui/ExportWindow.js — render via ffmpeg.wasm and export MP4 */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;
  const Toast = window.ASS.toast;
  const FF = window.ASS.ffmpeg;
  const PS = window.ASS.projectService;

  function ExportWindow() {
    const st = Store.useStore();
    const proj = st.project;
    const rt = st.runtime;
    const r = st.render;

    function pushLog(line) {
      Store.set(function (s) { return { render: Object.assign({}, s.render, { log: s.render.log.concat([line]).slice(-200) }) }; });
    }

    async function doRender() {
      if (!proj) return Toast.warn('Open a project first.');
      if (!rt.videoFile) return Toast.error('No video loaded. Upload your VTuber clip in the Editor.');

      Store.set({ render: { status: 'rendering', progress: 0, log: ['Starting render…'], resultUrl: null } });
      try {
        await FF.load(function (m) { if (m && m.message) pushLog(m.message); });

        const ass = PS.buildASS(proj.captions || [], st.settings.caption, st.settings.render);

        // find a background asset if present
        let bgFile = null;
        const bg = (proj.assets || []).find(function (a) { return (a.type === 'background') && rt.assetFiles[a.id]; });
        if (bg) bgFile = rt.assetFiles[bg.id].file;

        const blob = await FF.render({
          videoFile: rt.videoFile,
          backgroundFile: bgFile,
          assContent: ass,
          vtuber: st.settings.vtuber,
          render: st.settings.render
        }, function (ratio) {
          Store.set(function (s) { return { render: Object.assign({}, s.render, { progress: ratio }) }; });
        }, pushLog);

        const url = URL.createObjectURL(blob);
        Store.set(function (s) { return { render: Object.assign({}, s.render, { status: 'done', progress: 1, resultUrl: url }) }; });
        Toast.success('Render complete — ' + U.fmtBytes(blob.size));
      } catch (err) {
        console.error(err);
        pushLog('ERROR: ' + err.message);
        Store.set(function (s) { return { render: Object.assign({}, s.render, { status: 'error' }) }; });
        Toast.error('Render failed: ' + err.message);
      }
    }

    function downloadResult() {
      if (!r.resultUrl) return;
      fetch(r.resultUrl).then(function (res) { return res.blob(); }).then(function (b) {
        U.download(b, (proj ? proj.name.replace(/\s+/g, '_') : 'short') + '.mp4');
      });
    }

    const busy = r.status === 'rendering';

    return h('div', { className: 'h-full overflow-y-auto' },
      h('div', { className: 'max-w-3xl mx-auto p-6 space-y-5' },
        h('h2', { className: 'text-xl font-bold' }, 'Export'),
        h('p', { className: 'text-sm text-muted' }, 'Render the final vertical Short with chroma-key, background, VTuber overlay and burned-in TikTok captions using in-browser FFmpeg.'),

        h(UI.Panel, { title: 'Render Configuration', icon: 'sliders' },
          h('div', { className: 'grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm' },
            h('div', null, h('p', { className: 'text-[11px] text-muted' }, 'Resolution'), h('p', { className: 'font-mono' }, st.settings.render.resolution)),
            h('div', null, h('p', { className: 'text-[11px] text-muted' }, 'FPS'), h('p', { className: 'font-mono' }, st.settings.render.fps)),
            h('div', null, h('p', { className: 'text-[11px] text-muted' }, 'Bitrate'), h('p', { className: 'font-mono' }, st.settings.render.videoBitrate)),
            h('div', null, h('p', { className: 'text-[11px] text-muted' }, 'Format'), h('p', { className: 'font-mono' }, 'MP4'))
          )
        ),

        h(UI.Panel, { title: 'Render', icon: 'film' },
          h('div', { className: 'flex items-center gap-3' },
            h(UI.Button, { variant: 'primary', size: 'lg', onClick: doRender, disabled: busy },
              h(UI.Icon, { name: busy ? 'spinner' : 'play', className: busy ? 'fa-spin' : '' }), busy ? 'Rendering…' : 'Render MP4'),
            r.status === 'done' ? h(UI.Button, { variant: 'ok', size: 'lg', onClick: downloadResult }, h(UI.Icon, { name: 'download' }), 'Download MP4') : null
          ),
          busy || r.status !== 'idle' ? h('div', { className: 'mt-4' },
            h('div', { className: 'flex justify-between text-[11px] mb-1' },
              h('span', { className: 'text-muted' }, r.status === 'error' ? 'Failed' : r.status === 'done' ? 'Complete' : 'Processing…'),
              h('span', { className: 'mono text-muted' }, Math.round(r.progress * 100) + '%')),
            h('div', { className: 'h-2 rounded-full bg-panel3 overflow-hidden' },
              h('div', { className: 'h-full rounded-full transition-all ' + (r.status === 'error' ? 'bg-danger' : 'bg-accent'), style: { width: (r.progress * 100) + '%' } }))
          ) : null,
          h('p', { className: 'text-[11px] text-warn mt-3' }, h(UI.Icon, { name: 'circle-info' }),
            ' In-browser rendering is best for Shorts ≤60s. Long or high-res clips may be slow or hit browser memory limits.')
        ),

        r.resultUrl ? h(UI.Panel, { title: 'Preview', icon: 'eye' },
          h('video', { src: r.resultUrl, controls: true, playsInline: true, className: 'w-full max-w-xs mx-auto rounded-lg' })
        ) : null,

        r.log.length ? h(UI.Panel, { title: 'FFmpeg Log', icon: 'terminal', bodyClass: 'p-0' },
          h('pre', { className: 'text-[10px] font-mono text-muted bg-black/40 p-3 max-h-48 overflow-y-auto whitespace-pre-wrap' }, r.log.join('\n'))
        ) : null
      )
    );
  }

  window.ASS.ExportWindow = ExportWindow;
})();
