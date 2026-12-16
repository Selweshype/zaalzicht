// Stills for Zwarte Zon, Orbit Negen, De Laatste Veerpont and Kleine Walvis Wim.
import type { Film } from '../../data/types';
import {
  G, H, W, Pt, Rng,
  addGlow, canvas, cloudTexture, ctx, fbm1, fillPoly, finish, glowLayer, linG, makeRng, mix, motes,
  poly, radG, rays, rgba, ripple, smearV, smoothPath, spot, stars, streak,
} from './kit';

type P = (c: HTMLCanvasElement, f: Film) => void;

// =============================================================================================
// ZWARTE ZON: a black sun with a white corona over a frozen salt flat; a convoy crosses.
function zwarteZon(c: HTMLCanvasElement): void {
  const g = ctx(c);
  const R = makeRng('zwarte-zon');
  const hy = 520;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#010309'], [0.4, '#060d22'], [0.72, '#16233f'], [0.88, '#3d4560'], [0.95, '#a8673c'], [1, '#ffb15c']]);
  g.fillRect(0, 0, W, hy + 2);
  stars(g, R, 650, 0, 0, W, hy * 0.75, '#dfe8ff', 0.75, [0.4, 1.3]);
  stars(g, R, 14, 0, 0, W, hy * 0.6, '#ffffff', 1, [1.4, 2.2]);
  // the eclipse
  const sx = 640, sy = 236, sr = 60;
  const glow = glowLayer(0.25);
  g.save();
  g.globalCompositeOperation = 'lighter';
  spot(g, sx, sy, sr * 7, '#6f86b8', 0.4);
  spot(g, sx, sy, sr * 2.8, '#dfe9ff', 0.55);
  for (let i = 0; i < 220; i++) {
    const axis = R.chance(0.7);
    const a = axis ? (R.chance(0.5) ? -0.38 : Math.PI - 0.38) + R.n() * 0.32 : R.r(0, Math.PI * 2);
    const len = sr * (axis ? 0.8 + Math.pow(R(), 1.8) * 5.2 : 0.4 + R() * 1.4);
    const wd = R.r(0.02, 0.09) * (axis ? 1 : 0.7);
    const r0 = sr * 0.96;
    const gr = g.createRadialGradient(sx, sy, r0, sx, sy, r0 + len);
    gr.addColorStop(0, `rgba(235,242,255,${R.r(0.16, 0.42)})`);
    gr.addColorStop(1, 'rgba(200,215,255,0)');
    g.fillStyle = gr;
    poly(g, [[sx + Math.cos(a - wd) * r0, sy + Math.sin(a - wd) * r0], [sx + Math.cos(a) * (r0 + len), sy + Math.sin(a) * (r0 + len)], [sx + Math.cos(a + wd) * r0, sy + Math.sin(a + wd) * r0]]);
    g.fill();
  }
  g.restore();
  g.fillStyle = '#000002';
  g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = 2.6;
  g.beginPath(); g.arc(sx, sy, sr + 0.5, 0, Math.PI * 2); g.stroke();
  glow.g.strokeStyle = '#ffffff'; glow.g.lineWidth = 8;
  glow.g.beginPath(); glow.g.arc(sx, sy, sr + 2, 0, Math.PI * 2); glow.g.stroke();
  // diamond bead and a red prominence
  const ba = -2.35, bx = sx + Math.cos(ba) * sr, by = sy + Math.sin(ba) * sr;
  spot(g, bx, by, 26, '#ffffff', 1);
  spot(glow.g, bx, by, 60, '#fff4e0', 1);
  g.fillStyle = 'rgba(255,90,70,0.9)';
  g.beginPath(); g.ellipse(sx + Math.cos(0.5) * (sr + 3), sy + Math.sin(0.5) * (sr + 3), 5, 2.5, 0.5, 0, Math.PI * 2); g.fill();
  // 360 degree eclipse sunset on the horizon
  g.fillStyle = linG(g, 0, hy - 110, 0, hy, [[0, 'rgba(255,154,60,0)'], [0.65, 'rgba(255,140,60,0.28)'], [1, 'rgba(255,196,120,0.9)']]);
  g.fillRect(0, hy - 110, W, 110);
  // mountains: far blue ridge, near dark ridge
  const n1 = fbm1(11, 5), n2 = fbm1(23, 5);
  const ridge = (n: (x: number) => number, base: number, amp: number, fq: number, fill: string | CanvasGradient) => {
    const pts: Pt[] = [[0, hy + 1]];
    for (let x = 0; x <= W; x += 8) pts.push([x, hy - base - Math.pow(n(x * fq), 2.2) * amp]);
    pts.push([W, hy + 1]);
    fillPoly(g, pts, fill);
  };
  ridge(n1, 6, 70, 0.004, linG(g, 0, hy - 70, 0, hy, [[0, '#30364d'], [1, '#6a5a5e']]));
  ridge(n2, 2, 30, 0.007, linG(g, 0, hy - 30, 0, hy, [[0, '#12141e'], [1, '#2a2530']]));
  // the city nobody wants to return to
  for (let i = 0; i < 70; i++) { const x = R.r(1640, 1790), y = hy - R.r(1, 14); g.fillStyle = rgba(R.chance(0.7) ? '#ffcf8a' : '#ffffff', R.r(0.4, 1)); g.fillRect(x, y, 1.6, 1.6); }
  spot(g, 1715, hy - 4, 90, '#ff9a3c', 0.28, 0.4);
  // salt flat
  g.fillStyle = linG(g, 0, hy, 0, H, [[0, '#8e7f7c'], [0.05, '#56607a'], [0.35, '#2e3a55'], [1, '#121a2c']]);
  g.fillRect(0, hy, W, H - hy);
  // wet sheen: the horizon glow and the corona mirrored in the thin ice
  g.save();
  g.globalAlpha = 0.5;
  g.translate(0, 2 * hy);
  g.scale(1, -1);
  g.drawImage(c, 0, hy - 200, W, 200, 0, hy - 200, W, 200);
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter';
  spot(g, sx, 2 * hy - sy + 40, 230, '#9fb4e0', 0.22, 0.35);
  g.restore();
  // hexagonal salt crust in perspective
  const f = 1300, eye = 1.7, cx = W / 2;
  const pr = (X: number, Z: number): Pt => [cx + (f * X) / Z, hy + (f * eye) / Z];
  const paths: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
  const S = 2.4;
  for (let zi = 0; zi < 60; zi++) {
    const Z = 3 + zi * S * 0.86;
    const bucket = Z < 12 ? 0 : Z < 30 ? 1 : 2;
    const half = Z * 0.82 + 4;
    for (let X = -half + ((zi % 2) * S) / 2; X < half; X += S) {
      const jx = R.r(-0.5, 0.5), jz = R.r(-0.4, 0.4);
      const pts: Pt[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        pts.push(pr(X + jx + Math.cos(a) * S * 0.5 * R.r(0.85, 1), Z + jz + Math.sin(a) * S * 0.5 * R.r(0.85, 1)));
      }
      const p = paths[bucket];
      pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
    }
  }
  g.save();
  g.lineJoin = 'round';
  ([[0, 2.2, 0.16], [1, 1.3, 0.12], [2, 0.8, 0.08]] as Array<[number, number, number]>).forEach(([b, lw, a]) => {
    g.strokeStyle = `rgba(214,226,244,${a})`;
    g.lineWidth = lw;
    g.stroke(paths[b]);
  });
  g.restore();
  // convoy: dark trucks with warm headlights, lit dust
  const curve = (t: number): Pt => [1960 - 820 * t - 120 * Math.sin(t * Math.PI), hy + 6 + 120 * Math.pow(t, 1.6)];
  // tracks
  g.strokeStyle = 'rgba(10,12,20,0.55)';
  for (const off of [-3, 3]) {
    g.lineWidth = 2;
    g.beginPath();
    for (let t = 0; t <= 1.25; t += 0.02) { const [x, y] = curve(t); const s = 0.2 + t; t ? g.lineTo(x, y + off * s) : g.moveTo(x, y + off * s); }
    g.stroke();
  }
  // dust ribbon
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const t = R.r(0, 1);
    const [x, y] = curve(t);
    const s = 0.25 + t;
    spot(g, x + 40 * s + R.r(0, 60) * s, y - 10 * s, R.r(20, 46) * s, '#ff9a4a', 0.12, 0.45);
  }
  g.restore();
  const ts = [0.12, 0.25, 0.37, 0.5, 0.63, 0.76, 0.9];
  for (const t of ts) {
    const [x, y] = curve(t);
    const s = 0.28 + t * 1.05;
    const L = 64 * s, Ht = 20 * s;
    // beam forward (to the left, down a little)
    g.save();
    g.globalCompositeOperation = 'lighter';
    const bl = 260 * s;
    g.fillStyle = linG(g, x, 0, x - bl, 0, [[0, 'rgba(255,190,110,0.5)'], [1, 'rgba(255,170,90,0)']]);
    poly(g, [[x, y - Ht * 0.35], [x - bl, y - Ht * 1.1], [x - bl, y + Ht * 0.7]]);
    g.fill();
    g.restore();
    // body: cab + box
    g.fillStyle = '#05060a';
    g.fillRect(x, y - Ht, L * 0.28, Ht);
    g.fillRect(x + L * 0.3, y - Ht * 1.3, L * 0.7, Ht * 1.3);
    g.fillStyle = 'rgba(255,170,90,0.35)';
    g.fillRect(x + L * 0.3, y - Ht * 1.3, L * 0.7, Math.max(1, 1.4 * s));
    // headlights, tail light
    spot(g, x + 1, y - Ht * 0.35, 9 * s, '#fff2d8', 1);
    spot(glow.g, x, y - Ht * 0.35, 34 * s, '#ffb260', 1);
    spot(g, x + L, y - Ht * 0.3, 4 * s, '#ff2a1a', 0.9);
    streak(g, x, y - Ht * 0.35, 90 * s, '#ffd2a0', 0.35, 1.5);
  }
  addGlow(g, glow, [[6, 1], [28, 0.8], [90, 0.5]]);
  // ground mist
  g.fillStyle = linG(g, 0, hy - 14, 0, hy + 60, [[0, 'rgba(160,150,170,0)'], [0.4, 'rgba(170,160,175,0.22)'], [1, 'rgba(120,130,160,0)']]);
  g.fillRect(0, hy - 14, W, 74);
  motes(g, R, 260, [0, 0, W, H], '#e8eeff', [0.6, 1.6], [0.04, 0.18]);
  // glare column on the thin ice under the eclipse, and cold pressure ridges in the foreground
  g.save(); g.globalCompositeOperation = 'lighter';
  g.fillStyle = linG(g, 0, hy, 0, H, [[0, 'rgba(190,210,255,0.34)'], [0.5, 'rgba(120,150,210,0.12)'], [1, 'rgba(120,150,210,0)']]);
  g.beginPath(); g.moveTo(sx - 18, hy); g.lineTo(sx + 18, hy); g.lineTo(sx + 150, H); g.lineTo(sx - 150, H); g.closePath(); g.fill();
  g.restore();
  for (let i = 0; i < 9; i++) {
    const x0 = R.r(-100, W), w0 = R.r(160, 420), h0 = R.r(10, 34), y0 = H + 4;
    fillPoly(g, [[x0, y0], [x0 + w0 * 0.2, y0 - h0 * 0.6], [x0 + w0 * 0.5, y0 - h0], [x0 + w0 * 0.8, y0 - h0 * 0.5], [x0 + w0, y0]], linG(g, 0, y0 - h0, 0, y0, [[0, '#2a3552'], [1, '#070a12']]));
    g.fillStyle = 'rgba(200,220,255,0.22)'; g.fillRect(x0 + w0 * 0.2, y0 - h0 * 0.62, w0 * 0.3, 1.5);
  }
  finish(c, { seed: 404, bloom: 0.35, highlights: '#ff9a3c', shadows: '#1b3a6a', gradeAlpha: 0.3, lift: '#05070c', vignette: 0.6, vx: 1000, vy: 380, grain: 0.1 });
}

// =============================================================================================
// ORBIT NEGEN: a ring station over a pale planet, a tiny astronaut, hard sunlight.
function orbitNegen(c: HTMLCanvasElement): void {
  const g = ctx(c);
  const R = makeRng('orbit-negen');
  g.fillStyle = '#010207';
  g.fillRect(0, 0, W, H);
  // milky band and stars
  const mw = cloudTexture(9, W, H, { contrast: 2, stretch: 1 });
  const mg = ctx(mw);
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = linG(mg, 0, 0, W, H, [[0, 'rgba(60,70,110,0)'], [0.45, 'rgba(90,90,130,0.55)'], [0.7, 'rgba(110,80,70,0.35)'], [1, 'rgba(60,70,110,0)']]);
  mg.fillRect(0, 0, W, H);
  g.globalAlpha = 0.5; g.drawImage(mw, 0, 0); g.globalAlpha = 1;
  stars(g, R, 1700, 0, 0, W, H, '#eef2ff', 0.8, [0.35, 1.1]);
  stars(g, R, 60, 0, 0, W, H, '#fff6e6', 1, [1.2, 2]);
  // planet
  const pcx = 760, pcy = H + 1700, pr = 2200;
  g.save();
  g.beginPath(); g.arc(pcx, pcy, pr, 0, Math.PI * 2); g.clip();
  g.fillStyle = linG(g, 0, 330, 0, H, [[0, '#e2dccd'], [0.2, '#c2bcae'], [0.55, '#7d8390'], [1, '#3a4252']]);
  g.fillRect(0, 0, W, H);
  // latitude bands following the curvature
  for (let i = 0; i < 12; i++) {
    const rr = pr - 30 - i * R.r(14, 40);
    g.strokeStyle = rgba(R.chance(0.6) ? '#a88f70' : '#ffffff', R.r(0.03, 0.08));
    g.lineWidth = R.r(4, 18);
    g.beginPath(); g.arc(pcx, pcy, rr, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }
  const pc = cloudTexture(31, W, H, { contrast: 2.4, stretch: 0.3 });
  ctx(pc).globalCompositeOperation = 'source-in';
  ctx(pc).fillStyle = '#6a5a48';
  ctx(pc).fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.45;
  g.drawImage(pc, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = radG(g, 300, 380, 1500, [[0, 'rgba(255,236,210,0.35)'], [1, 'rgba(255,236,210,0)']]);
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
  // night side to the right, hard terminator
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = linG(g, 900, 0, 2048, 0, [[0, '#ffffff'], [0.55, '#a7aab8'], [0.85, '#2c3142'], [1, '#141824']]);
  g.fillRect(0, 0, W, H);
  g.restore();
  // atmosphere on the limb
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const [w, a, col] of [[34, 0.12, '#7fb2ff'], [12, 0.35, '#bcd6ff'], [3, 0.8, '#e9f2ff']] as Array<[number, number, string]>) {
    g.strokeStyle = linG(g, 0, 0, W, 0, [[0, rgba('#ff8a3a', a * 1.6)], [0.2, rgba(col, a)], [0.7, rgba(col, a * 0.6)], [1, rgba(col, 0.02)]]);
    g.lineWidth = w;
    g.beginPath(); g.arc(pcx, pcy, pr + w * 0.3, Math.PI * 1.03, Math.PI * 1.97); g.stroke();
  }
  g.restore();
  // the sun breaking over the limb
  const glow = glowLayer(0.25);
  const sunx = 250, suny = 382;
  spot(g, sunx, suny, 420, '#ff7a1a', 0.45, 0.5);
  spot(g, sunx, suny, 160, '#fff3df', 0.9);
  spot(glow.g, sunx, suny, 120, '#ffffff', 1);
  rays(g, R, sunx, suny, { n: 14, dir: 0, spread: Math.PI * 2, len: 520, color: '#fff2dc', alpha: 0.22, width: [0.004, 0.012] });
  streak(g, sunx, suny, 1500, '#ffb070', 0.55, 3);
  streak(g, sunx, suny, 900, '#8fb8ff', 0.3, 1.2);
  // ring station
  const sx = 1400, sy = 300, rx = 380, ry = 104, rot = -0.14, tube = 30;
  const rp = (t: number, k = 1): Pt => {
    const x = Math.cos(t) * rx * k, y = Math.sin(t) * ry * k;
    return [sx + x * Math.cos(rot) - y * Math.sin(rot), sy + x * Math.sin(rot) + y * Math.cos(rot)];
  };
  const ringHalf = (t0: number, t1: number) => {
    const n = 90;
    for (let i = 0; i < n; i++) {
      const t = t0 + ((t1 - t0) * i) / n, t2 = t0 + ((t1 - t0) * (i + 1.2)) / n;
      const lit = Math.max(0, -Math.cos(t + 0.3));
      const a = rp(t), b = rp(t2);
      g.strokeStyle = mix('#0b0d14', '#f4f1ea', 0.08 + lit * 0.9);
      g.lineWidth = tube;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.strokeStyle = rgba('#ffffff', lit * 0.7);
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(a[0], a[1] - tube / 2 + 2); g.lineTo(b[0], b[1] - tube / 2 + 2); g.stroke();
      if (i % 6 === 0) {
        g.fillStyle = mix('#05060a', '#cfc8ba', lit * 0.8);
        g.fillRect(a[0] - 9, a[1] - tube * 0.75, 18, tube * 1.5);
        if (lit < 0.3) { g.fillStyle = 'rgba(255,190,110,0.9)'; g.fillRect(a[0] - 4, a[1] - 2, 3, 3); g.fillRect(a[0] + 2, a[1] - 2, 3, 3); }
      }
    }
  };
  g.lineCap = 'butt';
  ringHalf(Math.PI, Math.PI * 2);
  // spokes
  for (const t of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const a = rp(t, 0.12), b = rp(t, 0.97);
    g.strokeStyle = '#2a2b31'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = 'rgba(244,241,234,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(a[0], a[1] - 3); g.lineTo(b[0], b[1] - 3); g.stroke();
  }
  // spine with solar wings and the hub
  const spine = (k: number): Pt => [sx + k * Math.sin(rot) * -1, sy + k * Math.cos(rot)];
  const s0 = spine(-230), s1 = spine(170);
  g.strokeStyle = '#1c1d22'; g.lineWidth = 16;
  g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.stroke();
  g.strokeStyle = '#f4f1ea'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(s0[0] - 6, s0[1]); g.lineTo(s1[0] - 6, s1[1]); g.stroke();
  for (const k of [-200, -150, 120]) {
    const [px, py] = spine(k);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(px, py); g.rotate(rot);
      g.fillStyle = linG(g, 0, 0, side * 200, 0, [[0, '#1a2440'], [1, '#2c3c66']]);
      g.fillRect(side > 0 ? 16 : -216, -14, 200, 28);
      g.strokeStyle = 'rgba(255,170,100,0.35)'; g.lineWidth = 1;
      for (let u = 0; u <= 200; u += 20) { g.beginPath(); g.moveTo((side > 0 ? 16 : -216) + u, -14); g.lineTo((side > 0 ? 16 : -216) + u, 14); g.stroke(); }
      g.restore();
    }
  }
  g.fillStyle = linG(g, sx - 50, 0, sx + 50, 0, [[0, '#fbf8f0'], [0.45, '#bdb6a8'], [1, '#121318']]);
  g.beginPath(); g.ellipse(sx, sy, 52, 40, rot, 0, Math.PI * 2); g.fill();
  spot(g, sx + 30, sy + 4, 5, '#ff7a1a', 1);
  ringHalf(0, Math.PI);
  // a hard sun glint on the ring
  const gl = rp(Math.PI * 0.92);
  spot(glow.g, gl[0], gl[1] - 10, 50, '#ffffff', 1);
  streak(g, gl[0], gl[1] - 10, 380, '#ffe2c0', 0.45, 2);
  // tiny astronaut over the bright limb, tethered to the hub
  const ax = 1015, ay = 452;
  g.strokeStyle = 'rgba(230,228,220,0.7)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(ax + 8, ay - 6); g.bezierCurveTo(ax + 150, ay + 40, sx - 220, sy + 160, sx - 40, sy + 20); g.stroke();
  g.save();
  g.translate(ax, ay); g.rotate(-0.35);
  g.fillStyle = '#0a0b10';
  g.fillRect(-11, -14, 22, 30); // pack silhouette
  g.fillStyle = '#f4f1ea';
  g.beginPath(); g.ellipse(2, -20, 10, 10, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(-7, -12, 18, 26);
  g.fillRect(-6, 13, 7, 18); g.fillRect(4, 13, 7, 16);
  g.fillRect(10, -10, 14, 6);
  g.fillStyle = '#1a1208';
  g.beginPath(); g.ellipse(5, -20, 6, 6.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ff9a40';
  g.beginPath(); g.arc(3, -22, 2.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillRect(4, -12, 7, 26);
  g.restore();
  // lens ghosts along the sun-centre axis
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [t, r, col, a] of [[0.3, 14, '#9fc0ff', 0.18], [1.4, 26, '#c8ffda', 0.1]] as Array<[number, number, string, number]>) {
    const x = sunx + (W / 2 - sunx) * t * 2, y = suny + (H / 2 - suny) * t * 2;
    g.fillStyle = rgba(col, a);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  addGlow(g, glow, [[8, 1], [40, 0.8], [140, 0.5]]);
  // foreground astronaut, rim-lit from the sun, tethered towards the ring
  g.save();
  g.translate(1640, 640); g.rotate(-0.35); g.scale(1.9, 1.9);
  g.strokeStyle = 'rgba(230,225,215,0.55)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-6, -8); g.bezierCurveTo(-120, -80, -220, -30, -330, -150); g.stroke();
  g.fillStyle = '#10121a';
  g.beginPath(); g.ellipse(0, -48, 19, 20, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.roundRect(-24, -30, 48, 66, 14); g.fill();
  g.beginPath(); g.roundRect(14, -26, 22, 52, 6); g.fill();
  g.beginPath(); g.roundRect(-44, -22, 24, 12, 6); g.fill();
  g.beginPath(); g.roundRect(-40, -10, 14, 42, 6); g.fill();
  g.beginPath(); g.roundRect(-18, 32, 14, 44, 6); g.fill(); g.beginPath(); g.roundRect(2, 30, 14, 46, 6); g.fill();
  g.fillStyle = '#05060a'; g.beginPath(); g.ellipse(-4, -48, 12, 13, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,214,170,0.85)'; g.lineWidth = 2.4;
  g.beginPath(); g.arc(0, -48, 19.5, Math.PI * 0.62, Math.PI * 1.25); g.stroke();
  g.beginPath(); g.moveTo(-24, -22); g.lineTo(-24, 28); g.stroke();
  g.beginPath(); g.moveTo(-18, 36); g.lineTo(-18, 72); g.stroke();
  g.fillStyle = '#ff7a1a'; g.fillRect(-12, -4, 10, 4);
  g.restore();
  finish(c, { seed: 909, bloom: 0.3, highlights: '#ffb070', shadows: '#1a2a4a', gradeAlpha: 0.25, lift: '#020308', vignette: 0.5, grain: 0.09 });
}

// =============================================================================================
// DE LAATSTE VEERPONT: the last ferry across the IJ, power out, one orange lamp, city behind.
function veerpont(c: HTMLCanvasElement): void {
  const g = ctx(c);
  const R = makeRng('veerpont');
  const hy = 438;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#03070f'], [0.5, '#0a1526'], [0.85, '#1d2a3e'], [1, '#4a4446']]);
  g.fillRect(0, 0, W, hy + 2);
  const cl = cloudTexture(5, W, hy, { contrast: 1.8, stretch: 0.4 });
  const cg = ctx(cl); cg.globalCompositeOperation = 'source-in';
  cg.fillStyle = linG(cg, 0, 0, 0, hy, [[0, 'rgba(20,30,50,0.6)'], [1, 'rgba(120,100,90,0.5)']]);
  cg.fillRect(0, 0, W, hy);
  g.drawImage(cl, 0, 0);
  // skyline across the water
  const sky = canvas(); const kg = ctx(sky);
  const lights: Pt[] = [];
  const bld = (x0: number, x1: number, h: number, roof: 'flat' | 'spire' | 'hall' | 'wedge' | 'tower') => {
    const col = '#0b1220';
    kg.fillStyle = col;
    if (roof === 'hall') { kg.beginPath(); kg.moveTo(x0, hy); kg.lineTo(x0, hy - h * 0.7); kg.quadraticCurveTo((x0 + x1) / 2, hy - h * 1.25, x1, hy - h * 0.7); kg.lineTo(x1, hy); kg.fill(); }
    else kg.fillRect(x0, hy - h, x1 - x0, h);
    if (roof === 'spire') fillPoly(kg, [[x0 - 2, hy - h], [(x0 + x1) / 2, hy - h - h * 1.4], [x1 + 2, hy - h]], col);
    if (roof === 'wedge') fillPoly(kg, [[x0, hy - h], [x1, hy - h - 26], [x1, hy - h]], col);
    if (roof === 'tower') { kg.fillRect(x0 + (x1 - x0) * 0.3, hy - h - 30, (x1 - x0) * 0.4, 30); fillPoly(kg, [[x0 + (x1 - x0) * 0.3, hy - h - 30], [(x0 + x1) / 2, hy - h - 58], [x0 + (x1 - x0) * 0.7, hy - h - 30]], col); }
    for (let y = hy - h + 6; y < hy - 3; y += 5) for (let x = x0 + 3; x < x1 - 2; x += 5) if (R.chance(roof === 'wedge' ? 0.35 : 0.13)) { lights.push([x, y]); }
  };
  let x = -20;
  while (x < W + 20) {
    const w = R.r(18, 60);
    bld(x, x + w, R.r(10, 34), 'flat');
    x += w;
  }
  bld(260, 900, 46, 'hall');
  bld(520, 556, 60, 'tower');
  bld(640, 676, 52, 'tower');
  bld(990, 1010, 40, 'spire');
  bld(1130, 1150, 30, 'spire');
  bld(1640, 1720, 150, 'wedge');
  bld(1580, 1630, 62, 'flat');
  // cranes
  kg.strokeStyle = '#0b1220'; kg.lineWidth = 3;
  for (const [cx0, ch] of [[1820, 120], [1930, 100]] as Array<[number, number]>) {
    kg.beginPath(); kg.moveTo(cx0, hy); kg.lineTo(cx0, hy - ch); kg.moveTo(cx0 - 40, hy - ch + 6); kg.lineTo(cx0 + 120, hy - ch + 6); kg.stroke();
    lights.push([cx0, hy - ch - 2]);
  }
  g.drawImage(sky, 0, 0);
  const glow = glowLayer(0.25);
  for (const [lx, ly] of lights) {
    const col = R.pick(['#ffd49a', '#ffe6c4', '#fff6ea', '#ffb36a', '#cfe0ff']);
    g.fillStyle = rgba(col, R.r(0.5, 1));
    g.fillRect(lx, ly, 2, 2);
    glow.g.fillStyle = rgba(col, 0.6);
    glow.g.fillRect(lx - 1, ly - 1, 4, 4);
  }
  spot(g, 1000, hy, 900, '#ff9a50', 0.16, 0.25);
  // fog in front of the city
  g.fillStyle = linG(g, 0, hy - 70, 0, hy + 30, [[0, 'rgba(70,80,100,0)'], [0.7, 'rgba(90,95,110,0.42)'], [1, 'rgba(60,70,90,0.2)']]);
  g.fillRect(0, hy - 70, W, 100);
  // water: mirrored skyline smeared into long streaks
  const wat = canvas(); const wg = ctx(wat);
  wg.fillStyle = linG(wg, 0, hy, 0, H, [[0, '#1b2434'], [0.3, '#0c1524'], [1, '#050a14']]);
  wg.fillRect(0, hy, W, H - hy);
  wg.save(); wg.translate(0, 2 * hy); wg.scale(1, -1); wg.globalAlpha = 0.7; wg.drawImage(c, 0, 0, W, hy, 0, 0, W, hy); wg.restore();
  wg.save(); wg.globalCompositeOperation = 'lighter';
  for (const [lx, ly] of lights) if (R.chance(0.45)) {
    const len = R.r(60, 300);
    wg.fillStyle = linG(wg, 0, 2 * hy - ly, 0, 2 * hy - ly + len, [[0, 'rgba(255,200,140,0.35)'], [1, 'rgba(255,200,140,0)']]);
    wg.fillRect(lx - 1, 2 * hy - ly, 3, len);
  }
  wg.restore();
  smearV(wat, 4, hy);
  ripple(wat, hy, (y) => 1 + ((y - hy) / (H - hy)) * 10, 31, 2, 0.06);
  g.drawImage(wat, 0, hy, W, H - hy, 0, hy, W, H - hy);
  // wave highlights
  g.save();
  for (let i = 0; i < 900; i++) {
    const t = Math.pow(R(), 1.4);
    const y = hy + 6 + t * (H - hy);
    const w = 8 + t * 90 * R();
    g.strokeStyle = `rgba(150,170,200,${0.04 + 0.1 * t})`;
    g.lineWidth = 1 + t;
    const x0 = R.r(-50, W);
    g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + w / 2, y - 2 - 3 * t, x0 + w, y); g.stroke();
  }
  g.restore();
  // the ferry
  const fx0 = 900, fx1 = 1720, wl = 590;
  const lampX = 1118, lampY = wl - 150;
  // reflection of the lamp first
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let y = wl + 8; y < H; y += R.r(3, 7)) {
    const k = (y - wl) / (H - wl);
    const w = 10 + k * 60 * R();
    g.fillStyle = `rgba(255,150,60,${0.55 * (1 - k) * R.r(0.3, 1)})`;
    g.fillRect(lampX - w / 2 + R.n() * 6 * k, y, w, 2 + k * 2);
  }
  g.restore();
  // hull and deck
  const hull: Pt[] = [[fx0 - 30, wl - 46], [fx1 + 30, wl - 46], [fx1 + 10, wl - 18], [fx1 - 20, wl + 4], [fx0, wl + 4], [fx0 - 20, wl - 18]];
  fillPoly(g, hull, '#05080e');
  g.fillStyle = 'rgba(255,140,60,0.25)';
  g.fillRect(fx0 - 30, wl - 48, fx1 - fx0 + 60, 3);
  // ramps at both ends
  fillPoly(g, [[fx0 - 30, wl - 46], [fx0 - 110, wl - 30], [fx0 - 110, wl - 26], [fx0 - 30, wl - 38]], '#05080e');
  fillPoly(g, [[fx1 + 30, wl - 46], [fx1 + 110, wl - 30], [fx1 + 110, wl - 26], [fx1 + 30, wl - 38]], '#05080e');
  // raised wheelhouse on posts
  const whx0 = 1260, whx1 = 1420, why = wl - 175;
  g.fillStyle = '#060a12';
  g.fillRect(whx0, why, whx1 - whx0, 58);
  fillPoly(g, [[whx0 - 12, why], [whx1 + 12, why], [whx1, why - 10], [whx0, why - 10]], '#060a12');
  for (const px of [whx0 + 10, whx1 - 14]) g.fillRect(px, why + 58, 6, wl - 46 - (why + 58));
  g.fillStyle = 'rgba(120,140,170,0.18)';
  for (let k = 0; k < 4; k++) g.fillRect(whx0 + 10 + k * 37, why + 10, 30, 22);
  // railings
  g.strokeStyle = '#070b12'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(fx0 - 26, wl - 82); g.lineTo(fx1 + 26, wl - 82);
  for (let rx2 = fx0 - 26; rx2 <= fx1 + 26; rx2 += 26) { g.moveTo(rx2, wl - 82); g.lineTo(rx2, wl - 46); }
  g.stroke();
  // lamp post and lamp
  g.fillStyle = '#05080e';
  g.fillRect(lampX - 3, lampY, 6, wl - 46 - lampY);
  // passengers: silhouettes lit orange from the side facing the lamp
  const people: Array<[number, number]> = [[980, 1], [1028, 0.95], [1060, 1.05], [1170, 1], [1196, 0.9], [1236, 1.05], [1330, 0.95], [1470, 1], [1560, 0.9]];
  for (const [px, k] of people) {
    const ph = 74 * k, top = wl - 46 - ph;
    const side = px < lampX ? 1 : -1;
    const near = Math.max(0, 1 - Math.abs(px - lampX) / 480);
    g.fillStyle = '#04060b';
    g.beginPath(); g.ellipse(px, top + 9, 8 * k, 9.5 * k, 0, 0, Math.PI * 2); g.fill();
    fillPoly(g, [[px - 13 * k, top + 20], [px + 13 * k, top + 20], [px + 15 * k, top + ph * 0.72], [px + 9 * k, wl - 46], [px - 9 * k, wl - 46], [px - 15 * k, top + ph * 0.72]], '#04060b');
    g.fillStyle = `rgba(255,150,60,${0.85 * near})`;
    g.fillRect(px + side * 11 * k - (side > 0 ? 2 : 0), top + 20, 2.2, ph * 0.55);
    g.beginPath(); g.arc(px + side * 5 * k, top + 8, 2.4 * k, 0, Math.PI * 2); g.fill();
  }
  // the single orange lamp
  spot(g, lampX, lampY, 460, '#f08a24', 0.3, 0.8);
  spot(g, lampX, lampY, 90, '#ffb060', 0.8);
  g.fillStyle = '#fff0d0';
  g.beginPath(); g.arc(lampX, lampY, 6, 0, Math.PI * 2); g.fill();
  spot(glow.g, lampX, lampY, 70, '#ffa040', 1);
  streak(g, lampX, lampY, 700, '#ffb070', 0.5, 2.5);
  // mooring piles in the left foreground
  for (const [px, pw, lean] of [[150, 34, -0.04], [205, 28, 0.03], [258, 30, -0.02], [1940, 40, 0.05]] as Array<[number, number, number]>) {
    g.save(); g.translate(px, H + 20); g.rotate(lean);
    g.fillStyle = '#03050a'; g.fillRect(-pw / 2, -H * 0.62, pw, H * 0.62);
    g.fillStyle = 'rgba(255,160,90,0.12)'; g.fillRect(pw / 2 - 4, -H * 0.62, 3, H * 0.62);
    g.restore();
  }
  // low mist over the water
  const mist = cloudTexture(55, W, 240, { contrast: 1.6, stretch: 0.25 });
  const mg2 = ctx(mist); mg2.globalCompositeOperation = 'source-in'; mg2.fillStyle = 'rgba(150,160,180,0.35)'; mg2.fillRect(0, 0, W, 240);
  g.drawImage(mist, 0, hy + 40);
  addGlow(g, glow, [[6, 1], [30, 0.9], [120, 0.6]]);
  motes(g, R, 300, [0, 0, W, H], '#cfd8e8', [0.6, 1.4], [0.03, 0.12]);
  finish(c, { seed: 1717, bloom: 0.3, highlights: '#f08a24', shadows: '#0f2a4a', gradeAlpha: 0.32, lift: '#060a12', vignette: 0.6, vx: 1150, vy: 470, grain: 0.11 });
}

// =============================================================================================
// KLEINE WALVIS WIM: an animated-feature frame. Golden hour, a small whale mid-leap, a seal on a buoy.
function walvis(c: HTMLCanvasElement): void {
  const g = ctx(c);
  const R = makeRng('kleine-walvis-wim');
  const hy = 500;
  g.fillStyle = linG(g, 0, 0, 0, hy, [[0, '#1763b8'], [0.4, '#4f9fe0'], [0.72, '#a9cfe4'], [0.9, '#ffd98e'], [1, '#ffe7b0']]);
  g.fillRect(0, 0, W, hy + 2);
  const sunx = 560, suny = 372;
  spot(g, sunx, suny, 700, '#ffd23f', 0.45, 0.6);
  rays(g, R, sunx, suny, { n: 22, dir: -Math.PI / 2, spread: Math.PI * 1.1, len: 900, color: '#fff2b0', alpha: 0.16, width: [0.02, 0.06] });
  // puffy clouds
  const cloud = (cx: number, cy: number, sc: number) => {
    const puffs: Array<[number, number, number]> = [];
    for (let i = 0; i < 9; i++) puffs.push([cx + R.r(-1, 1) * 150 * sc, cy - Math.abs(R.n()) * 40 * sc, R.r(40, 80) * sc]);
    puffs.push([cx - 170 * sc, cy + 10 * sc, 45 * sc], [cx + 170 * sc, cy + 12 * sc, 50 * sc]);
    g.save();
    g.beginPath();
    for (const [x, y, r] of puffs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
    g.rect(cx - 220 * sc, cy, 440 * sc, 40 * sc);
    g.clip();
    g.fillStyle = linG(g, 0, cy - 130 * sc, 0, cy + 40 * sc, [[0, '#fffaf0'], [0.55, '#ffe2b8'], [1, '#c7a6d6']]);
    g.fillRect(cx - 300 * sc, cy - 200 * sc, 600 * sc, 260 * sc);
    // sun-side rim
    g.fillStyle = radG(g, cx + (sunx - cx) * 0.2, cy - 60 * sc, 260 * sc, [[0, 'rgba(255,255,240,0.6)'], [1, 'rgba(255,255,240,0)']]);
    g.fillRect(cx - 300 * sc, cy - 200 * sc, 600 * sc, 260 * sc);
    g.restore();
  };
  cloud(1560, 250, 1.25); cloud(260, 170, 0.8); cloud(1000, 120, 0.55); cloud(1950, 380, 0.6);
  spot(g, sunx, suny, 90, '#fffbe6', 1);
  spot(g, sunx, suny, 220, '#fff0a0', 0.6);
  // gulls
  g.strokeStyle = '#2a3a55'; g.lineWidth = 3; g.lineCap = 'round';
  for (const [gx, gy, s] of [[820, 200, 1], [880, 240, 0.7], [1840, 140, 0.8]] as Array<[number, number, number]>) {
    g.beginPath(); g.moveTo(gx - 18 * s, gy); g.quadraticCurveTo(gx - 8 * s, gy - 10 * s, gx, gy); g.quadraticCurveTo(gx + 8 * s, gy - 10 * s, gx + 18 * s, gy); g.stroke();
  }
  // island with a lighthouse
  fillPoly(g, [[1640, hy + 1], [1700, hy - 14], [1800, hy - 18], [1900, hy - 10], [1980, hy + 1]], '#7a8f8f');
  g.fillStyle = '#ffffff'; g.fillRect(1772, hy - 62, 12, 46);
  g.fillStyle = '#ff6f59'; g.fillRect(1772, hy - 50, 12, 9); g.fillRect(1772, hy - 32, 12, 9);
  g.fillStyle = '#ff6f59'; g.fillRect(1769, hy - 68, 18, 6);
  // sea
  g.fillStyle = linG(g, 0, hy, 0, H, [[0, '#5aa6d8'], [0.15, '#2a86c8'], [0.55, '#0f5fa8'], [1, '#093f7c']]);
  g.fillRect(0, hy, W, H - hy);
  // sun glitter
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 700; i++) {
    const t = Math.pow(R(), 1.2);
    const y = hy + 3 + t * (H - hy);
    const spread = 30 + t * 420;
    const x = sunx + R.n() * spread * 0.5;
    g.fillStyle = `rgba(255,236,150,${R.r(0.25, 0.85) * (1 - t * 0.5)})`;
    g.beginPath(); g.ellipse(x, y, 3 + t * 16 * R(), 1 + t * 2.5, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // wave rows, far to near
  for (let row = 0; row < 16; row++) {
    const t = row / 15;
    const y = hy + 10 + Math.pow(t, 1.7) * (H - hy + 40);
    const amp = 2 + t * 22, wl = 40 + t * 260;
    const ph = R() * 10;
    const pts: Pt[] = [[-10, H + 10]];
    for (let x = -10; x <= W + 10; x += 6) pts.push([x, y - Math.max(0, Math.sin(x / wl * Math.PI * 2 + ph)) * amp]);
    pts.push([W + 10, H + 10]);
    fillPoly(g, pts, linG(g, 0, y - amp, 0, y + 80 + t * 120, [[0, mix('#3c95d6', '#1a6fb8', t)], [1, mix('#1a6fb8', '#083a74', t)]]));
    g.strokeStyle = `rgba(255,255,255,${0.25 + t * 0.4})`;
    g.lineWidth = 1 + t * 3;
    g.beginPath();
    for (let x = -10; x <= W + 10; x += 6) {
      const s = Math.sin(x / wl * Math.PI * 2 + ph);
      const yy = y - Math.max(0, s) * amp;
      if (s > 0.55) g.lineTo(x, yy); else g.moveTo(x, yy);
    }
    g.stroke();
  }
  // splash where Wim came out of the water
  const spx = 1235, spy = 640;
  g.fillStyle = 'rgba(255,255,255,0.9)';
  smoothPath(g, Array.from({ length: 22 }, (_, i): Pt => {
    const a = Math.PI + (Math.PI * i) / 21;
    const r = i % 2 ? R.r(40, 70) : R.r(90, 150);
    return [spx + Math.cos(a) * r * 1.5, spy + Math.sin(a) * r * 0.8];
  }));
  g.fill();
  g.fillStyle = 'rgba(190,230,255,0.7)';
  g.beginPath(); g.ellipse(spx, spy + 6, 230, 26, 0, 0, Math.PI * 2); g.fill();
  // Wim
  g.save();
  g.translate(1400, 345);
  g.rotate(-0.42);
  const L = 230;
  const top = (u: number) => { const t = (u + L) / (2 * L); return 18 + 82 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 1.2); };
  const bot = (u: number) => { const t = (u + L) / (2 * L); return 14 + 66 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 1.1); };
  const body: Pt[] = [];
  for (let u = -L; u <= L; u += 23) body.push([u, -top(u)]);
  body.push([L + 18, -10], [L + 14, 30]);
  for (let u = L; u >= -L; u -= 23) body.push([u, bot(u)]);
  // flukes
  g.fillStyle = '#245fb4';
  smoothPath(g, [[-L + 10, -6], [-L - 60, -70], [-L - 98, -64], [-L - 46, -4], [-L - 98, 56], [-L - 60, 64], [-L + 10, 8]]);
  g.fill();
  smoothPath(g, body);
  g.fillStyle = linG(g, 0, -100, 0, 90, [[0, '#2a6fca'], [0.45, '#3c8ce0'], [0.62, '#dff0ff'], [1, '#f5fbff']]);
  g.fill();
  // belly grooves
  g.strokeStyle = 'rgba(140,180,220,0.6)'; g.lineWidth = 2.4;
  for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(40 + k * 22, 40 + k * 7); g.quadraticCurveTo(110 + k * 16, 58 + k * 5, 180, 34 + k * 4); g.stroke(); }
  // rim of sunlight along the back
  g.strokeStyle = 'rgba(255,240,190,0.85)'; g.lineWidth = 5;
  g.beginPath();
  for (let u = -L + 40; u <= L - 20; u += 10) { const y = -top(u) + 4; u === -L + 40 ? g.moveTo(u, y) : g.lineTo(u, y); }
  g.stroke();
  // fin
  g.fillStyle = '#2d73cc';
  smoothPath(g, [[30, 52], [-10, 96], [-40, 120], [-22, 92], [8, 50]]);
  g.fill();
  // cheek blush, eye, smile
  g.fillStyle = 'rgba(255,111,89,0.45)';
  g.beginPath(); g.ellipse(150, 30, 22, 13, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(132, -6, 19, 22, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0d1b2e';
  g.beginPath(); g.ellipse(138, -4, 12, 15, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(142, -10, 5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(134, 2, 2.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#123a66'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(180, 22); g.quadraticCurveTo(210, 30, 236, 6); g.stroke();
  // water streaming off
  g.fillStyle = 'rgba(230,248,255,0.9)';
  for (let i = 0; i < 60; i++) { const u = R.r(-L, L * 0.6); g.beginPath(); g.ellipse(u, bot(u) + R.r(6, 70), R.r(2, 5), R.r(3, 8), 0.42, 0, Math.PI * 2); g.fill(); }
  g.restore();
  // spray around the leap, sun-lit
  motes(g, R, 160, [1080, 380, 1560, 640], '#ffffff', [1.5, 5], [0.4, 0.95]);
  motes(g, R, 60, [1100, 420, 1500, 640], '#fff2b0', [1, 3], [0.5, 1]);
  // buoy with the seal friend
  const bx = 400, by = 700;
  g.fillStyle = 'rgba(8,50,100,0.5)';
  g.beginPath(); g.ellipse(bx, by + 52, 130, 18, 0, 0, Math.PI * 2); g.fill();
  fillPoly(g, [[bx - 80, by + 50], [bx - 58, by - 30], [bx + 58, by - 30], [bx + 80, by + 50]], linG(g, bx - 80, 0, bx + 80, 0, [[0, '#ff8a70'], [0.6, '#ff6f59'], [1, '#c8453a']]));
  g.fillStyle = '#ffffff';
  fillPoly(g, [[bx - 72, by + 20], [bx - 66, by], [bx + 66, by], [bx + 72, by + 20]], linG(g, bx - 80, 0, bx + 80, 0, [[0, '#ffffff'], [1, '#d9dfe8']]));
  g.fillStyle = '#ffd23f';
  g.fillRect(bx - 64, by - 38, 128, 10);
  // seal sitting up, waving
  g.save(); g.translate(bx, by - 38);
  g.fillStyle = linG(g, -60, 0, 60, 0, [[0, '#c9d3dc'], [0.5, '#9aa7b4'], [1, '#6f7c8a']]);
  smoothPath(g, [[-58, 0], [-50, -60], [-30, -120], [0, -150], [34, -128], [44, -70], [56, 0]]);
  g.fill();
  g.beginPath(); g.ellipse(4, -150, 40, 34, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d8e0e8';
  g.beginPath(); g.ellipse(22, -138, 20, 14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#121a24';
  g.beginPath(); g.ellipse(-6, -160, 7, 9, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(24, -160, 7, 9, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(26, -143, 6, 4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(-4, -163, 2.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(26, -163, 2.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(40,50,60,0.6)'; g.lineWidth = 1.4;
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(22 + d * 12, -138 + k * 3); g.lineTo(22 + d * 40, -142 + k * 6); g.stroke(); }
  g.fillStyle = '#8b98a6';
  smoothPath(g, [[40, -90], [78, -128], [92, -150], [70, -120], [44, -80]]);
  g.fill();
  g.fillStyle = 'rgba(255,240,200,0.55)';
  g.beginPath(); g.ellipse(-30, -110, 6, 40, 0.3, 0, Math.PI * 2); g.fill();
  g.restore();
  const glow = glowLayer(0.25);
  spot(glow.g, sunx, suny, 140, '#fff4c0', 1);
  addGlow(g, glow, [[20, 0.6], [90, 0.4]]);
  finish(c, { seed: 88, bloom: 0.22, bloomPre: 'brightness(0.8) contrast(2.2)', highlights: '#ffe08a', shadows: '#2a5fa8', gradeAlpha: 0.18, vignette: 0.32, grain: 0.035 });
}

export const PAINTERS_A: Record<string, P> = {
  'zwarte-zon': zwarteZon,
  'orbit-negen': orbitNegen,
  'de-laatste-veerpont': veerpont,
  'kleine-walvis-wim': walvis,
};
export type { G, Rng };
