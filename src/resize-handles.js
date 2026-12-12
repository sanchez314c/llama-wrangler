// Resize grab strips on the visible rounded panel edge + compositor-chrome class.
// Only active where the app draws its own shadow and the system resize border is off
// (see src/shared/windowChrome.js). Pure math lives in src/shared/windowResize.js,
// loaded before this file; both are also require()d by the main process and tests.

(function () {
  'use strict';

  const api = window.electronAPI;
  const chrome = api ? api.windowChrome : 'app';
  const platform = api ? api.platform : 'unknown';

  // Compositor chrome (Hyprland): the window IS the panel — no margin, no CSS shadow.
  if (api && api.windowChrome === 'compositor') {
    document.documentElement.classList.add('compositor-chrome');
  }

  function usesAppDrawnResize(platform, chrome) {
    return chrome === 'app' && (platform === 'linux' || platform === 'win32');
  }
  if (!api || !usesAppDrawnResize(platform, chrome)) return;

  // Must match body padding (the shadow margin) in index.html.
  const PANEL_INSET = 40;
  const EDGE = 8;
  const CORNER = 18;
  const MIN_SIZE = { width: 900, height: 600 }; // matches minWidth/minHeight in main.js

  const CURSORS = {
    top: 'ns-resize',
    bottom: 'ns-resize',
    left: 'ew-resize',
    right: 'ew-resize',
    'top-left': 'nwse-resize',
    'bottom-right': 'nwse-resize',
    'top-right': 'nesw-resize',
    'bottom-left': 'nesw-resize'
  };

  function placement(edge) {
    const near = PANEL_INSET - EDGE / 2;
    const cornerNear = PANEL_INSET - CORNER / 2;
    const inset = PANEL_INSET + CORNER / 2;
    switch (edge) {
      case 'top':
        return { top: near, left: inset, right: inset, height: EDGE };
      case 'bottom':
        return { bottom: near, left: inset, right: inset, height: EDGE };
      case 'left':
        return { left: near, top: inset, bottom: inset, width: EDGE };
      case 'right':
        return { right: near, top: inset, bottom: inset, width: EDGE };
      case 'top-left':
        return { top: cornerNear, left: cornerNear, width: CORNER, height: CORNER };
      case 'top-right':
        return { top: cornerNear, right: cornerNear, width: CORNER, height: CORNER };
      case 'bottom-left':
        return { bottom: cornerNear, left: cornerNear, width: CORNER, height: CORNER };
      case 'bottom-right':
        return { bottom: cornerNear, right: cornerNear, width: CORNER, height: CORNER };
    }
  }

  let drag = null; // { edge, startX, startY, start, frame, lastX, lastY }

  function onPointerDown(edge, event) {
    if (event.button !== 0) return;
    event.preventDefault();
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch (e) { /* ignored */ }
    const state = {
      edge,
      startX: event.screenX,
      startY: event.screenY,
      start: null,
      frame: null,
      lastX: event.screenX,
      lastY: event.screenY
    };
    drag = state;
    api.windowGetBounds().then(bounds => {
      if (drag === state) state.start = bounds;
    });
  }

  function onPointerMove(event) {
    const state = drag;
    if (!state) return;
    state.lastX = event.screenX;
    state.lastY = event.screenY;
    if (state.frame !== null || !state.start) return;
    state.frame = window.requestAnimationFrame(() => {
      state.frame = null;
      if (!state.start) return;
      const next = resizedBounds(
        state.start,
        state.edge,
        state.lastX - state.startX,
        state.lastY - state.startY,
        MIN_SIZE
      );
      api.windowSetBounds(next);
    });
  }

  function onPointerUp(event) {
    const state = drag;
    if (state && state.frame !== null) window.cancelAnimationFrame(state.frame);
    drag = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch (e) { /* ignored */ }
  }

  RESIZE_EDGES.forEach(edge => {
    const handle = document.createElement('div');
    handle.setAttribute('data-resize-edge', edge);
    const style = handle.style;
    style.position = 'fixed';
    style.zIndex = '2147483647';
    style.cursor = CURSORS[edge];
    style.webkitAppRegion = 'no-drag';
    const box = placement(edge);
    Object.keys(box).forEach(key => { style[key] = `${box[key]}px`; });
    handle.addEventListener('pointerdown', event => onPointerDown(edge, event));
    handle.addEventListener('pointermove', onPointerMove);
    handle.addEventListener('pointerup', onPointerUp);
    handle.addEventListener('pointercancel', onPointerUp);
    document.body.appendChild(handle);
  });
})();
