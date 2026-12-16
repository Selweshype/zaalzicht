// Stills for the rest of the programme. Each has its own composition; the toolkit is shared.
import type { Film } from '../../data/types';
import {
  G, H, W, Pt,
  addGlow, branch, canvas, cloudTexture, ctx, fbm1, fillPoly, finish, glowLayer, linG, makeRng, mix, motes,
  poly, radG, rain, rays, rgba, ripple, smearV, smoothPath, spot, stars, streak,
} from './kit';
import { Cam, House, drawHouse, proj, quadX, Gable } from './persp';

type P = (c: HTMLCanvasElement, f: Film) => void;

/** Mirror everything above hy into the band below it, smeared and rippled. */
function reflect(c: HTMLCanvasElement, hy: number, alpha: number, smear = 4, amp = 8, tint?: string): void {
  const w = canvas(); const wg = ctx(w);
  wg.save(); wg.translate(0, 2 * hy); wg.scale(1, -1);
  wg.drawImage(c, 0, Math.max(0, 2 * hy - H), W, hy - Math.max(0, 2 * hy - H), 0, Math.max(0, 2 * hy - H), W, hy - Math.max(0, 2 * hy - H));
  wg.restore();
  smearV(w, smear, hy);
  ripple(w, hy, (y) => 1 + ((y - hy) / (H - hy)) * amp, hy | 0, 2, 0.05);
  if (tint) { wg.globalCompositeOperation = 'multiply'; wg.fillStyle = tint; wg.fillRect(0, hy, W, H - hy); }
  const g = ctx(c);
  g.save(); g.globalAlpha = alpha; g.drawImage(w, 0, hy, W, H - hy, 0, hy, W, H - hy); g.restore();
}
/** A standing person silhouette, feet at (x, y), height h px. */
function person(g: G, x: number, y: number, h: number, col: string, lean = 0, stride = 0.12): void {
  const k = h / 1.75;
  g.save(); g.translate(x, y); g.rotate(lean);
  g.fillStyle = col;
  g.beginPath(); g.ellipse(0, -1.62 * k, 0.1 * k, 0.12 * k, 0, 0, Math.PI * 2); g.fill();
  fillPoly(g, [[-0.2 * k, -1.45 * k], [0.2 * k, -1.45 * k], [0.17 * k, -0.85 * k], [0.14 * k, -0.8 * k], [-0.14 * k, -0.8 * k], [-0.17 * k, -0.85 * k]], col);
  fillPoly(g, [[-0.13 * k, -0.85 * k], [-0.02 * k, -0.85 * k], [(-stride + 0.02) * k, 0], [(-stride - 0.08) * k, 0]], col);
  fillPoly(g, [[0.02 * k, -0.85 * k], [0.13 * k, -0.85 * k], [(stride + 0.08) * k, 0], [(stride - 0.02) * k, 0]], col);
  g.restore();
}

// ---------------------------------------------------------------------------------- TULPENKOORTS
function tulpenkoorts(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('tulpenkoorts');
  g.fillStyle = radG(g, 1250, 380, 1200, [[0, '#4a1a16'], [0.4, '#240a0e'], [1, '#080204']]);
  g.fillRect(0, 0, W, H);
  // gilded frame on the wall behind, a dark painting in it
  const fx = 980, fy = 60, fw = 620, fh = 470;
  g.fillStyle = linG(g, fx, fy, fx + fw, fy + fh, [[0, '#6b4a18'], [0.3, '#e0b45a'], [0.55, '#7a5420'], [0.8, '#c99640'], [1, '#4a3010']]);
  g.fillRect(fx, fy, fw, fh);
  g.fillStyle = '#140a08'; g.fillRect(fx + 36, fy + 36, fw - 72, fh - 72);
  g.fillStyle = radG(g, fx + fw * 0.4, fy + fh * 0.45, 260, [[0, 'rgba(120,70,40,0.5)'], [1, 'rgba(20,10,8,0)']]);
  g.fillRect(fx + 36, fy + 36, fw - 72, fh - 72);
  g.strokeStyle = 'rgba(255,220,140,0.55)'; g.lineWidth = 3; g.strokeRect(fx + 8, fy + 8, fw - 16, fh - 16);
  // table with a velvet cloth
  g.fillStyle = linG(g, 0, 560, 0, H, [[0, '#5a0d16'], [0.2, '#3a0810'], [1, '#12030a']]);
  smoothPath(g, [[-40, 600], [600, 575], [1300, 560], [2100, 580], [2100, H + 20], [-40, H + 20]]);
  g.fill();
  for (let i = 0; i < 14; i++) { const x = R.r(0, W); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = R.r(6, 20); g.beginPath(); g.moveTo(x, 590); g.quadraticCurveTo(x + R.r(-60, 60), 720, x + R.r(-80, 80), H); g.stroke(); }
  // candle at the left
  const cx = 520, cy = 470;
  g.fillStyle = linG(g, cx - 18, 0, cx + 18, 0, [[0, '#d8c8a8'], [1, '#8a7a60']]); g.fillRect(cx - 18, cy, 36, 110);
  g.fillStyle = '#c9a050'; g.fillRect(cx - 40, cy + 108, 80, 10);
  spot(g, cx, cy - 20, 820, '#ff9a40', 0.35, 0.8);
  const glow = glowLayer(0.25);
  g.fillStyle = '#fff2c0'; g.beginPath(); g.ellipse(cx, cy - 20, 7, 18, 0, 0, Math.PI * 2); g.fill();
  spot(glow.g, cx, cy - 20, 60, '#ffb050', 1);
  // the tulip under a glass bell, right third
  const tx = 1370, ty = 330;
  g.strokeStyle = '#3f6a2a'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(tx, 575); g.quadraticCurveTo(tx - 20, 460, tx, ty + 60); g.stroke();
  g.fillStyle = '#2f5a22'; smoothPath(g, [[tx, 560], [tx - 70, 470], [tx - 90, 400], [tx - 30, 470], [tx + 2, 540]]); g.fill();
  const petal = (dx: number, rot: number, w: number) => {
    g.save(); g.translate(tx + dx, ty + 64); g.rotate(rot);
    smoothPath(g, [[0, 0], [-w, -40], [-w * 0.8, -100], [0, -128], [w * 0.8, -100], [w, -40]]);
    g.fillStyle = linG(g, -w, 0, w, 0, [[0, '#7a0a18'], [0.5, '#e8304a'], [1, '#8a0e1c']]); g.fill();
    g.strokeStyle = 'rgba(243,227,195,0.85)'; g.lineWidth = 3;
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * w * 0.25, -8); g.quadraticCurveTo(k * w * 0.4, -70, k * w * 0.12, -120); g.stroke(); }
    g.restore();
  };
  petal(-22, -0.18, 36); petal(22, 0.18, 36); petal(0, 0, 40);
  spot(g, tx - 30, ty - 20, 60, '#ffd0a0', 0.25);
  // glass bell with highlights
  g.strokeStyle = 'rgba(255,230,200,0.35)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(tx - 130, 578); g.lineTo(tx - 130, ty - 40); g.quadraticCurveTo(tx, ty - 190, tx + 130, ty - 40); g.lineTo(tx + 130, 578); g.stroke();
  g.fillStyle = 'rgba(255,240,210,0.08)'; g.fill();
  g.strokeStyle = 'rgba(255,245,220,0.8)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(tx - 112, 520); g.lineTo(tx - 112, ty - 30); g.quadraticCurveTo(tx - 90, ty - 100, tx - 50, ty - 120); g.stroke();
  // hands reaching in, lace cuffs catching candlelight
  const hand = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
    g.save(); g.translate(x0, y0); g.rotate(a);
    g.fillStyle = '#0e0507'; g.fillRect(0, -w, L - 90, w * 2);
    g.fillStyle = 'rgba(243,227,195,0.85)'; g.fillRect(L - 110, -w * 1.25, 22, w * 2.5);
    g.fillStyle = linG(g, L - 90, -w, L - 90, w, [[0, '#e0a888'], [1, '#6a3024']]);
    g.beginPath(); g.ellipse(L - 58, 0, 36, w * 0.78, 0, 0, Math.PI * 2); g.fill();
    g.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const off = (k - 1.5) * w * 0.38;
      g.strokeStyle = k < 2 ? '#d49a7a' : '#8a4a36';
      g.lineWidth = w * 0.3;
      g.beginPath(); g.moveTo(L - 40, off * 0.9); g.quadraticCurveTo(L - 4, off * 1.05 - 6, L + 26 - Math.abs(k - 1.5) * 12, off * 1.15 + 10); g.stroke();
    }
    g.strokeStyle = '#d49a7a'; g.lineWidth = w * 0.32;
    g.beginPath(); g.moveTo(L - 70, -w * 0.55); g.quadraticCurveTo(L - 40, -w * 1.1, L - 14, -w * 0.95); g.stroke();
    g.restore();
  };
  hand(W + 40, 120, 1555, 300, 34); hand(W + 40, 700, 1540, 470, 38); hand(860, H + 40, 1210, 470, 36); hand(1700, -60, 1430, 180, 30);
  addGlow(g, glow, [[10, 1], [60, 0.8]]);
  motes(g, R, 220, [300, 0, 1800, H], '#ffcf90', [0.6, 1.8], [0.05, 0.3]);
  finish(c, { seed: 1637, bloom: 0.3, highlights: '#ffb060', shadows: '#3a0810', gradeAlpha: 0.3, lift: '#0a0305', vignette: 0.75, vx: 1150, vy: 400, grain: 0.11 });
}

// ---------------------------------------------------------------------------------- STILLE GRACHTEN
function stilleGrachten(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('stille-grachten');
  const hy = 560;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#050b09'], [0.6, '#16251f'], [1, '#3a4a40']]);
  g.fillRect(0, 0, W, H);
  const fogc = cloudTexture(19, W, hy, { contrast: 1.6, stretch: 0.5 });
  const fg = ctx(fogc); fg.globalCompositeOperation = 'source-in'; fg.fillStyle = 'rgba(127,163,139,0.25)'; fg.fillRect(0, 0, W, hy);
  g.drawImage(fogc, 0, 0);
  // row of narrow facades, frontal; the haunted one is tall and central-right
  const facade = (x: number, w: number, h: number, gable: 'neck' | 'step' | 'bell', col: string, lit: number) => {
    const top = hy - h;
    const pts: Pt[] = [[x, hy], [x, top]];
    if (gable === 'neck') pts.push([x + w * 0.22, top], [x + w * 0.3, top - 40], [x + w * 0.3, top - 110], [x + w * 0.5, top - 140], [x + w * 0.7, top - 110], [x + w * 0.7, top - 40], [x + w * 0.78, top]);
    else if (gable === 'step') for (let k = 0; k < 4; k++) pts.push([x + k * w * 0.1, top - k * 28], [x + k * w * 0.1 + w * 0.1, top - k * 28]);
    else pts.push([x + w * 0.15, top - 30], [x + w * 0.5, top - 90], [x + w * 0.85, top - 30]);
    if (gable === 'step') for (let k = 3; k >= 0; k--) pts.push([x + w - k * w * 0.1 - w * 0.1, top - k * 28], [x + w - k * w * 0.1, top - k * 28]);
    pts.push([x + w, top], [x + w, hy]);
    fillPoly(g, pts, col);
    const cols = 3, rows = Math.floor((h - 40) / 92);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const wx = x + w * (0.14 + k * 0.28), wy = hy - 70 - r * 92 - 60, ww = w * 0.18, wh = 62;
      const on = r * cols + k === lit;
      g.fillStyle = on ? '#f3e7c4' : 'rgba(127,163,139,0.12)';
      g.fillRect(wx, wy, ww, wh);
      if (on) {
        spot(g, wx + ww / 2, wy + wh / 2, 220, '#e9e2d0', 0.4);
        g.fillStyle = '#1a1a14'; g.fillRect(wx + ww / 2 - 1, wy, 2, wh); g.fillRect(wx, wy + wh * 0.45, ww, 2);
      }
    }
  };
  let x = -30;
  const specs: Array<[number, number, 'neck' | 'step' | 'bell']> = [[170, 380, 'step'], [150, 340, 'bell'], [190, 420, 'neck'], [160, 360, 'step'], [150, 330, 'bell'], [250, 470, 'neck'], [160, 350, 'bell'], [180, 390, 'step'], [170, 340, 'neck'], [190, 370, 'bell']];
  specs.forEach(([w, h, gb], i) => {
    const haunted = i === 5;
    facade(x, w, h, gb, mix(R.pick(['#0d1512', '#121914', '#0b120f']), '#3a4a40', 0.25), haunted ? 7 : -1);
    x += w + 2;
  });
  // the canal: the reflection shows a lit window that is dark in the house
  reflect(c, hy, 0.75, 3, 5, '#6f8a7c');
  g.fillStyle = 'rgba(5,12,10,0.35)'; g.fillRect(0, hy, W, H - hy);
  const wrongX = 800 + 250 * 0.7, wrongY = 2 * hy - (hy - 70 - 92 - 60 + 62);
  g.fillStyle = 'rgba(233,226,208,0.9)'; g.fillRect(wrongX, wrongY, 250 * 0.18, 62);
  spot(g, wrongX + 22, wrongY + 31, 180, '#e9e2d0', 0.35);
  g.fillStyle = 'rgba(10,14,12,0.9)';
  g.beginPath(); g.ellipse(wrongX + 22, wrongY + 40, 8, 10, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(wrongX + 12, wrongY + 6, 20, 30);
  // quay edge and a bare tree in front
  g.fillStyle = '#060a08'; g.fillRect(0, hy - 6, W, 12);
  g.strokeStyle = '#030605'; g.lineCap = 'round';
  branch(g, R, 260, H + 10, -Math.PI / 2 - 0.08, 260, 30, 8);
  branch(g, R, 1880, H + 10, -Math.PI / 2 + 0.1, 220, 24, 7);
  // mist band and a single street lamp
  g.fillStyle = linG(g, 0, hy - 140, 0, hy + 80, [[0, 'rgba(127,163,139,0)'], [0.6, 'rgba(127,163,139,0.28)'], [1, 'rgba(127,163,139,0)']]);
  g.fillRect(0, hy - 140, W, 220);
  // light from the wrong window: a cold cone through the mist, a glow and a moored boat
  g.save(); g.globalCompositeOperation = 'lighter';
  g.fillStyle = linG(g, 0, hy - 130, 0, hy + 20, [[0, 'rgba(233,226,208,0.22)'], [1, 'rgba(233,226,208,0)']]);
  g.beginPath(); g.moveTo(964, hy - 130); g.lineTo(1006, hy - 130); g.lineTo(1120, hy + 20); g.lineTo(840, hy + 20); g.closePath(); g.fill();
  spot(g, 985, hy - 129, 150, '#e9e2d0', 0.3, 0.8);
  g.restore();
  g.fillStyle = '#040807';
  g.beginPath(); g.moveTo(1380, hy + 34); g.quadraticCurveTo(1470, hy + 54, 1620, hy + 30); g.lineTo(1590, hy + 18); g.lineTo(1400, hy + 18); g.closePath(); g.fill();
  g.fillRect(1500, hy - 34, 3, 52);
  g.fillStyle = 'rgba(233,226,208,0.12)'; g.fillRect(1380, hy + 58, 240, 3);
  motes(g, R, 200, [0, 0, W, H], '#e9e2d0', [0.6, 1.4], [0.03, 0.12]);
  finish(c, { seed: 317, bloom: 0.3, highlights: '#cfe0c8', shadows: '#0d2a22', gradeAlpha: 0.32, lift: '#060c0a', vignette: 0.75, vx: 1150, vy: 430, grain: 0.13 });
}

// ---------------------------------------------------------------------------------- POLDERSTORM
function polderstorm(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('polderstorm');
  const hy = 600;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#0b0f0c'], [0.45, '#2a3324'], [0.8, '#6d7a3a'], [1, '#c9d23a']]);
  g.fillRect(0, 0, W, H);
  for (let k = 0; k < 3; k++) {
    const cl = cloudTexture(40 + k, W, hy, { contrast: 2.4, stretch: 0.5 });
    const cg = ctx(cl); cg.globalCompositeOperation = 'source-in';
    cg.fillStyle = linG(cg, 0, 0, 0, hy, [[0, '#050806'], [0.7, k === 2 ? '#4a5a2a' : '#141a12'], [1, '#2a3320']]);
    cg.fillRect(0, 0, W, hy);
    g.globalAlpha = 0.8; g.drawImage(cl, 0, -k * 40); g.globalAlpha = 1;
  }
  // lightning
  const glow = glowLayer(0.25);
  let lx = 1560, ly = 0;
  const bolt: Pt[] = [[lx, ly]];
  while (ly < hy - 30) { lx += R.r(-40, 34); ly += R.r(20, 50); bolt.push([lx, ly]); }
  for (const gg of [g, glow.g]) { gg.strokeStyle = gg === g ? '#f6ffe0' : '#e6ff90'; gg.lineWidth = gg === g ? 3 : 14; poly(gg, bolt, false); gg.stroke(); }
  spot(g, 1560, 120, 600, '#c9d23a', 0.25);
  // the wall of water coming over the horizon on the right
  const wave: Pt[] = [[900, hy + 2]];
  for (let x = 900; x <= W + 10; x += 10) { const t = (x - 900) / (W - 900); wave.push([x, hy - Math.pow(t, 0.7) * 230 - Math.sin(x * 0.03) * 8]); }
  wave.push([W + 10, hy + 2]);
  fillPoly(g, wave, linG(g, 0, hy - 230, 0, hy, [[0, '#8aa0b4'], [0.15, '#40525e'], [1, '#1a2428']]));
  for (let i = 0; i < 260; i++) { const x = R.r(1000, W), t = (x - 900) / (W - 900); const y = hy - Math.pow(t, 0.7) * 230 + R.r(-10, 6); g.fillStyle = `rgba(230,240,245,${R.r(0.2, 0.7)})`; g.beginPath(); g.arc(x, y, R.r(1, 5), 0, Math.PI * 2); g.fill(); }
  spot(g, 1700, hy - 240, 300, '#dfeaf0', 0.2, 0.4);
  // polder: flat fields with a ditch catching the green light
  g.fillStyle = linG(g, 0, hy, 0, H, [[0, '#1c2416'], [1, '#080b07']]);
  g.fillRect(0, hy, W, H - hy);
  g.strokeStyle = 'rgba(201,210,58,0.45)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(980, hy + 2); g.lineTo(-200, H); g.stroke();
  g.strokeStyle = 'rgba(201,210,58,0.22)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(980, hy + 2); g.lineTo(700, H); g.stroke();
  // windmill at the left third
  const mx = 640, my = hy + 8;
  fillPoly(g, [[mx - 70, my], [mx - 46, my - 260], [mx + 46, my - 260], [mx + 70, my]], '#050705');
  fillPoly(g, [[mx - 52, my - 258], [mx, my - 320], [mx + 52, my - 258]], '#050705');
  g.fillRect(mx - 90, my - 120, 180, 10);
  const hubx = mx + 6, huby = my - 280;
  for (let k = 0; k < 4; k++) {
    const a = 0.35 + (k * Math.PI) / 2;
    g.save(); g.translate(hubx, huby); g.rotate(a);
    g.fillStyle = '#050705'; g.fillRect(-5, 0, 10, 290);
    g.strokeStyle = 'rgba(5,7,5,0.9)'; g.lineWidth = 2;
    for (let s = 40; s < 290; s += 18) { g.beginPath(); g.moveTo(0, s); g.lineTo(48, s); g.stroke(); }
    g.strokeRect(0, 40, 48, 250);
    g.restore();
  }
  g.fillStyle = 'rgba(255,210,120,0.9)'; g.fillRect(mx - 8, my - 60, 12, 16);
  spot(glow.g, mx - 2, my - 52, 30, '#ffc060', 1);
  // rain sheets
  rain(g, makeRng('ps-rain'), { n: 2600, angle: 0.35, len: [30, 90], alpha: [0.04, 0.18], color: '#cfe0c0' });
  addGlow(g, glow, [[8, 1], [50, 0.9], [160, 0.6]]);
  finish(c, { seed: 1953, bloom: 0.3, highlights: '#d8e070', shadows: '#1a2a22', gradeAlpha: 0.3, lift: '#060806', vignette: 0.7, grain: 0.12 });
}

// ---------------------------------------------------------------------------------- HET ZILVEREN UUR
function zilverenUur(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('zilveren-uur');
  const fl = 600;
  g.fillStyle = linG(g, 0, 0, 0, fl, [[0, '#0c0b10'], [1, '#24222c']]);
  g.fillRect(0, 0, W, H);
  // tall arched windows on the back wall
  const glow = glowLayer(0.25);
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 400, w = 170, top = 110, bot = 560;
    g.fillStyle = linG(g, 0, top, 0, bot, [[0, '#cfd0e2'], [1, '#7c7a92']]);
    g.beginPath(); g.moveTo(x, bot); g.lineTo(x, top + w / 2); g.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, bot); g.fill();
    g.fillStyle = '#16151c';
    for (let k = 1; k < 4; k++) g.fillRect(x, top + k * 110, w, 6);
    g.fillRect(x + w / 2 - 3, top, 6, bot - top);
    spot(glow.g, x + w / 2, 330, 160, '#c9c6d6', 0.6, 2);
    // the beam falling across the floor toward us and to the right
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = linG(g, x, top, x + 520, H, [[0, 'rgba(201,198,214,0.2)'], [1, 'rgba(201,198,214,0)']]);
    poly(g, [[x, top + 60], [x + w, top + 60], [x + w + 560, H], [x + 300, H]]); g.fill();
    g.restore();
  }
  // floor: polished parquet catching the windows
  g.fillStyle = linG(g, 0, fl, 0, H, [[0, '#2a2630'], [1, '#100e14']]);
  g.fillRect(0, fl, W, H - fl);
  reflect(c, fl, 0.35, 6, 3);
  for (let i = 0; i < 30; i++) { const x = (i - 8) * 120; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 + (x - W / 2) * 0.3, fl); g.lineTo(x, H); g.stroke(); }
  // chandelier
  const chx = 760, chy = 170;
  g.strokeStyle = '#0a090d'; g.lineWidth = 4; g.beginPath(); g.moveTo(chx, 0); g.lineTo(chx, chy - 40); g.stroke();
  for (let tier = 0; tier < 3; tier++) {
    const r = 70 + tier * 60, y = chy + tier * 38;
    for (let k = 0; k < 14 + tier * 6; k++) {
      const a = (k / (14 + tier * 6)) * Math.PI * 2;
      const px = chx + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.22;
      g.strokeStyle = 'rgba(200,200,220,0.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + 22 + R.r(0, 14)); g.stroke();
      g.fillStyle = '#f4f2ff'; g.beginPath(); g.arc(px, py + 26, 2.2, 0, Math.PI * 2); g.fill();
      spot(glow.g, px, py + 26, 10, '#e9e6ff', 0.8);
    }
  }
  spot(g, chx, chy + 40, 260, '#e9a3b6', 0.18);
  // the two dancers in the light, right third
  const dx = 1380, dy = 640;
  const dance = (gg: G, col: string, sy: number) => {
    gg.save(); gg.translate(dx, dy); gg.scale(1, sy);
    gg.fillStyle = col;
    gg.beginPath(); gg.ellipse(-26, -268, 15, 18, 0, 0, Math.PI * 2); gg.fill();
    gg.beginPath(); gg.ellipse(30, -240, 14, 17, 0.2, 0, Math.PI * 2); gg.fill();
    smoothPath(gg, [[-50, -250], [-4, -248], [10, -200], [-6, -120], [-20, 0], [-44, 0], [-50, -120], [-60, -200]]); gg.fill();
    smoothPath(gg, [[16, -226], [48, -222], [54, -160], [70, -60], [130, 0], [-30, 0], [10, -70], [20, -160]]); gg.fill();
    gg.lineWidth = 9; gg.strokeStyle = col; gg.lineCap = 'round';
    gg.beginPath(); gg.moveTo(-40, -230); gg.quadraticCurveTo(-90, -270, -70, -320); gg.stroke();
    gg.beginPath(); gg.moveTo(44, -214); gg.quadraticCurveTo(80, -260, -66, -318); gg.stroke();
    gg.restore();
  };
  g.save(); g.globalCompositeOperation = 'lighter';
  spot(g, dx, dy - 150, 420, '#c9c6d6', 0.25, 0.9);
  g.restore();
  dance(g, '#07060a', 1);
  g.save(); g.globalAlpha = 0.18; dance(g, '#07060a', -0.6); g.restore();
  g.strokeStyle = 'rgba(233,163,182,0.7)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(dx + 50, dy - 225); g.quadraticCurveTo(dx + 60, dy - 150, dx + 72, dy - 62); g.stroke();
  addGlow(g, glow, [[8, 1], [40, 0.8], [120, 0.5]]);
  motes(g, R, 500, [0, 0, W, H], '#e9e6ff', [0.6, 1.8], [0.05, 0.35]);
  finish(c, { seed: 50, bloom: 0.35, highlights: '#e9c6d6', shadows: '#2a2840', gradeAlpha: 0.3, lift: '#0b0a10', vignette: 0.65, vx: 1200, vy: 420, grain: 0.12 });
}

// ---------------------------------------------------------------------------------- DE GROTE SPRONG
function groteSprong(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('grote-sprong');
  const hy = 560;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#4d7fb8'], [0.5, '#a9c8e4'], [0.88, '#f3e8dc'], [1, '#ffd9b0']]);
  g.fillRect(0, 0, W, H);
  const sunx = 360, suny = hy - 24;
  spot(g, sunx, suny, 700, '#ffd0a0', 0.5, 0.45);
  spot(g, sunx, suny, 60, '#fffaf0', 1);
  streak(g, sunx, suny, 1200, '#ffe6c8', 0.5, 2);
  // tree line on the far shore, bare willows
  g.strokeStyle = 'rgba(60,70,90,0.85)'; g.fillStyle = 'rgba(60,70,90,0.85)';
  g.fillRect(0, hy - 10, W, 12);
  for (let x = 40; x < W; x += R.r(60, 140)) { g.lineCap = 'round'; branch(g, R, x, hy - 4, -Math.PI / 2, R.r(22, 40), 5, 6); }
  // ice: pale, polished, with skate scratches and long shadows
  g.fillStyle = linG(g, 0, hy, 0, H, [[0, '#f4ddc8'], [0.12, '#c9d8e6'], [1, '#7f9ab8']]);
  g.fillRect(0, hy, W, H - hy);
  reflect(c, hy, 0.25, 6, 2);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 160; i++) { const y = R.r(hy + 10, H), x = R.r(-100, W); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R.r(100, 400), y + R.r(-20, 20), x + R.r(300, 800), y + R.r(-30, 30)); g.stroke(); }
  // sun path on the ice
  g.save(); g.globalCompositeOperation = 'lighter';
  g.fillStyle = linG(g, sunx - 120, 0, sunx + 120, 0, [[0, 'rgba(255,220,170,0)'], [0.5, 'rgba(255,220,170,0.4)'], [1, 'rgba(255,220,170,0)']]);
  poly(g, [[sunx - 10, hy], [sunx + 10, hy], [sunx + 260, H], [sunx - 260, H]]); g.fill();
  g.restore();
  // the skater mid-air, right third, red suit, arms out
  const sx = 1380, sy = 300;
  g.save(); g.translate(sx, sy); g.rotate(-0.25);
  g.fillStyle = '#e5322d';
  smoothPath(g, [[-24, -70], [26, -72], [36, 0], [70, 60], [120, 92], [112, 108], [50, 80], [10, 30], [-30, 70], [-90, 120], [-100, 106], [-50, 50], [-34, -10]]); g.fill();
  g.strokeStyle = '#e5322d'; g.lineWidth = 16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-18, -56); g.lineTo(-120, -84); g.stroke();
  g.beginPath(); g.moveTo(20, -56); g.lineTo(130, -110); g.stroke();
  g.fillStyle = '#1c4f8f'; g.beginPath(); g.ellipse(0, -96, 20, 22, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d0d8e0'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(100, 112); g.lineTo(150, 92); g.moveTo(-118, 118); g.lineTo(-74, 130); g.stroke();
  g.strokeStyle = 'rgba(255,240,220,0.9)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-24, -70); g.lineTo(-34, -10); g.lineTo(-50, 50); g.stroke();
  g.restore();
  // her shadow on the ice, long toward us
  g.fillStyle = 'rgba(28,79,143,0.35)';
  g.beginPath(); g.ellipse(1520, 760, 260, 26, 0.12, 0, Math.PI * 2); g.fill();
  // snow spray at the take-off point
  motes(g, R, 260, [1120, 560, 1360, 700], '#ffffff', [1, 4], [0.3, 0.9]);
  motes(g, R, 300, [0, 0, W, H], '#ffffff', [0.6, 2], [0.1, 0.5]);
  finish(c, { seed: 12, bloom: 0.3, highlights: '#ffe0c0', shadows: '#2a5a9a', gradeAlpha: 0.22, vignette: 0.35, grain: 0.07 });
}

// ---------------------------------------------------------------------------------- BUREAU NACHTWACHT
function nachtwacht(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('nachtwacht');
  g.fillStyle = '#0a0806'; g.fillRect(0, 0, W, H);
  const fl = 650;
  // the huge dark painting, gilded frame
  const px = 420, py = 70, pw = 1500, ph = 520;
  g.fillStyle = linG(g, px, py, px + pw, py + ph, [[0, '#4a3410'], [0.5, '#8a6a2a'], [1, '#3a2a0e']]);
  g.fillRect(px - 26, py - 26, pw + 52, ph + 52);
  g.fillStyle = '#120d07'; g.fillRect(px, py, pw, ph);
  const pc = cloudTexture(63, pw, ph, { contrast: 1.8 });
  const pg = ctx(pc); pg.globalCompositeOperation = 'source-in'; pg.fillStyle = 'rgba(90,60,25,0.55)'; pg.fillRect(0, 0, pw, ph);
  g.drawImage(pc, px, py);
  // dim figures in the painting: heads and lances
  for (let i = 0; i < 16; i++) {
    const x = px + 120 + i * 85 + R.r(-20, 20), y = py + 220 + R.r(-40, 50);
    g.fillStyle = rgba('#3a2810', 0.8); g.beginPath(); g.ellipse(x, y, 20, 24, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(x - 34, y + 24, 68, 200);
    g.strokeStyle = 'rgba(60,45,20,0.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 20, y + 200); g.lineTo(x + 60, py + 20); g.stroke();
  }
  // floor and the guard
  g.fillStyle = linG(g, 0, fl, 0, H, [[0, '#1a140c'], [1, '#070504']]); g.fillRect(0, fl, W, H - fl);
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, fl - 4, W, 8);
  const gx = 470, gy = 812;
  // the flashlight beam onto the painting, a bright oval
  const tx = 1250, ty = 300;
  g.save(); g.globalCompositeOperation = 'lighter';
  g.fillStyle = linG(g, gx + 40, gy - 190, tx, ty, [[0, 'rgba(255,230,170,0.45)'], [1, 'rgba(255,220,150,0.12)']]);
  poly(g, [[gx + 46, gy - 196], [tx - 30, ty - 150], [tx + 120, ty + 150]]); g.fill();
  g.restore();
  g.save(); g.beginPath(); g.ellipse(tx + 40, ty, 210, 170, 0.3, 0, Math.PI * 2); g.clip();
  g.fillStyle = radG(g, tx + 40, ty, 220, [[0, 'rgba(255,225,160,0.85)'], [0.7, 'rgba(216,161,58,0.5)'], [1, 'rgba(216,161,58,0.1)']]);
  g.globalCompositeOperation = 'overlay'; g.fillRect(tx - 200, ty - 200, 480, 400);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.fillRect(tx - 200, ty - 200, 480, 400);
  g.restore();
  // a small hole in the canvas where something was moved: the clue
  g.fillStyle = '#f1e8d6'; g.fillRect(tx + 58, ty + 18, 4, 4);
  motes(g, R, 260, [gx, 200, tx + 100, gy - 150], '#ffe6b0', [0.6, 1.8], [0.1, 0.6]);
  // guard silhouette with cap, holding the torch
  person(g, gx, gy, 300, '#050403', 0, 0.1);
  g.fillStyle = '#050403'; g.fillRect(gx - 26, gy - 298, 52, 12);
  g.strokeStyle = '#050403'; g.lineWidth = 22; g.lineCap = 'round';
  g.beginPath(); g.moveTo(gx + 20, gy - 240); g.lineTo(gx + 50, gy - 196); g.stroke();
  g.strokeStyle = 'rgba(216,161,58,0.8)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(gx + 32, gy - 300); g.lineTo(gx + 38, gy - 120); g.stroke();
  const glow = glowLayer(0.25);
  spot(glow.g, gx + 48, gy - 196, 40, '#fff0c0', 1);
  spot(g, gx + 48, gy - 196, 12, '#ffffff', 1);
  // velvet rope
  g.strokeStyle = '#5a0f14'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(0, 690); g.quadraticCurveTo(700, 760, 1400, 690); g.quadraticCurveTo(1800, 650, W, 700); g.stroke();
  addGlow(g, glow, [[8, 1], [50, 0.8]]);
  finish(c, { seed: 1642, bloom: 0.35, highlights: '#d8a13a', shadows: '#1a140c', gradeAlpha: 0.32, lift: '#080604', vignette: 0.7, vx: 1100, vy: 380, grain: 0.12 });
}

// ---------------------------------------------------------------------------------- KORAAL
function koraal(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('koraal');
  g.fillStyle = linG(g, 0, 0, 0, H, [[0, '#2fb4c4'], [0.3, '#0d6a86'], [0.7, '#04324c'], [1, '#021a2a']]);
  g.fillRect(0, 0, W, H);
  rays(g, R, 760, -300, { n: 26, dir: Math.PI / 2 - 0.1, spread: 0.9, len: 1300, color: '#bff6ff', alpha: 0.22, width: [0.01, 0.04] });
  spot(g, 760, 0, 600, '#d8fbff', 0.4, 0.4);
  // caustic sparkle near the surface
  motes(g, R, 300, [0, 0, W, 140], '#e8ffff', [1, 3], [0.1, 0.5]);
  // reef: far silhouettes, then lit coral in front
  const n1 = fbm1(5, 4);
  const far: Pt[] = [[0, H]];
  for (let x = 0; x <= W; x += 10) far.push([x, 560 - n1(x * 0.004) * 160]);
  far.push([W, H]);
  fillPoly(g, far, 'rgba(10,70,90,0.8)');
  const coral = (x: number, y: number, s: number, col: string) => {
    g.strokeStyle = col; g.lineCap = 'round';
    branch(g, R, x, y, -Math.PI / 2 + R.r(-0.2, 0.2), 60 * s, 16 * s, 6);
  };
  for (let i = 0; i < 22; i++) coral(R.r(0, W), R.r(680, 860), R.r(0.6, 1.5), R.pick(['#ff8a5b', '#ff6f8a', '#f6b04a', '#c0587a']));
  for (let i = 0; i < 12; i++) {
    const x = R.r(0, W), y = R.r(720, 880), r = R.r(40, 110);
    g.fillStyle = linG(g, 0, y - r, 0, y + r, [[0, '#ffb07a'], [1, '#7a2a3a']]);
    g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, Math.PI, 0); g.fill();
    g.strokeStyle = 'rgba(120,40,50,0.6)'; g.lineWidth = 2;
    for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, r * 1.3 * k / 5, r * k / 5, 0, Math.PI, 0); g.stroke(); }
  }
  // sea fans
  for (const [x, y, s] of [[180, 820, 1.3], [1900, 800, 1.1]] as Array<[number, number, number]>) { g.strokeStyle = '#ff6f8a'; g.globalAlpha = 0.8; branch(g, R, x, y, -Math.PI / 2, 90 * s, 8, 8); g.globalAlpha = 1; }
  // the spiral school of fish, focal at the right third
  const fx = 1360, fy = 330;
  g.save();
  for (let i = 0; i < 1300; i++) {
    const t = R() * Math.PI * 2, k = Math.pow(R(), 0.6);
    const r = 60 + k * 300;
    const x = fx + Math.cos(t) * r * 1.25 + R.n() * 12, y = fy + Math.sin(t) * r * 0.55 + R.n() * 10 + Math.cos(t) * 40;
    const a = t + Math.PI / 2;
    const s = R.r(5, 11) * (0.7 + 0.5 * Math.sin(t));
    g.fillStyle = Math.sin(t) > 0 ? `rgba(220,250,255,${R.r(0.6, 0.95)})` : `rgba(94,230,208,${R.r(0.4, 0.8)})`;
    g.beginPath(); g.ellipse(x, y, s, s * 0.32, a, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  spot(g, fx, fy, 300, '#5ee6d0', 0.15);
  motes(g, R, 500, [0, 0, W, H], '#d0fff8', [0.6, 2], [0.06, 0.35]);
  const glow = glowLayer(0.25);
  spot(glow.g, 760, 0, 300, '#ffffff', 0.8);
  addGlow(g, glow, [[60, 0.6]]);
  finish(c, { seed: 7, bloom: 0.3, highlights: '#c8fff4', shadows: '#022a44', gradeAlpha: 0.25, vignette: 0.55, grain: 0.07 });
}

// ---------------------------------------------------------------------------------- SPOOKSTAD
function spookstad(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('spookstad');
  const cam: Cam = { vx: 1180, vy: 420, f: 1500, eye: 1.6, cx: 0, mirror: false };
  g.fillStyle = linG(g, 0, 0, 0, 420, [[0, '#c9c3b8'], [0.7, '#f2efe8'], [1, '#fff4e0']]);
  g.fillRect(0, 0, W, H);
  // the church tower at the end of the street
  const t0 = proj(cam, 1.5, 0, 260), tw = 1500 * 14 / 260;
  g.fillStyle = 'rgba(90,85,80,0.75)';
  g.fillRect(t0[0] - tw / 2, t0[1] - 1500 * 90 / 260, tw, 1500 * 90 / 260);
  g.fillRect(t0[0] - tw * 0.35, t0[1] - 1500 * 100 / 260, tw * 0.7, 30);
  fillPoly(g, [[t0[0] - tw * 0.3, t0[1] - 1500 * 100 / 260], [t0[0], t0[1] - 1500 * 100 / 260 - 50], [t0[0] + tw * 0.3, t0[1] - 1500 * 100 / 260]], 'rgba(90,85,80,0.75)');
  // street paving
  fillPoly(g, [proj(cam, -6, 0, 1), proj(cam, 6, 0, 1), proj(cam, 6, 0, 400), proj(cam, -6, 0, 400)], linG(g, 0, 420, 0, H, [[0, '#d8d0c4'], [1, '#8a8076']]));
  const houses: House[] = [];
  const gables: Gable[] = ['step', 'cornice', 'neck', 'spout', 'cornice', 'block'];
  for (const side of [-1, 1] as const) {
    let z = 2;
    while (z < 240) {
      const wd = R.r(6, 10), floors = R.i(3, 4);
      houses.push({ side, z0: z, wd, base: 0, he: 0.5 + floors * 3.1, hg: R.r(2.5, 5), gable: R.pick(gables), color: side < 0 ? R.pick(['#5a3a30', '#6a4436', '#4e3a32']) : R.pick(['#c46a4a', '#b8604a', '#d07a56']), lit: Array(floors * 3).fill(0), floors, cols: 3 });
      z += wd + 0.05;
    }
  }
  houses.sort((a, b) => b.z0 - a.z0);
  const fogAt = (Z: number): [string, number] => ['#f2e6d6', Math.min(0.85, 1 - Math.exp(-Z / 110))];
  for (const hs of houses) drawHouse(g, cam, hs, 6, fogAt, ['#000'], null, R);
  // low sun from the far end: long shadows of two tiny figures toward us
  const f1 = proj(cam, -0.6, 0, 34), f2 = proj(cam, 0.4, 0, 34.5);
  for (const [fx, fy] of [f1, f2]) {
    g.fillStyle = 'rgba(38,38,38,0.35)';
    poly(g, [[fx - 3, fy], [fx + 3, fy], [fx + (fx - cam.vx) * 0.6 + 10, H], [fx + (fx - cam.vx) * 0.6 - 10, H]]); g.fill();
  }
  person(g, f1[0], f1[1], 1500 * 1.7 / 34, '#262626', 0, 0.1);
  person(g, f2[0], f2[1], 1500 * 1.6 / 34.5, '#e2462b', 0, 0.08);
  spot(g, cam.vx, cam.vy - 20, 500, '#fff2d8', 0.4, 0.6);
  motes(g, R, 120, [0, 0, W, H], '#ffffff', [0.6, 1.4], [0.05, 0.25]);
  finish(c, { seed: 50, bloom: 0.25, highlights: '#fff0d8', shadows: '#5a4a44', gradeAlpha: 0.22, vignette: 0.45, vx: 1180, vy: 420, grain: 0.08 });
}

// ---------------------------------------------------------------------------------- VUURVOGEL
function vuurvogel(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('vuurvogel');
  g.fillStyle = linG(g, 0, 0, 0, H, [[0, '#07041a'], [0.6, '#140a2a'], [1, '#1c1040']]);
  g.fillRect(0, 0, W, H);
  stars(g, R, 600, 0, 0, W, H * 0.7, '#e8f0ff', 0.8);
  // aurora curtains
  g.save(); g.globalCompositeOperation = 'lighter';
  const n = fbm1(91, 4);
  for (let x = 0; x < W; x += 3) {
    const y0 = 120 + n(x * 0.003) * 220, len = 160 + n(x * 0.006 + 9) * 260;
    const a = 0.05 + n(x * 0.02) * 0.12;
    g.fillStyle = linG(g, 0, y0, 0, y0 + len, [[0, 'rgba(180,90,255,0)'], [0.3, `rgba(123,224,255,${a})`], [1, `rgba(60,255,180,${a * 0.6})`]]);
    g.fillRect(x, y0, 3, len);
  }
  g.restore();
  // snowy mountains
  const m1 = fbm1(12, 5);
  const mt: Pt[] = [[0, H]];
  for (let x = 0; x <= W; x += 8) mt.push([x, 640 - Math.pow(m1(x * 0.003), 1.5) * 260]);
  mt.push([W, H]);
  fillPoly(g, mt, linG(g, 0, 380, 0, H, [[0, '#3a3a6a'], [1, '#0c0a1e']]));
  // the phoenix: flame feathers fanning from the body
  const bx = 1300, by = 380;
  const glow = glowLayer(0.25);
  g.save(); g.globalCompositeOperation = 'lighter';
  const feather = (gg: G, x0: number, y0: number, a: number, L: number, w: number, al: number) => {
    const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L;
    const gr = gg.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(255,240,180,${al})`); gr.addColorStop(0.4, `rgba(255,94,58,${al * 0.8})`); gr.addColorStop(1, 'rgba(160,30,60,0)');
    gg.fillStyle = gr;
    const nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
    gg.beginPath(); gg.moveTo(x0 + nx * 0.3, y0 + ny * 0.3);
    gg.quadraticCurveTo(x0 + Math.cos(a) * L * 0.5 + nx, y0 + Math.sin(a) * L * 0.5 + ny, x1, y1);
    gg.quadraticCurveTo(x0 + Math.cos(a) * L * 0.5 - nx, y0 + Math.sin(a) * L * 0.5 - ny, x0 - nx * 0.3, y0 - ny * 0.3);
    gg.fill();
  };
  for (const side of [-1, 1]) for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + side * (0.35 + i * 0.05) + R.n() * 0.03;
    const L = 260 + Math.sin((i / 26) * Math.PI) * 300 + R.r(-30, 30);
    feather(g, bx + side * 20, by, a, L, 22, 0.5);
    feather(glow.g, bx + side * 20, by, a, L, 26, 0.6);
  }
  for (let i = 0; i < 14; i++) { const a = Math.PI / 2 + R.n() * 0.25; feather(g, bx, by + 30, a, R.r(250, 470), 18, 0.45); feather(glow.g, bx, by + 30, a, 400, 20, 0.5); }
  g.restore();
  g.fillStyle = '#fff6d8';
  smoothPath(g, [[bx - 18, by + 40], [bx - 24, by - 20], [bx - 6, by - 70], [bx + 18, by - 96], [bx + 40, by - 90], [bx + 20, by - 70], [bx + 22, by - 20], [bx + 16, by + 40]]); g.fill();
  spot(glow.g, bx, by - 40, 120, '#ffd080', 1);
  motes(g, R, 400, [900, 100, 1700, 800], '#ffb070', [0.8, 2.4], [0.2, 0.9]);
  addGlow(g, glow, [[10, 1], [50, 0.9], [160, 0.6]]);
  finish(c, { seed: 33, bloom: 0.35, highlights: '#ff9a6a', shadows: '#2a1a5a', gradeAlpha: 0.2, vignette: 0.55, grain: 0.05 });
}

// ---------------------------------------------------------------------------------- KOUD BLOED
function koudBloed(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('koud-bloed');
  const hy = 380;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#8a98a4'], [0.7, '#cfd8df'], [1, '#e8eef2']]);
  g.fillRect(0, 0, W, H);
  const cl = cloudTexture(71, W, hy, { contrast: 1.5, stretch: 0.4 });
  const cg = ctx(cl); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = 'rgba(90,105,120,0.35)'; cg.fillRect(0, 0, W, hy);
  g.drawImage(cl, 0, 0);
  // lighthouse far left
  const lx = 430;
  fillPoly(g, [[lx - 9, hy], [lx - 6, hy - 92], [lx + 6, hy - 92], [lx + 9, hy]], '#3a4650');
  g.fillStyle = '#b3121b'; g.fillRect(lx - 7.5, hy - 70, 15, 14);
  g.fillStyle = '#fff8e0'; g.fillRect(lx - 5, hy - 104, 10, 12);
  spot(g, lx, hy - 98, 60, '#fff6d0', 0.6);
  fillPoly(g, [[0, hy + 2], [200, hy - 8], [700, hy - 4], [900, hy + 2]], '#56626c');
  // frozen mudflats: plates of ice, dark mud channels
  g.fillStyle = linG(g, 0, hy, 0, H, [[0, '#c4ced6'], [0.4, '#8f9da8'], [1, '#4a5864']]);
  g.fillRect(0, hy, W, H - hy);
  for (let i = 0; i < 220; i++) {
    const t = Math.pow(R(), 1.3), y = hy + 4 + t * (H - hy), x = R.r(-100, W + 100), w = 30 + t * 340 * R.r(0.4, 1), h = 3 + t * 40 * R.r(0.3, 1);
    g.fillStyle = rgba(R.chance(0.6) ? '#e6edf2' : '#2a3640', R.r(0.25, 0.6));
    g.beginPath(); g.ellipse(x, y, w, h, R.r(-0.05, 0.05), 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(13,34,48,0.55)'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { let x = R.r(0, W), y = hy + 10; g.beginPath(); g.moveTo(x, y); while (y < H) { x += R.r(-60, 60); y += R.r(20, 60); g.lineTo(x, y); } g.stroke(); }
  // footprints leading to the scarf
  for (let i = 0; i < 14; i++) { const t = i / 14; const x = 900 + t * 420, y = 470 + t * 200; g.fillStyle = 'rgba(13,34,48,0.5)'; g.beginPath(); g.ellipse(x + (i % 2) * 14, y, 6 + t * 8, 2 + t * 3, 0, 0, Math.PI * 2); g.fill(); }
  // red scarf frozen in the ice, right third
  const sx = 1380, sy = 690;
  g.fillStyle = 'rgba(200,220,232,0.55)'; g.beginPath(); g.ellipse(sx, sy, 340, 70, -0.04, 0, Math.PI * 2); g.fill();
  {
    const cen = (t: number): Pt => [sx - 250 + t * 500, sy + Math.sin(t * Math.PI * 2.2) * 28 - t * 10];
    const wid = (t: number) => 18 + 16 * Math.pow(Math.sin(t * Math.PI * 3.3), 2) + t * 10;
    const up: Pt[] = [], dn: Pt[] = [];
    for (let t = 0; t <= 1.0001; t += 0.04) { const [x, y] = cen(t); up.push([x, y - wid(t)]); dn.push([x + 6, y + wid(t)]); }
    poly(g, [...up, ...dn.reverse()]);
    g.fillStyle = linG(g, 0, sy - 50, 0, sy + 50, [[0, '#d8323a'], [0.5, '#b3121b'], [1, '#5a060c']]);
    g.fill();
    g.strokeStyle = 'rgba(60,0,6,0.55)'; g.lineWidth = 3;
    for (let t = 0.08; t < 1; t += 0.11) { const [x, y] = cen(t); g.beginPath(); g.moveTo(x - 8, y - wid(t)); g.quadraticCurveTo(x + 6, y, x - 4, y + wid(t)); g.stroke(); }
    g.strokeStyle = '#b3121b'; g.lineWidth = 3;
    const [ex, ey] = cen(1);
    for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(ex + 4, ey + k * 7); g.lineTo(ex + 30, ey + k * 8 + 4); g.stroke(); }
  }
  g.fillStyle = 'rgba(232,240,245,0.35)'; g.beginPath(); g.ellipse(sx, sy - 6, 330, 60, -0.04, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(sx - 280, sy - 36, 140, 3); g.fillRect(sx + 60, sy - 46, 90, 2);
  motes(g, R, 500, [0, 0, W, H], '#ffffff', [0.8, 2.2], [0.2, 0.7]);
  finish(c, { seed: 30, bloom: 0.15, highlights: '#eef4f8', shadows: '#2a4050', gradeAlpha: 0.25, vignette: 0.5, vx: 1200, vy: 520, grain: 0.1 });
}

// ---------------------------------------------------------------------------------- DE STUNTMAN
function stuntman(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('de-stuntman');
  g.fillStyle = linG(g, 0, 0, 0, H, [[0, '#0a0a0c'], [1, '#1d1d1d']]);
  g.fillRect(0, 0, W, H);
  const glow = glowLayer(0.25);
  // fireball bottom right
  const ex = 1560, ey = 720;
  for (let i = 0; i < 70; i++) {
    const a = R.r(Math.PI, Math.PI * 2), r = R.r(0, 360);
    const x = ex + Math.cos(a) * r * 1.3, y = ey + Math.sin(a) * r * 0.9;
    const s = R.r(80, 200) * (1 - r / 500);
    spot(g, x, y, s, R.pick(['#ff3b30', '#ff7a1a', '#ffcc00']), 0.4);
    spot(glow.g, x, y, s, '#ff8a20', 0.5);
  }
  spot(g, ex, ey - 40, 200, '#fff6c0', 0.9);
  // smoke rolling up
  const sm = cloudTexture(8, 1100, 700, { contrast: 2.2 });
  const smg = ctx(sm); smg.globalCompositeOperation = 'source-in'; smg.fillStyle = linG(smg, 0, 0, 0, 700, [[0, 'rgba(20,18,18,0.9)'], [1, 'rgba(120,50,20,0.6)']]); smg.fillRect(0, 0, 1100, 700);
  smg.globalCompositeOperation = 'destination-in';
  smg.fillStyle = radG(smg, 550, 430, 560, [[0, 'rgba(0,0,0,1)'], [0.55, 'rgba(0,0,0,0.85)'], [1, 'rgba(0,0,0,0)']]);
  smg.fillRect(0, 0, 1100, 700);
  g.drawImage(sm, ex - 550, ey - 900);
  // scaffolding on the left, lit yellow by the blast
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 8;
  for (let x = 40; x < 700; x += 150) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 60; y < H; y += 130) { g.beginPath(); g.moveTo(0, y); g.lineTo(720, y); g.stroke(); }
  g.lineWidth = 5;
  for (let x = 40; x < 600; x += 150) for (let y = 60; y < H - 100; y += 130) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 150, y + 130); g.stroke(); }
  g.strokeStyle = 'rgba(255,204,0,0.7)'; g.lineWidth = 2;
  for (let x = 40; x < 700; x += 150) { g.beginPath(); g.moveTo(x + 4, 0); g.lineTo(x + 4, H); g.stroke(); }
  // film lights on stands, with flares
  for (const [lx, ly] of [[880, 120], [1980, 90]] as Array<[number, number]>) {
    g.fillStyle = '#111'; g.fillRect(lx - 40, ly - 30, 80, 60);
    spot(g, lx, ly, 50, '#ffffff', 1);
    spot(glow.g, lx, ly, 90, '#fff0d0', 1);
    streak(g, lx, ly, 600, '#9fd0ff', 0.4, 2);
  }
  // the stuntman falling, arms and legs spread, silhouetted against the blast
  g.save(); g.translate(1260, 330); g.rotate(0.5);
  g.fillStyle = '#080808';
  g.beginPath(); g.ellipse(0, -70, 20, 22, 0, 0, Math.PI * 2); g.fill();
  smoothPath(g, [[-28, -46], [28, -46], [24, 40], [-24, 40]]); g.fill();
  g.strokeStyle = '#080808'; g.lineWidth = 18; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-22, -40); g.lineTo(-90, -100); g.moveTo(22, -40); g.lineTo(100, -80); g.moveTo(-14, 36); g.lineTo(-60, 130); g.moveTo(14, 36); g.lineTo(70, 120); g.stroke();
  g.strokeStyle = 'rgba(255,160,40,0.8)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(26, -40); g.lineTo(24, 40); g.stroke();
  g.restore();
  // sparks and debris
  for (let i = 0; i < 300; i++) {
    const a = R.r(-Math.PI, 0), r = R.r(100, 900);
    const x = ex + Math.cos(a) * r, y = ey + Math.sin(a) * r * 0.8;
    g.strokeStyle = `rgba(255,${R.i(150, 230)},80,${R.r(0.4, 1)})`; g.lineWidth = R.r(1, 2.5);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke();
  }
  addGlow(g, glow, [[10, 0.9], [60, 0.9], [200, 0.6]]);
  finish(c, { seed: 77, bloom: 0.4, highlights: '#ffcc00', shadows: '#1a2a3a', gradeAlpha: 0.28, vignette: 0.6, vx: 1300, vy: 500, grain: 0.1 });
}

// ---------------------------------------------------------------------------------- HET ARCHIEF
function archief(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('het-archief');
  const cam: Cam = { vx: 1150, vy: 400, f: 1400, eye: 1.6, cx: 0, mirror: false };
  g.fillStyle = '#0c0b09'; g.fillRect(0, 0, W, H);
  spot(g, cam.vx, cam.vy, 700, '#d9cdb0', 0.25, 0.7);
  fillPoly(g, [proj(cam, -1.8, 0, 1), proj(cam, 1.8, 0, 1), proj(cam, 1.8, 0, 400), proj(cam, -1.8, 0, 400)], linG(g, 0, 400, 0, H, [[0, '#3a3428'], [1, '#14120e']]));
  const glowF = { side: 1, z: 22, lvl: 2 };
  for (const side of [-1, 1]) {
    const X = side * 1.8;
    fillPoly(g, quadX(cam, X, 1, 400, 0, 6), '#16130f');
    for (let lvl = 0; lvl < 7; lvl++) {
      const h0 = 0.15 + lvl * 0.82, h1 = h0 + 0.62;
      let z = 1.5;
      while (z < 260) {
        const dz = Math.max(0.07, (3 * z * z) / (cam.f * 1.8));
        const fog = Math.min(0.9, 1 - Math.exp(-z / 45));
        const q = quadX(cam, X, z, z + dz * 0.9, h0, h1 - R.r(0, 0.12));
        g.fillStyle = mix(R.pick(['#b8a888', '#9a8a6a', '#d9cdb0', '#7a6a50', '#a89470']), '#3a3428', 0.35 + fog * 0.6);
        poly(g, q); g.fill();
        z += dz;
      }
      const s0 = quadX(cam, X, 1.5, 260, h0 - 0.05, h0);
      fillPoly(g, s0, '#0a0907');
    }
  }
  // hanging lamps along the aisle
  const glow = glowLayer(0.25);
  for (let z = 6; z < 200; z += 12) {
    const p = proj(cam, 0, 4.2, z);
    spot(g, p[0], p[1], 1400 * 2.5 / z, '#ffd9a0', 0.35);
    spot(glow.g, p[0], p[1], 1400 * 0.3 / z, '#ffe0b0', 1);
  }
  // the glowing file
  const fp = proj(cam, glowF.side * 1.8, 0.15 + glowF.lvl * 0.82 + 0.3, glowF.z);
  spot(g, fp[0], fp[1], 420, '#3b6cff', 0.45);
  g.fillStyle = '#cfe0ff'; g.fillRect(fp[0] - 8, fp[1] - 26, 16, 52);
  spot(glow.g, fp[0], fp[1], 80, '#4a7cff', 1);
  // the tiny figure looking at it
  const pp = proj(cam, 0.6, 0, 26);
  person(g, pp[0], pp[1], 1400 * 1.7 / 26, '#0a0908', 0, 0.04);
  g.fillStyle = 'rgba(80,120,255,0.8)'; g.fillRect(pp[0] + 4, pp[1] - 82, 2, 50);
  motes(g, R, 400, [0, 0, W, H], '#ffe6c0', [0.6, 1.6], [0.05, 0.3]);
  addGlow(g, glow, [[8, 1], [50, 0.9], [150, 0.5]]);
  finish(c, { seed: 21, bloom: 0.3, highlights: '#e0d0b0', shadows: '#1a2440', gradeAlpha: 0.3, lift: '#0a0908', vignette: 0.65, vx: 1150, vy: 400, grain: 0.11 });
}

// ---------------------------------------------------------------------------------- ZOMER IN ZANDVOORT
function zandvoort(c: HTMLCanvasElement): void {
  const g = ctx(c); const R = makeRng('zandvoort');
  const hy = 470;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#3a5a8a'], [0.45, '#e9a0a0'], [0.8, '#ffb880'], [1, '#ffe7c2']]);
  g.fillRect(0, 0, W, H);
  const sunx = 1500, suny = hy - 30;
  spot(g, sunx, suny, 600, '#ff8a5a', 0.45, 0.5);
  spot(g, sunx, suny, 64, '#fff4d8', 1);
  for (let i = 0; i < 6; i++) { const y = 120 + i * 50; g.fillStyle = `rgba(255,190,170,${0.18 - i * 0.02})`; g.beginPath(); g.ellipse(R.r(300, 1800), y, R.r(200, 500), 8, 0, 0, Math.PI * 2); g.fill(); }
  // sea and the sun path
  g.fillStyle = linG(g, 0, hy, 0, 600, [[0, '#2bb3c0'], [1, '#1a6f88']]);
  g.fillRect(0, hy, W, 130);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 300; i++) { const t = R(); const y = hy + 2 + t * 130; g.fillStyle = `rgba(255,220,170,${R.r(0.2, 0.7)})`; g.fillRect(sunx + R.n() * (20 + t * 90), y, R.r(4, 30), 1.5); }
  g.restore();
  // wet sand reflecting the sky, then dry sand
  g.fillStyle = linG(g, 0, 600, 0, H, [[0, '#e8b090'], [0.3, '#d89a78'], [1, '#a8704e']]);
  g.fillRect(0, 600, W, H - 600);
  reflect(c, 600, 0.4, 5, 2);
  // pavilion on stilts at the left third, string lights
  const px = 420, py = 470;
  g.fillStyle = '#2a1a14';
  for (let k = 0; k < 7; k++) g.fillRect(px + k * 70, py + 60, 8, 150);
  g.fillRect(px - 20, py + 50, 520, 16);
  g.fillStyle = '#3a2418'; g.fillRect(px, py - 70, 480, 120);
  fillPoly(g, [[px - 30, py - 70], [px + 240, py - 150], [px + 510, py - 70]], '#2a1a14');
  g.fillStyle = '#ffc070';
  for (let k = 0; k < 5; k++) g.fillRect(px + 24 + k * 92, py - 44, 64, 60);
  const glow = glowLayer(0.25);
  spot(glow.g, px + 240, py - 14, 260, '#ffb060', 0.8, 0.4);
  for (let k = 0; k <= 30; k++) { const x = px - 20 + k * 18, y = py - 74 + Math.sin(k / 30 * Math.PI) * 18; g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill(); spot(glow.g, x, y, 10, '#ffe0a0', 1); }
  // two figures at the waterline
  person(g, 1180, 640, 92, '#2a1a20', 0, 0.12);
  person(g, 1218, 642, 86, '#2a1a20', 0, 0.1);
  // striped windbreaks in the foreground
  const cols = ['#ff6b4a', '#ffffff', '#2bb3c0', '#ffffff'];
  for (const [x0, y0, w, h] of [[900, 690, 760, 140], [-60, 740, 520, 150]] as Array<[number, number, number, number]>) {
    for (let k = 0; k < 10; k++) {
      const x = x0 + (k * w) / 10;
      fillPoly(g, [[x, y0 + Math.sin(k) * 6], [x + w / 10, y0 + Math.sin(k + 1) * 6], [x + w / 10, y0 + h], [x, y0 + h]], linG(g, 0, y0, 0, y0 + h, [[0, cols[k % 4]], [1, mix(cols[k % 4], '#6a3a2a', 0.45)]]));
    }
    g.fillStyle = '#3a2418'; for (let k = 0; k <= 5; k++) g.fillRect(x0 + (k * w) / 5 - 4, y0 - 10, 8, h + 30);
  }
  // dune grass silhouettes
  g.strokeStyle = '#4a3a20'; g.lineWidth = 2;
  for (let i = 0; i < 200; i++) { const x = R.r(1700, W), y = R.r(700, H); g.beginPath(); g.moveTo(x, y + 40); g.quadraticCurveTo(x + R.r(-10, 10), y + 10, x + R.r(-30, 30), y - R.r(20, 80)); g.stroke(); }
  addGlow(g, glow, [[10, 1], [50, 0.8]]);
  finish(c, { seed: 2, bloom: 0.35, highlights: '#ffb080', shadows: '#2a5a7a', gradeAlpha: 0.22, vignette: 0.42, grain: 0.07 });
}

export const PAINTERS_B: Record<string, P> = {
  tulpenkoorts, 'stille-grachten': stilleGrachten, polderstorm, 'het-zilveren-uur': zilverenUur,
  'de-grote-sprong': groteSprong, 'bureau-nachtwacht': nachtwacht, koraal, spookstad, vuurvogel,
  'koud-bloed': koudBloed, 'de-stuntman': stuntman, 'het-archief': archief, 'zomer-in-zandvoort': zandvoort,
};
