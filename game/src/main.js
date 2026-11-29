// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s steps,
// and the renderer paints what is there. The session moves through title, play, breathing and
// good night. Nothing is timed, nothing is scored, nothing can fail.
//
// ?shot=start|mid|dim|breathe stages that scene instead of running the loop, paints it and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createPuzzle, stepBreath, stepPuzzle, PHASE_BREATHE, PHASE_DONE, PHASE_PLAY } from './puzzle.js';
import { createRenderer, SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ACTION_BEGIN, ACTION_RESTART, ACTION_TOGGLE_SOUND, createInput } from './input.js';
import { playSettleChime, setQuietness, startSound, toggleSound } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createPuzzle();
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, puzzle);
  renderer.draw(puzzle, scene.screen);
  requestAnimationFrame(() => {
    renderer.draw(puzzle, scene.screen);
    window.__shotReady = true;
  });
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastQuietness = -1;

  function beginSession() {
    startSound();
    if (screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      announce('Playing. Turn the ring slowly until each petal settles.');
    } else if (screen === SCREEN_DONE) {
      const fresh = createPuzzle();
      puzzle.ringAngle = fresh.ringAngle;
      puzzle.petals = fresh.petals;
      puzzle.settledCount = 0;
      puzzle.dim = 0;
      puzzle.phase = PHASE_PLAY;
      puzzle.breathTime = 0;
      puzzle.breathRound = 0;
      screen = SCREEN_PLAY;
      announce('A new quiet session. Turn the ring slowly.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_TOGGLE_SOUND) {
      startSound();
      announce(toggleSound() ? 'Sound on.' : 'Sound off.');
    }
    if (actions & ACTION_RESTART) beginSession();
    else if (actions & ACTION_BEGIN) beginSession();
  }

  function step() {
    if (screen !== SCREEN_PLAY && screen !== SCREEN_BREATHE) return;
    if (puzzle.phase === PHASE_BREATHE) {
      const breath = stepBreath(puzzle, STEP);
      if (breath === 'done') {
        screen = SCREEN_DONE;
        announce('Good night. Lullock will stay dim.');
      }
      return;
    }
    const wasSettled = puzzle.settledCount;
    stepPuzzle(puzzle, input.turnVelocity(STEP), STEP);
    if (puzzle.settledCount > wasSettled) {
      playSettleChime();
      announce(`${puzzle.settledCount} of 12 petals resting.`);
    }
    if (puzzle.phase === PHASE_BREATHE) {
      screen = SCREEN_BREATHE;
      announce('Every petal is resting. Breathe in, slowly. Breathe out, slowly.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATHE)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_PLAY && screen !== SCREEN_BREATHE) accumulator = 0;
    const quietness = Math.round(puzzle.dim * 20) / 20;
    if (quietness !== lastQuietness) {
      lastQuietness = quietness;
      setQuietness(puzzle.dim);
    }
    renderer.draw(puzzle, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  // A small read-only handle for automated checks: the current session state.
  window.__lullockState = () => ({
    screen,
    settled: puzzle.settledCount,
    dim: Math.round(puzzle.dim * 100) / 100,
    phase: puzzle.phase,
    breathRound: puzzle.breathRound,
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
