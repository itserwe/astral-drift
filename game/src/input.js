// Astral Drift — input: keyboard, mouse and touch sampled into one set of actions.
// Nothing here knows about the ship; main.js turns these into thrust, turns and scans.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: cleared each frame by consume()
  const mouse = { x: 0, y: 0, down: false, downEdge: false };
  const touch = { thrust: false, left: false, right: false, scan: false };

  const code = (e) => e.code;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(code(e));
    keys.add(code(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(code(e)));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true; mouse.downEdge = true;
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  // On-screen buttons (touch / mouse-only players) set these flags.
  window.__driftTouch = touch;

  function down(...codes) { return codes.some((c) => keys.has(c)); }
  function hit(...codes) { return codes.some((c) => pressed.has(c)); }

  return {
    // -1..1 steering, +1 = turn left (ship nose follows).
    get turn() {
      let t = 0;
      if (down('ArrowLeft', 'KeyA') || touch.left) t += 1;
      if (down('ArrowRight', 'KeyD') || touch.right) t -= 1;
      return t;
    },
    get thrusting() {
      return down('ArrowUp', 'KeyW') || touch.thrust || mouse.down;
    },
    get scanHeld() { return down('Space', 'KeyE') || touch.scan; },
    get confirm() { return hit('Enter', 'Space'); },
    get pause() { return hit('KeyP', 'Escape'); },
    get restart() { return hit('KeyR'); },
    get mute() { return hit('KeyM'); },
    get anyKey() { return pressed.size > 0 || mouse.downEdge; },
    // Steer toward the pointer while the mouse is held: angle in screen space.
    get pointerAngle() { return Math.atan2(-(mouse.y - 0.5), mouse.x - 0.5); },
    get pointerDown() { return mouse.down; },
    consume() { pressed.clear(); mouse.downEdge = false; },
  };
}
