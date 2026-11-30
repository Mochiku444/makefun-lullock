// Lullock — input: mouse drag on a ring, keyboard selection and nudging, the
// scroll wheel, and the phase taps (begin / skip the cue / begin again).
// Dragging never moves a ring directly: it only sets a target, and main.js
// eases the ring toward it under the shared speed cap, so nothing can spin.

import { CENTER, RING_RADII, DISC_R, WHEEL_STEP } from './config.js';
import { wrapAngle } from './world.js';

function toLogical(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (canvas.width / r.width),
    y: (e.clientY - r.top) * (canvas.height / r.height),
  };
}

function ringAt(dist) {
  if (dist < RING_RADII[0] || dist > DISC_R + 14) return -1;
  for (let i = 0; i < 3; i++) if (dist < RING_RADII[i + 1]) return i;
  return 2;
}

export function attachInput(G, canvas, actions) {
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(canvas, e);
    if (G.phase !== 'session' && G.phase !== 'settle') { actions.tap(); return; }
    const dx = p.x - CENTER.x, dy = p.y - CENTER.y;
    const ring = ringAt(Math.hypot(dx, dy));
    if (ring >= 0) {
      G.selected = ring;
      G.dragRing = ring;
      G.spin[ring] = 0;
      G.grabOffset = Math.atan2(dy, dx) - G.angles[ring];
      G.dragTarget = G.angles[ring];
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (G.dragRing < 0) return;
    const p = toLogical(canvas, e);
    G.dragTarget = Math.atan2(p.y - CENTER.y, p.x - CENTER.x) - G.grabOffset;
  });

  const endDrag = () => {
    if (G.dragRing >= 0) {
      // Hand the ring its current motion as a gentle spin, and rest there.
      G.spin[G.dragRing] = G.vel[G.dragRing];
      G.desired[G.dragRing] = G.angles[G.dragRing];
      G.dragRing = -1;
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (G.phase !== 'session') return;
    G.desired[G.selected] += (e.deltaY > 0 ? 1 : -1) * WHEEL_STEP;
    G.spin[G.selected] = 0;
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (G.phase === 'title' || G.phase === 'goodnight') actions.tap();
    } else if (e.code === 'Escape') {
      if (G.phase === 'breath') actions.tap();
    } else if (e.code === 'KeyM') {
      actions.toggleMute();
    } else if (G.phase === 'session' || G.phase === 'settle') {
      if (e.code === 'ArrowUp' || e.code === 'Tab') {
        e.preventDefault();
        G.selected = (G.selected + 2) % 3;
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        G.selected = (G.selected + 1) % 3;
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault(); G.keyLeft = true;
      } else if (e.code === 'ArrowRight') {
        e.preventDefault(); G.keyRight = true;
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') G.keyLeft = false;
    if (e.code === 'ArrowRight') G.keyRight = false;
  });
}

export { wrapAngle };
