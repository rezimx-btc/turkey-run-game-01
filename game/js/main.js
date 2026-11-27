// main.js — glue for Turkey Run: The Great Escape.
// Owns the canvas, the rAF loop (fixed 1/60 s steps), keyboard/mouse/
// touch input, level flow, ?shot= staging for screenshots, and the
// window.__turkey debug API used by the scripted playtest.
// Game rules live in physics.js; drawing in render.js; DOM in hud.js.

import { LEVELS, GROUND_Y } from './levels.js';
import { newState, startLevel, step, doJump, DT, TURKEY_H } from './physics.js';
import { render } from './render.js';
import { bindHud, updateHud, setBrief } from './hud.js';
import { drainEvents, setMuted, unlockAudio } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const hud = bindHud(document);

let state = newState(0);
const input = { jump: false };
let acc = 0;
let lastTs = 0;
let frozen = false; // ?shot= staging freezes the loop after staging

function frame(ts) {
  requestAnimationFrame(frame);
  if (frozen) return;
  if (!lastTs) lastTs = ts;
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let n = 0;
  while (acc >= DT && n < 5) {
    step(state, input, DT);
    acc -= DT;
    n++;
  }
  if (n === 5) acc = 0;
  drainEvents(state);
  render(ctx, state, W, H);
  updateHud(hud, state);
}

function startCurrent() {
  unlockAudio();
  if (state.phase === 'ready' || state.phase === 'paused') state.phase = 'playing';
  else if (state.phase === 'levelWon') startLevel(state, state.levelIdx + 1), setBrief(hud, state);
  else if (state.phase === 'gameOver' || state.phase === 'campaignWon') startLevel(state, 0), setBrief(hud, state);
  render(ctx, state, W, H);
  updateHud(hud, state);
}

function restart() {
  startLevel(state, state.levelIdx);
  setBrief(hud, state);
  render(ctx, state, W, H);
  updateHud(hud, state);
}

function togglePause() {
  if (state.phase === 'playing') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'playing';
  updateHud(hud, state);
}

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
  document.getElementById('mute-btn').textContent = state.muted ? '🔇 Muted' : '🔊 Sound';
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    unlockAudio();
    if (state.phase === 'ready' || state.phase === 'levelWon') startCurrent();
    else if (state.phase === 'playing') input.jump = true;
  } else if (e.code === 'Enter') {
    if (state.phase !== 'playing') startCurrent();
  } else if (e.code === 'KeyP') togglePause();
  else if (e.code === 'KeyR') restart();
  else if (e.code === 'KeyM') toggleMute();
});
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width);
  // Tap the left half = jump, right half = also jump (big touch target).
  void x;
  if (state.phase === 'ready' || state.phase === 'levelWon') startCurrent();
  else if (state.phase === 'playing') input.jump = true;
});
document.getElementById('start-btn').addEventListener('click', startCurrent);
document.getElementById('restart-btn').addEventListener('click', restart);
document.getElementById('pause-btn').addEventListener('click', togglePause);
document.getElementById('mute-btn').addEventListener('click', toggleMute);

// ---- ?shot= staging: deterministic frozen states for screenshots ----
// cover  = level 1 mid-run, turkey mid-jump over a fence, corn ahead
// chase  = level 2, farmer close behind, dusk
// night  = level 3, hawk overhead, fox ahead
// escape = level 1 victory screen (safe forest reached)
function stage(shot) {
  const conf = {
    cover: { level: 0, dist: 210, jump: true },
    chase: { level: 1, dist: 640, jump: false },
    night: { level: 2, dist: 430, jump: false },
    escape: { level: 0, dist: 1200, jump: false },
  }[shot];
  if (!conf) return false;
  startLevel(state, conf.level);
  setBrief(hud, state);
  if (shot === 'escape') {
    state.phase = 'levelWon';
    state.score = 1240;
    state.corn = 18;
    state.perfectDodges = 7;
    state.distanceM = state.level.goalM;
    state.scrollX = state.level.goalM * 10 - 900; // safe-forest trees visible at x≈900
    state.lastReason = 'Dawn Meadow cleared! Safe-forest bonus +350.';
    state.turkey.y = GROUND_Y - TURKEY_H;
  } else {
    state.phase = 'playing';
    state.scrollX = conf.dist * 10;
    state.distanceM = conf.dist;
    state.score = conf.dist * 2 + 40;
    state.corn = Math.floor(conf.dist / 40);
    if (shot === 'night') {
      // Frame a hawk overhead, ~480 px ahead of the turkey (2nd hawk, so
      // the run is visibly under way rather than at the start line).
      const hawks = state.layout.spawns.filter((sp) => sp.kind === 'hawk');
      const hawk = hawks[1] || hawks[0];
      if (hawk) {
        state.scrollX = hawk.x - 700;
        state.distanceM = Math.floor(state.scrollX / 10);
        state.score = state.distanceM * 2 + 40;
        state.corn = Math.floor(state.distanceM / 40);
      }
    }
    if (conf.jump) {
      state.turkey.y = GROUND_Y - TURKEY_H - 120;
      state.turkey.vy = -300;
      state.turkey.grounded = false;
    }
  }
  frozen = true;
  render(ctx, state, W, H);
  updateHud(hud, state);
  return true;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stage(shot);
} else {
  setBrief(hud, state);
  render(ctx, state, W, H);
  updateHud(hud, state);
}
requestAnimationFrame(frame);

// ---- window.__turkey debug API (used by the scripted playtest) ----
window.__turkey = {
  state: () => ({
    phase: state.phase,
    level: state.level.id,
    levelName: state.level.name,
    score: state.score,
    corn: state.corn,
    combo: state.combo,
    bestCombo: state.bestCombo,
    health: state.health,
    hits: state.hits,
    distanceM: Math.floor(state.distanceM),
    farthestM: Math.floor(state.farthestM),
    perfectDodges: state.perfectDodges,
    jumps: state.jumps,
    reason: state.lastReason,
    turkeyY: Math.round(state.turkey.y),
    grounded: state.turkey.grounded,
    scrollX: Math.round(state.scrollX),
  }),
  // Advance the simulation N fixed ticks through the real step() path.
  step(n) {
    for (let i = 0; i < n; i++) step(state, input, DT);
    drainEvents(state);
    render(ctx, state, W, H);
    updateHud(hud, state);
    return this.state();
  },
  jump() { return doJump(state); },
  pressJump() { input.jump = true; return true; },
  start(levelIdx) {
    startLevel(state, typeof levelIdx === 'number' ? levelIdx : 0);
    setBrief(hud, state);
    return this.state();
  },
  nextLevel() {
    startLevel(state, state.levelIdx + 1);
    setBrief(hud, state);
    return this.state();
  },
  setAutopilot(on) { state.autopilot = !!on; return state.autopilot; },
  // Drive the turkey with the autopilot until the level ends (or cap ticks).
  // Returns the end state. The autopilot decides jumps inside step(),
  // exactly like a player pressing Space.
  autoRun(maxTicks) {
    state.autopilot = true;
    let n = 0;
    const cap = maxTicks || 20000;
    while (state.phase === 'playing' && n < cap) {
      step(state, input, DT);
      n++;
    }
    state.autopilot = false;
    drainEvents(state);
    render(ctx, state, W, H);
    updateHud(hud, state);
    return { ...this.state(), ticks: n };
  },
  // Force a hazard hit: place the turkey on the next ground obstacle.
  forceHit() {
    for (const sp of state.layout.spawns) {
      const sx = sp.x - state.scrollX;
      if (sx > 200) {
        state.scrollX = sp.x - 220;
        state.turkey.y = GROUND_Y - TURKEY_H;
        state.turkey.grounded = true;
        state.invulnT = 0;
        break;
      }
    }
    return this.step(3);
  },
  setHealth(h) { state.health = h; return state.health; },
  setPhase(p) { state.phase = p; return state.phase; },
  setMuted(m) { state.muted = !!m; setMuted(state.muted); return state.muted; },
};
