// The puzzle itself: one ring of soft petals, each with a home mark on the outer ring.
// Turning the ring slowly carries each petal past its mark, and a petal that arrives settles
// there with a soft chime. When every petal has settled, the session moves to the breathing cue.
import {
  BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_ROUNDS, DIM_EASE,
  PETAL_COUNT, PETAL_SCATTER, SETTLE_TOLERANCE, TAU,
} from './config.js';

export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_DONE = 'done';

/** The smallest absolute gap between two angles, in radians. */
export function angleGap(a, b) {
  let gap = (a - b) % TAU;
  if (gap > Math.PI) gap -= TAU;
  if (gap < -Math.PI) gap += TAU;
  return Math.abs(gap);
}

/** A fresh puzzle: the ring unturned, no petal settled, the room still bright. */
export function createPuzzle() {
  const petals = [];
  for (let index = 0; index < PETAL_COUNT; index += 1) {
    const home = (index / PETAL_COUNT) * TAU;
    petals.push({
      home,
      offset: home + PETAL_SCATTER[index],
      settled: false,
    });
  }
  // The ring starts turned so no petal crowds the title on the opening screen: the widest
  // gap between petals sits at the top.
  return {
    ringAngle: 1.41,
    petals,
    settledCount: 0,
    // 0 is the bright opening, 1 is the dimmest the scene gets before breathing.
    dim: 0,
    phase: PHASE_PLAY,
    breathTime: 0,
    breathRound: 0,
    // True for one step when a petal has just settled, so the caller can chime it.
    justSettled: false,
  };
}

/** The petal's current angle on screen: settled petals stay on their home mark. */
export function petalAngle(puzzle, petal) {
  return petal.settled ? petal.home : petal.offset + puzzle.ringAngle;
}

/**
 * Advance the puzzle one step. `turn` is the ring's angular velocity this step.
 * Petals settle as they drift onto their marks; the dim follows the settled count.
 */
export function stepPuzzle(puzzle, turn, dt) {
  puzzle.justSettled = false;
  if (puzzle.phase !== PHASE_PLAY) return;
  puzzle.ringAngle = (puzzle.ringAngle + turn * dt) % TAU;
  for (const petal of puzzle.petals) {
    if (petal.settled) continue;
    if (angleGap(petalAngle(puzzle, petal), petal.home) <= SETTLE_TOLERANCE) {
      petal.settled = true;
      puzzle.settledCount += 1;
      puzzle.justSettled = true;
    }
  }
  const targetDim = puzzle.settledCount / PETAL_COUNT;
  puzzle.dim += (targetDim - puzzle.dim) * Math.min(1, DIM_EASE * dt * 60);
  if (puzzle.settledCount === PETAL_COUNT) {
    puzzle.phase = PHASE_BREATHE;
    puzzle.breathTime = 0;
    puzzle.breathRound = 0;
  }
}

/**
 * Advance the breathing cue one step. Returns 'in' while breathing in, 'out' while breathing
 * out, and 'done' once the last slow breath has finished.
 */
export function stepBreath(puzzle, dt) {
  if (puzzle.phase !== PHASE_BREATHE) return 'in';
  puzzle.breathTime += dt;
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const inCycle = puzzle.breathTime % cycle;
  const round = Math.floor(puzzle.breathTime / cycle);
  puzzle.breathRound = round;
  if (round >= BREATH_ROUNDS) {
    puzzle.phase = PHASE_DONE;
    return 'done';
  }
  return inCycle < BREATH_IN_SECONDS ? 'in' : 'out';
}

/** 0 at the start of a breath in, 1 at its fullest, back to 0 at the end of a breath out. */
export function breathFullness(puzzle) {
  if (puzzle.phase === PHASE_DONE) return 0.15;
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const inCycle = puzzle.breathTime % cycle;
  if (inCycle < BREATH_IN_SECONDS) return inCycle / BREATH_IN_SECONDS;
  return 1 - (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
}

/** How far through the whole session the player is, 0 at the start and 1 at the breathing cue. */
export function sessionProgress(puzzle) {
  return puzzle.settledCount / PETAL_COUNT;
}
