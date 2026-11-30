// Every tuning number and colour in one place. The playfield is a fixed 1280x800 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };
export const CENTER = { x: 640, y: 400 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The three moon rings, outside in: radius, how many lantern stars ride on each, and the
 *  rotation (radians) at which that ring's lanterns gather into the beam. */
export const RINGS = [
  { radius: 130, lanterns: 6, target: 0.0 },
  { radius: 215, lanterns: 8, target: Math.PI / 8 },
  { radius: 300, lanterns: 10, target: -Math.PI / 10 },
];

/** How close (radians) a ring must be to its target before it gently settles into place. */
export const SNAP_TOLERANCE = 0.07;
/** How fast a ring eases into its snapped angle, per second. */
export const SNAP_EASE = 1.6;
/** Radians per second a ring turns while an arrow key is held: slow, on purpose. */
export const KEY_TURN_SPEED = 0.55;
/** Radians a full drag across the ring's diameter turns it by. */
export const DRAG_TURN = Math.PI * 2;
/** Seconds of stillness after the last ring settles before the breathing cue begins. */
export const BREATH_DELAY = 2.5;
/** One slow breath: seconds in, seconds out. */
export const BREATH_IN = 4;
export const BREATH_OUT = 4;
/** Breaths before the goodnight screen. */
export const BREATHS = 3;

/** Dimming: how much of the night falls with each ring that settles (0 = opening, 1 = all rest). */
export const DIM_PER_RING = 1 / 3;

export const PALETTE = {
  backdrop: '#0a0a1e',
  skyTop: '#1b1b3a',
  skyMid: '#2c2350',
  skyLow: '#3d2b5c',
  horizon: '#57406e',
  moon: '#f6d9a0',
  moonCore: '#fdf3d8',
  beam: '#f2c979',
  ring: '#8f86b8',
  ringSelected: '#cbb8e8',
  lanternLit: '#ffd98a',
  lanternDim: '#7a6a9e',
  star: '#cfc8ee',
  text: '#e8e2f5',
  muted: '#a89ec4',
  breath: '#f6d9a0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the game remembers that a session was finished (this browser only). */
export const RESTED_KEY = 'lullock.rested';
