// Canvas renderer: ten themed backdrops with landmark silhouettes,
// signature objects per place, twin panels, HUD, scene catalogue and the
// hunt ledger. Everything is drawn from the shared object list, so left
// and right panels can only differ by a registered mutation. Layering is
// strict: backdrop, then objects back-to-front, then markers and HUD.
import { PANEL, PALETTE, SCENES, TOTAL_DIFFS, buildScene, diffsForLevel, makeRng } from './scenes.js';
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

// --- Backdrops: one painter per place, seeded so both panels match. ---
function baseSkyGround(ctx, scene, x, y, w, h, horizon = 0.72) {
  const sky = ctx.createLinearGradient(0, y, 0, y + h * horizon);
  sky.addColorStop(0, scene.sky);
  sky.addColorStop(1, scene.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h * horizon);
  const ground = ctx.createLinearGradient(0, y + h * horizon, 0, y + h);
  ground.addColorStop(0, scene.ground);
  ground.addColorStop(1, scene.groundLow);
  ctx.fillStyle = ground;
  ctx.fillRect(x, y + h * horizon, w, h * (1 - horizon));
  return y + h * horizon;
}
function sunDisc(ctx, x, y, w, h, cx = 0.82, cy = 0.16, r = 0.075, color = 'rgba(255,244,200,0.92)') {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x + w * cx, y + h * cy, h * r, 0, Math.PI * 2); ctx.fill();
}
function waveLines(ctx, x, y, w, h, horizonY, rows = 4, color = 'rgba(255,255,255,0.35)') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 0; i < rows; i += 1) {
    const wy = horizonY + (h - (horizonY - y)) * (0.18 + i * 0.2);
    ctx.beginPath();
    for (let px = 0; px <= w; px += 16) {
      const py = wy + Math.sin((px / w) * Math.PI * 4 + i * 1.7) * 2.4;
      if (px === 0) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
}
function stringLights(ctx, x, y, w, rows, rng, sag = 26) {
  for (let r = 0; r < rows; r += 1) {
    const y0 = y + 18 + r * 34;
    ctx.strokeStyle = 'rgba(20,32,43,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.quadraticCurveTo(x + w / 2, y0 + sag * 2, x + w, y0);
    ctx.stroke();
    const bulbs = 13;
    for (let i = 1; i < bulbs; i += 1) {
      const t = i / bulbs;
      const bx = x + w * t;
      const by = y0 + sag * 2 * 2 * t * (1 - t) + 4;
      ctx.fillStyle = [PALETTE.gold, PALETTE.coral, PALETTE.mint, PALETTE.rose][Math.floor(rng() * 4)];
      ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function silhouetteRow(ctx, x, horizonY, w, heights, color) {
  ctx.fillStyle = color;
  const n = heights.length;
  heights.forEach((hh, i) => {
    const bw = w / n;
    ctx.fillRect(x + i * bw + 2, horizonY - hh, bw - 4, hh);
  });
}

const BACKDROPS = {
  harbour(ctx, scene, x, y, w, h, rng) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.66);
    sunDisc(ctx, x, y, w, h, 0.16, 0.2, 0.09);
    // Distant cranes on the quay.
    ctx.strokeStyle = 'rgba(29,42,51,0.4)'; ctx.lineWidth = 4;
    for (const cx of [0.62, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(x + w * cx, hz); ctx.lineTo(x + w * cx, y + h * 0.3);
      ctx.lineTo(x + w * (cx + 0.14), y + h * 0.3); ctx.lineTo(x + w * (cx + 0.14), y + h * 0.42);
      ctx.stroke();
    }
    silhouetteRow(ctx, x, hz, w, [26, 40, 20, 34, 24, 44, 28, 18].map((v) => v * h / 372), 'rgba(29,42,51,0.22)');
    waveLines(ctx, x, y, w, h, hz, 4);
    void rng;
  },
  market(ctx, scene, x, y, w, h, rng) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.74);
    sunDisc(ctx, x, y, w, h, 0.88, 0.13, 0.05, 'rgba(251,246,233,0.9)');
    stringLights(ctx, x, y, w, 3, rng);
    // Stall awning silhouettes along the lane.
    for (let i = 0; i < 5; i += 1) {
      const sx = x + i * (w / 5);
      ctx.fillStyle = 'rgba(20,16,32,0.45)';
      ctx.beginPath();
      ctx.moveTo(sx, hz); ctx.lineTo(sx + w / 10, hz - h * 0.13); ctx.lineTo(sx + w / 5, hz);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(224,168,60,0.16)';
    ctx.fillRect(x, hz, w, h * 0.26);
  },
  festival(ctx, scene, x, y, w, h, rng) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.74);
    sunDisc(ctx, x, y, w, h, 0.12, 0.15, 0.07);
    // Bunting triangles on two sagging lines.
    for (let r = 0; r < 2; r += 1) {
      const y0 = y + 14 + r * 40;
      ctx.strokeStyle = 'rgba(29,42,51,0.5)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + w / 2, y0 + 64, x + w, y0); ctx.stroke();
      for (let i = 0; i < 14; i += 1) {
        const t = (i + 0.5) / 14;
        const bx = x + w * t;
        const by = y0 + 128 * t * (1 - t);
        ctx.fillStyle = [PALETTE.coral, PALETTE.gold, PALETTE.teal, PALETTE.rose][Math.floor(rng() * 4)];
        ctx.beginPath();
        ctx.moveTo(bx - 8, by); ctx.lineTo(bx + 8, by); ctx.lineTo(bx, by + 15);
        ctx.closePath(); ctx.fill();
      }
    }
    silhouetteRow(ctx, x, hz, w, [30, 18, 38, 22, 34, 16, 28].map((v) => v * h / 372), 'rgba(62,107,72,0.35)');
  },
  orchard(ctx, scene, x, y, w, h) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.6);
    sunDisc(ctx, x, y, w, h, 0.85, 0.16, 0.07);
    // Rolling hill band, then converging tree rows on the ground.
    ctx.fillStyle = 'rgba(93,156,89,0.55)';
    ctx.beginPath();
    ctx.moveTo(x, hz);
    ctx.quadraticCurveTo(x + w * 0.3, hz - h * 0.12, x + w * 0.55, hz - h * 0.04);
    ctx.quadraticCurveTo(x + w * 0.8, hz - h * 0.13, x + w, hz - h * 0.05);
    ctx.lineTo(x + w, hz); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(44,77,52,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i <= 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + (i - 3) * w * 0.045, hz);
      ctx.lineTo(x + (i / 6) * w, y + h);
      ctx.stroke();
    }
  },
  station(ctx, scene, x, y, w, h, rng) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.72);
    // Roof truss arcs and a long train silhouette.
    ctx.strokeStyle = 'rgba(168,211,230,0.35)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x + w * (0.14 + i * 0.24), y + h * 0.34, w * 0.13, Math.PI, 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(16,24,36,0.65)';
    roundRect(ctx, x + w * 0.06, hz - h * 0.17, w * 0.88, h * 0.17, 8); ctx.fill();
    ctx.fillStyle = 'rgba(224,168,60,0.85)';
    for (let i = 0; i < 9; i += 1) ctx.fillRect(x + w * (0.1 + i * 0.095), hz - h * 0.135, w * 0.055, h * 0.07);
    // Rails converging on the platform.
    ctx.strokeStyle = 'rgba(227,193,136,0.7)'; ctx.lineWidth = 2.4;
    for (const t of [0.32, 0.5, 0.68]) {
      ctx.beginPath(); ctx.moveTo(x + w * t, hz); ctx.lineTo(x + w * (t + (t - 0.5) * 0.9), y + h); ctx.stroke();
    }
    void rng;
  },
  lighthouse(ctx, scene, x, y, w, h) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.68);
    sunDisc(ctx, x, y, w, h, 0.14, 0.34, 0.1, 'rgba(255,214,170,0.95)');
    // Rocky headland the tower stands on.
    ctx.fillStyle = 'rgba(70,88,106,0.85)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.58, y + h);
    ctx.lineTo(x + w * 0.66, hz - h * 0.06);
    ctx.lineTo(x + w * 0.86, hz - h * 0.1);
    ctx.lineTo(x + w, hz + h * 0.04);
    ctx.lineTo(x + w, y + h);
    ctx.closePath(); ctx.fill();
    waveLines(ctx, x, y, w * 0.62, h, hz, 4);
  },
  farm(ctx, scene, x, y, w, h) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.66);
    sunDisc(ctx, x, y, w, h, 0.5, 0.14, 0.08);
    // Windmill silhouette and fence line.
    ctx.strokeStyle = 'rgba(122,82,48,0.75)'; ctx.lineWidth = 4;
    const wx = x + w * 0.84; const wy = hz - h * 0.3;
    ctx.beginPath(); ctx.moveTo(wx - 12, hz); ctx.lineTo(wx, wy); ctx.lineTo(wx + 12, hz); ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * w * 0.07, wy + Math.sin(a) * w * 0.07); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(122,82,48,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, hz + h * 0.05); ctx.lineTo(x + w, hz + h * 0.05); ctx.stroke();
    for (let i = 0; i <= 10; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + (i / 10) * w, hz + h * 0.015);
      ctx.lineTo(x + (i / 10) * w, hz + h * 0.09);
      ctx.stroke();
    }
    // Crop stripes.
    ctx.fillStyle = 'rgba(179,146,63,0.35)';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x, hz + h * (0.12 + i * 0.045), w, h * 0.02);
  },
  observatory(ctx, scene, x, y, w, h, rng) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.74);
    // Milky-way band of seeded stars.
    for (let i = 0; i < 130; i += 1) {
      const t = rng();
      const sx = x + t * w;
      const sy = y + (0.06 + t * 0.42 + (rng() - 0.5) * 0.13) * h;
      ctx.fillStyle = `rgba(251,246,233,${0.35 + rng() * 0.6})`;
      ctx.beginPath(); ctx.arc(sx, sy, 0.8 + rng() * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    // Pine ridge silhouette.
    ctx.fillStyle = 'rgba(18,32,24,0.8)';
    for (let i = 0; i < 12; i += 1) {
      const px = x + (i / 12) * w + w * 0.02;
      const ph = h * (0.1 + ((i * 53) % 10) / 90);
      ctx.beginPath();
      ctx.moveTo(px - w * 0.035, hz); ctx.lineTo(px, hz - ph); ctx.lineTo(px + w * 0.035, hz);
      ctx.closePath(); ctx.fill();
    }
  },
  bakery(ctx, scene, x, y, w, h) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.74);
    sunDisc(ctx, x, y, w, h, 0.1, 0.14, 0.06);
    // Terraced rooftops with chimneys.
    const roofs = [0.3, 0.38, 0.27, 0.42, 0.33, 0.29];
    roofs.forEach((rh, i) => {
      const bx = x + (i / roofs.length) * w;
      const bw = w / roofs.length;
      ctx.fillStyle = 'rgba(122,74,110,0.28)';
      ctx.fillRect(bx + 2, hz - h * rh, bw - 4, h * rh);
      ctx.fillStyle = 'rgba(90,52,80,0.4)';
      ctx.beginPath();
      ctx.moveTo(bx, hz - h * rh); ctx.lineTo(bx + bw / 2, hz - h * (rh + 0.07)); ctx.lineTo(bx + bw, hz - h * rh);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(bx + bw * 0.68, hz - h * (rh + 0.1), bw * 0.14, h * 0.08);
      ctx.fillStyle = 'rgba(251,246,233,0.75)';
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 2; c += 1) {
          ctx.fillRect(bx + bw * (0.18 + c * 0.42), hz - h * rh + 10 + r * h * 0.085, bw * 0.2, h * 0.05);
        }
      }
    });
    // Cobble arcs on the street.
    ctx.strokeStyle = 'rgba(90,52,32,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h * (1.25 + i * 0.16), w * (0.55 + i * 0.12), Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  },
  winter(ctx, scene, x, y, w, h, rng) {
    const hz = baseSkyGround(ctx, scene, x, y, w, h, 0.68);
    sunDisc(ctx, x, y, w, h, 0.84, 0.15, 0.06, 'rgba(255,255,255,0.9)');
    // Snowy far shore and ice floes.
    ctx.fillStyle = 'rgba(238,244,248,0.85)';
    ctx.beginPath();
    ctx.moveTo(x, hz);
    for (let i = 0; i <= 8; i += 1) ctx.lineTo(x + (i / 8) * w, hz - h * (0.03 + ((i * 37) % 7) / 130));
    ctx.lineTo(x + w, hz); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i += 1) {
      const fx = x + rng() * w * 0.9;
      const fy = hz + h * (0.06 + rng() * 0.2);
      ctx.beginPath(); ctx.ellipse(fx, fy, w * (0.05 + rng() * 0.05), h * 0.018, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 70; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.4 + rng() * 0.55})`;
      ctx.beginPath(); ctx.arc(x + rng() * w, y + rng() * h * 0.85, 1 + rng() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
  },
};

function drawBackdrop(ctx, scene, x, y, w, h) {
  const rng = makeRng(scene.seed * 7919);
  BACKDROPS[scene.backdrop](ctx, scene, x, y, w, h, rng);
  // Soft vignette so panels read as framed pictures, identical both sides.
  const grad = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.42, x + w / 2, y + h / 2, h * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(16,26,36,0.20)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}

// --- Objects: signature props per place, drawn bold for thumbnails. ---
const OBJECT_DRAW = {
  tree(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-3, 6, 6, 18);
    ctx.fillStyle = o.color;
    for (const [dx, dy, r] of [[0, -14, 19], [-15, 0, 13], [15, 0, 13]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
  },
  appleTree(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-4, 4, 8, 22);
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-13, -8); ctx.moveTo(0, 6); ctx.lineTo(13, -10); ctx.stroke();
    ctx.fillStyle = PALETTE.leaf;
    for (const [dx, dy, r] of [[0, -18, 20], [-16, -4, 14], [16, -4, 14]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = o.color;
    for (const [dx, dy] of [[-11, -16], [8, -24], [13, -6], [-4, -8], [2, -32]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 4.4, 0, Math.PI * 2); ctx.fill();
    }
  },
  pine(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-3, 14, 6, 12);
    ctx.fillStyle = o.color;
    for (const [wHalf, top, bot] of [[19, -2, 16], [15, -16, 4], [10, -30, -8]]) {
      ctx.beginPath();
      ctx.moveTo(-wHalf, bot); ctx.lineTo(0, top); ctx.lineTo(wHalf, bot);
      ctx.closePath(); ctx.fill();
    }
  },
  snowpine(ctx, o) {
    OBJECT_DRAW.pine(ctx, { ...o, color: PALETTE.moss });
    ctx.fillStyle = PALETTE.white;
    for (const [dx, dy, r] of [[0, -30, 6], [-9, -13, 5], [10, -4, 5.5], [-13, 6, 5]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, -36, 4, 0, Math.PI * 2); ctx.fill();
  },
  lamp(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -14); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,140,0.35)';
    ctx.beginPath(); ctx.arc(0, -21, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, -21, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  },
  lantern(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,140,0.3)';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(29,42,51,0.55)'; ctx.lineWidth = 1.6;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(dx) + 2.5, 17, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(-6, 16, 12, 4);
  },
  bulb(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,140,0.35)';
    ctx.beginPath(); ctx.arc(0, 2, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(-4, -2, 3.6, 0, Math.PI * 2); ctx.fill();
  },
  balloon(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, -15, 15, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-5, -21, 4.5, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(5, 14, 0, 26); ctx.stroke();
  },
  kite(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(8, 30, 2, 44); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(17, -6); ctx.lineTo(0, 16); ctx.lineTo(-17, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(17, -6); ctx.lineTo(0, -6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 16); ctx.moveTo(-17, -6); ctx.lineTo(17, -6); ctx.stroke();
    for (const [dx, dy] of [[6, 30], [3, 40]]) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.moveTo(dx - 5, dy); ctx.lineTo(dx + 5, dy); ctx.lineTo(dx, dy + 6); ctx.closePath(); ctx.fill();
    }
  },
  flower(ctx, o) {
    ctx.strokeStyle = PALETTE.moss; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -2); ctx.stroke();
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath(); ctx.ellipse(-7, 8, 7, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.color;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 9, -11 + Math.sin(a) * 9, 6.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(0, -11, 5.6, 0, Math.PI * 2); ctx.fill();
  },
  sunflower(ctx, o) {
    ctx.strokeStyle = PALETTE.moss; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -4); ctx.stroke();
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath(); ctx.ellipse(-9, 12, 9, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, 18, 9, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.color;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13, -14 + Math.sin(a) * 13, 7.5, 4.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.bark;
    ctx.beginPath(); ctx.arc(0, -14, 9, 0, Math.PI * 2); ctx.fill();
  },
  sign(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-3, 2, 6, 24);
    ctx.fillStyle = o.color; roundRect(ctx, -16, -24, 32, 27, 5); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = PALETTE.white;
    ctx.font = `bold 21px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(o.digit), 0, -10.5);
  },
  clock(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, 12); ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath(); ctx.arc(0, -6, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = o.color; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(10, -1); ctx.stroke();
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath(); ctx.arc(0, -6, 3, 0, Math.PI * 2); ctx.fill();
  },
  star(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 17 : 7.5;
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const px = Math.cos(a) * r; const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  },
  moon(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(28,42,66,0.92)';
    ctx.beginPath(); ctx.arc(8, -5, 14, 0, Math.PI * 2); ctx.fill();
  },
  cloud(ctx, o) {
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    for (const [dx, dy, r] of [[-15, 3, 12], [0, -5, 16], [16, 3, 12], [0, 7, 14]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 5, 4.6, 0, Math.PI * 2); ctx.fill();
  },
  bird(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 8.5, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(16, -5); ctx.lineTo(24, -2); ctx.lineTo(16, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-2, 0, 8, 4.6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-2, 10); ctx.lineTo(-2, 17); ctx.moveTo(4, 10); ctx.lineTo(4, 17); ctx.stroke();
  },
  gull(ctx, o) {
    ctx.strokeStyle = o.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-11, 2, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath(); ctx.arc(11, 2, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath(); ctx.ellipse(0, 4, 7, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(6, 3); ctx.lineTo(13, 5); ctx.lineTo(6, 7); ctx.closePath(); ctx.fill();
  },
  chicken(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 4, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.red;
    for (const dx of [8, 12, 16]) { ctx.beginPath(); ctx.arc(dx, -13, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(18, -7); ctx.lineTo(26, -4); ctx.lineTo(18, -1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-3, 3, 8, 5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-3, 14); ctx.lineTo(-3, 21); ctx.moveTo(4, 14); ctx.lineTo(4, 21); ctx.stroke();
  },
  boat(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-25, 9); ctx.lineTo(25, 9); ctx.lineTo(16, 24); ctx.lineTo(-16, 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-25, 9, 50, 4);
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, -27); ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath(); ctx.moveTo(2, -26); ctx.lineTo(2, 6); ctx.lineTo(20, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.rose;
    ctx.beginPath(); ctx.moveTo(-2, -20); ctx.lineTo(-2, 6); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(0, -27); ctx.lineTo(11, -23); ctx.lineTo(0, -19); ctx.closePath(); ctx.fill();
  },
  buoy(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-13, 16); ctx.lineTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(13, 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.white; ctx.fillRect(-10.5, 1, 21, 7);
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(-3, -18, 6, 10);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(0, -21, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 19, 17, 4.4, 0, 0, Math.PI * 2); ctx.stroke();
  },
  lighthouse(ctx, o) {
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.moveTo(-13, 30); ctx.lineTo(-9, -22); ctx.lineTo(9, -22); ctx.lineTo(13, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-11.4, 8); ctx.lineTo(-10.2, -8); ctx.lineTo(10.2, -8); ctx.lineTo(11.4, 8);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12.4, 24); ctx.lineTo(-11.8, 14); ctx.lineTo(11.8, 14); ctx.lineTo(12.4, 24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(-10, -32, 20, 10);
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(-6, -30, 12, 6);
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(0, -42); ctx.lineTo(12, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,140,0.4)';
    ctx.beginPath(); ctx.moveTo(6, -27); ctx.lineTo(44, -38); ctx.lineTo(44, -14); ctx.closePath(); ctx.fill();
  },
  rock(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-20, 14); ctx.lineTo(-12, -8); ctx.lineTo(2, -16); ctx.lineTo(16, -6); ctx.lineTo(20, 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-12, -8); ctx.lineTo(2, -16); ctx.lineTo(6, -2); ctx.lineTo(-6, 2);
    ctx.closePath(); ctx.fill();
  },
  stall(ctx, o) {
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(-24, 2, 48, 24);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-29, 2); ctx.lineTo(-20, -18); ctx.lineTo(20, -18); ctx.lineTo(29, 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const dx of [-15, 0, 15]) {
      ctx.beginPath();
      ctx.moveTo(dx - 5, 2); ctx.lineTo(dx - 3.4, -18); ctx.lineTo(dx + 3.4, -18); ctx.lineTo(dx + 5, 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = PALETTE.gold;
    for (const dx of [-16, -6, 4, 14]) { ctx.beginPath(); ctx.arc(dx, 12, 4.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = PALETTE.coral;
    for (const dx of [-11, 0, 10]) { ctx.beginPath(); ctx.arc(dx, 20, 4.2, 0, Math.PI * 2); ctx.fill(); }
  },
  shopfront(ctx, o) {
    ctx.fillStyle = PALETTE.cream; ctx.fillRect(-24, -16, 48, 42);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-28, -16); ctx.lineTo(0, -34); ctx.lineTo(28, -16);
    ctx.closePath(); ctx.fill();
    // Striped awning over the window.
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? o.color : PALETTE.white;
      ctx.beginPath();
      ctx.moveTo(-22 + i * 7.4, -4); ctx.lineTo(-22 + (i + 1) * 7.4, -4);
      ctx.lineTo(-20 + (i + 1) * 7.4, 4); ctx.lineTo(-20 + i * 7.4, 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = PALETTE.sky; ctx.fillRect(-20, 6, 24, 16);
    ctx.fillStyle = PALETTE.bark; ctx.fillRect(9, 4, 12, 22);
    ctx.fillStyle = PALETTE.gold; ctx.beginPath(); ctx.arc(12, 15, 2, 0, Math.PI * 2); ctx.fill();
  },
  barn(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-26, -6, 52, 34);
    ctx.fillStyle = PALETTE.bark;
    ctx.beginPath();
    ctx.moveTo(-30, -6); ctx.lineTo(-14, -26); ctx.lineTo(14, -26); ctx.lineTo(30, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.cream; ctx.fillRect(-11, 4, 22, 24);
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3;
    ctx.strokeRect(-11, 4, 22, 24);
    ctx.beginPath(); ctx.moveTo(-11, 4); ctx.lineTo(11, 28); ctx.moveTo(11, 4); ctx.lineTo(-11, 28); ctx.stroke();
    ctx.fillStyle = PALETTE.white; ctx.fillRect(-7, -20, 14, 12);
    ctx.strokeRect(-7, -20, 14, 12);
  },
  dome(ctx, o) {
    ctx.fillStyle = PALETTE.stone; ctx.fillRect(-24, 6, 48, 22);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 6, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(-8, -6, 9, Math.PI * 0.9, Math.PI * 1.7); ctx.lineTo(-8, 6); ctx.closePath(); ctx.fill();
    // Open slit with the telescope tube poking out.
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(2, -18, 9, 24);
    ctx.save();
    ctx.translate(7, -14); ctx.rotate(-0.6);
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(0, -4, 26, 8);
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(22, -5, 5, 10);
    ctx.restore();
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(-4, 14, 8, 14);
  },
  telescope(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4); ctx.lineTo(-13, 26);
    ctx.moveTo(0, 4); ctx.lineTo(13, 26);
    ctx.moveTo(0, 4); ctx.lineTo(0, 26);
    ctx.stroke();
    ctx.save();
    ctx.translate(0, 0); ctx.rotate(-0.62);
    ctx.fillStyle = o.color; roundRect(ctx, -22, -7, 44, 14, 6); ctx.fill();
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(14, -8.4, 8, 16.8);
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(-28, -4, 7, 8);
    ctx.restore();
  },
  umbrella(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 2, 23, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(10, 2); ctx.lineTo(-10, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 24); ctx.arc(4, 24, 4, Math.PI, 0, true); ctx.stroke();
  },
  crate(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-17, -15, 34, 32);
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3.2; ctx.strokeRect(-17, -15, 34, 32);
    ctx.beginPath(); ctx.moveTo(-17, -15); ctx.lineTo(17, 17); ctx.moveTo(17, -15); ctx.lineTo(-17, 17); ctx.stroke();
  },
  barrel(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3;
    for (const dy of [-11, 0, 11]) {
      ctx.beginPath(); ctx.ellipse(0, dy, 14.4, 4.6, 0, 0, Math.PI); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.ellipse(-6, -4, 4, 11, 0.15, 0, Math.PI * 2); ctx.fill();
  },
  basket(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-17, -4); ctx.lineTo(17, -4); ctx.lineTo(12, 18); ctx.lineTo(-12, 18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 2.6;
    for (const dy of [3, 10]) { ctx.beginPath(); ctx.moveTo(-15.4 + dy * 0.14, dy); ctx.lineTo(15.4 - dy * 0.14, dy); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -4, 15, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = PALETTE.red;
    for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.arc(dx, -8, 5.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = PALETTE.leaf;
    for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.ellipse(dx + 3, -14, 4, 2.2, -0.5, 0, Math.PI * 2); ctx.fill(); }
  },
  ladder(ctx, o) {
    ctx.strokeStyle = o.color; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 26); ctx.lineTo(-6, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 26); ctx.lineTo(6, -26); ctx.stroke();
    ctx.lineWidth = 3.6;
    for (let i = 0; i < 5; i += 1) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(-10 + 4 * t, 20 - 42 * t);
      ctx.lineTo(10 - 4 * t, 20 - 42 * t);
      ctx.stroke();
    }
  },
  beehive(ctx, o) {
    ctx.fillStyle = o.color;
    for (let i = 0; i < 4; i += 1) {
      const wHalf = 17 - i * 2.6;
      roundRect(ctx, -wHalf, 12 - i * 10, wHalf * 2, 11, 5); ctx.fill();
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.arc(0, 14, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    for (const [dx, dy] of [[-22, -12], [20, -20], [24, 2]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 4.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(dx, dy - 4, 3.6, 2, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.gold;
    }
  },
  suitcase(ctx, o) {
    ctx.fillStyle = o.color; roundRect(ctx, -21, -10, 42, 30, 6); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(-8, -18); ctx.lineTo(8, -18); ctx.lineTo(8, -10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-21, 2, 42, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-14, -4, 7, 9); ctx.fillRect(8, 8, 7, 9);
  },
  haybale(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 2, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(122,82,48,0.75)'; ctx.lineWidth = 2.6;
    for (const r of [13, 8, 3.6]) {
      ctx.beginPath(); ctx.arc(0, 2, r, 0.4, Math.PI * 1.7); ctx.stroke();
    }
  },
  bread(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 2, 21, 13, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(-21, 2, 42, 9);
    ctx.strokeStyle = 'rgba(122,82,48,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath(); ctx.moveTo(dx - 4, -6); ctx.lineTo(dx + 4, -11); ctx.stroke();
    }
  },
  snowman(ctx, o) {
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath(); ctx.arc(0, 13, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -9, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, 4); ctx.lineTo(-24, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, 4); ctx.lineTo(24, -8); ctx.stroke();
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(15, -6); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    for (const [dx, dy] of [[-4, -12], [4, -12], [0, 8], [0, 16]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 1.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = o.color; ctx.fillRect(-11, 0, 22, 6);
    ctx.fillRect(5, 4, 6, 13);
  },
  tent(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-27, 22); ctx.lineTo(0, -24); ctx.lineTo(27, 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(27, 22); ctx.lineTo(9, 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(-9, 22); ctx.lineTo(0, 0); ctx.lineTo(9, 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(13, -19); ctx.lineTo(0, -14); ctx.closePath(); ctx.fill();
  },
  flag(ctx, o) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-9, 26); ctx.lineTo(-9, -26); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-9, -26); ctx.lineTo(20, -18); ctx.lineTo(-9, -9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(1, -17.5, 3.6, 0, Math.PI * 2); ctx.fill();
  },
  mushroom(ctx, o) {
    ctx.fillStyle = PALETTE.cream; ctx.fillRect(-6.5, 0, 13, 18);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 1, 20, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.white;
    for (const [dx, dy] of [[-9, -8], [5, -13], [11, -4]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  },
};

export function drawObject(ctx, obj, panelX, panelY, scaleFactor = 1) {
  if (obj.hidden) return;
  ctx.save();
  ctx.translate(panelX + obj.x * scaleFactor, panelY + obj.y * scaleFactor);
  ctx.rotate(obj.tilt || 0);
  ctx.scale(obj.scale * scaleFactor, obj.scale * scaleFactor);
  // Soft contact shadow grounds every prop in its scene.
  ctx.fillStyle = 'rgba(16,26,36,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 25, 17, 4.4, 0, 0, Math.PI * 2); ctx.fill();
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
    ctx.beginPath(); ctx.arc(x + diff.x, y + diff.y, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PALETTE.white; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + diff.x, y + diff.y, 32, 0, Math.PI * 2); ctx.stroke();
  }
  if (side === 'right' && state.hintPulse > 0 && state.hintTarget) {
    const pulse = 36 + Math.sin(state.elapsed * 9) * 7;
    const hy = Math.max(y + 44, Math.min(y + PANEL.height - 44, y + state.hintTarget.y));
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
