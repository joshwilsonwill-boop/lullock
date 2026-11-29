// Painting: everything on screen is drawn procedurally on one canvas, a dusk sky, a ring of
// soft glowing petals around a quiet moon, and the breathing circle that closes the session.
// Colours are lerped toward near black by the session dim, so the scene darkens smoothly and
// the words stay readable all the way down.
import {
  BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_ROUNDS, PALETTE, PETAL_COUNT, TAU,
} from './config.js';
import { breathFullness, petalAngle, PHASE_BREATHE, PHASE_DONE } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_DONE = 'done';

/** Blend a colour toward its dim version by `dim` (0 bright, 1 darkest) and return a CSS colour. */
function shade(bright, dark, dim, alpha) {
  const r = Math.round(bright[0] + (dark[0] - bright[0]) * dim);
  const g = Math.round(bright[1] + (dark[1] - bright[1]) * dim);
  const b = Math.round(bright[2] + (dark[2] - bright[2]) * dim);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** A small deterministic scatter of stars, the same on every visit. */
function starPositions(count) {
  const stars = [];
  let seed = 1234567;
  for (let i = 0; i < count; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const x = (seed % 1000) / 1000;
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const y = (seed % 1000) / 1000;
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const size = 0.6 + (seed % 100) / 100 * 1.4;
    stars.push({ x, y, size });
  }
  return stars;
}

const STARS = starPositions(80);

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  }

  function drawSky(size, dim) {
    const gradient = ctx.createLinearGradient(0, 0, 0, size.height);
    gradient.addColorStop(0, shade(PALETTE.skyTop, PALETTE.skyTopDim, dim, 1));
    gradient.addColorStop(1, shade(PALETTE.skyBottom, PALETTE.skyBottomDim, dim, 1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    // Stars fade out as the room darkens, so nothing twinkles late at night.
    const starAlpha = Math.max(0, 0.75 * (1 - dim * 1.4));
    if (starAlpha > 0.01) {
      ctx.fillStyle = `rgba(235, 228, 245, ${starAlpha})`;
      for (const star of STARS) {
        ctx.beginPath();
        ctx.arc(star.x * size.width, star.y * size.height, star.size, 0, TAU);
        ctx.fill();
      }
    }
  }

  function drawMoon(size, dim, cy) {
    const cx = size.width / 2;
    const radius = Math.min(size.width, size.height) * 0.085;
    ctx.save();
    ctx.shadowColor = shade(PALETTE.moon, PALETTE.moonDim, dim, 0.5);
    ctx.shadowBlur = radius * 0.9;
    ctx.fillStyle = shade(PALETTE.moon, PALETTE.moonDim, dim, 0.95);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
    // A soft crater, drawn, never an image.
    ctx.fillStyle = shade(PALETTE.moon, PALETTE.moonDim, dim, 0.35);
    ctx.beginPath();
    ctx.arc(cx - radius * 0.3, cy - radius * 0.2, radius * 0.16, 0, TAU);
    ctx.fill();
  }

  /** One petal: a soft teardrop pointing outward from the ring, drawn with bezier curves. */
  function drawPetal(cx, cy, angle, length, width, colour, glow) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.shadowColor = colour;
    ctx.shadowBlur = glow;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(width, -length * 0.35, width, -length * 0.75, 0, -length);
    ctx.bezierCurveTo(-width, -length * 0.75, -width, -length * 0.35, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawRing(puzzle, size, dim, cy, scale) {
    const cx = size.width / 2;
    const ringRadius = Math.min(size.width, size.height) * 0.28 * scale;
    const petalLength = ringRadius * 0.38;
    const petalWidth = ringRadius * 0.13;
    // The faint outer ring and the home marks each petal is turning toward.
    ctx.strokeStyle = shade(PALETTE.ring, PALETTE.ring, dim, 0.28 - dim * 0.12);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ringRadius + petalLength * 0.9, 0, TAU);
    ctx.stroke();
    for (const petal of puzzle.petals) {
      const hx = cx + Math.cos(petal.home - Math.PI / 2) * (ringRadius + petalLength * 0.9);
      const hy = cy + Math.sin(petal.home - Math.PI / 2) * (ringRadius + petalLength * 0.9);
      ctx.fillStyle = petal.settled
        ? shade(PALETTE.petalSettled, PALETTE.petalSettled, dim, 0.9)
        : shade(PALETTE.guide, PALETTE.guide, dim, 0.4);
      ctx.beginPath();
      ctx.arc(hx, hy, petal.settled ? 5 : 3.5, 0, TAU);
      ctx.fill();
    }
    // The petals themselves, settled ones resting on their marks, the rest carried by the ring.
    puzzle.petals.forEach((petal, index) => {
      const angle = petalAngle(puzzle, petal) - Math.PI / 2;
      const px = cx + Math.cos(angle) * ringRadius;
      const py = cy + Math.sin(angle) * ringRadius;
      const base = petal.settled ? PALETTE.petalSettled : PALETTE.petal[index];
      const colour = shade(base, [26, 24, 44], dim, petal.settled ? 0.85 : 0.95);
      drawPetal(px, py, angle + Math.PI / 2, petalLength, petalWidth, colour, petal.settled ? 6 : 14);
    });
  }

  function drawWords(size, lines, dim) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, index) => {
      ctx.font = line.font;
      ctx.fillStyle = shade(line.colour, line.colour, dim, line.alpha);
      ctx.fillText(line.text, size.width / 2, line.y(size.height));
    });
  }

  function drawTitle(size, dim) {
    drawWords(size, [
      { text: 'Lullock', font: '600 64px Georgia, serif', colour: PALETTE.text, alpha: 0.95, y: (h) => h * 0.10 },
      { text: 'the bedtime puzzle that dims you to sleep', font: '400 20px Georgia, serif', colour: PALETTE.textSoft, alpha: 0.9, y: (h) => h * 0.10 + 44 },
      { text: 'Drag the ring slowly, or use the arrow keys.', font: '400 19px system-ui, sans-serif', colour: PALETTE.text, alpha: 0.9, y: (h) => h * 0.10 + 76 },
      { text: 'Each petal settles on its mark. The room dims. The sound quiets.', font: '400 17px system-ui, sans-serif', colour: PALETTE.textSoft, alpha: 0.85, y: (h) => h * 0.10 + 104 },
      { text: 'Press Space or click to begin', font: '400 16px system-ui, sans-serif', colour: PALETTE.textSoft, alpha: 0.8, y: (h) => h * 0.10 + 132 },
    ], dim);
  }

  function drawProgress(puzzle, size, dim) {
    const settled = puzzle.settledCount;
    const line = settled === 0
      ? 'Turn the ring gently. Nothing here is in a hurry.'
      : settled === PETAL_COUNT
        ? 'Every petal is resting.'
        : `${settled} of ${PETAL_COUNT} petals resting. The room is growing dimmer.`;
    drawWords(size, [
      { text: line, font: '400 19px system-ui, sans-serif', colour: PALETTE.text, alpha: 0.92, y: (h) => h * 0.9 },
      { text: 'M for sound on or off. R to begin again.', font: '400 14px system-ui, sans-serif', colour: PALETTE.textSoft, alpha: 0.7, y: (h) => h * 0.9 + 26 },
    ], dim);
  }

  function drawBreath(puzzle, size, dim, done) {
    const cx = size.width / 2;
    const cy = size.height * 0.44;
    const baseRadius = Math.min(size.width, size.height) * 0.16;
    const fullness = breathFullness(puzzle);
    const radius = baseRadius * (0.55 + 0.6 * fullness);
    const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    const inCycle = puzzle.breathTime % cycle;
    const breathingIn = inCycle < BREATH_IN_SECONDS;
    ctx.save();
    ctx.strokeStyle = shade(PALETTE.breathRing, PALETTE.breathRing, dim, 0.85);
    ctx.lineWidth = 2;
    ctx.shadowColor = shade(PALETTE.breathRing, PALETTE.breathRing, dim, 0.6);
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = shade(PALETTE.breathRing, PALETTE.breathRing, dim, 0.25 + 0.35 * fullness);
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, 0, TAU);
    ctx.fill();
    const word = done ? 'Good night' : breathingIn ? 'Breathe in' : 'Breathe out';
    const sub = done
      ? 'Lullock will stay dim. Sleep well.'
      : `Slow breath ${Math.min(puzzle.breathRound + 1, BREATH_ROUNDS)} of ${BREATH_ROUNDS}. Follow the circle.`;
    drawWords(size, [
      { text: word, font: '600 44px Georgia, serif', colour: PALETTE.text, alpha: 0.95, y: () => cy + radius + 64 },
      { text: sub, font: '400 18px system-ui, sans-serif', colour: PALETTE.textSoft, alpha: 0.85, y: () => cy + radius + 100 },
    ], dim);
    if (done) {
      drawWords(size, [
        { text: 'Press R or click to begin again', font: '400 16px system-ui, sans-serif', colour: PALETTE.textSoft, alpha: 0.8, y: (h) => h * 0.9 },
      ], dim);
    }
  }

  return {
    resize,
    /** Paint one frame of `screen` for the given puzzle state. */
    draw(puzzle, screen) {
      const size = resize();
      const dim = puzzle.dim;
      drawSky(size, dim);
      if (screen === SCREEN_BREATHE || screen === SCREEN_DONE) {
        drawBreath(puzzle, size, dim, screen === SCREEN_DONE);
        return;
      }
      // On the title screen the ring sits lower and smaller, clear of the words at the top.
      const cy = screen === SCREEN_TITLE ? size.height * 0.58 : size.height / 2;
      const scale = screen === SCREEN_TITLE ? 0.8 : 0.95;
      drawMoon(size, dim, cy);
      drawRing(puzzle, size, dim, cy, scale);
      if (screen === SCREEN_TITLE) drawTitle(size, dim);
      else drawProgress(puzzle, size, dim);
    },
  };
}
