const { test } = require('node:test');
const assert = require('node:assert');
const { RESIZE_EDGES, resizedBounds, sanitizeBounds } = require('../src/shared/windowResize');

const start = { x: 100, y: 100, width: 1200, height: 800 };
const min = { width: 900, height: 600 };

test('covers all four edges and four corners', () => {
  assert.deepEqual(RESIZE_EDGES.sort(), [
    'bottom', 'bottom-left', 'bottom-right', 'left', 'right', 'top', 'top-left', 'top-right'
  ].sort());
});

test('grows right and bottom edges without moving the window', () => {
  assert.deepEqual(resizedBounds(start, 'right', 50, 0, min), { ...start, width: 1250 });
  assert.deepEqual(resizedBounds(start, 'bottom', 0, 40, min), { ...start, height: 840 });
  assert.deepEqual(resizedBounds(start, 'bottom-right', 10, 20, min), { ...start, width: 1210, height: 820 });
});

test('moves the origin when dragging left or top edges', () => {
  assert.deepEqual(resizedBounds(start, 'left', -30, 0, min), { x: 70, y: 100, width: 1230, height: 800 });
  assert.deepEqual(resizedBounds(start, 'top', 0, 25, min), { x: 100, y: 125, width: 1200, height: 775 });
  assert.deepEqual(resizedBounds(start, 'top-left', -10, -10, min), { x: 90, y: 90, width: 1210, height: 810 });
  assert.deepEqual(resizedBounds(start, 'top-right', 10, -10, min), { x: 100, y: 90, width: 1210, height: 810 });
  assert.deepEqual(resizedBounds(start, 'bottom-left', -10, 10, min), { x: 90, y: 100, width: 1210, height: 810 });
});

test('stops at the minimum size and keeps the opposite edge anchored', () => {
  assert.equal(resizedBounds(start, 'right', -900, 0, min).width, 900);
  const left = resizedBounds(start, 'left', 900, 0, min);
  assert.equal(left.width, 900);
  assert.equal(left.x + left.width, start.x + start.width);
  const top = resizedBounds(start, 'top', 0, 900, min);
  assert.equal(top.height, 600);
  assert.equal(top.y + top.height, start.y + start.height);
});

test('sanitizeBounds accepts finite numbers and rounds them', () => {
  assert.deepEqual(sanitizeBounds({ x: 1.4, y: 2.6, width: 1000.2, height: 700 }, min), {
    x: 1, y: 3, width: 1000, height: 700
  });
});

test('sanitizeBounds rejects malformed input and clamps to the minimum', () => {
  assert.equal(sanitizeBounds(null, min), null);
  assert.equal(sanitizeBounds({ x: 'a', y: 0, width: 1, height: 1 }, min), null);
  assert.equal(sanitizeBounds({ x: 0, y: 0, width: Infinity, height: 700 }, min), null);
  assert.deepEqual(sanitizeBounds({ x: 0, y: 0, width: 10, height: 10 }, min), {
    x: 0, y: 0, width: 900, height: 600
  });
});
