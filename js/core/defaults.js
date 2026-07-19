/* core/defaults.js — default settings & VTuber editing style presets */
(function () {
  const D = {};

  // ---- Gemini fallback model registry (used when auto-fetch disabled or fails) ----
  // NOTE: names come from the user's spec; live API fetch overrides these when enabled.
  D.DEFAULT_MODEL = 'gemini-3.5-flash';

  D.FALLBACK_MODELS = {
    stable: [
      { id: 'gemini-3.5-flash', label: 'gemini-3.5-flash', note: 'Default' },
      { id: 'gemini-3.1-flash-lite', label: 'gemini-3.1-flash-lite' },
      { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
      { id: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite' }
    ],
    preview: [
      { id: 'gemini-3-flash-preview', label: 'gemini-3-flash-preview' },
      { id: 'gemini-3.1-pro-preview', label: 'gemini-3.1-pro-preview' }
    ]
  };

  // ---- Default VTuber editing style ----
  D.SETTINGS = {
    version: 3,
    theme: 'dark',
    autosave: true,
    autosaveInterval: 20, // seconds

    gemini: {
      keys: [],                 // [{id,name,key,createdAt}]
      activeKeyId: null,
      model: D.DEFAULT_MODEL,
      autoFetchModels: true
    },

    caption: {
      style: 'tiktok',
      allWordsColor: '#E6C200',   // muted yellow
      activeWordColor: '#FFE200', // bright yellow
      activeScale: 1.18,
      fontFamily: 'Cairo, Inter, sans-serif',
      fontSize: 64,
      strokeWidth: 6,
      strokeColor: '#000000',
      position: 'lower',          // upper | center | lower
      maxWordsPerLine: 4,
      supportArabic: true
    },

    audio: {
      // Background music defaults from spec
      bgmTreble: -24,           // dB (treble EQ)
      bgmVolumeMin: -30,        // dB
      bgmVolumeMax: -25,        // dB
      bgmVolume: -27,           // dB (working value)
      voiceNormalize: true,
      // audio sent to Gemini
      geminiSampleRate: 16000,
      geminiCodec: 'libopus',
      geminiBitrate: '24k'
    },

    render: {
      resolution: '1080x1920',  // vertical Shorts
      fps: 30,
      videoBitrate: '8M',
      preset: 'veryfast',
      format: 'mp4',
      previewScale: 0.5
    },

    vtuber: {
      // Default positioning from spec (canvas coordinate space, 1080x1920)
      x: 547.5,
      y: 1363.2,
      scale: 206.1,
      chromaColor: '0x00FF00',
      chromaSimilarity: 0.18,
      chromaBlend: 0.06
    },

    project: {
      defaultName: 'Untitled Short'
    }
  };

  // ---- Predefined pop effects (spec: "Use my predefined pop effects when appropriate") ----
  D.POP_EFFECTS = [
    { id: 'pop_scale', name: 'Scale Pop', desc: 'Quick scale-in bounce', kind: 'scale' },
    { id: 'pop_shake', name: 'Shake', desc: 'Emphasis shake', kind: 'shake' },
    { id: 'pop_flash', name: 'Flash', desc: 'White flash accent', kind: 'flash' },
    { id: 'pop_zoom', name: 'Zoom Punch', desc: 'Punch-in zoom', kind: 'zoom' },
    { id: 'pop_slide', name: 'Slide In', desc: 'Slide from edge', kind: 'slide' }
  ];

  D.ASSET_TYPES = ['image', 'video', 'audio', 'sticker', 'meme', 'sound_effect', 'background', 'bgm', 'other'];

  window.ASS.defaults = D;
})();
