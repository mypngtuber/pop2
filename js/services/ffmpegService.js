/* services/ffmpegService.js — ffmpeg.wasm 0.11 + single-thread core (core-st)
 * WORKS WITHOUT SharedArrayBuffer / COOP-COEP headers (verified in this environment).
 * Handles: lazy load, audio extraction+compression, and final render.
 */
(function () {
  const U = window.ASS.utils;
  const F = { _ff: null, _loading: null, loaded: false };

  // Single-thread core — the key to avoiding SharedArrayBuffer entirely.
  const CORE_ST_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-st@0.11.1/dist/ffmpeg-core.js';

  F.isSupported = function () {
    return !!(window.FFmpeg && window.FFmpeg.createFFmpeg && typeof WebAssembly !== 'undefined');
  };

  F.load = async function (onLog) {
    if (F.loaded) return F._ff;
    if (F._loading) return F._loading;
    if (!window.FFmpeg || !window.FFmpeg.createFFmpeg) throw new Error('FFmpeg library not available.');

    const createFFmpeg = window.FFmpeg.createFFmpeg;
    const ff = createFFmpeg({
      log: false,
      corePath: CORE_ST_URL,
      mainName: 'main',
      logger: function (m) { if (onLog && m && m.message) onLog(m); }
    });

    F._loading = ff.load().then(function () {
      F._ff = ff; F.loaded = true; F._loading = null;
      return ff;
    }).catch(function (e) {
      F._loading = null;
      throw new Error('Failed to load FFmpeg core: ' + (e && e.message ? e.message : e));
    });
    return F._loading;
  };

  F.fetchFile = function (data) {
    return window.FFmpeg.fetchFile(data);
  };

  /**
   * Extract + compress audio for Gemini.
   * @returns {blob, base64, mimeType}
   */
  F.extractAudio = async function (videoFile, audioCfg, onProgress) {
    const ff = await F.load();
    const inName = 'in_' + U.uid('v') + '.bin';
    const outName = 'out_' + U.uid('a') + '.ogg';

    ff.FS('writeFile', inName, await F.fetchFile(videoFile));
    if (onProgress) ff.setProgress(function (p) { onProgress(U.clamp(p.ratio || 0, 0, 1)); });

    const sr = String((audioCfg && audioCfg.geminiSampleRate) || 16000);
    const codec = (audioCfg && audioCfg.geminiCodec) || 'libopus';
    const br = (audioCfg && audioCfg.geminiBitrate) || '24k';

    await ff.run(
      '-i', inName,
      '-vn',
      '-ac', '1',
      '-ar', sr,
      '-c:a', codec,
      '-b:a', br,
      outName
    );

    const data = ff.FS('readFile', outName);
    const blob = new Blob([data.buffer], { type: 'audio/ogg' });
    const base64 = await U.blobToBase64(blob);

    if (onProgress) ff.setProgress(function () {});
    try { ff.FS('unlink', inName); ff.FS('unlink', outName); } catch (e) {}

    return { blob: blob, base64: base64, mimeType: 'audio/ogg' };
  };

  /**
   * Build filter_complex for chroma key + positioning + background.
   */
  F.buildRenderArgs = function (opts) {
    const r = opts.render;
    const v = opts.vtuber;
    const res = (r.resolution || '1080x1920').split('x');
    const W = parseInt(res[0], 10), H = parseInt(res[1], 10);

    const scaleFactor = U.clamp((v.scale || 100) / 100, 0.2, 4);

    const filters = [];
    if (opts.bgName) {
      filters.push('[1:v]scale=' + W + ':' + H + ':force_original_aspect_ratio=increase,crop=' + W + ':' + H + '[bg]');
    } else {
      filters.push('color=c=0x101018:s=' + W + 'x' + H + ':d=1[bg]');
    }
    filters.push(
      '[0:v]chromakey=' + (v.chromaColor || '0x00FF00') + ':' + (v.chromaSimilarity || 0.18) + ':' + (v.chromaBlend || 0.06) + '[ck]'
    );
    filters.push('[ck]scale=iw*' + scaleFactor + ':ih*' + scaleFactor + '[vt]');
    filters.push('[bg][vt]overlay=' + Math.round((v.x || W / 2) - (W * scaleFactor / 2)) + ':' + Math.round((v.y || H / 2) - (H * scaleFactor / 2)) + ':shortest=1[outv]');

    return { W: W, H: H, filter: filters.join(';') };
  };

  /**
   * Render final video. chroma-key + bg + audio + burned-in ASS captions.
   */
  F.render = async function (opts, onProgress, onLog) {
    const ff = await F.load(onLog);
    const jobId = U.uid('job');
    const written = [];

    function w(name, data) { ff.FS('writeFile', name, data); written.push(name); }

    const vName = 'v_' + jobId + '.bin';
    w(vName, await F.fetchFile(opts.videoFile));

    const args = ['-i', vName];
    let bgName = null;
    if (opts.backgroundFile) {
      bgName = 'bg_' + jobId + '.bin';
      w(bgName, await F.fetchFile(opts.backgroundFile));
      args.push('-i', bgName);
    }

    const built = F.buildRenderArgs({ render: opts.render, vtuber: opts.vtuber, bgName: bgName });
    let vmap = '[outv]';

    if (opts.assContent) {
      const assName = 'subs_' + jobId + '.ass';
      w(assName, new TextEncoder().encode(opts.assContent));
      built.filter += ';' + vmap + 'ass=' + assName + '[outv2]';
      vmap = '[outv2]';
    }

    args.push('-filter_complex', built.filter);
    args.push('-map', vmap);
    args.push('-map', '0:a?');

    const outName = 'export_' + jobId + '.mp4';
    args.push(
      '-c:v', 'libx264',
      '-preset', opts.render.preset || 'veryfast',
      '-b:v', opts.render.videoBitrate || '8M',
      '-pix_fmt', 'yuv420p',
      '-r', String(opts.render.fps || 30),
      '-c:a', 'aac', '-b:a', '128k',
      '-shortest',
      outName
    );

    if (onProgress) ff.setProgress(function (p) { onProgress(U.clamp(p.ratio || 0, 0, 1)); });
    await ff.run.apply(ff, args);

    const data = ff.FS('readFile', outName);
    const blob = new Blob([data.buffer], { type: 'video/mp4' });

    if (onProgress) ff.setProgress(function () {});
    written.concat([outName]).forEach(function (n) { try { ff.FS('unlink', n); } catch (e) {} });
    return blob;
  };

  /** Get media duration via a hidden <video> element (browser side). */
  F.probeDuration = function (file) {
    return new Promise(function (resolve) {
      const url = URL.createObjectURL(file);
      const el = document.createElement('video');
      el.preload = 'metadata';
      el.onloadedmetadata = function () { URL.revokeObjectURL(url); resolve(el.duration || 0); };
      el.onerror = function () { URL.revokeObjectURL(url); resolve(0); };
      el.src = url;
    });
  };

  window.ASS.ffmpeg = F;
})();
