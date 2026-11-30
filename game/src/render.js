// Lullock — drawing. One function per screen, all reading the shared game
// state G (built in main.js). Nothing here changes the game; it only paints:
// backdrop, night stars, the ring picture, fireflies, the dimming overlay,
// and the quiet text of the title, breathing and good-night screens.

import { VIEW_W, VIEW_H, CENTER, RING_RADII, DISC_R, PALETTE } from './config.js';
import { fireflyPos } from './world.js';

const TAU = Math.PI * 2;
const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

// Backdrop stops: evening (t=0) easing to night (t=1), precomputed as RGB.
const BACKDROP = [
  { e: [126, 163, 212], n: [18, 26, 44] },
  { e: [244, 207, 184], n: [34, 49, 74] },
  { e: [90, 107, 82], n: [12, 18, 30] },
];

function mix(a, b, t) { return (a + (b - a) * t) | 0; }
function stopColor(s, t) { return `rgb(${mix(s.e[0], s.n[0], t)},${mix(s.e[1], s.n[1], t)},${mix(s.e[2], s.n[2], t)})`; }

const flyOut = { x: 0, y: 0, a: 0 };

export function drawFrame(x, G) {
  drawBackdrop(x, G);
  drawStars(x, G);
  drawPicture(x, G);
  drawFireflies(x, G);
  drawDim(x, G);
  if (G.phase === 'title') drawTitle(x, G);
  else if (G.phase === 'session' || G.phase === 'settle') drawSessionHint(x, G);
  else if (G.phase === 'breath') drawBreath(x, G);
  else if (G.phase === 'goodnight') drawGoodnight(x, G);
}

function drawBackdrop(x, G) {
  const t = G.dimness;
  const g = x.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, stopColor(BACKDROP[0], t));
  g.addColorStop(0.55, stopColor(BACKDROP[1], t));
  g.addColorStop(1, stopColor(BACKDROP[2], t));
  x.fillStyle = g;
  x.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawStars(x, G) {
  if (G.dimness < 0.03) return;
  x.fillStyle = '#ffffff';
  for (const s of G.stars) {
    const tw = 0.6 + 0.4 * Math.sin(G.t * 0.7 + s.ph);
    x.globalAlpha = G.dimness * 0.85 * tw;
    x.beginPath(); x.arc(s.x, s.y, s.r, 0, TAU); x.fill();
  }
  x.globalAlpha = 1;
}

// The picture itself: medallion fixed, each ring drawn at its own angle.
// On the title screen the whole disc breathes with a barely-there drift.
function drawPicture(x, G) {
  const cx = CENTER.x, cy = CENTER.y;
  const drift = G.phase === 'title' ? Math.sin(G.t * 0.11) * 0.022 : 0;
  // Soft ground shadow under the disc.
  x.fillStyle = 'rgba(10,14,24,0.28)';
  x.beginPath(); x.ellipse(cx, cy + DISC_R + 16, DISC_R * 0.92, 26, 0, 0, TAU); x.fill();

  const half = G.art.artSize / 2;
  x.drawImage(G.art.medallion, cx - half, cy - half);
  for (let i = 0; i < 3; i++) {
    x.save();
    x.translate(cx, cy);
    x.rotate(G.angles[i] + drift);
    x.drawImage(G.art.rings[i], -half, -half);
    x.restore();
  }
  // Hairlines where the rings meet, and a highlight on the selected ring.
  x.strokeStyle = 'rgba(24,34,54,0.30)';
  x.lineWidth = 1.4;
  for (const r of RING_RADII) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); }
  if ((G.phase === 'session' || G.phase === 'settle') && G.dragRing < 0) {
    const rMid = (RING_RADII[G.selected] + RING_RADII[G.selected + 1]) / 2;
    x.strokeStyle = 'rgba(247,236,217,0.35)';
    x.lineWidth = 2;
    x.beginPath(); x.arc(cx, cy, rMid, 0, TAU); x.stroke();
  }
  // A settled ring rests with a faint warm glow, bright just after it settles.
  for (let i = 0; i < 3; i++) {
    if (!G.settled[i]) continue;
    const rMid = (RING_RADII[i] + RING_RADII[i + 1]) / 2;
    const a = 0.16 + 0.5 * G.glow[i];
    x.strokeStyle = `rgba(244,207,150,${a.toFixed(3)})`;
    x.lineWidth = 5 + 6 * G.glow[i];
    x.beginPath(); x.arc(cx, cy, rMid, 0, TAU); x.stroke();
  }
  // During the hold on the finished picture, a soft light gathers at the centre.
  if (G.phase === 'hold') {
    const a = Math.min(1, G.holdT / 2) * 0.4;
    const g = x.createRadialGradient(cx, cy, 10, cx, cy, DISC_R);
    g.addColorStop(0, `rgba(255,244,200,${a.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,244,200,0)');
    x.fillStyle = g;
    x.beginPath(); x.arc(cx, cy, DISC_R, 0, TAU); x.fill();
  }
}

function drawFireflies(x, G) {
  const n = G.fireflyCount;
  if (n <= 0) return;
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    fireflyPos(G.fireflies[i], G.t, flyOut);
    const s = G.fireflies[i].sz * 2.4;
    x.globalAlpha = flyOut.a * (0.35 + 0.65 * G.dimness + 0.25);
    x.drawImage(G.glowSprite, flyOut.x - s / 2, flyOut.y - s / 2, s, s);
  }
  x.restore();
  x.globalAlpha = 1;
}

// The dimming itself: a deepening dusk wash over the picture. Stars and the
// backdrop handle the rest of the frame; this is what darkens the artwork.
function drawDim(x, G) {
  if (G.dimness <= 0.005) return;
  x.fillStyle = `rgba(13,19,33,${(G.dimness * 0.62).toFixed(3)})`;
  x.beginPath(); x.arc(CENTER.x, CENTER.y, DISC_R + 2, 0, TAU); x.fill();
  x.fillStyle = `rgba(13,19,33,${(G.dimness * 0.22).toFixed(3)})`;
  x.fillRect(0, 0, VIEW_W, VIEW_H);
  // A gentle vignette that deepens with the evening.
  const g = x.createRadialGradient(CENTER.x, CENTER.y, 240, CENTER.x, CENTER.y, 760);
  g.addColorStop(0, 'rgba(8,12,20,0)');
  g.addColorStop(1, `rgba(8,12,20,${(0.18 + G.dimness * 0.3).toFixed(3)})`);
  x.fillStyle = g;
  x.fillRect(0, 0, VIEW_W, VIEW_H);
}

function text(x, str, cx, cy, size, color, alpha, spacing) {
  x.save();
  x.globalAlpha = alpha;
  x.fillStyle = color;
  x.font = `${size}px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (spacing && x.letterSpacing !== undefined) x.letterSpacing = spacing;
  x.fillText(str, cx, cy);
  x.restore();
}

function drawTitle(x, G) {
  const pulse = 0.62 + 0.38 * Math.sin(G.t * 0.8);
  text(x, 'Lullock', CENTER.x, 108, 54, PALETTE.slate, 0.88, '10px');
  text(x, 'turn the rings · gather the light · breathe', CENTER.x, 152, 19, PALETTE.slate, 0.66);
  text(x, 'click or press space to begin', CENTER.x, 684, 18, PALETTE.text, 0.45 + 0.4 * pulse);
}

function drawSessionHint(x, G) {
  if (G.sessionT > 9 || G.settledCount > 0) return;
  const a = Math.max(0, Math.min(0.55, (9 - G.sessionT) / 3));
  text(x, 'drag a ring to turn it — ↑ ↓ choose a ring, ← → nudge it', CENTER.x, 692, 16, PALETTE.text, a);
}

// The breathing cue: one large soft circle that grows, rests and shrinks,
// the cue word fading with it, over the fully dimmed picture.
function drawBreath(x, G) {
  x.fillStyle = 'rgba(9,13,23,0.55)';
  x.fillRect(0, 0, VIEW_W, VIEW_H);
  const b = G.breath;
  const R = 118 + 96 * b.scale;
  const cy = 336;
  const g = x.createRadialGradient(CENTER.x, cy, 8, CENTER.x, cy, R * 1.5);
  g.addColorStop(0, 'rgba(247,236,217,0.95)');
  g.addColorStop(0.45, 'rgba(244,207,184,0.5)');
  g.addColorStop(1, 'rgba(244,207,184,0)');
  x.fillStyle = g;
  x.beginPath(); x.arc(CENTER.x, cy, R * 1.5, 0, TAU); x.fill();
  x.fillStyle = 'rgba(247,236,217,0.9)';
  x.beginPath(); x.arc(CENTER.x, cy, R * 0.52, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(247,236,217,0.5)';
  x.lineWidth = 1.6;
  x.beginPath(); x.arc(CENTER.x, cy, R, 0, TAU); x.stroke();
  text(x, b.word, CENTER.x, 596, 30, PALETTE.text, b.wordAlpha, '4px');
}

function drawGoodnight(x, G) {
  x.fillStyle = 'rgba(7,10,17,0.88)';
  x.fillRect(0, 0, VIEW_W, VIEW_H);
  const pulse = 0.55 + 0.45 * Math.sin(G.t * 0.7);
  text(x, 'good night', CENTER.x, 330, 42, PALETTE.text, 0.92, '6px');
  text(x, 'begin again', CENTER.x, 420, 19, PALETTE.text, 0.4 + 0.35 * pulse);
}
