// hud.js — DOM HUD + overlays for Turkey Run: The Great Escape.
// Reads the state object each frame; writes only text/classes, never
// touches the canvas. Pure DOM, no game logic.

export function bindHud(doc) {
  return {
    level: doc.getElementById('hud-level'),
    score: doc.getElementById('hud-score'),
    combo: doc.getElementById('hud-combo'),
    feathers: doc.getElementById('hud-feathers'),
    corn: doc.getElementById('hud-corn'),
    distance: doc.getElementById('hud-distance'),
    speed: doc.getElementById('hud-speed'),
    overlay: doc.getElementById('overlay'),
    overlayTitle: doc.getElementById('overlay-title'),
    overlayText: doc.getElementById('overlay-text'),
    overlayHint: doc.getElementById('overlay-hint'),
    brief: doc.getElementById('brief'),
  };
}

function feathersText(health) {
  let out = '';
  for (let i = 0; i < 3; i++) out += i < health ? '🪶' : '·';
  return out;
}

export function updateHud(hud, s) {
  hud.level.textContent = `Level ${s.level.id} · ${s.level.name}`;
  hud.score.textContent = `Score ${s.score}`;
  hud.combo.textContent = s.combo > 1 ? `Combo ×${s.combo}` : 'Combo ×1';
  hud.combo.classList.toggle('hot', s.combo >= 2);
  hud.feathers.textContent = `Feathers ${feathersText(s.health)}`;
  hud.corn.textContent = `Corn ${s.corn}`;
  hud.distance.textContent = `${Math.floor(s.distanceM)} / ${s.level.goalM} m`;
  hud.speed.textContent = `${Math.round(s.speed / 10)} km/h`;

  const ov = hud.overlay;
  if (s.phase === 'ready') {
    ov.classList.remove('hidden');
    hud.overlayTitle.textContent = '🦃 Turkey Run: The Great Escape';
    hud.overlayText.textContent =
      `Level ${s.level.id} — ${s.level.name}. ${s.level.sub}. ` +
      `Run ${s.level.goalM} m to the safe forest. Jump the fences, dodge the farmer, ` +
      `grab the corn. You have 3 feathers — lose them all and dinner is served.`;
    hud.overlayHint.textContent = 'Press SPACE / ↑ to jump (twice = flap) · Click Start or press Enter';
  } else if (s.phase === 'paused') {
    ov.classList.remove('hidden');
    hud.overlayTitle.textContent = 'Paused';
    hud.overlayText.textContent = `Score ${s.score} · ${Math.floor(s.distanceM)} m into ${s.level.name}.`;
    hud.overlayHint.textContent = 'Press P to resume · R to restart';
  } else if (s.phase === 'levelWon') {
    ov.classList.remove('hidden');
    hud.overlayTitle.textContent = '🎉 Level cleared!';
    hud.overlayText.textContent = s.lastReason + ` Score ${s.score} · Corn ${s.corn} · PERFECT dodges ${s.perfectDodges}.`;
    hud.overlayHint.textContent = 'Press Enter for the next level · R to replay';
  } else if (s.phase === 'campaignWon') {
    ov.classList.remove('hidden');
    hud.overlayTitle.textContent = '🦃 ESCAPED! You made it!';
    hud.overlayText.textContent = s.lastReason + ` Corn ${s.corn} · Best combo ×${s.bestCombo} · PERFECT dodges ${s.perfectDodges}.`;
    hud.overlayHint.textContent = 'Press R to run it all again';
  } else if (s.phase === 'gameOver') {
    ov.classList.remove('hidden');
    hud.overlayTitle.textContent = '🍗 Caught!';
    hud.overlayText.textContent = `${s.lastReason} Score ${s.score} · ${Math.floor(s.distanceM)} / ${s.level.goalM} m · Corn ${s.corn}.`;
    hud.overlayHint.textContent = 'Press R to try again';
  } else {
    ov.classList.add('hidden');
  }
}

export function setBrief(hud, s) {
  hud.brief.textContent =
    `Level ${s.level.id} · ${s.level.name} — ${s.level.sub}. ` +
    `Goal: reach the safe forest at ${s.level.goalM} m. ` +
    `Hazards here: ${[...new Set(s.layout.spawns.map((sp) => sp.kind))].join(', ')}. ` +
    `SPACE / ↑ jump, SPACE again mid-air to flap, P pause, R restart, M mute.`;
}
