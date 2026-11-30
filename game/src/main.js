// Lullock — Moonwell Rings. One slow rotating puzzle: a painted night meadow
// split into three concentric rings around a fixed medallion. Turn the rings
// home while the scene dims and the sound quiets; the session closes on a
// guided breathing cue. No score, no timer, no fail state.
//
// This file owns the game state and the frame loop; painting is render.js,
// sound is audio.js, the picture and fireflies are world.js, controls are
// input.js, and the screenshot staging is shots.js.

import {
  VIEW_W, VIEW_H, DEFAULT_ARC_SECONDS, MAX_ANG_VEL, KEY_ANG_VEL,
  SETTLE_TOL, NUDGE_AWAY, SETTLE_BONUS, BRIGHT_MIN, BREATH, HOLD_SECONDS,
} from './config.js';
import { initialAngles, paintPieces, createFireflies, createStars, makeGlowSprite, wrapAngle, FIREFLY_MAX } from './world.js';
import { createAudio } from './audio.js';
import { drawFrame } from './render.js';
import { attachInput } from './input.js';
import { readParams, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const x = canvas.getContext('2d');
const params = readParams();
const seed = params.seed;
const arcSeconds = params.arc !== null ? params.arc : DEFAULT_ARC_SECONDS;

const G = {
  phase: 'title',            // title | session | settle | hold | breath | goodnight
  t: 0,                      // a free-running clock for drift and twinkles
  sessionT: 0,               // elapsed time inside the session
  bonus: 0,                  // arc progress earned by settled rings
  arcDone: false,
  p: 0, dimness: 0, brightness: 1,
  angles: [0, 0, 0],
  desired: [0, 0, 0],
  vel: [0, 0, 0],
  spin: [0, 0, 0],
  settled: [false, false, false],
  settledOnce: [false, false, false],
  settledCount: 0,
  glow: [0, 0, 0],
  selected: 1,
  dragRing: -1, dragTarget: 0, grabOffset: 0,
  keyLeft: false, keyRight: false,
  holdT: 0, breathT: 0,
  breath: { stage: 'in', cycle: 0, scale: 0, word: 'breathe in', wordAlpha: 0 },
  art: paintPieces(seed),
  fireflies: createFireflies(seed),
  fireflyCount: 8,
  stars: createStars(seed),
  glowSprite: makeGlowSprite(),
  audio: createAudio(),
  frozen: false,
};

// ---------------------------------------------------------------------------
// Phase changes
// ---------------------------------------------------------------------------
function begin() {
  G.audio.ensure();
  G.angles = initialAngles(seed);
  G.desired = [...G.angles];
  G.vel = [0, 0, 0]; G.spin = [0, 0, 0];
  G.settled = [false, false, false];
  G.settledOnce = [false, false, false];
  G.settledCount = 0;
  G.glow = [0, 0, 0];
  G.bonus = 0; G.sessionT = 0; G.arcDone = false;
  G.fireflyCount = 8;
  G.selected = 1;
  G.phase = 'session';
}

function startBreath() {
  G.phase = 'breath';
  G.breathT = 0;
  G.arcDone = true;
  G.audio.startBreath();
  refreshDerived();
}

function toGoodnight() {
  G.phase = 'goodnight';
  G.audio.stopBreath();
}

function resetToTitle() {
  G.phase = 'title';
  G.angles = [0, 0, 0]; G.desired = [0, 0, 0];
  G.settled = [false, false, false];
  G.settledOnce = [false, false, false];
  G.settledCount = 0;
  G.bonus = 0; G.sessionT = 0; G.arcDone = false;
  G.fireflyCount = 10;
  refreshDerived();
}

function tap() {
  if (G.phase === 'title') begin();
  else if (G.phase === 'breath') toGoodnight();
  else if (G.phase === 'goodnight') resetToTitle();
}

// ---------------------------------------------------------------------------
// The rings: ease toward targets under a hard speed cap, settle softly home.
// ---------------------------------------------------------------------------
function clampStep(v, cap) { return v > cap ? cap : v < -cap ? -cap : v; }

function updateRings(dt) {
  const cap = MAX_ANG_VEL * dt;
  for (let i = 0; i < 3; i++) {
    const prev = G.angles[i];
    if (G.dragRing === i) {
      const diff = wrapAngle(G.dragTarget - G.angles[i]);
      G.angles[i] += clampStep(diff * Math.min(1, dt * 7), cap);
    } else if (Math.abs(G.spin[i]) > 0.01) {
      G.angles[i] += G.spin[i] * dt;
      G.spin[i] *= Math.exp(-2.4 * dt);
      G.desired[i] = G.angles[i];
    } else {
      if (i === G.selected && G.phase === 'session') {
        if (G.keyLeft) G.desired[i] -= KEY_ANG_VEL * dt;
        if (G.keyRight) G.desired[i] += KEY_ANG_VEL * dt;
      }
      const diff = wrapAngle(G.desired[i] - G.angles[i]);
      G.angles[i] += clampStep(diff * Math.min(1, dt * 5), cap);
    }
    const inst = dt > 0 ? (G.angles[i] - prev) / dt : 0;
    G.vel[i] = G.vel[i] * 0.65 + inst * 0.35;

    // Settling and nudging away (never while the ring is in the hand).
    if (G.phase === 'session' && G.dragRing !== i) {
      const d = wrapAngle(G.angles[i]);
      if (!G.settled[i] && Math.abs(d) < SETTLE_TOL && Math.abs(G.vel[i]) < 0.06) {
        G.settled[i] = true;
        G.settledCount++;
        G.glow[i] = 1;
        G.desired[i] = G.angles[i] - d;      // the home this ring is passing
        if (!G.settledOnce[i]) {
          G.settledOnce[i] = true;
          G.bonus += SETTLE_BONUS;
          G.fireflyCount = Math.min(FIREFLY_MAX, G.fireflyCount + 10);
        }
        G.audio.bell(i);
      } else if (G.settled[i] && Math.abs(d) > NUDGE_AWAY) {
        G.settled[i] = false;
        G.settledCount--;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Derived values: arc progress, brightness, the breath's shape.
// ---------------------------------------------------------------------------
function ease(u) { return u * u * (3 - 2 * u); }
function stageFade(u, dur) {
  const v = Math.min(u / 0.9, (dur - u) / 0.9, 1);
  return v < 0 ? 0 : v;
}

function refreshDerived() {
  G.p = G.arcDone ? 1 : Math.min(1, G.sessionT / arcSeconds + G.bonus);
  const s = ease(G.p);
  G.brightness = 1 - (1 - BRIGHT_MIN) * s;
  G.dimness = 1 - G.brightness;
  G.audio.setArc(s);

  if (G.phase === 'breath') {
    const cycleLen = BREATH.inS + BREATH.holdS + BREATH.outS;
    const total = cycleLen * BREATH.cycles;
    const tt = Math.min(G.breathT, total - 0.001);
    const cycle = Math.floor(tt / cycleLen);
    const ct = tt - cycle * cycleLen;
    let stage, scale, word, alpha;
    if (ct < BREATH.inS) {
      stage = 'in'; scale = ease(ct / BREATH.inS); word = 'breathe in';
      alpha = stageFade(ct, BREATH.inS);
    } else if (ct < BREATH.inS + BREATH.holdS) {
      stage = 'hold'; scale = 1; word = 'hold';
      alpha = stageFade(ct - BREATH.inS, BREATH.holdS);
    } else {
      const u = ct - BREATH.inS - BREATH.holdS;
      stage = 'out'; scale = 1 - ease(u / BREATH.outS); word = 'breathe out';
      alpha = stageFade(u, BREATH.outS);
    }
    G.breath = { stage, cycle, scale, word, wordAlpha: alpha };
    G.audio.setBreathLevel(scale);
  }
}

// ---------------------------------------------------------------------------
// The frame loop.
// ---------------------------------------------------------------------------
function update(dt) {
  G.t += dt;
  for (let i = 0; i < 3; i++) if (G.glow[i] > 0) G.glow[i] = Math.max(0, G.glow[i] - dt / 2.5);

  if (G.phase === 'session' || G.phase === 'settle') {
    G.sessionT += dt;
    updateRings(dt);
    refreshDerived();
    if (G.settledCount >= 3) {
      G.phase = 'hold'; G.holdT = 0;
    } else if (G.phase === 'session' && G.p >= 1) {
      // The evening is over: the picture settles itself, gently.
      G.phase = 'settle';
      for (let i = 0; i < 3; i++) G.desired[i] = G.angles[i] - wrapAngle(G.angles[i]);
    } else if (G.phase === 'settle') {
      let home = true;
      for (let i = 0; i < 3; i++) if (Math.abs(wrapAngle(G.angles[i])) > 0.012) home = false;
      if (home) {
        for (let i = 0; i < 3; i++) { G.settled[i] = true; G.glow[i] = Math.max(G.glow[i], 0.7); }
        G.settledCount = 3;
        G.phase = 'hold'; G.holdT = 0;
      }
    }
  } else if (G.phase === 'hold') {
    G.holdT += dt;
    refreshDerived();
    if (G.holdT >= HOLD_SECONDS) startBreath();
  } else if (G.phase === 'breath') {
    G.breathT += dt;
    refreshDerived();
    const total = (BREATH.inS + BREATH.holdS + BREATH.outS) * BREATH.cycles;
    if (G.breathT >= total) toGoodnight();
  }
}

function fit() {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * s)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * s)}px`;
}
window.addEventListener('resize', fit);
fit();

const muteBtn = document.getElementById('muteBtn');
function toggleMute() {
  G.audio.ensure();
  G.audio.setMuted(!G.audio.muted);
  muteBtn.classList.toggle('muted', G.audio.muted);
}
muteBtn.addEventListener('click', toggleMute);

attachInput(G, canvas, { tap, toggleMute });

// Screenshot staging: freeze the staged frame; no audio, no clock advance.
if (params.shot) {
  stageShot(G, params.shot, arcSeconds);
  G.frozen = true;
  refreshDerived();
}

// Debug hooks for QA.
window.LULLOCK = {
  get state() {
    return {
      phase: G.phase,
      angles: [...G.angles],
      settled: [...G.settled],
      dim: G.dimness,
      brightness: G.brightness,
      breath: G.phase === 'breath' ? { ...G.breath } : null,
    };
  },
  begin() { if (G.phase === 'title') begin(); },
  settleAll() {
    for (let i = 0; i < 3; i++) {
      G.desired[i] = G.angles[i] - wrapAngle(G.angles[i]);
      G.angles[i] = G.desired[i];
      if (!G.settledOnce[i]) {
        G.settledOnce[i] = true;
        G.bonus += SETTLE_BONUS;
        G.fireflyCount = Math.min(FIREFLY_MAX, G.fireflyCount + 10);
      }
      G.settled[i] = true;
      G.glow[i] = 1;
    }
    G.settledCount = 3;
    refreshDerived();
  },
  skipToBreath() {
    if (G.phase === 'session' || G.phase === 'settle' || G.phase === 'hold') startBreath();
  },
};

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  if (!G.frozen) update(dt);
  drawFrame(x, G);
}
requestAnimationFrame(frame);
