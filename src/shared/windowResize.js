// App-drawn window resize, used where the app draws its own shadow (see windowChrome.js).
// There the real window edge sits in the transparent margin, so the app turns off the
// system resize border and puts its own grab strips on the visible panel edge.

const RESIZE_EDGES = [
  'top',
  'right',
  'bottom',
  'left',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right'
];

// New bounds after dragging `edge` by (dx, dy) screen pixels from `start`.
function resizedBounds(start, edge, dx, dy, min) {
  let { x, y, width, height } = start;
  if (edge.includes('right')) width = Math.max(min.width, start.width + dx);
  if (edge.includes('bottom')) height = Math.max(min.height, start.height + dy);
  if (edge.includes('left')) {
    width = Math.max(min.width, start.width - dx);
    x = start.x + start.width - width;
  }
  if (edge.includes('top')) {
    height = Math.max(min.height, start.height - dy);
    y = start.y + start.height - height;
  }
  return { x, y, width, height };
}

// Validates bounds from the renderer; null when malformed. Clamps to the minimum size.
function sanitizeBounds(value, min) {
  if (typeof value !== 'object' || value === null) return null;
  for (const key of ['x', 'y', 'width', 'height']) {
    const n = value[key];
    if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  }
  return {
    x: Math.round(value.x),
    y: Math.round(value.y),
    width: Math.max(min.width, Math.round(value.width)),
    height: Math.max(min.height, Math.round(value.height))
  };
}

// Loaded as a classic <script> in the renderer (globals) or require()d from
// main/preload/tests (CommonJS).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    RESIZE_EDGES,
    resizedBounds,
    sanitizeBounds
  };
}
