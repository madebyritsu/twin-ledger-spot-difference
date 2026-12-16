// The mutation register: six ways the right panel may differ from the left.
// Each difference names one object and one mutation; the renderer applies the
// mutation only on the right, so the panels are identical everywhere else.
// Amplitudes are deliberately bold — every difference must still read when
// the frame is shrunk to a 768x480 contact sheet.
import { OBJECT_COLORS, PANEL, makeRng } from './scenes.js';

export const MUTATION_TYPES = [
  { key: 'colour', label: 'Colour swap', hint: 'Same shape, opposite paint.' },
  { key: 'vanish', label: 'Vanished', hint: 'Something is simply gone.' },
  { key: 'shift', label: 'Shifted', hint: 'It moved a long step aside.' },
  { key: 'scale', label: 'Resized', hint: 'Much bigger or smaller than its twin.' },
  { key: 'tilt', label: 'Tilted', hint: 'Leaning hard where it stood straight.' },
  { key: 'number', label: 'Number changed', hint: 'Read the signs twice.' },
];

/**
 * Choose `count` differences for a level: distinct objects, mutation kinds
 * cycled so every kind appears before any repeats, seeded per level.
 * Tilt/scale/vanish land on the largest objects first, so no difference
 * hides on a speck.
 */
export function buildDifferences(levelIndex, objects, count) {
  const rng = makeRng(0x51ab3 ^ (levelIndex * 40503));
  const shuffled = [...objects].sort(() => rng() - 0.5);
  const bySize = [...objects].sort((a, b) => b.scale - a.scale);
  const kinds = [...MUTATION_TYPES].sort(() => rng() - 0.5);
  const used = new Set();
  const perType = new Map();
  const diffs = [];
  // At most two differences per object type, so a scene's landmark does
  // not carry every mutation while its signature props sit untouched.
  const take = (pool) => pool.find((o) => !used.has(o.id) && (perType.get(o.type) || 0) < 2)
    || pool.find((o) => !used.has(o.id));
  while (diffs.length < count) {
    const kind = kinds[diffs.length % kinds.length].key;
    let obj = null;
    if (kind === 'number') obj = take(shuffled.filter((o) => o.type === 'sign'));
    else if (kind === 'tilt' || kind === 'scale' || kind === 'vanish') obj = take(bySize);
    else obj = take(shuffled);
    if (!obj) obj = take(shuffled);
    if (!obj) break;
    used.add(obj.id);
    perType.set(obj.type, (perType.get(obj.type) || 0) + 1);
    diffs.push(makeDiff(obj, kind === 'number' && obj.type !== 'sign' ? 'colour' : kind, rng));
  }
  return diffs;
}

function makeDiff(obj, kind, rng) {
  const diff = { objectId: obj.id, kind, found: false, x: obj.x, y: obj.y, radius: 32 };
  if (kind === 'colour') {
    // Jump to the far side of the colour wheel: hue distance at least 4/10.
    const at = OBJECT_COLORS.indexOf(obj.color);
    const far = OBJECT_COLORS.filter((c, i) => {
      const d = Math.abs(i - at);
      return Math.min(d, OBJECT_COLORS.length - d) >= 4;
    });
    diff.color = far[Math.floor(rng() * far.length)];
  } else if (kind === 'shift') {
    // A long step, always toward the panel centre so nothing leaves frame.
    diff.dx = (obj.x < PANEL.width / 2 ? 1 : -1) * 36;
    diff.dy = rng() < 0.5 ? -16 : 16;
    diff.x = obj.x + diff.dx / 2;
    diff.y = obj.y + diff.dy / 2;
    diff.radius = 44;
  } else if (kind === 'scale') {
    diff.factor = rng() < 0.5 ? 1.7 : 0.52;
  } else if (kind === 'tilt') {
    diff.angle = rng() < 0.5 ? -0.85 : 0.85;
  } else if (kind === 'number') {
    diff.digit = ((obj.digit + 2) % 9) + 1;
  }
  return diff;
}

/** Return the right-panel version of an object, mutated if it carries a diff. */
export function mutatedObject(obj, diff) {
  if (!diff) return obj;
  const copy = { ...obj };
  if (diff.kind === 'vanish') copy.hidden = true;
  if (diff.kind === 'colour') copy.color = diff.color;
  if (diff.kind === 'shift') { copy.x += diff.dx; copy.y += diff.dy; }
  if (diff.kind === 'scale') copy.scale *= diff.factor;
  if (diff.kind === 'tilt') copy.tilt += diff.angle;
  if (diff.kind === 'number') copy.digit = diff.digit;
  return copy;
}
