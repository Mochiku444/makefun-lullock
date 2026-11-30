// Lullock — the world: a seeded night-meadow picture, painted once onto offscreen
// canvases (a fixed medallion plus one canvas per ring), and the drifting fireflies.
// Painting happens once at start-up; the frame loop only ever rotates and draws.

import { CENTER, RING_RADII, DISC_R } from './config.js';

const ART = 640;                 // the picture is painted on a 640x640 canvas
const AC = ART / 2;              // its centre
const TAU = Math.PI * 2;

// Small deterministic RNG (mulberry32) so a seed always paints the same meadow.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrapAngle(a) {
  a = a % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

// Gentle deterministic starting offsets for the three rings (never near home).
export function initialAngles(seed) {
  const rng = mulberry32(seed * 7919 + 13);
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const mag = 0.9 + rng() * 2.4;                 // 0.9 .. 3.3 rad from home
    out[i] = (rng() < 0.5 ? -1 : 1) * mag;
  }
  return out;
}

// ---------------------------------------------------------------------------
// The painted picture: moonlit pond, hills, reeds, meadow, a scatter of stars.
// ---------------------------------------------------------------------------
function paintMaster(seed) {
  const cv = document.createElement('canvas');
  cv.width = ART; cv.height = ART;
  const x = cv.getContext('2d');
  const rng = mulberry32(seed * 104729 + 7);

  x.save();
  x.beginPath(); x.arc(AC, AC, DISC_R, 0, TAU); x.clip();

  // Sky: powder blue melting into peach at the horizon.
  let g = x.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, '#7ea3d4');
  g.addColorStop(0.45, '#a9c6e4');
  g.addColorStop(0.8, '#e9cdb4');
  g.addColorStop(1, '#f4cfb8');
  x.fillStyle = g; x.fillRect(0, 0, ART, 360);

  // Faint early stars in the upper sky.
  x.fillStyle = '#ffffff';
  for (let i = 0; i < 80; i++) {
    const sx = rng() * ART, sy = rng() * 210;
    x.globalAlpha = 0.12 + rng() * 0.3;
    x.beginPath(); x.arc(sx, sy, 0.6 + rng() * 1.1, 0, TAU); x.fill();
  }
  x.globalAlpha = 1;

  // The moon, high right, with a soft halo — it sits across the outer rings,
  // so a turned ring visibly carries it away from its halo.
  const moonX = 448, moonY = 128;
  const halo = x.createRadialGradient(moonX, moonY, 8, moonX, moonY, 92);
  halo.addColorStop(0, 'rgba(247,236,217,0.55)');
  halo.addColorStop(1, 'rgba(247,236,217,0)');
  x.fillStyle = halo; x.fillRect(moonX - 96, moonY - 96, 192, 192);
  x.fillStyle = '#f7ecd9';
  x.beginPath(); x.arc(moonX, moonY, 30, 0, TAU); x.fill();
  x.fillStyle = 'rgba(214,203,178,0.5)';
  x.beginPath(); x.arc(moonX - 9, moonY - 6, 6, 0, TAU); x.fill();
  x.beginPath(); x.arc(moonX + 11, moonY + 9, 4.4, 0, TAU); x.fill();
  x.beginPath(); x.arc(moonX + 4, moonY - 14, 3.4, 0, TAU); x.fill();

  // Far hills in pale sage, then a nearer, deeper ridge.
  x.fillStyle = '#b7c9ad';
  x.beginPath();
  x.moveTo(0, 300);
  for (let px = 0; px <= ART; px += 32) x.lineTo(px, 292 - Math.sin(px * 0.011 + 1.3) * 26 - rng() * 6);
  x.lineTo(ART, 380); x.lineTo(0, 380); x.closePath(); x.fill();
  x.fillStyle = '#93ad8b';
  x.beginPath();
  x.moveTo(0, 348);
  for (let px = 0; px <= ART; px += 32) x.lineTo(px, 344 - Math.sin(px * 0.009 + 4.1) * 20 - rng() * 5);
  x.lineTo(ART, 430); x.lineTo(0, 430); x.closePath(); x.fill();

  // Meadow ground.
  g = x.createLinearGradient(0, 380, 0, ART);
  g.addColorStop(0, '#7d9c74');
  g.addColorStop(0.55, '#5d7d5c');
  g.addColorStop(1, '#41584a');
  x.fillStyle = g; x.fillRect(0, 380, ART, ART - 380);

  // The pond: an ellipse of still water low in the meadow.
  const pondX = 320, pondY = 470, pondRX = 205, pondRY = 92;
  g = x.createRadialGradient(pondX, pondY - 18, 30, pondX, pondY, pondRX);
  g.addColorStop(0, '#c3d7ee');
  g.addColorStop(0.7, '#a9c6e4');
  g.addColorStop(1, '#8fb0d8');
  x.fillStyle = g;
  x.beginPath(); x.ellipse(pondX, pondY, pondRX, pondRY, 0, 0, TAU); x.fill();
  // The moon's reflection, a broken column of light on the water.
  for (let i = 0; i < 16; i++) {
    const ry = pondY - 52 + i * 6.4;
    const rw = 26 - Math.abs(i - 7) * 1.6 + rng() * 8;
    x.fillStyle = `rgba(247,236,217,${0.10 + rng() * 0.16})`;
    x.beginPath(); x.ellipse(moonX - 118 + (rng() - 0.5) * 7, ry, rw, 2.2, 0, 0, TAU); x.fill();
  }
  // Lily pads near the middle of the pond (these live in the medallion).
  x.fillStyle = '#6d9163';
  const pads = [[296, 452, 17], [338, 486, 13], [282, 492, 10], [352, 448, 9]];
  for (const [px, py, pr] of pads) { x.beginPath(); x.ellipse(px, py, pr, pr * 0.42, 0.3, 0, TAU); x.fill(); }
  x.fillStyle = '#e3b7c4';
  x.beginPath(); x.arc(300, 448, 4.6, 0, TAU); x.fill();

  // Reeds around the pond's rim and along the bottom edge.
  x.strokeStyle = '#4c6b4e'; x.lineWidth = 2.4; x.lineCap = 'round';
  const reedAt = (bx, by, h, lean) => {
    x.beginPath(); x.moveTo(bx, by);
    x.quadraticCurveTo(bx + lean * 0.4, by - h * 0.6, bx + lean, by - h); x.stroke();
    x.fillStyle = '#8a6f4d';
    x.beginPath(); x.ellipse(bx + lean, by - h, 3, 7, lean * 0.02, 0, TAU); x.fill();
    x.fillStyle = '#4c6b4e';
  };
  for (let i = 0; i < 15; i++) reedAt(128 + rng() * 60, 500 + rng() * 40, 34 + rng() * 30, (rng() - 0.5) * 16);
  for (let i = 0; i < 15; i++) reedAt(452 + rng() * 60, 500 + rng() * 40, 34 + rng() * 30, (rng() - 0.5) * 16);
  for (let i = 0; i < 10; i++) reedAt(60 + rng() * 520, 612 + rng() * 20, 26 + rng() * 22, (rng() - 0.5) * 12);

  // Grass tufts and small meadow flowers.
  x.strokeStyle = '#55704f'; x.lineWidth = 1.6;
  for (let i = 0; i < 130; i++) {
    const gx = rng() * ART, gy = 392 + rng() * 236;
    if (Math.hypot((gx - pondX) / pondRX, (gy - pondY) / pondRY) < 1.05) continue;
    x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx - 3, gy - 8 - rng() * 6);
    x.moveTo(gx, gy); x.lineTo(gx + 3, gy - 9 - rng() * 6); x.stroke();
  }
  const flowerCols = ['#e3b7c4', '#f4cfb8', '#f7ecd9'];
  for (let i = 0; i < 46; i++) {
    const fx = rng() * ART, fy = 400 + rng() * 220;
    if (Math.hypot((fx - pondX) / pondRX, (fy - pondY) / pondRY) < 1.05) continue;
    x.fillStyle = flowerCols[(rng() * 3) | 0];
    x.globalAlpha = 0.5 + rng() * 0.4;
    x.beginPath(); x.arc(fx, fy, 1.6 + rng() * 1.8, 0, TAU); x.fill();
  }
  x.globalAlpha = 1;

  // A few painted glow-motes resting in the grass (the live fireflies join later).
  for (let i = 0; i < 12; i++) {
    const fx = 60 + rng() * 520, fy = 420 + rng() * 190;
    const rg = x.createRadialGradient(fx, fy, 0, fx, fy, 9);
    rg.addColorStop(0, 'rgba(255,240,190,0.8)');
    rg.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = rg; x.fillRect(fx - 9, fy - 9, 18, 18);
  }

  // Soft rim shading and a fine cream edge, so the disc reads as one object.
  g = x.createRadialGradient(AC, AC, DISC_R * 0.72, AC, AC, DISC_R);
  g.addColorStop(0, 'rgba(24,34,54,0)');
  g.addColorStop(1, 'rgba(24,34,54,0.34)');
  x.fillStyle = g; x.fillRect(0, 0, ART, ART);
  x.restore();
  x.strokeStyle = 'rgba(247,236,217,0.55)'; x.lineWidth = 2;
  x.beginPath(); x.arc(AC, AC, DISC_R - 1, 0, TAU); x.stroke();
  x.strokeStyle = 'rgba(34,49,74,0.35)'; x.lineWidth = 1;
  x.beginPath(); x.arc(AC, AC, DISC_R - 5, 0, TAU); x.stroke();
  return cv;
}

// Cut the master picture into the fixed medallion and one canvas per ring.
export function paintPieces(seed) {
  const master = paintMaster(seed);
  const cut = (rIn, rOut) => {
    const cv = document.createElement('canvas');
    cv.width = ART; cv.height = ART;
    const x = cv.getContext('2d');
    x.save();
    x.beginPath();
    x.arc(AC, AC, rOut, 0, TAU);
    if (rIn > 0) x.arc(AC, AC, rIn, 0, TAU, true);
    x.clip();
    x.drawImage(master, 0, 0);
    x.restore();
    return cv;
  };
  return {
    artSize: ART,
    medallion: cut(0, RING_RADII[0]),
    rings: [
      cut(RING_RADII[0], RING_RADII[1]),
      cut(RING_RADII[1], RING_RADII[2]),
      cut(RING_RADII[2], RING_RADII[3]),
    ],
  };
}

// ---------------------------------------------------------------------------
// Fireflies: positions are a pure function of (seed, index, time) so staged
// screenshot frames are perfectly deterministic. A fixed pool, reused always.
// ---------------------------------------------------------------------------
export const FIREFLY_MAX = 48;

export function createFireflies(seed) {
  const rng = mulberry32(seed * 31 + 101);
  const flies = [];
  for (let i = 0; i < FIREFLY_MAX; i++) {
    const ang = rng() * TAU;
    const rad = 60 + rng() * 250;
    flies.push({
      bx: CENTER.x + Math.cos(ang) * rad,
      by: CENTER.y + 30 + Math.sin(ang) * rad * 0.72,
      ph: rng() * TAU,
      sp: 0.24 + rng() * 0.4,
      sz: 5 + rng() * 6,
    });
  }
  return flies;
}

export function fireflyPos(f, t, out) {
  out.x = f.bx + Math.sin(t * f.sp + f.ph) * 16 + Math.sin(t * 0.11 + f.ph * 2) * 7;
  out.y = f.by + Math.cos(t * f.sp * 0.8 + f.ph * 1.7) * 11;
  out.a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.7 + f.sp) + f.ph * 3));
  return out;
}

// A soft glow-dot sprite, drawn once and stamped for every firefly.
export function makeGlowSprite() {
  const cv = document.createElement('canvas');
  cv.width = 32; cv.height = 32;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,244,196,1)');
  g.addColorStop(0.35, 'rgba(255,238,170,0.55)');
  g.addColorStop(1, 'rgba(255,238,170,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return cv;
}

// Stars for the night overlay: they fade in across the whole frame as it dims.
export function createStars(seed) {
  const rng = mulberry32(seed * 17 + 55);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({ x: rng() * 1280, y: rng() * 720, r: 0.5 + rng() * 1.3, ph: rng() * TAU });
  }
  return stars;
}
