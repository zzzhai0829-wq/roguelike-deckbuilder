// Synthesized sound: every effect is a few oscillators and a noise burst
// shaped in WebAudio. No audio files, nothing loaded, works offline.

let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.1, delay = 0, low = 400, high = 2400 } = {}) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime((low + high) / 2, t0);
  filter.Q.value = 0.7;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noise(0.09, { gain: 0.05, low: 900, high: 3200 }); },
  play() { tone(520, 0.12, { type: 'triangle', gain: 0.08, slide: 240 }); },
  slash() { noise(0.16, { gain: 0.14, low: 1400, high: 5200 }); tone(190, 0.14, { type: 'sawtooth', gain: 0.05, slide: -120 }); },
  heavy() { noise(0.3, { gain: 0.2, low: 200, high: 1400 }); tone(82, 0.34, { type: 'sine', gain: 0.22, slide: -40 }); },
  block() { tone(240, 0.16, { type: 'square', gain: 0.05 }); tone(360, 0.2, { type: 'triangle', gain: 0.07, delay: 0.03 }); },
  hurt() { tone(150, 0.22, { type: 'sawtooth', gain: 0.1, slide: -70 }); },
  poison() { tone(680, 0.25, { type: 'sine', gain: 0.06, slide: -420 }); },
  buff() { tone(392, 0.16, { type: 'triangle', gain: 0.08 }); tone(587, 0.24, { type: 'triangle', gain: 0.08, delay: 0.09 }); },
  gold() { tone(1180, 0.1, { type: 'square', gain: 0.04 }); tone(1560, 0.16, { type: 'square', gain: 0.04, delay: 0.06 }); },
  heal() { tone(523, 0.2, { type: 'sine', gain: 0.08 }); tone(784, 0.3, { type: 'sine', gain: 0.08, delay: 0.1 }); },
  death() { tone(220, 0.5, { type: 'triangle', gain: 0.12, slide: -160 }); noise(0.4, { gain: 0.08, low: 150, high: 900 }); },
  turn() { tone(330, 0.14, { type: 'triangle', gain: 0.07 }); },
  click() { tone(740, 0.06, { type: 'triangle', gain: 0.05 }); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.1, delay: i * 0.13 })); },
};
