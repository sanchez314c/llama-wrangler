const { test } = require('node:test');
const assert = require('node:assert');
const { HyprlandWindowControls } = require('../src/main/hyprland-window-controls');

function hasCall(calls, wanted) {
  // Deep compare: plain Array.includes is reference equality and never matches a literal.
  return calls.some(call => {
    try {
      assert.deepEqual(call, wanted);
      return true;
    } catch (e) {
      return false;
    }
  });
}

function harness(options = {}) {
  const calls = [];
  const exec = async (file, args) => {
    calls.push([file, ...args]);
    if (file === 'hyprctl' && args[0] === 'clients') {
      return JSON.stringify([
        { address: '0xother', pid: 1 },
        { address: '0xabc', pid: 4242 }
      ]);
    }
    if (file === 'omarchy-hyprland-window-minimize') {
      if (!options.omarchy) {
        throw Object.assign(new Error('not found'), { code: 'ENOENT' });
      }
      return '';
    }
    return options.dispatchReply ?? 'ok';
  };
  return { calls, controls: new HyprlandWindowControls(exec, 4242) };
}

test('toggles maximize on its own window by address', async () => {
  const t = harness();
  assert.equal(await t.controls.toggleMaximize(), true);
  assert.ok(hasCall(t.calls, [
    'hyprctl',
    'dispatch',
    'hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle", window = "address:0xabc" })'
  ]));
});

test('falls back to the classic dispatcher on Hyprland without the Lua API', async () => {
  const t = harness({ dispatchReply: 'Invalid dispatcher' });
  await t.controls.toggleMaximize();
  assert.ok(hasCall(t.calls, ['hyprctl', 'dispatch', 'fullscreen', '1']));
});

test("minimizes through Omarchy's dock script when present", async () => {
  const t = harness({ omarchy: true });
  assert.equal(await t.controls.minimize(), true);
  assert.ok(hasCall(t.calls, ['omarchy-hyprland-window-minimize', '0xabc']));
});

test('parks the window on a special workspace on plain Hyprland', async () => {
  const t = harness();
  await t.controls.minimize();
  assert.ok(hasCall(t.calls, [
    'hyprctl',
    'dispatch',
    'hl.dsp.window.move({ workspace = "special:minimized", follow = false, window = "address:0xabc" })'
  ]));
});

test('reports false when its window is not found', async () => {
  const controls = new HyprlandWindowControls(async () => '[]', 4242);
  assert.equal(await controls.toggleMaximize(), false);
  assert.equal(await controls.minimize(), false);
});
