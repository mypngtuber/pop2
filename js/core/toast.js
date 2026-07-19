/* core/toast.js — lightweight global toast/notification bus */
(function () {
  const listeners = new Set();
  let seq = 0;

  const Toast = {
    subscribe: function (fn) { listeners.add(fn); return function () { listeners.delete(fn); }; },
    push: function (type, message, opts) {
      const t = Object.assign({ id: ++seq, type: type, message: message, ttl: 4200 }, opts || {});
      listeners.forEach(function (fn) { fn(t); });
      return t.id;
    },
    info: function (m, o) { return Toast.push('info', m, o); },
    success: function (m, o) { return Toast.push('success', m, o); },
    warn: function (m, o) { return Toast.push('warn', m, o); },
    error: function (m, o) { return Toast.push('error', m, o); }
  };

  window.ASS.toast = Toast;
})();
