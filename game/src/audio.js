// Sound, synthesised live with WebAudio: no audio files, nothing to download.
// A cannon boom is filtered noise, a coin is a bright blip, a splash is a short wash.
let audioCtx = null;
let muted = false;

function ensureCtx() {
  if (audioCtx) return audioCtx;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

/** Call from a user gesture so the browser lets sound start. */
export function unlockAudio() {
  const ctx = ensureCtx();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, dur, type, gainValue, slideTo) {
  if (muted) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, filterFreq, gainValue) {
  if (muted) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export const sfx = {
  cannon() {
    noiseBurst(0.45, 320, 0.5);
    blip(90, 0.3, 'sine', 0.35, 40);
  },
  coin() {
    blip(880, 0.09, 'sine', 0.2);
    blip(1320, 0.14, 'sine', 0.18);
  },
  chest() {
    blip(523, 0.12, 'triangle', 0.25);
    blip(659, 0.12, 'triangle', 0.25);
    blip(784, 0.22, 'triangle', 0.25);
  },
  hit() {
    noiseBurst(0.2, 900, 0.35);
  },
  splash() {
    noiseBurst(0.5, 700, 0.3);
  },
  sink() {
    blip(220, 0.8, 'sawtooth', 0.2, 55);
    noiseBurst(0.8, 500, 0.25);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.25), i * 130));
  },
};
