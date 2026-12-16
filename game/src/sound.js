// Twin Atlas — synthesized sound. No audio files: every blip is an
// oscillator envelope, created lazily on the first user gesture so the
// browser's autoplay rules are respected and the game stays silent (but
// fully playable) until the player interacts.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type = 'sine', gain = 0.16) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** A correct find: a rising two-note chime, brighter with the combo. */
export function foundSound(combo = 1) {
  const base = 620 + Math.min(combo, 8) * 45;
  tone(base, 0, 0.16, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.22, 'sine', 0.16);
}

/** A wrong click: a soft low thud, never punishing. */
export function missSound() {
  tone(180, 0, 0.18, 'triangle', 0.12);
  tone(140, 0.05, 0.2, 'triangle', 0.1);
}

/** A hint: a gentle sparkle arpeggio. */
export function hintSound() {
  tone(880, 0, 0.14, 'sine', 0.1);
  tone(1174, 0.08, 0.14, 'sine', 0.1);
  tone(1568, 0.16, 0.2, 'sine', 0.1);
}

/** Scene cleared: a small fanfare. */
export function clearSound() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.16));
}

/** UI click. */
export function clickSound() {
  tone(440, 0, 0.07, 'sine', 0.07);
}
