// sound.js — tiny WebAudio synth effects. No audio files, no network.
// Every call is guarded so a silent environment never breaks the game.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = !!value;
}

function ensureContext() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch (_e) {
    return null;
  }
}

function tone(freq, dur, type, gain, when) {
  const ac = ensureContext();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch (_e) {
    /* silent */
  }
}

function noiseBurst(dur, gain, when) {
  const ac = ensureContext();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + (when || 0);
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(g);
    g.connect(ac.destination);
    src.start(t0);
  } catch (_e) {
    /* silent */
  }
}

export function unlockAudio() {
  ensureContext();
}

export function playKick() {
  noiseBurst(0.09, 0.22);
  tone(160, 0.1, 'triangle', 0.18);
}

export function playPass() {
  tone(520, 0.08, 'sine', 0.1);
  tone(660, 0.09, 'sine', 0.09, 0.06);
}

export function playWhistle(times) {
  const n = times || 1;
  for (let i = 0; i < n; i++) tone(2350, 0.28, 'square', 0.05, i * 0.34);
}

export function playGoalCheer() {
  noiseBurst(0.9, 0.2);
  tone(523, 0.16, 'sine', 0.12);
  tone(659, 0.16, 'sine', 0.12, 0.12);
  tone(784, 0.3, 'sine', 0.14, 0.24);
  tone(1047, 0.35, 'sine', 0.12, 0.36);
}

export function playClick() {
  tone(880, 0.05, 'sine', 0.07);
}

export function playBounce() {
  tone(220, 0.05, 'triangle', 0.06);
}
