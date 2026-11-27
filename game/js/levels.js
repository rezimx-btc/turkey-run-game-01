// levels.js — level configs for Turkey Run: The Great Escape.
// All values are literals: no randomness, no network, no wall-clock.
// A tiny deterministic PRNG (mulberry32) turns each level's seed into a
// fixed obstacle/corn layout, so the same level always plays the same.

// Deterministic PRNG: mulberry32. Same seed -> same sequence, every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const GROUND_Y = 600;      // canvas y of the farm ground line
export const TURKEY_X = 220;       // fixed screen x of the turkey
export const PX_PER_M = 10;        // 10 px of scrolling = 1 m of distance

// Obstacle kinds. h = height above ground, w = width, flying = in the air.
export const OBSTACLE_KINDS = {
  fence:  { w: 46, h: 72,  flying: false, label: 'Fence' },
  hay:    { w: 78, h: 92,  flying: false, label: 'Hay bale' },
  trap:   { w: 64, h: 26,  flying: false, label: 'Trap' },
  farmer: { w: 52, h: 96,  flying: false, label: 'Farmer', walks: true },
  fox:    { w: 72, h: 48,  flying: false, label: 'Fox', chases: true },
  hawk:   { w: 84, h: 34,  flying: true,  label: 'Hawk', flyY: 470 },
};

export const LEVELS = [
  {
    id: 1, name: 'Dawn Meadow', sub: 'First light over the farm',
    seed: 101, speed: 260, goalM: 1200, spawnGapMin: 430, spawnGapMax: 700,
    kinds: ['fence', 'hay', 'trap'],
    sky: ['#ffd9a0', '#ffeecf', '#cfe8ff'], sun: '#ffcf5c',
    ground: '#7a9b4e', groundDark: '#5d7a38', hill: '#8fae62',
    cornEvery: 3, // every Nth spawn gap also drops corn
  },
  {
    id: 2, name: 'Dusk Cornfield', sub: 'The farmer is on your tail',
    seed: 202, speed: 320, goalM: 1600, spawnGapMin: 380, spawnGapMax: 620,
    kinds: ['fence', 'hay', 'trap', 'farmer', 'fox'],
    sky: ['#ff9e6b', '#ffc98a', '#7a5a8a'], sun: '#ff7a4d',
    ground: '#8a6b35', groundDark: '#6b5226', hill: '#a3834a',
    cornEvery: 3,
  },
  {
    id: 3, name: 'Night Barnstorm', sub: 'Hawks overhead, no turning back',
    seed: 303, speed: 380, goalM: 2000, spawnGapMin: 340, spawnGapMax: 560,
    kinds: ['fence', 'hay', 'trap', 'farmer', 'fox', 'hawk'],
    sky: ['#1c2340', '#2c3a66', '#0e1226'], sun: '#f4ead0',
    ground: '#3d4a2e', groundDark: '#2c361f', hill: '#4c5c38',
    cornEvery: 2,
  },
];

// Build the fixed spawn list for a level: [{x, kind, corn:[{dx,dy}...]}].
// x is world px from the start line. Deterministic from the level seed.
export function buildLevel(level) {
  const rnd = mulberry32(level.seed);
  const spawns = [];
  let x = 900;
  const goalPx = level.goalM * PX_PER_M;
  let i = 0;
  while (x < goalPx - 500) {
    const kind = level.kinds[Math.floor(rnd() * level.kinds.length)];
    const def = OBSTACLE_KINDS[kind];
    const corn = [];
    if (i % level.cornEvery === 0) {
      // A little trail of corn before the obstacle: ground row, or an arc
      // over low obstacles so a jump collects them.
      const arc = (kind === 'fence' || kind === 'trap') && rnd() < 0.6;
      for (let c = 0; c < 3; c++) {
        corn.push({ dx: -170 + c * 55, dy: arc ? -150 - Math.abs(c - 1) * -30 : 0 });
      }
    }
    spawns.push({ x, kind, corn });
    x += level.spawnGapMin + rnd() * (level.spawnGapMax - level.spawnGapMin);
    i++;
  }
  return { spawns, goalPx };
}
