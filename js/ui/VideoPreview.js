/* ui/VideoPreview.js — vertical Shorts preview with VTuber overlay + live caption */
(function () {
  const React = window.React;
  const h = React.createElement;
  const UI = window.ASS.ui;
  const U = window.ASS.utils;
  const Store = window.ASS.store;

  function findActiveCaption(caps, t) {
    for (let i = 0; i < caps.length; i++) {
      if (t >= caps[i].start && t <= caps[i].end) return caps[i];
    }
    return null;
  }

  function VideoPreview() {
    const st = Store.useStore();
    const proj = st.project;
    const rt = st.runtime;
    const videoRef = React.useRef(null);
    const [playing, setPlaying] = React.useState(false);
    const cap = st.settings.caption;
    const vt = st.settings.vtuber;

    React.useEffect(function () {
      const v = videoRef.current;
      if (!v) return;
      function onTime() { Store.set({ playhead: v.currentTime }); }
      function onPlay() { setPlaying(true); }
      function onPause() { setPlaying(false); }
      v.addEventListener('timeupdate', onTime);
      v.addEventListener('play', onPlay);
      v.addEventListener('pause', onPause);
      return function () { v.removeEventListener('timeupdate', onTime); v.removeEventListener('play', onPlay); v.removeEventListener('pause', onPause); };
    }, [rt.videoUrl]);

    // sync external playhead (timeline scrub)
    React.useEffect(function () {
      const v = videoRef.current;
      if (v && Math.abs(v.currentTime - st.playhead) > 0.3) { v.currentTime = st.playhead; }
    }, [st.playhead]);

    function toggle() {
      const v = videoRef.current; if (!v) return;
      if (v.paused) v.play(); else v.pause();
    }

    const activeCap = proj && proj.captions ? findActiveCaption(proj.captions, st.playhead) : null;

    // Caption render (word highlight)
    function renderCaption() {
      if (!activeCap) return null;
      const words = activeCap.words && activeCap.words.length ? activeCap.words : [{ w: activeCap.text, start: activeCap.start, end: activeCap.end }];
      const isAr = cap.supportArabic && U.isArabic(activeCap.text);
      const posClass = cap.position === 'upper' ? 'top-[12%]' : cap.position === 'center' ? 'top-1/2 -translate-y-1/2' : 'bottom-[16%]';
      return h('div', {
        dir: isAr ? 'rtl' : 'ltr',
        className: 'absolute left-0 right-0 px-6 flex flex-wrap justify-center gap-x-2 gap-y-1 ' + posClass,
        style: { fontFamily: cap.fontFamily }
      }, words.map(function (w, i) {
        const active = st.playhead >= w.start && st.playhead <= (w.end || w.start + 0.4);
        return h('span', {
          key: i,
          className: 'caption-word font-extrabold ' + (active ? 'active' : ''),
          style: {
            color: active ? cap.activeWordColor : cap.allWordsColor,
            fontSize: (cap.fontSize * 0.28) + 'px',
            WebkitTextStroke: (cap.strokeWidth * 0.4) + 'px ' + cap.strokeColor,
            textShadow: '0 2px 6px rgba(0,0,0,.6)',
            transform: active ? 'scale(' + cap.activeScale + ')' : 'scale(1)'
          }
        }, w.w);
      }));
    }

    return h('div', { className: 'h-full flex flex-col items-center justify-center bg-grid p-4 min-h-0' },
      h('div', { className: 'relative bg-black rounded-xl overflow-hidden shadow-2xl border border-edge', style: { aspectRatio: '9/16', height: '100%', maxHeight: '100%' } },
        rt.videoUrl ?
          h('video', { ref: videoRef, src: rt.videoUrl, className: 'w-full h-full object-contain', playsInline: true, 'webkit-playsinline': 'true' }) :
          h('div', { className: 'w-full h-full flex flex-col items-center justify-center text-muted' },
            h(UI.Icon, { name: 'film', className: 'text-4xl mb-3 opacity-30' }),
            h('p', { className: 'text-sm' }, 'No video loaded'),
            h('p', { className: 'text-xs opacity-60 mt-1' }, 'Upload a VTuber clip to begin')
          ),
        // VTuber position guide marker
        rt.videoUrl ? h('div', {
          className: 'absolute pointer-events-none border-2 border-accent2/50 rounded',
          style: {
            left: (vt.x / 1080 * 100) + '%', top: (vt.y / 1920 * 100) + '%',
            width: '10px', height: '10px', transform: 'translate(-50%,-50%)',
            boxShadow: '0 0 0 4px rgba(34,211,238,0.15)'
          },
          title: 'VTuber anchor (' + vt.x + ', ' + vt.y + ')'
        }) : null,
        renderCaption()
      ),

      // transport controls
      h('div', { className: 'mt-3 flex items-center gap-3' },
        h(UI.Button, { variant: 'ghost', size: 'icon', onClick: function () { Store.set({ playhead: Math.max(0, st.playhead - 5) }); }, title: '-5s' }, h(UI.Icon, { name: 'backward' })),
        h(UI.Button, { variant: 'primary', size: 'icon', onClick: toggle, disabled: !rt.videoUrl }, h(UI.Icon, { name: playing ? 'pause' : 'play' })),
        h(UI.Button, { variant: 'ghost', size: 'icon', onClick: function () { Store.set({ playhead: st.playhead + 5 }); }, title: '+5s' }, h(UI.Icon, { name: 'forward' })),
        h('span', { className: 'text-xs text-muted mono ml-2' }, U.fmtTime(st.playhead) + (proj && proj.video ? ' / ' + U.fmtTime(proj.video.duration) : ''))
      )
    );
  }

  window.ASS.VideoPreview = VideoPreview;
})();
