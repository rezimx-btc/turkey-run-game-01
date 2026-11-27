// physics.js — pure game simulation for Turkey Run: The Great Escape.
// Fixed timestep (1/60 s). No DOM, no audio, no randomness at run time:
// every spawn comes from levels.js, so the same inputs give the same play.
// main.js calls step(state, input, dt) from the rAF loop and from the
// debug API, so the scripted playtest drives the REAL game logic.

import { LEVELS, OBSTACLE_KINDS, GROUND_Y, TURKEY_X, PX_PER_M, buildLevel } from './levels.js';

export const DT = 1 / 60;
export const GRAVITY = 2400;
export const JUMP_VEL = -860;
export const FLAP_VEL = -680;
export const TURKEY_W = 62;
export const TURKEY_H = 54;

export function newState(levelIdx) {
  const level = LEVELS[levelIdx];
  const layout = buildLevel(level);
  return {
    levelIdx,
    level,
    layout,
    phase: 'ready', // ready | playing | paused | levelWon | gameOver | campaignWon
    t: 0,
    scrollX: 0,
    distanceM: 0,
    speed: level.speed,
    turkey: { y: GROUND_Y - TURKEY_H, vy: 0, grounded: true, flapsLeft: 1 },
    health: 3,
    score: 0,
    corn: 0,
    combo: 1,
    comboStreak: 0,
    bestCombo: 1,
    perfectDodges: 0,
    hits: 0,
    jumps: 0,
    lastReason: '',
    invulnT: 0,
    floaters: [], // {text, x, y, t, color}
    events: [],   // {type, ...} drained by hud/audio each tick
    passed: new Set(),
    eatenCorn: new Set(),
    autopilot: false,
    muted: false,
    farthestM: 0,
  };
}

function addFloater(s, text, color) {
  s.floaters.push({ text, x: TURKEY_X + 40, y: s.turkey.y - 20, t: 0, color });
  if (s.floaters.length > 8) s.floaters.shift();
}

function addScore(s, base, why) {
  const gained = Math.round(base * s.combo);
  s.score += gained;
  s.events.push({ type: 'score', gained, why, combo: s.combo });
  return gained;
}

function bumpCombo(s) {
  s.comboStreak += 1;
  s.combo = Math.min(3, 1 + Math.floor(s.comboStreak / 4) * 0.5);
  if (s.combo > s.bestCombo) s.bestCombo = s.combo;
}

function resetCombo(s) {
  s.comboStreak = 0;
  s.combo = 1;
}

// The autopilot: the same jump decision a skilled player would make,
// driven through the normal jump input below. Looks at the nearest
// obstacle ahead; jumps ground obstacles, stays grounded under hawks.
export function autopilotWantsJump(s) {
  const tk = s.turkey;
  if (!tk.grounded && tk.flapsLeft <= 0) return false;
  for (const sp of s.layout.spawns) {
    const sx = sp.x - s.scrollX;
    const def = OBSTACLE_KINDS[sp.kind];
    if (sx + def.w < TURKEY_X - 10) continue; // already passed
    if (sx > TURKEY_X + 320) break; // too far to care
    if (def.flying) return false; // hawk overhead: stay low, do not jump into it
    const dist = sx - (TURKEY_X + TURKEY_W);
    const trigger = 110 + (s.speed - 260) * 0.25;
    if (dist <= trigger && tk.grounded) return true;
    if (dist <= 40 && !tk.grounded && tk.flapsLeft > 0 && tk.vy > -100) return true;
    return false;
  }
  return false;
}

export function doJump(s) {
  const tk = s.turkey;
  if (s.phase !== 'playing') return false;
  if (tk.grounded) {
    tk.vy = JUMP_VEL;
    tk.grounded = false;
    tk.flapsLeft = 1;
    s.jumps += 1;
    s.events.push({ type: 'flap' });
    return true;
  }
  if (tk.flapsLeft > 0) {
    tk.vy = FLAP_VEL;
    tk.flapsLeft -= 1;
    s.jumps += 1;
    s.events.push({ type: 'flap' });
    return true;
  }
  return false;
}

function turkeyBox(s) {
  return { x: TURKEY_X + 4, y: s.turkey.y + 4, w: TURKEY_W - 10, h: TURKEY_H - 8 };
}

function obstacleBox(s, sp) {
  const def = OBSTACLE_KINDS[sp.kind];
  let x = sp.x - s.scrollX;
  if (def.chases) x -= Math.min(60, s.t * 12); // fox creeps toward the turkey
  const y = def.flying ? def.flyY : GROUND_Y - def.h;
  return { x: x + 4, y: y + 4, w: def.w - 8, h: def.h - 6 };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function hitTurkey(s, sp, box) {
  s.hits += 1;
  s.health -= 1;
  s.invulnT = 1.5;
  resetCombo(s);
  s.events.push({ type: 'hit', kind: sp.kind, health: s.health });
  addFloater(s, 'OUCH! -1 feather', '#ff5a4d');
  const def = OBSTACLE_KINDS[sp.kind];
  const label = def.label;
  if (s.health <= 0) {
    s.phase = 'gameOver';
    s.lastReason = s.level.id === 2 && sp.kind === 'farmer'
      ? 'The farmer caught you!'
      : sp.kind === 'fox' ? 'The fox caught you!'
      : sp.kind === 'hawk' ? 'The hawk snatched you!'
      : sp.kind === 'farmer' ? 'The farmer caught you!'
      : `Caught by a ${label.toLowerCase()} — out of feathers!`;
    s.events.push({ type: 'gameOver', reason: s.lastReason });
  }
}

export function step(s, input, dt) {
  if (s.phase === 'paused') return;
  if (s.phase !== 'playing') return;
  s.t += dt;
  if (s.invulnT > 0) s.invulnT -= dt;

  if (s.autopilot && autopilotWantsJump(s)) doJump(s);
  else if (input && input.jump) { doJump(s); input.jump = false; }

  // Vertical physics.
  const tk = s.turkey;
  tk.vy += GRAVITY * dt;
  tk.y += tk.vy * dt;
  if (tk.y >= GROUND_Y - TURKEY_H) {
    tk.y = GROUND_Y - TURKEY_H;
    tk.vy = 0;
    tk.grounded = true;
    tk.flapsLeft = 1;
  }

  // Scroll the world.
  s.scrollX += s.speed * dt;
  s.distanceM = s.scrollX / PX_PER_M;
  if (s.distanceM > s.farthestM) s.farthestM = s.distanceM;
  // Distance trickle: +1 point per 5 m, no combo on it.
  const trickle = Math.floor(s.distanceM / 5) - Math.floor((s.distanceM - (s.speed * dt) / PX_PER_M) / 5);
  if (trickle > 0) s.score += trickle;

  const tb = turkeyBox(s);

  // Obstacles: collision + pass detection (PERFECT dodge = cleared airborne).
  for (let i = 0; i < s.layout.spawns.length; i++) {
    const sp = s.layout.spawns[i];
    const def = OBSTACLE_KINDS[sp.kind];
    const box = obstacleBox(s, sp);
    const screenRight = box.x + box.w;
    if (screenRight < TURKEY_X - 40) {
      if (!s.passed.has(i)) {
        s.passed.add(i);
        if (!tk.grounded && !def.flying) {
          s.perfectDodges += 1;
          bumpCombo(s);
          const gained = addScore(s, 25, 'PERFECT dodge');
          addFloater(s, `PERFECT +${gained}`, '#ffd94d');
          s.events.push({ type: 'perfect' });
        } else if (!def.flying) {
          bumpCombo(s);
        }
      }
      continue;
    }
    if (box.x > TURKEY_X + TURKEY_W + 400) break;
    if (s.invulnT <= 0 && boxesOverlap(tb, box)) {
      hitTurkey(s, sp, box);
      if (s.phase === 'gameOver') return;
    }
    // Corn attached to this spawn.
    for (let c = 0; c < sp.corn.length; c++) {
      const key = i + ':' + c;
      if (s.eatenCorn.has(key)) continue;
      const cx = sp.x + sp.corn[c].dx - s.scrollX;
      const cy = GROUND_Y - 34 + sp.corn[c].dy;
      if (Math.abs(cx - (TURKEY_X + TURKEY_W / 2)) < 42 && Math.abs(cy - (tk.y + TURKEY_H / 2)) < 46) {
        s.eatenCorn.add(key);
        s.corn += 1;
        bumpCombo(s);
        const gained = addScore(s, 10, 'corn');
        addFloater(s, `+${gained} corn`, '#ffd94d');
        s.events.push({ type: 'corn' });
      }
    }
  }

  // Floaters age out.
  for (const f of s.floaters) f.t += dt;
  s.floaters = s.floaters.filter((f) => f.t < 1.1);

  // Win: reach the safe forest at the goal distance.
  if (s.distanceM >= s.level.goalM) {
    const bonus = 200 + s.health * 50;
    s.score += bonus;
    if (s.levelIdx >= LEVELS.length - 1) {
      s.phase = 'campaignWon';
      s.lastReason = `Escaped! All 3 levels cleared — final score ${s.score}.`;
    } else {
      s.phase = 'levelWon';
      s.lastReason = `${s.level.name} cleared! Safe-forest bonus +${bonus}.`;
    }
    s.events.push({ type: 'levelWon', bonus, score: s.score });
  }
}

export function startLevel(s, levelIdx) {
  const fresh = newState(levelIdx);
  fresh.muted = s.muted;
  Object.keys(fresh).forEach((k) => { s[k] = fresh[k]; });
  s.phase = 'playing';
}
