// Twin Ledger scene catalogue: ten hand-tuned places, each generated from a
// fixed seed so both panels share one object list and only the registered
// mutations differ. Panel space is 472x372; the renderer places two panels.

export const PANEL = { width: 472, height: 372, leftX: 28, rightX: 524, topY: 122 };
export const VIEW = { width: 1024, height: 576 };

// One cohesive 20-colour palette carries every scene and the HUD.
export const PALETTE = {
  ink: '#1d2a33', paper: '#f4ead5', cream: '#fbf6e9', gold: '#e0a83c',
  coral: '#d95f4b', teal: '#2e7f7a', deepTeal: '#1f5c5c', leaf: '#5d9c59',
  moss: '#3e6b48', sky: '#a8d3e6', dusk: '#5b7fa6', plum: '#7a4a6e',
  rose: '#c96f8a', sand: '#e3c188', bark: '#7a5230', stone: '#8d99a6',
  slate: '#46586a', white: '#ffffff', red: '#c23b2e', mint: '#9fd4b2',
};
export const OBJECT_COLORS = [
  PALETTE.coral, PALETTE.gold, PALETTE.teal, PALETTE.leaf, PALETTE.rose,
  PALETTE.plum, PALETTE.dusk, PALETTE.sand, PALETTE.mint, PALETTE.red,
];

// sky/ground/accent per scene; pool weights bias which objects appear.
export const SCENES = [
  { name: 'Harbour Dawn', sky: '#f2c99a', skyLow: '#f7e3bd', ground: '#2e7f7a', groundLow: '#1f5c5c', accent: PALETTE.coral, pool: ['boat', 'lamp', 'cloud', 'bird', 'crate', 'flag', 'sign', 'lantern'] },
  { name: 'Market Lane', sky: '#a8d3e6', skyLow: '#e8f2e4', ground: '#e3c188', groundLow: '#c9a35f', accent: PALETTE.gold, pool: ['house', 'umbrella', 'crate', 'sign', 'lamp', 'flower', 'flag', 'bird'] },
  { name: 'Orchard Rows', sky: '#bfe0ea', skyLow: '#f4ead5', ground: '#5d9c59', groundLow: '#3e6b48', accent: PALETTE.red, pool: ['tree', 'flower', 'mushroom', 'bird', 'cloud', 'crate', 'sign', 'balloon'] },
  { name: 'Night Station', sky: '#2c3e5a', skyLow: '#5b7fa6', ground: '#46586a', groundLow: '#2c3a48', accent: PALETTE.gold, pool: ['lamp', 'house', 'sign', 'star', 'crate', 'lantern', 'cloud', 'flag'] },
  { name: 'Lighthouse Point', sky: '#f0b8a0', skyLow: '#f7e3bd', ground: '#2e7f7a', groundLow: '#256a66', accent: PALETTE.white, pool: ['boat', 'lamp', 'bird', 'cloud', 'flag', 'crate', 'sign', 'lantern'] },
  { name: 'Festival Green', sky: '#a8d3e6', skyLow: '#fbf6e9', ground: '#6fae63', groundLow: '#4a7d46', accent: PALETTE.rose, pool: ['balloon', 'flag', 'umbrella', 'tree', 'flower', 'sign', 'lantern', 'bird'] },
  { name: 'Farmyard Noon', sky: '#bfe0ea', skyLow: '#fdf3d8', ground: '#d9b96a', groundLow: '#b3923f', accent: PALETTE.coral, pool: ['house', 'tree', 'crate', 'flower', 'sign', 'cloud', 'bird', 'mushroom'] },
  { name: 'Observatory Hill', sky: '#24344d', skyLow: '#46586a', ground: '#3e6b48', groundLow: '#2c4d34', accent: PALETTE.mint, pool: ['star', 'house', 'lamp', 'tree', 'sign', 'lantern', 'cloud', 'flag'] },
  { name: 'Bakery Street', sky: '#f2d3a7', skyLow: '#fbf6e9', ground: '#c98d5f', groundLow: '#a06a42', accent: PALETTE.plum, pool: ['house', 'lamp', 'sign', 'umbrella', 'crate', 'flower', 'bird', 'flag'] },
  { name: 'Winter Pier', sky: '#c3d9e8', skyLow: '#eef4f8', ground: '#7fa8bc', groundLow: '#5b8296', accent: PALETTE.red, pool: ['boat', 'lamp', 'lantern', 'tree', 'sign', 'cloud', 'bird', 'crate'] },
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

const BANDS = [
  { minY: 34, maxY: 104, types: ['cloud', 'bird', 'star', 'balloon', 'flag'] },
  { minY: 140, maxY: 238, types: ['house', 'tree', 'lamp', 'sign', 'umbrella', 'boat'] },
  { minY: 272, maxY: 344, types: ['flower', 'crate', 'mushroom', 'lantern', 'tree', 'sign'] },
];

/**
 * Build one scene's shared object list. Objects keep a minimum spacing so
 * every difference stays clickable and fair; signs always carry a digit so
 * the number mutation has targets in every scene.
 */
export function buildScene(levelIndex) {
  const scene = SCENES[levelIndex];
  const rng = makeRng(0x9e3779b9 ^ (levelIndex * 2654435761));
  const objects = [];
  let guard = 0;
  while (objects.length < 52 && guard < 6000) {
    guard += 1;
    const band = BANDS[Math.floor(rng() * BANDS.length)];
    const inPool = band.types.filter((t) => scene.pool.includes(t));
    const types = inPool.length > 0 ? inPool : band.types;
    const type = types[Math.floor(rng() * types.length)];
    const x = 34 + rng() * (PANEL.width - 68);
    const y = band.minY + rng() * (band.maxY - band.minY);
    if (objects.some((o) => Math.hypot(o.x - x, o.y - y) < 40)) continue;
    objects.push({
      id: objects.length,
      type,
      x: Math.round(x),
      y: Math.round(y),
      scale: 0.82 + rng() * 0.42,
      color: OBJECT_COLORS[Math.floor(rng() * OBJECT_COLORS.length)],
      digit: 1 + Math.floor(rng() * 9),
      tilt: (rng() - 0.5) * 0.14,
    });
  }
  // Keep signs readable, not dominant: four to six per scene.
  let signs = objects.filter((o) => o.type === 'sign').length;
  for (const obj of objects) {
    if (signs <= 6) break;
    if (obj.type === 'sign') { obj.type = obj.y > 260 ? 'flower' : 'tree'; signs -= 1; }
  }
  for (const obj of objects) {
    if (signs >= 4) break;
    if (obj.y > 130 && obj.type !== 'sign') { obj.type = 'sign'; signs += 1; }
  }
  return { scene, objects };
}
