// All sound is synthesized with WebAudio — no audio files, nothing to load.
// A tiny plucked-string arpeggio under card play, thuds for hits, chimes for loot.
let ctx = null;
let muted = false;
export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.18, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  card() { tone(660, 0.12, 'triangle', 0.08, 990); },
  draw() { tone(440, 0.08, 'triangle', 0.05, 587); },
  hit() { tone(160, 0.2, 'sawtooth', 0.14, 60); tone(90, 0.26, 'sine', 0.18, 45); },
  block() { tone(320, 0.14, 'square', 0.05, 240); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.12, 110); },
  coin() { tone(1318, 0.12, 'sine', 0.09); tone(1760, 0.2, 'sine', 0.09, null, 0.08); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.08, null, i * 0.09)); },
  power() { tone(392, 0.3, 'triangle', 0.1, 784); },
  death() { tone(300, 0.5, 'sawtooth', 0.1, 50); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.17)); },
  click() { tone(880, 0.06, 'triangle', 0.05); },
};
