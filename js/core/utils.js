/* core/utils.js — pure helpers */
(function () {
  const U = {};

  U.uid = function (prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  };

  U.clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };

  U.fmtTime = function (seconds) {
    if (isNaN(seconds) || seconds == null) return '00:00.0';
    const s = Math.max(0, seconds);
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    const t = Math.floor((s * 10) % 10);
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') + '.' + t;
  };

  U.fmtBytes = function (bytes) {
    if (!bytes) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i];
  };

  U.fmtDate = function (ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  U.debounce = function (fn, ms) {
    let t;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  };

  U.deepClone = function (obj) {
    return obj == null ? obj : JSON.parse(JSON.stringify(obj));
  };

  // Detect Arabic characters for RTL captions
  U.isArabic = function (text) {
    return /[\u0600-\u06FF\u0750-\u077F]/.test(text || '');
  };

  U.blobToBase64 = function (blob) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onloadend = function () { resolve(String(r.result).split(',')[1]); };
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  };

  U.readFileAsArrayBuffer = function (file) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      r.readAsArrayBuffer(file);
    });
  };

  U.download = function (blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  window.ASS.utils = U;
})();
