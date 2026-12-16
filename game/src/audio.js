// Web Audio feedback: a bright two-note chime per find (rising with combo),
// a low buzz for a miss, and a small arpeggio when a scene clears. The
// context unlocks on the first user interaction, per browser policy.
let audioCtx = null;

export function unlockAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (Ctor) audioCtx = new Ctor();
}

function tone(freq, startOffset, duration, type = 'sine', gainValue = 0.12) {
  if (!audioCtx) return;
  const start = audioCtx.currentTime + startOffset;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function playFind(combo) {
  const base = 523 * Math.pow(1.059, Math.min(combo, 8));
  tone(base, 0, 0.16);
  tone(base * 1.5, 0.07, 0.22);
}

export function playMiss() {
  tone(160, 0, 0.22, 'sawtooth', 0.06);
}

export function playHint() {
  tone(880, 0, 0.14, 'triangle');
  tone(1174, 0.1, 0.18, 'triangle');
}

export function playClear() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.11, 0.3));
}
