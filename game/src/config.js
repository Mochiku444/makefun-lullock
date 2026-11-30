// Lullock — shared constants: stage geometry, the wind-down arc, the breath, the palette.
// Everything tunable lives here so the other files stay about behaviour, not numbers.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const CENTER = { x: 640, y: 356 };

// Ring geometry: the medallion ends at RING_RADII[0]; ring i spans RADII[i]..RADII[i+1].
export const RING_RADII = [96, 166, 236, 306];
export const DISC_R = 306;

// The wind-down arc: progress runs 0 -> 1 over ARC_SECONDS of session time,
// helped along a little each time a ring settles.
export const DEFAULT_ARC_SECONDS = 300;
export const SETTLE_BONUS = 0.12;
export const BRIGHT_MIN = 0.42;          // brightness multiplier at full dim
export const GAIN_START = 0.9;           // audio master gain at session start
export const GAIN_END = 0.22;            // ... and at full dim

// Turning is deliberately slow: a hard cap on angular speed, in radians/second.
export const MAX_ANG_VEL = (25 * Math.PI) / 180;
export const KEY_ANG_VEL = (11 * Math.PI) / 180;
export const WHEEL_STEP = (4 * Math.PI) / 180;
export const SETTLE_TOL = (1.2 * Math.PI) / 180;   // within this of home, a slow ring settles
export const NUDGE_AWAY = (3.5 * Math.PI) / 180;   // past this, a settled ring is unsettled again

// The closing breathing cue: breathe in, hold, breathe out — three slow cycles (~42 s).
export const BREATH = { inS: 4, holdS: 4, outS: 6, cycles: 3 };
export const HOLD_SECONDS = 4;           // pause on the completed picture before the cue

// Dusk pastels: powder blue, peach, cream, sage and rose over a deepening night slate.
export const PALETTE = {
  powder: '#a9c6e4',
  peach: '#f4cfb8',
  cream: '#f7ecd9',
  sage: '#b7c9ad',
  rose: '#e3b7c4',
  slate: '#22314a',
  ink: '#101623',
  text: '#f2ead9',
};
