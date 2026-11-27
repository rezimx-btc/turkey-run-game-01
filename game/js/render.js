// render.js — canvas drawing for Turkey Run: The Great Escape.
// Everything is drawn with canvas primitives: no images, no network.
// The turkey, farmer, fox and hawk are drawn from simple shapes so the
// game renders identically in every browser.

import { GROUND_Y, TURKEY_X, OBSTACLE_KINDS } from './levels.js';
import { TURKEY_W, TURKEY_H } from './physics.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTurkey(ctx, s) {
  const tk = s.turkey;
  const x = TURKEY_X, y = tk.y;
  const blink = s.invulnT > 0 && Math.floor(s.t * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const flap = tk.grounded ? Math.sin(s.t * 14) * 6 : -14;
  // Tail fan.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(x + 8, y + 22);
    ctx.rotate(i * 0.35);
    ctx.beginPath();
    ctx.ellipse(-14, -8, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Wing.
  ctx.fillStyle = '#a06a33';
  ctx.beginPath();
  ctx.ellipse(x + 26, y + 26 + flap * 0.4, 20, 11, -0.4 + flap * 0.01, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#b07a3e';
  ctx.beginPath();
  ctx.ellipse(x + 32, y + 30, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Breast feathers.
  ctx.fillStyle = '#d9a55c';
  ctx.beginPath();
  ctx.ellipse(x + 38, y + 36, 16, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + beak + wattle.
  ctx.fillStyle = '#b07a3e';
  ctx.beginPath();
  ctx.arc(x + 52, y + 10, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.moveTo(x + 62, y + 8);
  ctx.lineTo(x + 74, y + 12);
  ctx.lineTo(x + 62, y + 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d63c2f';
  ctx.beginPath();
  ctx.ellipse(x + 60, y + 20, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(x + 55, y + 7, 3, 0, Math.PI * 2);
  ctx.fill();
  // Legs: running on the ground, tucked while airborne.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  if (tk.grounded) {
    const run = Math.sin(s.t * 18) * 8;
    ctx.beginPath();
    ctx.moveTo(x + 24, y + 50);
    ctx.lineTo(x + 20 + run, GROUND_Y);
    ctx.moveTo(x + 38, y + 50);
    ctx.lineTo(x + 42 - run, GROUND_Y);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x + 24, y + 50);
    ctx.lineTo(x + 20, y + 58);
    ctx.moveTo(x + 38, y + 50);
    ctx.lineTo(x + 44, y + 58);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawObstacle(ctx, s, sp) {
  const def = OBSTACLE_KINDS[sp.kind];
  let x = sp.x - s.scrollX;
  if (def.chases) x -= Math.min(60, s.t * 12);
  const y = def.flying ? def.flyY : GROUND_Y - def.h;
  const night = s.levelIdx === 2;
  if (sp.kind === 'fence') {
    ctx.fillStyle = night ? '#6b4a2a' : '#8a5a2b';
    ctx.fillRect(x + 4, y + 8, 6, def.h - 8);
    ctx.fillRect(x + def.w - 10, y + 8, 6, def.h - 8);
    ctx.fillRect(x, y + 12, def.w, 9);
    ctx.fillRect(x, y + 38, def.w, 9);
  } else if (sp.kind === 'hay') {
    ctx.fillStyle = night ? '#a8873a' : '#e0b13c';
    ctx.beginPath();
    ctx.arc(x + def.w / 2, y + def.h - 26, 34, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 4, y + def.h - 28, def.w - 8, 26);
    ctx.strokeStyle = '#b98a1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + def.w / 2, y + def.h - 26, 24, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (sp.kind === 'trap') {
    ctx.fillStyle = '#5a5a5a';
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + 8, y + 6);
    ctx.lineTo(x + def.w - 8, y + 6);
    ctx.lineTo(x + def.w, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0c0c0';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 8 + i * 14, y + 6);
      ctx.lineTo(x + 15 + i * 14, y - 8);
      ctx.lineTo(x + 22 + i * 14, y + 6);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.kind === 'farmer') {
    const bob = Math.sin(s.t * 10 + sp.x) * 3;
    ctx.fillStyle = '#3a5a8a'; // overalls
    roundRect(ctx, x + 10, y + 34 + bob, 30, 52, 6);
    ctx.fill();
    ctx.fillStyle = '#c0392b'; // shirt
    roundRect(ctx, x + 8, y + 22 + bob, 34, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#f0c8a0'; // head
    ctx.beginPath();
    ctx.arc(x + 26, y + 12 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b13c'; // straw hat
    ctx.beginPath();
    ctx.ellipse(x + 26, y + 4 + bob, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 16, y - 6 + bob, 20, 10);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x + 12, y + 86, 10, 10);
    ctx.fillRect(x + 30, y + 86, 10, 10);
  } else if (sp.kind === 'fox') {
    const run = Math.sin(s.t * 20) * 5;
    ctx.fillStyle = '#d35400';
    ctx.beginPath();
    ctx.ellipse(x + 36, y + 26, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 8, y + 16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 8);
    ctx.lineTo(x + 6, y - 6);
    ctx.lineTo(x + 12, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 6);
    ctx.lineTo(x + 18, y - 6);
    ctx.lineTo(x + 22, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 68, y + 24);
    ctx.quadraticCurveTo(x + 88, y + 10 + run, x + 84, y + 30);
    ctx.stroke();
    ctx.strokeStyle = '#8a3a00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 40);
    ctx.lineTo(x + 12 + run, GROUND_Y);
    ctx.moveTo(x + 56, y + 40);
    ctx.lineTo(x + 60 - run, GROUND_Y);
    ctx.stroke();
  } else if (sp.kind === 'hawk') {
    const flapY = Math.sin(s.t * 9 + sp.x) * 10;
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath();
    ctx.ellipse(x + 42, y + 16, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 12, y + 14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 13);
    ctx.lineTo(x - 8, y + 16);
    ctx.lineTo(x + 4, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 12);
    ctx.quadraticCurveTo(x + 50, y - 14 + flapY, x + 72, y + 6);
    ctx.quadraticCurveTo(x + 50, y + 8, x + 30, y + 18);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCorn(ctx, s, sp) {
  for (let c = 0; c < sp.corn.length; c++) {
    const cx = sp.x + sp.corn[c].dx - s.scrollX;
    const cy = GROUND_Y - 34 + sp.corn[c].dy;
    if (cx < -40 || cx > 1320) continue;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(cx, cy + Math.sin(s.t * 5 + c) * 2, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 8);
    ctx.lineTo(cx + 6, cy + 8);
    ctx.moveTo(cx + 6, cy - 8);
    ctx.lineTo(cx - 6, cy + 8);
    ctx.stroke();
    ctx.fillStyle = '#7a9b4e';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx - 6, cy + 22);
    ctx.lineTo(cx + 6, cy + 22);
    ctx.closePath();
    ctx.fill();
  }
}

export function render(ctx, s, W, H) {
  const L = s.level;
  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, L.sky[0]);
  sky.addColorStop(0.6, L.sky[1]);
  sky.addColorStop(1, L.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);
  // Sun / moon.
  ctx.fillStyle = L.sun;
  ctx.beginPath();
  ctx.arc(1080, 110, s.levelIdx === 2 ? 42 : 52, 0, Math.PI * 2);
  ctx.fill();
  if (s.levelIdx === 2) {
    ctx.fillStyle = L.sky[0];
    ctx.beginPath();
    ctx.arc(1064, 100, 36, 0, Math.PI * 2);
    ctx.fill();
    // Stars.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 317) % 1280, sy = (i * 173) % 260;
      ctx.globalAlpha = 0.4 + ((i * 7) % 10) / 16;
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 420 - s.scrollX * 0.15) % 1500 + 1500) % 1500 - 120;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46, cy + 6, 50, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hills (parallax).
  ctx.fillStyle = L.hill;
  for (let i = -1; i < 4; i++) {
    const hx = ((i * 520 - s.scrollX * 0.3) % 2080 + 2080) % 2080 - 260;
    ctx.beginPath();
    ctx.ellipse(hx + 260, GROUND_Y + 10, 300, 120, 0, Math.PI, 0);
    ctx.fill();
  }
  // Trees.
  for (let i = 0; i < 6; i++) {
    const tx = ((i * 430 + 180 - s.scrollX * 0.6) % 1720 + 1720) % 1720 - 220;
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(tx, GROUND_Y - 90, 14, 90);
    ctx.fillStyle = s.levelIdx === 2 ? '#2c4a1e' : '#c96a2e';
    ctx.beginPath();
    ctx.arc(tx + 7, GROUND_Y - 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = s.levelIdx === 2 ? '#3a5c26' : '#e8862e';
    ctx.beginPath();
    ctx.arc(tx - 22, GROUND_Y - 88, 26, 0, Math.PI * 2);
    ctx.arc(tx + 36, GROUND_Y - 88, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground.
  ctx.fillStyle = L.ground;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = L.groundDark;
  ctx.fillRect(0, GROUND_Y, W, 10);
  ctx.strokeStyle = L.groundDark;
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const gx = ((i * 130 - s.scrollX) % 1820 + 1820) % 1820 - 260;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 26);
    ctx.lineTo(gx + 40, GROUND_Y + 26);
    ctx.stroke();
  }
  // Safe-forest goal flag at the end of the level.
  const goalX = s.layout.goalPx - s.scrollX;
  if (goalX < 1400 && goalX > -100) {
    ctx.fillStyle = '#2c5c26';
    ctx.beginPath();
    ctx.arc(goalX, GROUND_Y - 120, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a7a30';
    ctx.beginPath();
    ctx.arc(goalX - 50, GROUND_Y - 90, 44, 0, Math.PI * 2);
    ctx.arc(goalX + 54, GROUND_Y - 90, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAFE FOREST', goalX, GROUND_Y - 190);
  }
  // Corn + obstacles in world order.
  for (const sp of s.layout.spawns) {
    const sx = sp.x - s.scrollX;
    if (sx > 1400 || sx + 120 < -100) continue;
    drawCorn(ctx, s, sp);
    drawObstacle(ctx, s, sp);
  }
  // Turkey (hidden on the victory screen behind the overlay text is fine).
  if (s.phase !== 'campaignWon') drawTurkey(ctx, s);
  // Floaters.
  ctx.textAlign = 'center';
  for (const f of s.floaters) {
    ctx.globalAlpha = 1 - f.t / 1.1;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.t * 46);
  }
  ctx.globalAlpha = 1;
  // Distance progress bar at the bottom.
  const prog = Math.min(1, s.distanceM / s.level.goalM);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(40, H - 26, W - 80, 10);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(40, H - 26, (W - 80) * prog, 10);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SAFE FOREST ${Math.floor(s.distanceM)} / ${s.level.goalM} m`, 44, H - 32);
}
