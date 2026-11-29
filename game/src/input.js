// Input: drag the ring with the mouse or a finger, or nudge it with the arrow keys.
// Dragging hard never turns the ring fast: the turn speed is capped, so the puzzle stays slow.
import { KEY_TURN_SPEED, MAX_TURN_SPEED, TAU } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;
export const ACTION_TOGGLE_SOUND = 4;

/** Track input on `canvas` and report, each frame, how fast the ring should turn. */
export function createInput(canvas) {
  let dragging = false;
  let lastPointerAngle = 0;
  let dragDelta = 0;
  let keyDirection = 0;
  let keysHeld = { left: false, right: false };
  let actions = 0;

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    return Math.atan2(y, x);
  }

  function clampTurn(velocity) {
    return Math.max(-MAX_TURN_SPEED, Math.min(MAX_TURN_SPEED, velocity));
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastPointerAngle = pointerAngle(event);
    dragDelta = 0;
    actions |= ACTION_BEGIN;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    let delta = angle - lastPointerAngle;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    lastPointerAngle = angle;
    dragDelta += delta;
  });
  function endDrag() {
    dragging = false;
    dragDelta = 0;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      keysHeld.left = true;
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      keysHeld.right = true;
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_RESTART;
    } else if (event.key === 'm' || event.key === 'M') {
      actions |= ACTION_TOGGLE_SOUND;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') keysHeld.left = false;
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') keysHeld.right = false;
  });

  return {
    /**
     * Angular velocity for this frame, radians per second, already capped. Dragging
     * contributes the angle dragged since the last frame, spread over `dt`.
     */
    turnVelocity(dt) {
      keyDirection = (keysHeld.right ? 1 : 0) - (keysHeld.left ? 1 : 0);
      if (dragging && dragDelta !== 0) {
        const velocity = clampTurn(dragDelta / Math.max(dt, 1 / 120));
        dragDelta = 0;
        return velocity;
      }
      dragDelta = 0;
      if (keyDirection !== 0) return keyDirection * KEY_TURN_SPEED;
      return 0;
    },
    /** Actions pressed since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
