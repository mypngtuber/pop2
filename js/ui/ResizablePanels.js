/* ui/ResizablePanels.js — horizontal & vertical resizable split containers */
(function () {
  const React = window.React;
  const h = React.createElement;

  // Horizontal split: [left | gutter | right]
  function HSplit(props) {
    const [w, setW] = React.useState(props.initial || 300);
    const dragging = React.useRef(false);
    const min = props.min || 180, max = props.max || 640;

    React.useEffect(function () {
      function move(e) {
        if (!dragging.current) return;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const container = dragging.current.getBoundingClientRect();
        let nw = props.side === 'right' ? (container.right - clientX) : (clientX - container.left);
        nw = Math.max(min, Math.min(max, nw));
        setW(nw);
      }
      function up() { dragging.current = false; document.body.style.cursor = ''; }
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      return function () { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    }, []);

    const containerRef = React.useRef(null);
    const gutter = h('div', {
      className: 'gutter-v w-1.5 shrink-0 bg-edge/40 hover:bg-accent transition-colors',
      onMouseDown: function () { dragging.current = containerRef.current; document.body.style.cursor = 'col-resize'; }
    });

    const panel = h('div', { style: { width: w + 'px' }, className: 'shrink-0 overflow-hidden ' + (props.panelClass || '') }, props.panel);
    const main = h('div', { className: 'flex-1 min-w-0 overflow-hidden ' + (props.mainClass || '') }, props.children);

    return h('div', { ref: containerRef, className: 'flex h-full min-h-0 ' + (props.className || '') },
      props.side === 'right' ? [main, gutter, panel] : [panel, gutter, main]
    );
  }

  // Vertical split: [top / gutter / bottom]
  function VSplit(props) {
    const [hgt, setH] = React.useState(props.initial || 220);
    const dragging = React.useRef(false);
    const containerRef = React.useRef(null);
    const min = props.min || 120, max = props.max || 520;

    React.useEffect(function () {
      function move(e) {
        if (!dragging.current) return;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const rect = containerRef.current.getBoundingClientRect();
        let nh = rect.bottom - clientY;
        nh = Math.max(min, Math.min(max, nh));
        setH(nh);
      }
      function up() { dragging.current = false; document.body.style.cursor = ''; }
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      return function () { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    }, []);

    return h('div', { ref: containerRef, className: 'flex flex-col h-full min-h-0 ' + (props.className || '') },
      h('div', { className: 'flex-1 min-h-0 overflow-hidden' }, props.children),
      h('div', {
        className: 'gutter-h h-1.5 shrink-0 bg-edge/40 hover:bg-accent transition-colors',
        onMouseDown: function () { dragging.current = true; document.body.style.cursor = 'row-resize'; }
      }),
      h('div', { style: { height: hgt + 'px' }, className: 'shrink-0 overflow-hidden ' + (props.bottomClass || '') }, props.bottom)
    );
  }

  window.ASS.HSplit = HSplit;
  window.ASS.VSplit = VSplit;
})();
