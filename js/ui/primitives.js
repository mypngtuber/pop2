/* ui/primitives.js — reusable UI components */
(function () {
  const React = window.React;
  const h = React.createElement;
  const P = {};

  P.Button = function (props) {
    const variant = props.variant || 'default';
    const size = props.size || 'md';
    const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed select-none';
    const variants = {
      default: 'bg-panel3 hover:bg-edge text-slate-200 border border-edge',
      primary: 'bg-accent hover:bg-accent/85 text-white shadow-lg shadow-accent/20',
      ghost: 'hover:bg-panel3 text-slate-300',
      danger: 'bg-danger/90 hover:bg-danger text-white',
      ok: 'bg-ok/90 hover:bg-ok text-white',
      outline: 'border border-edge hover:border-accent hover:text-accent text-slate-300'
    };
    const sizes = { sm: 'text-xs px-2.5 py-1.5', md: 'text-sm px-3.5 py-2', lg: 'text-base px-5 py-2.5', icon: 'p-2 w-9 h-9' };
    return h('button', Object.assign({}, props, {
      className: [base, variants[variant], sizes[size], props.className || ''].join(' '),
      children: undefined
    }), props.children);
  };

  P.Icon = function (props) {
    return h('i', { className: 'fa-solid fa-' + props.name + ' ' + (props.className || '') });
  };

  P.Panel = function (props) {
    return h('section', { className: 'bg-panel border border-edge rounded-xl ' + (props.className || '') },
      props.title ? h('header', { className: 'flex items-center justify-between px-4 py-2.5 border-b border-edge' },
        h('div', { className: 'flex items-center gap-2 text-sm font-semibold text-slate-200' },
          props.icon ? h(P.Icon, { name: props.icon, className: 'text-accent text-xs' }) : null,
          props.title),
        props.actions || null
      ) : null,
      h('div', { className: props.bodyClass || 'p-4' }, props.children)
    );
  };

  P.Field = function (props) {
    return h('label', { className: 'block ' + (props.className || '') },
      h('span', { className: 'block text-xs font-medium text-muted mb-1.5' }, props.label),
      props.children,
      props.hint ? h('span', { className: 'block text-[11px] text-muted/70 mt-1' }, props.hint) : null
    );
  };

  P.Input = function (props) {
    return h('input', Object.assign({}, props, {
      className: 'w-full bg-panel2 border border-edge rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40 ' + (props.className || '')
    }));
  };

  P.Select = function (props) {
    return h('select', Object.assign({}, props, {
      className: 'w-full bg-panel2 border border-edge rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-accent focus:outline-none ' + (props.className || ''),
      children: undefined
    }), props.children);
  };

  P.Toggle = function (props) {
    return h('button', {
      onClick: props.onChange ? function () { props.onChange(!props.checked); } : undefined,
      className: 'relative inline-flex h-5 w-9 items-center rounded-full transition-colors ' + (props.checked ? 'bg-accent' : 'bg-edge')
    }, h('span', { className: 'inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ' + (props.checked ? 'translate-x-4.5' : 'translate-x-1'), style: { transform: props.checked ? 'translateX(18px)' : 'translateX(3px)' } }));
  };

  P.Badge = function (props) {
    const tones = {
      accent: 'bg-accent/15 text-accent border-accent/30',
      ok: 'bg-ok/15 text-ok border-ok/30',
      warn: 'bg-warn/15 text-warn border-warn/30',
      danger: 'bg-danger/15 text-danger border-danger/30',
      muted: 'bg-panel3 text-muted border-edge'
    };
    return h('span', { className: 'inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded border ' + (tones[props.tone || 'muted']) },
      props.children);
  };

  P.Modal = function (props) {
    if (!props.open) return null;
    return h('div', { className: 'fixed inset-0 z-50 flex items-center justify-center p-4', onMouseDown: props.onClose },
      h('div', { className: 'absolute inset-0 bg-black/70 backdrop-blur-sm' }),
      h('div', {
        className: 'relative anim-in bg-panel border border-edge rounded-2xl shadow-2xl w-full ' + (props.width || 'max-w-lg') + ' max-h-[88vh] overflow-hidden flex flex-col',
        onMouseDown: function (e) { e.stopPropagation(); }
      },
        h('header', { className: 'flex items-center justify-between px-5 py-3.5 border-b border-edge' },
          h('h3', { className: 'font-semibold text-slate-100' }, props.title),
          h('button', { onClick: props.onClose, className: 'text-muted hover:text-slate-200' }, h(P.Icon, { name: 'xmark' }))
        ),
        h('div', { className: 'p-5 overflow-y-auto' }, props.children),
        props.footer ? h('footer', { className: 'flex justify-end gap-2 px-5 py-3.5 border-t border-edge' }, props.footer) : null
      )
    );
  };

  P.Empty = function (props) {
    return h('div', { className: 'flex flex-col items-center justify-center text-center py-10 text-muted' },
      h(P.Icon, { name: props.icon || 'inbox', className: 'text-3xl mb-3 opacity-40' }),
      h('p', { className: 'text-sm' }, props.title),
      props.hint ? h('p', { className: 'text-xs mt-1 opacity-70' }, props.hint) : null
    );
  };

  window.ASS.ui = P;
})();
