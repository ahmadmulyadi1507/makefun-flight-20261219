// Suara sintesis Web Audio: dengung mesin mengikuti throttle,
// bunyi ring, alarm stall, dan denting pendaratan. Tanpa berkas audio.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let windGain = null;
export let muted = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();

  engineOsc = ctx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 62;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();

  // Desir angin dari noise yang disaring.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 700;
  windGain = ctx.createGain();
  windGain.gain.value = 0;
  noise.connect(windFilter).connect(windGain).connect(ctx.destination);
  noise.start();
}

export function setEngine(throttle, speedKmh, flying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(48 + throttle * 74, t, 0.12);
  engineGain.gain.setTargetAtTime(flying ? 0.015 + throttle * 0.05 : 0, t, 0.15);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speedKmh / 6000) : 0, t, 0.2);
}

function tone(freq, dur, type = "sine", vol = 0.12, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function ringSound(combo) {
  const base = 660 + combo * 60;
  tone(base, 0.22, "sine", 0.14);
  tone(base * 1.5, 0.3, "sine", 0.1, 0.07);
}

export function missSound() {
  tone(220, 0.3, "triangle", 0.1, 0, 160);
}

export function stallSound() {
  tone(880, 0.14, "square", 0.05);
  tone(880, 0.14, "square", 0.05, 0.18);
}

export function touchdownSound(soft) {
  tone(soft ? 520 : 300, 0.35, "triangle", 0.14, 0, soft ? 780 : 200);
  if (soft) tone(1040, 0.4, "sine", 0.08, 0.12);
}

export function crashSound() {
  tone(140, 0.7, "sawtooth", 0.16, 0, 40);
}

export function toggleMute() {
  muted = !muted;
  if (muted && ctx) {
    engineGain.gain.value = 0;
    windGain.gain.value = 0;
  }
  return muted;
}
