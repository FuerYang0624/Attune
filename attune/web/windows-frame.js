// The Windows host retains the system frame until this local page is ready.
// Browsers, macOS, Linux and non-WebView2 hosts keep their own window controls.
(() => {
  let connecting = false;
  async function connect() {
    const send = window.pywebview?.api?.attune_frame;
    if (connecting || !send) return;
    connecting = true;
    const controls = document.createElement('div');
    controls.id = 'windowControls';
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','窗口控制');
    const edge = document.createElement('div');
    edge.id = 'windowTopEdge';

    function button(command, label, path) {
      const el = document.createElement('button');
      el.type = 'button';
      el.title = label;
      el.setAttribute('aria-label', label);
      el.dataset.action = command;
      el.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + path + '"/></svg>';
      el.onclick = () => send(command);
      controls.append(el);
      return el;
    }
    button('minimize','最小化','M3 8.5h10');
    const square = 'M3.5 3.5h9v9h-9z';
    const toggle = button('toggle','最大化',square);
    button('close','关闭窗口','M3 3l10 10M13 3 3 13');
    function render({maximized}) {
      toggle.title = maximized ? '还原' : '最大化';
      toggle.setAttribute('aria-label',toggle.title);
      toggle.querySelector('path').setAttribute('d',maximized ?
        'M2.5 5.5h8v8h-8zM5.5 5.5v-3h8v8h-3' : square);
      edge.hidden = maximized;
    }
    let initial;
    try { initial = await send('attach'); } catch { return; }
    if (!initial) return;
    render(initial);
    document.body.classList.add('windows-frame');
    document.body.append(controls,edge);
    // Snap, taskbar and keyboard commands can also change the maximized state.
    let pending;
    window.addEventListener('resize', () => {
      clearTimeout(pending);
      pending = setTimeout(async () => {
        const state = await send('state');
        if (state) render(state);
      },80);
    });
    edge.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      send(e.clientX < 10 ? 'left' : e.clientX > innerWidth - 10 ? 'right' : 'top');
    };
    // Only empty header space initiates a system gesture. Dialogs and links
    // above those areas must keep their own pointer events.
    function titlebar(e) {
      const target = e.target;
      if (target.closest('button,a,input,select,summary,textarea,[role=button]')) return false;
      return target.closest('#stageNavBar,.sidebar .brand,html[data-settings-window] #prefsHandle') ||
        (target.id === 'sideDock' && e.clientY < 40) ||
        (target.closest('#immersiveOverlay') && !target.closest('.imm-top-actions,.ctx-menu,.imm-tuning-pop') && e.clientY < 40);
    }
    document.addEventListener('dblclick', e => {
      if (titlebar(e)) send('toggle');
    });
    document.addEventListener('contextmenu', e => {
      if (!titlebar(e)) return;
      e.preventDefault();
      send('menu');
    });
    document.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !titlebar(e)) return;
      // Wait for actual movement so a double click remains a double click.
      const drag = new AbortController();
      const stop = () => drag.abort();
      const options = {signal:drag.signal};
      window.addEventListener('pointerup',stop,options);
      window.addEventListener('pointercancel',stop,options);
      window.addEventListener('blur',stop,options);
      window.addEventListener('pointermove', move => {
        if (move.pointerId !== e.pointerId ||
            Math.hypot(move.clientX-e.clientX,move.clientY-e.clientY) < 3) return;
        stop();
        if (move.buttons & 1) send('move');
      },options);
    });
  }
  window.AttuneFrame = {connect};
  window.addEventListener('pywebviewready',connect);
  connect();
})();
