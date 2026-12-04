// input.js — keyboard and mouse: thrust keys, scan key, brake, restart,
// click-to-course (the ship steers toward the clicked point) and the menu
// launch click. Nothing here touches the network or storage.
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    scan: false,
    brake: false,
    // A clicked map point the ship steers toward, or null.
    course: null,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyE: 'scan',
  Space: 'brake',
};

/** Bind keyboard + mouse on the canvas. `hooks` receives game actions. */
export function bindInput(canvas, input, hooks) {
  const down = (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
    }
    if (e.code === 'Enter') hooks.launch();
    if (e.code === 'KeyR') hooks.restart();
    if (e.code === 'KeyM') hooks.toggleMute();
  };
  const up = (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 800;
    hooks.click(x, y);
  });
  // Releasing the pointer ends a mouse-held scan.
  canvas.addEventListener('pointerup', () => {
    input.scan = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.scan = input.brake = false;
  });
}

/**
 * Merge a click course into the thrust keys: steer toward the clicked point
 * until the ship is close or the player takes the keys back.
 */
export function courseThrust(input, ship) {
  if (input.course === null) return;
  const dx = input.course.x - ship.x;
  const dy = input.course.y - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 24) {
    input.course = null;
    return;
  }
  input.left = dx < -18;
  input.right = dx > 18;
  input.up = dy < -18;
  input.down = dy > 18;
}
