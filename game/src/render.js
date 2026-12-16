// Canvas renderer: backdrops, procedural objects, twin panels, HUD,
// scene catalogue and the hunt ledger. Everything is drawn from the shared
// object list, so left and right panels can only differ by a mutation.
import { PANEL, PALETTE, SCENES, TOTAL_DIFFS, buildScene, diffsForLevel } from './scenes.js';
import { MUTATION_TYPES, mutatedObject } from './mutations.js';

const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const DARK_TEXT = new Set([PALETTE.ink, PALETTE.deepTeal, PALETTE.slate, PALETTE.red, PALETTE.moss, PALETTE.stone]);
function label(ctx, text, x, y, size, color, align = 'left', font = SANS, weight = 'bold') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (!DARK_TEXT.has(color)) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,32,43,0.85)';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawBackdrop(ctx, scene, x, y, w, h) {
  const sky = ctx.createLinearGradient(0, y, 0, y + h * 0.72);
  sky.addColorStop(0, scene.sky);
  sky.addColorStop(1, scene.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h * 0.72);
  const ground = ctx.createLinearGradient(0, y + h * 0.72, 0, y + h);
  ground.addColorStop(0, scene.ground);
  ground.addColorStop(1, scene.groundLow);
  ctx.fillStyle = ground;
  ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  // Sun disc and a far skyline, identical on both panels by construction.
  ctx.fillStyle = 'rgba(255,244,200,0.9)';
  ctx.beginPath(); ctx.arc(x + w * 0.82, y + h * 0.16, h * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(29,42,51,0.20)';
  for (let i = 0; i < 7; i += 1) {
    const bw = w * (0.09 + (i % 3) * 0.025);
    const bh = h * (0.16 + ((i * 37) % 10) / 55);
    ctx.fillRect(x + i * w * 0.145, y + h * 0.72 - bh, bw, bh);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 14, y + h * (0.78 + i * 0.055));
    ctx.lineTo(x + w - 14, y + h * (0.78 + i * 0.055));
    ctx.stroke();
  }
}

const OBJECT_DRAW = {
  tree(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-3, 6, 6, 18);
    ctx.fillStyle = o.color;
    for (const [dx, dy, r] of [[0, -12, 17], [-13, 0, 12], [13, 0, 12]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PALETTE.red;
    for (const [dx, dy] of [[-8, -14], [7, -6], [0, -22]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  },
  house(ctx, o) {
    ctx.fillStyle = PALETTE.cream; ctx.fillRect(-18, -4, 36, 28);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(0, -24); ctx.lineTo(22, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-5, 8, 10, 16);
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(-14, 2, 8, 8); ctx.fillRect(7, 2, 8, 8);
  },
  lamp(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, -21, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  },
  balloon(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, -14, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-5, -20, 4.5, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(5, 14, 0, 25); ctx.stroke();
  },
  flower(ctx, o) {
    ctx.strokeStyle = PALETTE.moss; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -2); ctx.stroke();
    ctx.fillStyle = o.color;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 8, -10 + Math.sin(a) * 8, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(0, -10, 5, 0, Math.PI * 2); ctx.fill();
  },
  sign(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-2.5, 2, 5, 22);
    ctx.fillStyle = o.color; roundRect(ctx, -17, -24, 34, 28, 5); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.white;
    ctx.font = `bold 21px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(o.digit), 0, -9);
  },
  star(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 15 : 6.5;
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const px = Math.cos(a) * r; const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  },
  cloud(ctx, o) {
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    for (const [dx, dy, r] of [[-14, 3, 11], [0, -4, 15], [15, 3, 11], [0, 6, 13]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 4, 4, 0, Math.PI * 2); ctx.fill();
  },
  bird(ctx, o) {
    ctx.strokeStyle = o.color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-9, 0, 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.arc(9, 0, 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 3, 3.4, 0, Math.PI * 2); ctx.fill();
  },
  boat(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-22, 8); ctx.lineTo(22, 8); ctx.lineTo(14, 22); ctx.lineTo(-14, 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -24); ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath(); ctx.moveTo(2, -23); ctx.lineTo(2, 5); ctx.lineTo(18, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.rose;
    ctx.beginPath(); ctx.moveTo(-2, -18); ctx.lineTo(-2, 5); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
  },
  umbrella(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 2, 21, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(9, 2); ctx.lineTo(-9, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 22); ctx.arc(4, 22, 4, Math.PI, 0, true); ctx.stroke();
  },
  crate(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-16, -14, 32, 30);
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3; ctx.strokeRect(-16, -14, 32, 30);
    ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(16, 16); ctx.moveTo(16, -14); ctx.lineTo(-16, 16); ctx.stroke();
  },
  flag(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-8, 24); ctx.lineTo(-8, -24); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(18, -17); ctx.lineTo(-8, -9); ctx.closePath(); ctx.fill();
  },
  mushroom(ctx, o) {
    ctx.fillStyle = PALETTE.cream; ctx.fillRect(-6, 0, 12, 17);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 1, 18, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.white;
    for (const [dx, dy] of [[-8, -7], [5, -12], [10, -4]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  },
  lantern(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -15); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(29,42,51,0.55)'; ctx.lineWidth = 1.6;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(dx) + 2.5, 16, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(-6, 15, 12, 4);
  },
};

export function drawObject(ctx, obj, panelX, panelY, scaleFactor = 1) {
  if (obj.hidden) return;
  ctx.save();
  ctx.translate(panelX + obj.x * scaleFactor, panelY + obj.y * scaleFactor);
  ctx.rotate(obj.tilt || 0);
  ctx.scale(obj.scale * scaleFactor, obj.scale * scaleFactor);
  OBJECT_DRAW[obj.type](ctx, obj);
  ctx.restore();
}

function drawPanel(ctx, state, side) {
  const x = side === 'left' ? PANEL.leftX : PANEL.rightX;
  const y = PANEL.topY;
  ctx.save();
  roundRect(ctx, x, y, PANEL.width, PANEL.height, 14);
  ctx.clip();
  drawBackdrop(ctx, state.scene, x, y, PANEL.width, PANEL.height);
  const sorted = [...state.objects].sort((a, b) => a.y - b.y);
  for (const obj of sorted) {
    const diff = state.diffs.find((d) => d.objectId === obj.id);
    drawObject(ctx, side === 'right' ? mutatedObject(obj, diff) : obj, x, y);
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
  roundRect(ctx, x, y, PANEL.width, PANEL.height, 14); ctx.stroke();
  ctx.fillStyle = 'rgba(20,32,43,0.82)';
  roundRect(ctx, x + PANEL.width / 2 - 52, y + PANEL.height - 30, 104, 22, 11); ctx.fill();
  label(ctx, side === 'left' ? 'ORIGINAL' : 'TWIN', x + PANEL.width / 2, y + PANEL.height - 19, 13, PALETTE.cream, 'center');
  // Found markers ring both panels; hint pulses a quadrant on the twin.
  for (const diff of state.diffs) {
    if (!diff.found) continue;
    ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + diff.x, y + diff.y, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PALETTE.white; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + diff.x, y + diff.y, 31, 0, Math.PI * 2); ctx.stroke();
  }
  if (side === 'right' && state.hintPulse > 0 && state.hintTarget) {
    const pulse = 34 + Math.sin(state.elapsed * 9) * 7;
    const hy = Math.max(y + 42, Math.min(y + PANEL.height - 42, y + state.hintTarget.y));
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(x + state.hintTarget.x, hy, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.missFlash > 0 && state.missPoint && state.missPoint.side === side) {
    ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const mx = x + state.missPoint.x; const my = y + state.missPoint.y;
    ctx.beginPath();
    ctx.moveTo(mx - 11, my - 11); ctx.lineTo(mx + 11, my + 11);
    ctx.moveTo(mx + 11, my - 11); ctx.lineTo(mx - 11, my + 11);
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#14202b'; ctx.fillRect(0, 0, 1024, 576);
  label(ctx, 'TWIN LEDGER', 28, 34, 30, PALETTE.paper, 'left', FONT);
  label(ctx, `Scene ${state.levelIndex + 1}/10 · ${state.scene.name}`, 28, 66, 16, PALETTE.mint);
  const remaining = state.diffs.filter((d) => !d.found).length;
  // The remaining counter is the biggest number on screen, by design.
  ctx.fillStyle = PALETTE.coral;
  roundRect(ctx, 402, 14, 220, 72, 14); ctx.fill();
  label(ctx, `${remaining} LEFT`, 512, 42, 34, PALETTE.white, 'center');
  label(ctx, `of ${state.diffs.length} differences`, 512, 70, 14, PALETTE.cream, 'center');
  label(ctx, `SCORE ${state.score}`, 996, 30, 21, PALETTE.gold, 'right');
  label(ctx, `COMBO x${state.combo}`, 996, 58, 16, PALETTE.mint, 'right');
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  label(ctx, `TIME ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 996, 84, 16,
    secs <= 15 ? PALETTE.coral : PALETTE.cream, 'right');
  label(ctx, state.message, 512, 104, 15, PALETTE.paper, 'center');
  // Bottom control strip.
  ctx.fillStyle = 'rgba(244,234,213,0.10)';
  roundRect(ctx, 28, 508, 968, 52, 12); ctx.fill();
  label(ctx, 'Click a difference on either panel · Wrong click −25 pts, −3s, combo lost', 44, 534, 15, PALETTE.cream);
  label(ctx, `HINT (H) −150 · CATALOG (C) · LEDGER (L) · Hints left ${state.hintsLeft}`, 980, 534, 15, PALETTE.gold, 'right');
}

export function drawPlay(ctx, state) {
  drawHud(ctx, state);
  drawPanel(ctx, state, 'left');
  drawPanel(ctx, state, 'right');
  if (state.phase === 'complete') {
    ctx.fillStyle = 'rgba(20,32,43,0.72)'; ctx.fillRect(0, 0, 1024, 576);
    ctx.fillStyle = PALETTE.paper; roundRect(ctx, 312, 168, 400, 240, 18); ctx.fill();
    label(ctx, 'SCENE CLEARED', 512, 214, 32, PALETTE.ink, 'center', FONT);
    label(ctx, `${state.scene.name} · ${state.diffs.length}/${state.diffs.length} found`, 512, 252, 17, PALETTE.deepTeal, 'center');
    label(ctx, `Time ${state.lastLevelTime.toFixed(1)}s · Accuracy ${state.lastAccuracy}%`, 512, 284, 16, PALETTE.ink, 'center');
    label(ctx, `Score ${state.score} · Ledger updated`, 512, 314, 16, PALETTE.ink, 'center');
    ctx.fillStyle = PALETTE.teal; roundRect(ctx, 412, 340, 200, 44, 12); ctx.fill();
    label(ctx, state.levelIndex >= 9 ? 'VIEW LEDGER' : 'NEXT SCENE →', 512, 363, 17, PALETTE.white, 'center');
  }
  if (state.phase === 'failed') {
    ctx.fillStyle = 'rgba(20,32,43,0.72)'; ctx.fillRect(0, 0, 1024, 576);
    ctx.fillStyle = PALETTE.paper; roundRect(ctx, 312, 188, 400, 200, 18); ctx.fill();
    label(ctx, 'TIME UP', 512, 238, 32, PALETTE.red, 'center', FONT);
    label(ctx, `${state.diffs.filter((d) => d.found).length} of ${state.diffs.length} found in ${state.scene.name}`, 512, 278, 16, PALETTE.ink, 'center');
    ctx.fillStyle = PALETTE.coral; roundRect(ctx, 412, 312, 200, 44, 12); ctx.fill();
    label(ctx, 'RETRY SCENE', 512, 335, 17, PALETTE.white, 'center');
  }
}

export function drawCatalog(ctx, state) {
  ctx.fillStyle = '#14202b'; ctx.fillRect(0, 0, 1024, 576);
  label(ctx, 'TWIN LEDGER', 512, 40, 38, PALETTE.paper, 'center', FONT);
  label(ctx, `10 scenes · ${TOTAL_DIFFS} differences · 6 mutation types · combo scoring · full hunt ledger`,
    512, 76, 16, PALETTE.mint, 'center');
  SCENES.forEach((scene, i) => {
    const col = i % 5; const row = Math.floor(i / 5);
    const x = 36 + col * 194; const y = 104 + row * 196;
    const cleared = state.ledger.some((entry) => entry.levelIndex === i);
    const current = i === state.levelIndex;
    ctx.save();
    roundRect(ctx, x, y, 178, 118, 12); ctx.clip();
    drawBackdrop(ctx, scene, x, y, 178, 118);
    const miniScale = Math.min(178 / PANEL.width, 118 / PANEL.height);
    const miniX = x + (178 - PANEL.width * miniScale) / 2;
    for (const obj of buildScene(i).objects) drawObject(ctx, obj, miniX, y, miniScale);
    ctx.restore();
    ctx.strokeStyle = current ? PALETTE.gold : PALETTE.slate;
    ctx.lineWidth = current ? 4 : 2;
    roundRect(ctx, x, y, 178, 118, 12); ctx.stroke();
    label(ctx, `${i + 1}. ${scene.name}`, x + 89, y + 140, 15, PALETTE.cream, 'center');
    label(ctx, `${diffsForLevel(i)} differences${cleared ? ' · CLEARED ✓' : ''}`, x + 89, y + 163, 13,
      cleared ? PALETTE.mint : PALETTE.stone, 'center');
  });
  ctx.fillStyle = PALETTE.teal; roundRect(ctx, 362, 512, 300, 46, 12); ctx.fill();
  label(ctx, `PLAY SCENE ${state.levelIndex + 1} →`, 512, 536, 18, PALETTE.white, 'center');
  label(ctx, 'L ledger & field guide', 980, 536, 14, PALETTE.stone, 'right');
}

export function drawLedger(ctx, state) {
  ctx.fillStyle = '#14202b'; ctx.fillRect(0, 0, 1024, 576);
  label(ctx, 'HUNT LEDGER', 40, 42, 32, PALETTE.paper, 'left', FONT);
  label(ctx, `Score ${state.score} · Scenes cleared ${state.ledger.length}/10 · Differences found ${state.totalFound}/${TOTAL_DIFFS}`,
    40, 76, 16, PALETTE.mint);
  // Ledger table (left).
  ctx.fillStyle = PALETTE.paper; roundRect(ctx, 36, 100, 560, 400, 14); ctx.fill();
  const cols = [56, 252, 332, 412, 502];
  ['SCENE', 'FOUND', 'TIME', 'ACCURACY', 'POINTS'].forEach((head, i) => {
    label(ctx, head, cols[i], 126, 12, PALETTE.deepTeal);
  });
  if (state.ledger.length === 0) {
    label(ctx, 'No scenes cleared yet — the ledger fills as you hunt.', 316, 220, 15, PALETTE.slate, 'center');
  }
  state.ledger.forEach((entry, i) => {
    const y = 154 + i * 27;
    label(ctx, `${entry.levelIndex + 1}. ${entry.sceneName}`, cols[0], y, 15, PALETTE.ink);
    label(ctx, `${entry.found}/${entry.total}`, cols[1], y, 15, PALETTE.ink);
    label(ctx, `${entry.seconds.toFixed(1)}s`, cols[2], y, 15, PALETTE.ink);
    label(ctx, `${entry.accuracy}%`, cols[3], y, 15, PALETTE.ink);
    label(ctx, `${entry.points}`, cols[4], y, 15, PALETTE.ink);
  });
  // Scenes still waiting, greyed in the same ledger hand.
  SCENES.forEach((scene, i) => {
    if (state.ledger.some((entry) => entry.levelIndex === i)) return;
    const y = 154 + i * 27;
    if (y > 412) return;
    label(ctx, `${i + 1}. ${scene.name}`, cols[0], y, 15, PALETTE.stone);
    label(ctx, `0/${diffsForLevel(i)}`, cols[1], y, 15, PALETTE.stone);
    label(ctx, '—', cols[2], y, 15, PALETTE.stone);
    label(ctx, '—', cols[3], y, 15, PALETTE.stone);
    label(ctx, 'waiting', cols[4], y, 13, PALETTE.stone);
  });
  // Ledger footer: hunt totals so far, in the same ink as the rows.
  const totalPoints = state.ledger.reduce((sum, e) => sum + e.points, 0);
  const avgAccuracy = state.ledger.length
    ? Math.round(state.ledger.reduce((sum, e) => sum + e.accuracy, 0) / state.ledger.length) : 0;
  ctx.strokeStyle = PALETTE.sand; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(56, 428); ctx.lineTo(576, 428); ctx.stroke();
  label(ctx, `TOTAL ${totalPoints} pts · Avg accuracy ${avgAccuracy}% · Hints left ${state.hintsLeft}`, 56, 452, 15, PALETTE.ink);
  label(ctx, state.ledger.length >= 10
    ? 'Every scene cleared — the ledger is complete.'
    : `Next: scene ${Math.min(10, state.ledger.length + 1)} of 10, ${diffsForLevel(Math.min(9, state.ledger.length))} differences waiting.`,
  56, 478, 14, PALETTE.slate);
  // Field guide to the six mutation types (right).
  ctx.fillStyle = 'rgba(244,234,213,0.10)'; roundRect(ctx, 620, 100, 368, 400, 14); ctx.fill();
  label(ctx, 'FIELD GUIDE', 644, 126, 17, PALETTE.gold);
  MUTATION_TYPES.forEach((kind, i) => {
    const y = 162 + i * 54;
    label(ctx, `${i + 1}. ${kind.label}`, 644, y, 16, PALETTE.cream);
    label(ctx, kind.hint, 644, y + 22, 13, PALETTE.stone);
  });
  label(ctx, 'C catalog · Enter play · H hint in scene', 512, 540, 15, PALETTE.cream, 'center');
}
