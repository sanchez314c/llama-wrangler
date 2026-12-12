const { test } = require('node:test');
const assert = require('node:assert');
const { detectWindowChrome, usesAppDrawnResize, needsX11ForAppResize } = require('../src/shared/windowChrome');

test('Hyprland instance signature means compositor chrome', () => {
  assert.equal(detectWindowChrome('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'x' }), 'compositor');
  assert.equal(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'Hyprland' }), 'compositor');
  assert.equal(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'hyprland:GNOME' }), 'compositor');
});

test('Other Linux desktops and other platforms use app chrome', () => {
  assert.equal(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' }), 'app');
  assert.equal(detectWindowChrome('linux', {}), 'app');
  assert.equal(detectWindowChrome('win32', {}), 'app');
  assert.equal(detectWindowChrome('darwin', { XDG_CURRENT_DESKTOP: 'Hyprland' }), 'app');
});

test('app-drawn resize only on Linux/Windows with app chrome', () => {
  assert.equal(usesAppDrawnResize('linux', 'app'), true);
  assert.equal(usesAppDrawnResize('win32', 'app'), true);
  assert.equal(usesAppDrawnResize('linux', 'compositor'), false);
  assert.equal(usesAppDrawnResize('darwin', 'app'), false);
});

test('XWayland switch needed only on non-Hyprland Linux', () => {
  assert.equal(needsX11ForAppResize('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' }), true);
  assert.equal(needsX11ForAppResize('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'x' }), false);
  assert.equal(needsX11ForAppResize('win32', {}), false);
  assert.equal(needsX11ForAppResize('darwin', {}), false);
});
