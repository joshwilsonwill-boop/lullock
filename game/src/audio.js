// Soft sound, generated live with WebAudio only. No audio files, no network.
// A low two-note pad hums quietly under the session and fades toward near silence as the
// scene dims; each settling petal answers with one soft chime. Sound starts only after the
// player first touches the page, as browsers require.
// A slow rising scale for the settling chimes, so each petal sounds a little higher than the last.
let context = null;
let masterGain = null;
let padGain = null;
let started = false;
let muted = false;
let chimeStep = 0;

const CHIME_NOTES = [523.25, 554.37, 587.33, 622.25, 659.25, 698.46, 739.99, 783.99, 830.61, 880.0, 932.33, 987.77];

/** Start the pad the first time the player interacts. Safe to call more than once. */
export function startSound() {
  if (started) return;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    masterGain = context.createGain();
    masterGain.gain.value = muted ? 0 : 0.12;
    masterGain.connect(context.destination);
    padGain = context.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(masterGain);
    // Two soft sine voices a fifth apart, breathing slowly through a low frequency oscillator.
    const voices = [174.61, 261.63];
    for (const frequency of voices) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.value = 0.5;
      const lfo = context.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.18;
      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);
      voice.connect(voiceGain);
      voiceGain.connect(padGain);
      voice.start();
      lfo.start();
    }
    started = true;
  } catch {
    // Sound is a garnish: a browser without audio still plays the puzzle in silence.
    context = null;
  }
}

/** One soft chime when a petal settles, a little higher each time. */
export function playSettleChime() {
  if (!context || !masterGain || muted) return;
  try {
    const frequency = CHIME_NOTES[chimeStep % CHIME_NOTES.length];
    chimeStep += 1;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    voice.connect(gain);
    gain.connect(masterGain);
    voice.start(now);
    voice.stop(now + 2);
  } catch {
    // A failed chime is silent, never an error on screen.
  }
}

/**
 * Quieten the whole soundscape as the session dims: at full dim the pad is barely there.
 * `dim` runs 0 at the bright opening to 1 at the dimmest.
 */
export function setQuietness(dim) {
  if (!context || !masterGain) return;
  const level = muted ? 0 : 0.12 * (1 - dim * 0.92);
  try {
    masterGain.gain.linearRampToValueAtTime(level, context.currentTime + 0.8);
  } catch {
    // Ignore a gain that cannot be set.
  }
}

/** Toggle sound on and off. Returns true when sound is now on. */
export function toggleSound() {
  muted = !muted;
  if (context && masterGain) {
    try {
      masterGain.gain.value = muted ? 0 : 0.12;
    } catch {
      // Ignore a gain that cannot be set.
    }
  }
  return !muted;
}

export function soundIsOn() {
  return !muted;
}
