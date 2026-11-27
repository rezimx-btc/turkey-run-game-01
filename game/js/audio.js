// audio.js — procedural WebAudio sounds for Turkey Run.
// No audio files, no network. Every sound is an oscillator/noise burst
// built at play time. The AudioContext is created lazily on the first
// user gesture, so autoplay policies never block page load.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() { ensureCtx(); }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export const sounds = {
  flap() { tone(420, 0.12, 'sine', 0.12, 700); noiseBurst(0.08, 0.05, 1200); },
  gobble() {
    tone(220, 0.09, 'square', 0.08, 160);
    setTimeout(() => tone(200, 0.09, 'square', 0.08, 150), 90);
    setTimeout(() => tone(240, 0.12, 'square', 0.08, 170), 180);
  },
  corn() { tone(880, 0.08, 'sine', 0.12, 1320); },
  perfect() { tone(660, 0.1, 'sine', 0.12, 990); setTimeout(() => tone(990, 0.14, 'sine', 0.12, 1320), 90); },
  hit() { noiseBurst(0.22, 0.22, 700); tone(140, 0.25, 'sawtooth', 0.14, 60); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 130));
  },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.12), i * 160)); },
};

// Drain the physics event queue into sounds.
export function drainEvents(s) {
  for (const e of s.events) {
    if (e.type === 'flap') sounds.flap();
    else if (e.type === 'corn') sounds.corn();
    else if (e.type === 'perfect') sounds.perfect();
    else if (e.type === 'hit') sounds.hit();
    else if (e.type === 'levelWon') sounds.win();
    else if (e.type === 'gameOver') sounds.lose();
  }
  s.events.length = 0;
}
