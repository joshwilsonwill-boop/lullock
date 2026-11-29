// Lullock tuning: every number that sets the pace, the palette and the shape of one session.
// Nothing here moves fast. The ring turns at a walking pace, the light fades over minutes,
// and each breath is long enough to feel.
export const PETAL_COUNT = 12;
export const TAU = Math.PI * 2;

// A petal settles when it drifts within this angle of its home mark.
export const SETTLE_TOLERANCE = 0.085;
// The fastest the ring is ever allowed to turn, radians per second. Dragging harder does not
// speed it up: the puzzle stays slow on purpose.
export const MAX_TURN_SPEED = 0.22;
// One arrow key press nudges the ring by this much; holding a key turns it at the gentle rate.
export const KEY_TURN_SPEED = 0.16;
// The dim eases toward its target this fast, so light never jumps.
export const DIM_EASE = 0.22;
// Breathing cue: seconds in, seconds out, and how many slow breaths close the session.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_ROUNDS = 3;
// Fixed step for the simulation, so the ring turns the same on any machine.
export const STEP = 1 / 60;

// Each petal starts scattered away from its home mark by this fixed amount, spread across the
// full circle, so the player turns the ring through about one slow full turn to settle them
// all, a few at a time, in either direction.
export const PETAL_SCATTER = [0.42, 2.1, -1.2, 2.8, -2.4, 0.9, -0.6, 1.7, -2.9, 1.3, -1.8, 2.5];

// Soft dusk palette. Petal colours are muted and low contrast against the night sky, and every
// colour is lerped toward near black as the session dims, so the scene stays readable while it
// darkens. Each entry is [red, green, blue].
export const PALETTE = {
  skyTop: [58, 52, 96],
  skyBottom: [26, 24, 48],
  skyTopDim: [10, 10, 24],
  skyBottomDim: [4, 4, 12],
  moon: [244, 230, 196],
  moonDim: [120, 112, 92],
  ring: [168, 158, 196],
  guide: [150, 140, 180],
  text: [245, 234, 217],
  textSoft: [198, 188, 214],
  petal: [
    [216, 164, 168], [228, 190, 150], [190, 196, 168], [168, 178, 212],
    [204, 172, 206], [224, 178, 140], [178, 200, 190], [210, 160, 190],
    [232, 200, 164], [170, 190, 214], [200, 180, 200], [186, 202, 176],
  ],
  petalSettled: [148, 138, 168],
  breathRing: [196, 182, 220],
};
