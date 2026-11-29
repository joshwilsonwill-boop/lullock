// The screenshot scenes behind ?shot=start|mid|dim|breathe. Each one sets the puzzle to a real
// state a player could reach, then paints it, so every picture is the app itself at that stage
// of the session: bright at the start, half dimmed midway, nearly dark near the end, and the
// closing breathing cue. The same name always gives the same frame.
import { BREATH_IN_SECONDS } from './config.js';
import { createPuzzle, PHASE_BREATHE } from './puzzle.js';
import { SCREEN_BREATHE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Mark the first `count` petals as settled and set the dim to match, as play would. */
function settleFirst(puzzle, count) {
  for (let index = 0; index < count; index += 1) {
    puzzle.petals[index].settled = true;
  }
  puzzle.settledCount = count;
  puzzle.dim = count / puzzle.petals.length;
}

/**
 * Set `puzzle` to the named scene and return the screen to draw over it.
 * Unknown names stage the start.
 */
export function stageShot(name, puzzle) {
  const fresh = createPuzzle();
  puzzle.ringAngle = fresh.ringAngle;
  puzzle.petals = fresh.petals;
  puzzle.settledCount = 0;
  puzzle.dim = 0;
  puzzle.phase = fresh.phase;
  puzzle.breathTime = 0;
  puzzle.breathRound = 0;
  if (name === 'mid') {
    settleFirst(puzzle, 6);
    puzzle.ringAngle = 0.5;
    puzzle.dim = 0.5;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    settleFirst(puzzle, 11);
    puzzle.ringAngle = 0.9;
    puzzle.dim = 0.88;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breathe') {
    settleFirst(puzzle, 12);
    puzzle.phase = PHASE_BREATHE;
    puzzle.dim = 0.92;
    puzzle.breathTime = BREATH_IN_SECONDS / 2;
    puzzle.breathRound = 0;
    return { screen: SCREEN_BREATHE };
  }
  puzzle.ringAngle = fresh.ringAngle;
  return { screen: SCREEN_TITLE };
}
