/* services/projectService.js — project model, ASS caption builder, persistence */
(function () {
  const U = window.ASS.utils;
  const S = window.ASS.storage;
  const D = window.ASS.defaults;
  const P = {};

  P.newProject = function (name) {
    return {
      id: U.uid('proj'),
      name: name || D.SETTINGS.project.defaultName,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      video: null,            // {name,size,duration} — blob kept in runtime store
      analysis: null,         // Gemini result
      timeline: [],           // clips
      captions: [],           // editable caption segments
      assets: [],             // {id,name,type,searchQuery,reason,confident,uploaded,fileMeta}
      settingsOverrides: {}
    };
  };

  // ---------- Recent projects (metadata only in localStorage) ----------
  P.getRecent = function () { return S.get('recent', []); };

  P.touchRecent = function (proj) {
    let list = P.getRecent().filter(function (r) { return r.id !== proj.id; });
    list.unshift({ id: proj.id, name: proj.name, updatedAt: Date.now(), duration: proj.video && proj.video.duration });
    list = list.slice(0, 20);
    S.set('recent', list);
  };

  // ---------- Persist full project to IndexedDB (metadata + serializable state) ----------
  P.save = async function (proj) {
    proj.updatedAt = Date.now();
    // Store serializable snapshot (no raw blobs; media re-attached on load / kept in session)
    const snapshot = U.deepClone({
      id: proj.id, name: proj.name, createdAt: proj.createdAt, updatedAt: proj.updatedAt,
      video: proj.video, analysis: proj.analysis, timeline: proj.timeline,
      captions: proj.captions, assets: proj.assets, settingsOverrides: proj.settingsOverrides
    });
    await S.idbPut('projects', snapshot);
    P.touchRecent(proj);
    return true;
  };

  P.load = async function (id) { return S.idbGet('projects', id); };
  P.list = async function () { return S.idbAll('projects'); };
  P.delete = async function (id) {
    await S.idbDelete('projects', id);
    S.set('recent', P.getRecent().filter(function (r) { return r.id !== id; }));
  };

  // ---------- ASS subtitle builder (TikTok karaoke-style word highlight) ----------
  function toAssTime(sec) {
    const s = Math.max(0, sec || 0);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = Math.floor(s % 60);
    const cs = Math.floor((s * 100) % 100);
    return h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
  }
  function hexToAssColor(hex) {
    // ASS uses &HBBGGRR
    const h = (hex || '#FFFFFF').replace('#', '');
    const r = h.slice(0, 2), g = h.slice(2, 4), b = h.slice(4, 6);
    return '&H00' + b + g + r;
  }

  P.buildASS = function (captions, capCfg, render) {
    const res = (render.resolution || '1080x1920').split('x');
    const W = res[0], H = res[1];
    const all = hexToAssColor(capCfg.allWordsColor);
    const active = hexToAssColor(capCfg.activeWordColor);
    const outline = hexToAssColor(capCfg.strokeColor);

    const header = [
      '[Script Info]',
      'ScriptType: v4.00+',
      'PlayResX: ' + W, 'PlayResY: ' + H,
      'WrapStyle: 2',
      '',
      '[V4+ Styles]',
      'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
      'Style: Base,' + (capCfg.fontFamily.split(',')[0].replace(/['"]/g, '')) + ',' + capCfg.fontSize + ',' + all + ',' + active + ',' + outline + ',&H64000000,-1,0,0,0,100,100,0,0,1,' + capCfg.strokeWidth + ',2,' + (capCfg.position === 'center' ? '5' : capCfg.position === 'upper' ? '8' : '2') + ',60,60,180,1',
      '',
      '[Events]',
      'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
    ];

    const events = [];
    (captions || []).forEach(function (seg) {
      const words = seg.words && seg.words.length ? seg.words : [{ w: seg.text || '', start: seg.start, end: seg.end }];
      // Karaoke line: build a single dialogue line with \k timing per word
      let text = '';
      words.forEach(function (word) {
        const durCs = Math.max(1, Math.round(((word.end || word.start) - word.start) * 100));
        text += '{\\k' + durCs + '\\fscx100\\fscy100}' + (word.w || '') + ' ';
      });
      events.push('Dialogue: 0,' + toAssTime(seg.start) + ',' + toAssTime(seg.end) + ',Base,,0,0,0,,' + text.trim());
    });

    return header.join('\n') + '\n' + events.join('\n') + '\n';
  };

  // ---------- Convert Gemini analysis → editable timeline + captions ----------
  P.applyAnalysis = function (proj, analysis) {
    proj.analysis = analysis;
    proj.captions = (analysis.captions || []).map(function (c) {
      return {
        id: U.uid('cap'),
        start: c.start, end: c.end,
        words: (c.words || []).map(function (w) { return { w: w.w, start: w.start, end: w.end }; }),
        text: (c.words || []).map(function (w) { return w.w; }).join(' ')
      };
    });
    proj.timeline = (analysis.timeline || []).map(function (t) {
      return { id: U.uid('clip'), start: t.start, end: t.end, type: t.type || 'talk', note: t.note || '', track: 0 };
    });
    // Required assets
    proj.assets = (analysis.requiredAssets || []).map(function (a) {
      return {
        id: U.uid('asset'), name: a.name, type: a.type || 'other',
        searchQuery: a.searchQuery || '', reason: a.reason || '',
        confident: a.confident !== false, uploaded: false, fileMeta: null
      };
    });
    return proj;
  };

  window.ASS.projectService = P;
})();
