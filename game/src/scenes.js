// Twin Ledger scene catalogue: ten distinct places, each with its own
// backdrop painter, landmark silhouettes and signature objects — a night
// market does not share its props with an observatory. Every scene is
// generated from a fixed seed so both panels share one object list and
// only the registered mutations differ. Panel space is 472x372.

export const PANEL = { width: 472, height: 372, leftX: 28, rightX: 524, topY: 122 };
export const VIEW = { width: 1024, height: 576 };

// One cohesive 20-colour palette carries every scene and the HUD; each
// scene leans on a different slice of it so places read apart at a glance.
export const PALETTE = {
  ink: '#1d2a33', paper: '#f4ead5', cream: '#fbf6e9', gold: '#e0a83c',
  coral: '#d95f4b', teal: '#2e7f7a', deepTeal: '#1f5c5c', leaf: '#5d9c59',
  moss: '#3e6b48', sky: '#a8d3e6', dusk: '#5b7fa6', plum: '#7a4a6e',
  rose: '#c96f8a', sand: '#e3c188', bark: '#7a5230', stone: '#8d99a6',
  slate: '#46586a', white: '#ffffff', red: '#c23b2e', mint: '#9fd4b2',
};
// Ordered around the colour wheel so a colour mutation can jump to the
// far side of the wheel and stay readable in a thumbnail.
export const OBJECT_COLORS = [
  PALETTE.red, PALETTE.coral, PALETTE.gold, PALETTE.sand, PALETTE.leaf,
  PALETTE.mint, PALETTE.teal, PALETTE.dusk, PALETTE.plum, PALETTE.rose,
];

// pool entries carry their band: 'sky' | 'mid' | 'low'. Signature objects
// belong to one scene; only sign/lantern/bird travel, and sparingly.
export const SCENES = [
  {
    name: 'Harbour Dawn', backdrop: 'harbour', seed: 11,
    sky: '#f2c99a', skyLow: '#f7e3bd', ground: '#2e7f7a', groundLow: '#1f5c5c', accent: PALETTE.coral,
    pool: [['gull', 'sky'], ['cloud', 'sky'], ['flag', 'sky'], ['boat', 'mid'], ['buoy', 'mid'], ['sign', 'mid'], ['crate', 'low'], ['barrel', 'low'], ['lantern', 'low']],
  },
  {
    name: 'Night Market', backdrop: 'market', seed: 23,
    sky: '#2c3e5a', skyLow: '#7a4a6e', ground: '#4a3a52', groundLow: '#332740', accent: PALETTE.gold,
    pool: [['bulb', 'sky'], ['lantern', 'sky'], ['flag', 'sky'], ['stall', 'mid'], ['sign', 'mid'], ['umbrella', 'mid'], ['crate', 'low'], ['basket', 'low'], ['barrel', 'low']],
  },
  {
    name: 'Kite Festival', backdrop: 'festival', seed: 37,
    sky: '#a8d3e6', skyLow: '#fbf6e9', ground: '#6fae63', groundLow: '#4a7d46', accent: PALETTE.rose,
    pool: [['kite', 'sky'], ['balloon', 'sky'], ['cloud', 'sky'], ['tree', 'mid'], ['tent', 'mid'], ['sign', 'mid'], ['flag', 'mid'], ['flower', 'low'], ['basket', 'low'], ['mushroom', 'low']],
  },
  {
    name: 'Orchard Rows', backdrop: 'orchard', seed: 41,
    sky: '#bfe0ea', skyLow: '#f4ead5', ground: '#5d9c59', groundLow: '#3e6b48', accent: PALETTE.red,
    pool: [['bird', 'sky'], ['cloud', 'sky'], ['appleTree', 'mid'], ['ladder', 'mid'], ['sign', 'mid'], ['beehive', 'low'], ['basket', 'low'], ['flower', 'low']],
  },
  {
    name: 'Night Station', backdrop: 'station', seed: 53,
    sky: '#24344d', skyLow: '#46586a', ground: '#3a4656', groundLow: '#28323f', accent: PALETTE.gold,
    pool: [['star', 'sky'], ['lamp', 'sky'], ['clock', 'mid'], ['sign', 'mid'], ['suitcase', 'mid'], ['crate', 'low'], ['barrel', 'low'], ['lantern', 'low']],
  },
  {
    name: 'Lighthouse Point', backdrop: 'lighthouse', seed: 67,
    sky: '#f0b8a0', skyLow: '#f7e3bd', ground: '#2e7f7a', groundLow: '#256a66', accent: PALETTE.white,
    pool: [['gull', 'sky'], ['cloud', 'sky'], ['lighthouse', 'mid'], ['boat', 'mid'], ['sign', 'mid'], ['rock', 'low'], ['buoy', 'low'], ['crate', 'low']],
  },
  {
    name: 'Farmyard Noon', backdrop: 'farm', seed: 71,
    sky: '#bfe0ea', skyLow: '#fdf3d8', ground: '#d9b96a', groundLow: '#b3923f', accent: PALETTE.coral,
    pool: [['cloud', 'sky'], ['bird', 'sky'], ['barn', 'mid'], ['sunflower', 'mid'], ['sign', 'mid'], ['haybale', 'low'], ['chicken', 'low'], ['crate', 'low']],
  },
  {
    name: 'Observatory Hill', backdrop: 'observatory', seed: 83,
    sky: '#1c2a42', skyLow: '#3a4a66', ground: '#2c4d34', groundLow: '#1e3826', accent: PALETTE.mint,
    pool: [['star', 'sky'], ['moon', 'sky'], ['dome', 'mid'], ['telescope', 'mid'], ['sign', 'mid'], ['pine', 'low'], ['lantern', 'low'], ['rock', 'low']],
  },
  {
    name: 'Bakery Street', backdrop: 'bakery', seed: 97,
    sky: '#f2d3a7', skyLow: '#fbf6e9', ground: '#c98d5f', groundLow: '#a06a42', accent: PALETTE.plum,
    pool: [['bird', 'sky'], ['flag', 'sky'], ['shopfront', 'mid'], ['sign', 'mid'], ['lamp', 'mid'], ['bread', 'low'], ['crate', 'low'], ['flower', 'low']],
  },
  {
    name: 'Winter Pier', backdrop: 'winter', seed: 103,
    sky: '#c3d9e8', skyLow: '#eef4f8', ground: '#7fa8bc', groundLow: '#5b8296', accent: PALETTE.red,
    pool: [['cloud', 'sky'], ['gull', 'sky'], ['boat', 'mid'], ['snowpine', 'mid'], ['sign', 'mid'], ['snowman', 'low'], ['lantern', 'low'], ['buoy', 'low']],
  },
];

export const TOTAL_SCENES = SCENES.length;
export const diffsForLevel = (levelIndex) => 5 + levelIndex;
export const TOTAL_DIFFS = SCENES.reduce((sum, _scene, i) => sum + diffsForLevel(i), 0);
export const timeForLevel = (levelIndex) => 100 + levelIndex * 10;

// Deterministic PRNG (mulberry32): same seed, same scene, every run.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAND_Y = {
  sky: [40, 108],
  mid: [150, 240],
  low: [278, 342],
};
// Landmark objects are drawn bigger; they anchor a scene's identity.
const BIG_TYPES = new Set(['lighthouse', 'dome', 'barn', 'stall', 'shopfront', 'boat', 'appleTree', 'tree']);

/**
 * Build one scene's shared object list. Objects are large enough that a
 * mutation on any of them survives a 768x480 contact sheet, keep a minimum
 * spacing so every difference stays clickable, and signs always carry a
 * digit so the number mutation has targets in every scene.
 */
export function buildScene(levelIndex) {
  const scene = SCENES[levelIndex];
  const rng = makeRng(0x9e3779b9 ^ (levelIndex * 2654435761));
  const objects = [];
  let guard = 0;
  while (objects.length < 52 && guard < 9000) {
    guard += 1;
    const [type, band] = scene.pool[Math.floor(rng() * scene.pool.length)];
    const [minY, maxY] = BAND_Y[band];
    const x = 40 + rng() * (PANEL.width - 80);
    const y = minY + rng() * (maxY - minY);
    if (objects.some((o) => Math.hypot(o.x - x, o.y - y) < 42)) continue;
    const base = BIG_TYPES.has(type) ? 1.18 : type === 'cloud' ? 0.78 : (type === 'kite' || type === 'balloon') ? 1.12 : 1.0;
    objects.push({
      id: objects.length,
      type,
      x: Math.round(x),
      y: Math.round(y),
      scale: base + rng() * 0.42,
      color: OBJECT_COLORS[Math.floor(rng() * OBJECT_COLORS.length)],
      digit: 1 + Math.floor(rng() * 9),
      tilt: (rng() - 0.5) * 0.1,
    });
  }
  // Keep signs readable, not dominant: four to six per scene.
  let signs = objects.filter((o) => o.type === 'sign').length;
  const fallback = scene.pool.find(([t]) => t !== 'sign')[0];
  for (const obj of objects) {
    if (signs <= 4) break;
    if (obj.type === 'sign') { obj.type = fallback; signs -= 1; }
  }
  for (const obj of objects) {
    if (signs >= 4) break;
    if (obj.y > 130 && obj.type !== 'sign') { obj.type = 'sign'; signs += 1; }
  }
  return { scene, objects };
}
