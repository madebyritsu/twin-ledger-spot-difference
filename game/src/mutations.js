// The mutation register: six ways the right panel may differ from the left.
// Each difference names one object and one mutation; the renderer applies the
// mutation only on the right, so the panels are identical everywhere else.
import { OBJECT_COLORS, makeRng } from './scenes.js';

export const MUTATION_TYPES = [
  { key: 'colour', label: 'Colour swap', hint: 'Same shape, new paint.' },
  { key: 'vanish', label: 'Vanished', hint: 'Something is simply gone.' },
  { key: 'shift', label: 'Shifted', hint: 'It moved a step aside.' },
  { key: 'scale', label: 'Resized', hint: 'Bigger or smaller than its twin.' },
  { key: 'tilt', label: 'Tilted', hint: 'Leaning where it stood straight.' },
  { key: 'number', label: 'Number changed', hint: 'Read the signs twice.' },
];

/**
 * Choose `count` differences for a level: distinct objects, mutation kinds
 * cycled so every kind appears before any repeats, seeded per level.
 */
export function buildDifferences(levelIndex, objects, count) {
  const rng = makeRng(0x51ab3 ^ (levelIndex * 40503));
  const shuffled = [...objects].sort(() => rng() - 0.5);
  const kinds = [...MUTATION_TYPES].sort(() => rng() - 0.5);
  const diffs = [];
  let cursor = 0;
  while (diffs.length < count && cursor < shuffled.length) {
    const obj = shuffled[cursor];
    cursor += 1;
    let kind = kinds[diffs.length % kinds.length].key;
    if (kind === 'number' && obj.type !== 'sign') {
      const sign = shuffled.find((o) => o.type === 'sign' && !diffs.some((d) => d.objectId === o.id));
      if (!sign) kind = 'colour';
      else { diffs.push(makeDiff(sign, kind, rng)); continue; }
    }
    diffs.push(makeDiff(obj, kind, rng));
  }
  return diffs;
}

function makeDiff(obj, kind, rng) {
  const diff = { objectId: obj.id, kind, found: false, x: obj.x, y: obj.y, radius: 30 };
  if (kind === 'colour') {
    const others = OBJECT_COLORS.filter((c) => c !== obj.color);
    diff.color = others[Math.floor(rng() * others.length)];
  } else if (kind === 'shift') {
    diff.dx = rng() < 0.5 ? -24 : 24;
    diff.dy = rng() < 0.5 ? -10 : 10;
    diff.x = obj.x + diff.dx / 2;
    diff.y = obj.y + diff.dy / 2;
    diff.radius = 38;
  } else if (kind === 'scale') {
    diff.factor = rng() < 0.5 ? 1.5 : 0.62;
  } else if (kind === 'tilt') {
    diff.angle = rng() < 0.5 ? -0.62 : 0.62;
  } else if (kind === 'number') {
    diff.digit = (obj.digit % 9) + 1;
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
