// Lullock — the ?shot= protocol the judge's screenshots use, plus the test-only
// &arc= override. A shot stages one deterministic frame from the seed and
// freezes the simulation there: same seed, same frame, every time.
//   ?shot=start  the title scene, picture whole
//   ?shot=play   mid-session: one ring settled, the others turned, dim ~half
//   ?shot=end    the breathing cue, mid "breathe in"
// &seed=N picks the meadow; &arc=S shortens the wind-down arc (tests only).

import { SETTLE_BONUS } from './config.js';

export function readParams() {
  const q = new URLSearchParams(window.location.search);
  const seedRaw = parseInt(q.get('seed') || '7', 10);
  const arcRaw = parseFloat(q.get('arc') || '');
  return {
    shot: q.get('shot'),
    seed: Number.isFinite(seedRaw) ? seedRaw : 7,
    arc: Number.isFinite(arcRaw) && arcRaw > 0 ? arcRaw : null,
  };
}

export function stageShot(G, name, arcSeconds) {
  G.t = 30; // a fixed clock: fireflies and stars sit in deterministic places
  if (name === 'play') {
    G.phase = 'session';
    G.angles = [0, 0.85, -1.65];
    G.desired = [...G.angles];
    G.settled = [true, false, false];
    G.settledOnce = [true, false, false];
    G.settledCount = 1;
    G.glow = [0.7, 0, 0];
    G.bonus = SETTLE_BONUS;
    G.sessionT = arcSeconds * 0.55;         // with the settle bonus, dim ≈ half
    G.fireflyCount = 18;
  } else if (name === 'end') {
    G.phase = 'breath';
    G.angles = [0, 0, 0];
    G.desired = [0, 0, 0];
    G.settled = [true, true, true];
    G.settledOnce = [true, true, true];
    G.settledCount = 3;
    G.bonus = SETTLE_BONUS * 3;
    G.sessionT = arcSeconds;               // the arc is complete
    G.arcDone = true;
    G.breathT = 2.0;                        // halfway through the first breath in
    G.fireflyCount = 22;
  } else {
    // 'start' (and anything unrecognized): the title scene.
    G.phase = 'title';
    G.angles = [0, 0, 0];
    G.desired = [0, 0, 0];
    G.fireflyCount = 10;
  }
}
