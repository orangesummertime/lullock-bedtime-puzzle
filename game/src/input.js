// Keyboard and pointer input. Dragging a ring turns it by the angle the pointer sweeps
// around the centre; the arrow keys turn the selected ring slowly; Tab or 1/2/3 chooses a
// ring; R begins again after goodnight. One-shot presses are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never counted twice.

import { CENTER } from './config.js';

export const ACTION_RESTART = 1;

const SELECT_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2 };

export function createInput(canvas, world, onFirstGesture) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let lastAngle = 0;
  let gestured = false;

  function gesture() {
    if (!gestured) {
      gestured = true;
      onFirstGesture();
    }
  }

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    return { angle: Math.atan2(y - CENTER.y, x - CENTER.x), x, y };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft') left = true;
    else if (event.code === 'ArrowRight') right = true;
    else if (event.code === 'Tab') {
      if (!event.repeat) world.cycleSelection(event.shiftKey ? -1 : 1);
    } else if (event.code in SELECT_KEYS) {
      if (!event.repeat) world.selectRing(SELECT_KEYS[event.code]);
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    gesture();
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft') left = false;
    else if (event.code === 'ArrowRight') right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    const { angle, x, y } = pointerAngle(event);
    const ring = world.ringAt(x, y);
    if (ring >= 0) world.selectRing(ring);
    dragging = true;
    lastAngle = angle;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const { angle } = pointerAngle(event);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    // Dragging follows the pointer one-for-one around the ring: slow and direct.
    world.turnSelected(delta);
    lastAngle = angle;
  });
  const endDrag = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
