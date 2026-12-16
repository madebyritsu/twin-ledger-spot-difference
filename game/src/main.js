// Twin Ledger game state and rules: ten scenes, combo scoring, costly hints,
// wrong-click penalties, and a hunt ledger that records every cleared scene.
// Screenshot staging (?shot=play|progress|catalog|ledger) plays these same
// rules forward with fixed steps, so each frame is a real moment of a hunt.
import { PANEL, buildScene, diffsForLevel, timeForLevel } from './scenes.js';
import { buildDifferences } from './mutations.js';
import { drawCatalog, drawLedger, drawPlay } from './render.js';
import { playClear, playFind, playHint, playMiss, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1024;
canvas.height = 576;

export const state = {
  screen: 'catalog', // catalog | play | ledger
  phase: 'playing', // playing | complete | failed
  levelIndex: 0,
  scene: null,
  objects: [],
  diffs: [],
  score: 0,
  combo: 1,
  streak: 0,
  hintsLeft: 3,
  hintPulse: 0,
  hintTarget: null,
  missFlash: 0,
  missPoint: null,
  timeLeft: 0,
  elapsed: 0,
  levelElapsed: 0,
  levelMisses: 0,
  levelStartScore: 0,
  totalFound: 0,
  ledger: [],
  message: 'Find every difference between the twins.',
  lastLevelTime: 0,
  lastAccuracy: 100,
  cursor: { side: 'right', x: PANEL.width / 2, y: PANEL.height / 2, active: false },
};

export function startLevel(levelIndex) {
  const built = buildScene(levelIndex);
  state.levelIndex = levelIndex;
  state.scene = built.scene;
  state.objects = built.objects;
  state.diffs = buildDifferences(levelIndex, built.objects, diffsForLevel(levelIndex));
  state.phase = 'playing';
  state.screen = 'play';
  state.timeLeft = timeForLevel(levelIndex);
  state.levelElapsed = 0;
  state.levelMisses = 0;
  state.levelStartScore = state.score;
  state.combo = 1;
  state.streak = 0;
  state.hintPulse = 0;
  state.hintTarget = null;
  state.message = `${state.scene.name}: ${state.diffs.length} differences hide in the twin.`;
}

export function markAt(side, px, py) {
  if (state.screen !== 'play' || state.phase !== 'playing') return false;
  const hit = state.diffs.find(
    (d) => !d.found && Math.hypot(d.x - px, d.y - py) <= d.radius + 6,
  );
  if (hit) {
    hit.found = true;
    state.totalFound += 1;
    state.streak += 1;
    const points = 100 * state.combo;
    state.score += points;
    state.combo = Math.min(5, state.combo + 1);
    const remaining = state.diffs.filter((d) => !d.found).length;
    state.message = remaining > 0
      ? `Found! +${points} pts · ${remaining} still hiding.`
      : 'That was the last one!';
    playFind(state.streak);
    if (remaining === 0) completeLevel();
    return true;
  }
  state.levelMisses += 1;
  state.score = Math.max(0, state.score - 25);
  state.combo = 1;
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - 3);
  state.missFlash = 0.7;
  state.missPoint = { side, x: px, y: py };
  state.message = 'Not a difference. −25 pts, −3s, combo lost.';
  playMiss();
  return false;
}

export function useHint() {
  if (state.screen !== 'play' || state.phase !== 'playing') return;
  const target = state.diffs.find((d) => !d.found);
  if (!target) return;
  if (state.hintsLeft <= 0) { state.message = 'No hints left in this hunt.'; return; }
  if (state.score < 150) { state.message = 'A hint costs 150 pts — find one first.'; return; }
  state.hintsLeft -= 1;
  state.score -= 150;
  state.hintTarget = target;
  state.hintPulse = 2.4;
  state.message = `Hint: watch the gold ring. −150 pts, ${state.hintsLeft} hints left.`;
  playHint();
}

function completeLevel() {
  state.phase = 'complete';
  state.lastLevelTime = state.levelElapsed;
  const clicks = state.diffs.length + state.levelMisses;
  state.lastAccuracy = Math.round((state.diffs.length / clicks) * 100);
  const timeBonus = Math.round(state.timeLeft) * 2;
  state.score += timeBonus;
  state.ledger = state.ledger.filter((e) => e.levelIndex !== state.levelIndex);
  state.ledger.push({
    levelIndex: state.levelIndex,
    sceneName: state.scene.name,
    found: state.diffs.length,
    total: state.diffs.length,
    seconds: state.levelElapsed,
    accuracy: state.lastAccuracy,
    points: state.score - state.levelStartScore,
  });
  state.ledger.sort((a, b) => a.levelIndex - b.levelIndex);
  playClear();
}

export function tick(dt) {
  state.elapsed += dt;
  if (state.hintPulse > 0) state.hintPulse -= dt;
  if (state.missFlash > 0) state.missFlash -= dt;
  if (state.screen === 'play' && state.phase === 'playing') {
    state.levelElapsed += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.phase = 'failed';
      state.message = 'Time up — the twin keeps its secrets.';
    }
  }
}

function draw() {
  if (state.screen === 'catalog') drawCatalog(ctx, state);
  else if (state.screen === 'ledger') drawLedger(ctx, state);
  else {
    drawPlay(ctx, state);
    if (state.phase === 'playing' && state.cursor.active) {
      const cx = (state.cursor.side === 'left' ? PANEL.leftX : PANEL.rightX) + state.cursor.x;
      const cy = PANEL.topY + state.cursor.y;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 19, cy); ctx.lineTo(cx - 6, cy);
      ctx.moveTo(cx + 6, cy); ctx.lineTo(cx + 19, cy);
      ctx.moveTo(cx, cy - 19); ctx.lineTo(cx, cy - 6);
      ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy + 19);
      ctx.stroke();
    }
  }
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1024,
    y: ((event.clientY - rect.top) / rect.height) * 576,
  };
}

function inRect(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const { x, y } = toGameCoords(event);
  if (state.screen === 'catalog') {
    if (inRect(x, y, 362, 512, 300, 46)) startLevel(state.levelIndex);
    return;
  }
  if (state.screen === 'ledger') return;
  if (state.phase === 'complete') {
    if (inRect(x, y, 412, 340, 200, 44)) {
      if (state.levelIndex >= 9) state.screen = 'ledger';
      else startLevel(state.levelIndex + 1);
    }
    return;
  }
  if (state.phase === 'failed') {
    if (inRect(x, y, 412, 312, 200, 44)) startLevel(state.levelIndex);
    return;
  }
  for (const side of ['left', 'right']) {
    const panelX = side === 'left' ? PANEL.leftX : PANEL.rightX;
    if (inRect(x, y, panelX, PANEL.topY, PANEL.width, PANEL.height)) {
      state.cursor = { side, x: x - panelX, y: y - PANEL.topY };
      markAt(side, x - panelX, y - PANEL.topY);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (key === 'c') state.screen = 'catalog';
  else if (key === 'l') state.screen = 'ledger';
  else if (key === 'h') useHint();
  else if (key === 'enter') {
    if (state.screen !== 'play') startLevel(state.levelIndex);
    else if (state.phase === 'complete') {
      if (state.levelIndex >= 9) state.screen = 'ledger';
      else startLevel(state.levelIndex + 1);
    } else if (state.phase === 'failed') startLevel(state.levelIndex);
  } else if (state.screen === 'catalog' && /^[1-9]$/.test(key)) {
    state.levelIndex = Number(key) - 1;
  } else if (state.screen === 'play' && state.phase === 'playing') {
    state.cursor.active = true;
    const step = event.shiftKey ? 24 : 8;
    if (key === 'arrowleft') state.cursor.x = Math.max(8, state.cursor.x - step);
    else if (key === 'arrowright') state.cursor.x = Math.min(PANEL.width - 8, state.cursor.x + step);
    else if (key === 'arrowup') state.cursor.y = Math.max(8, state.cursor.y - step);
    else if (key === 'arrowdown') state.cursor.y = Math.min(PANEL.height - 8, state.cursor.y + step);
    else if (key === 'tab') { state.cursor.side = state.cursor.side === 'left' ? 'right' : 'left'; event.preventDefault(); }
    else if (key === ' ') { markAt(state.cursor.side, state.cursor.x, state.cursor.y); event.preventDefault(); }
  }
});

// --- Screenshot staging: one scripted hunt, four honest moments of it. ---
function scriptedFind() {
  const diff = state.diffs.find((d) => !d.found);
  if (diff) markAt('right', diff.x, diff.y);
}
function scriptedMiss() {
  // A point far from every unfound difference: a real wrong click.
  outer: for (let y = 30; y < PANEL.height; y += 26) {
    for (let x = 30; x < PANEL.width; x += 26) {
      if (state.diffs.every((d) => d.found || Math.hypot(d.x - x, d.y - y) > d.radius + 18)) {
        markAt('right', x, y);
        break outer;
      }
    }
  }
}
function stageHunt(upTo) {
  startLevel(0);
  tick(9.2); scriptedFind(); tick(8.1); scriptedFind(); scriptedMiss();
  tick(11.4); scriptedFind(); tick(5.3); scriptedFind(); tick(4.4); scriptedFind();
  startLevel(1);
  for (let i = 0; i < 6; i += 1) { tick(7.4); scriptedFind(); }
  startLevel(2);
  tick(12.6); scriptedFind(); tick(10.8); scriptedFind();
  tick(9.5); scriptedFind(); tick(8.2); scriptedFind();
  useHint();
  tick(0.4);
  if (upTo === 'play') return;
  tick(6.1); scriptedFind(); tick(5.4); scriptedFind(); tick(4.7); scriptedFind();
  if (upTo === 'catalog') { state.levelIndex = 3; state.screen = 'catalog'; }
  if (upTo === 'ledger') state.screen = 'ledger';
}

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  stageHunt(shotName);
  draw();
} else {
  const built = buildScene(0);
  state.scene = built.scene;
  state.objects = built.objects;
  state.diffs = buildDifferences(0, built.objects, diffsForLevel(0));
  let last = performance.now();
  const frame = (now) => {
    tick(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
