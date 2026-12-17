// Neonregen: a rain-soaked neon street at night, low angle, one-point perspective. Tall towers frame both
// sides, signs burn magenta/orange/cyan, a huge molten sun-glow sits on the vanishing point behind the
// haze, and a lone figure stands on dark, wet-matt asphalt in the foreground.
import {
  H, W, Pt, Rng,
  addGlow, bloom, blurred, canvas, cloudTexture, ctx, glowLayer, GlowLayer, linG, makeRng,
  poly, radG, rain, rgb, spot, tintMask,
} from './kit';

const VX = 1024, VY = 402; // vanishing point / horizon
const WIN = ['#ffb468', '#ffd7a0', '#ff9a58', '#ff5fae', '#ffe0b8', '#5ff0e0'];
const NEON_L = ['#ff3d9a', '#ff4a6a', '#a06bff', '#ffb030', '#2ff0e0'];
const NEON_R = ['#ff7a30', '#ffb030', '#ff3d6a', '#2ff0e0', '#ff3d9a'];

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
function mixc(a: string, b: string, t: number): [number, number, number] {
  const A = rgb(a), B = rgb(b);
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
}
const css = (c: [number, number, number], a = 1): string => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function paintNeonregen(out: HTMLCanvasElement): void {
  const R: Rng = makeRng('neonregen-street-2');
  const g = ctx(out);
  const GL: GlowLayer = glowLayer(0.25);
  const gg = GL.g;

  // ------------------------------------------------------------------ sky + sun
  g.fillStyle = linG(g, 0, 0, 0, VY + 30, [
    [0, '#070520'], [0.25, '#240c4a'], [0.5, '#7a1664'], [0.72, '#d8303c'], [0.88, '#ff7a1a'], [1, '#ffc060'],
  ]);
  g.fillRect(0, 0, W, VY + 40);
  const cl = tintMask(cloudTexture(21, 1024, 256, { contrast: 2, stretch: 1 }), '#12042a');
  g.save(); g.globalAlpha = 0.6; g.drawImage(cl, 0, 0, W, VY * 0.8); g.restore();
  const cl2 = tintMask(cloudTexture(35, 1024, 256, { contrast: 2, stretch: 1 }), '#ff4a90');
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.3; g.drawImage(cl2, 0, 0, W, VY + 20); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter';
  spot(g, VX, VY - 20, 900, '#ff7a30', 0.55, 0.75);
  spot(g, VX, VY - 20, 460, '#ffb050', 0.8, 0.8);
  spot(g, VX, VY - 10, 190, '#fff0c8', 1, 0.9);
  g.restore();

  // distant skyline silhouettes, lighter with distance
  const skyline = (col: string, hmin: number, hmax: number, wmin: number, wmax: number, a: number): void => {
    g.fillStyle = col; g.globalAlpha = a;
    let x = 300;
    while (x < W - 300) {
      const w = R.r(wmin, wmax), h = R.r(hmin, hmax) * (1 - Math.abs(x - VX) / 1200 * 0.4);
      g.fillRect(x, VY + 4 - h, w, h);
      if (R.chance(0.2)) g.fillRect(x + w * 0.45, VY + 4 - h - R.r(10, 30), 2, 30);
      x += w + R.r(0, 6);
    }
    g.globalAlpha = 1;
  };
  skyline('#c0485a', 30, 90, 14, 34, 0.55);
  skyline('#8a2a62', 50, 140, 18, 44, 0.75);

  // ------------------------------------------------------------------ ground (dark, matt)
  const gy0 = VY;
  g.fillStyle = linG(g, 0, gy0, 0, H, [[0, '#6a2a40'], [0.08, '#3a1530'], [0.3, '#1a0a24'], [1, '#05020a']]);
  g.fillRect(0, gy0, W, H - gy0);

  // ------------------------------------------------------------------ side walls in perspective
  const haze: [number, number, number] = [255, 130, 100];
  const wall = (side: -1 | 1): void => {
    const D = 560; // wall distance from the axis
    const ZN = 0.42, ZF = 60;
    const pal = side < 0 ? NEON_L : NEON_R;
    const base = side < 0 ? '#1a0838' : '#240a2a';
    const lit = side < 0 ? '#a02a78' : '#d0501e';
    const zs: number[] = [];
    for (let z = ZN; z < ZF; z *= R.r(1.16, 1.38)) zs.push(z);
    // draw far to near so near buildings overlap
    for (let i = zs.length - 2; i >= 0; i--) {
      const z0 = zs[i], z1 = zs[i + 1];
      const x0 = VX + side * D / z0, x1 = VX + side * D / z1;
      const Ht = R.r(900, 2600);
      const yt0 = VY - Ht / z0, yt1 = VY - Ht / z1;
      const yb0 = VY + 330 / z0, yb1 = VY + 330 / z1;
      const depth = Math.min(1, Math.log(z0 / ZN) / Math.log(ZF / ZN));
      const hz = Math.pow(depth, 0.8) * 0.6;
      const bc = mixc(base, '#000000', 0);
      const lc = mixc(lit, '#ffffff', 0);
      // facade: dark near edge, lit toward the sun (far edge)
      const grad = g.createLinearGradient(x0, 0, x1, 0);
      grad.addColorStop(0, css([lerp(bc[0], haze[0], hz), lerp(bc[1], haze[1], hz), lerp(bc[2], haze[2], hz)]));
      grad.addColorStop(1, css([lerp(lc[0] * 0.45, haze[0], hz), lerp(lc[1] * 0.45, haze[1], hz), lerp(lc[2] * 0.45, haze[2], hz)]));
      g.fillStyle = grad;
      const quad: Pt[] = [[x0, yt0], [x1, yt1], [x1, yb1], [x0, yb0]];
      poly(g, quad); g.fill();
      // vertical gradient: darker low, glow reflected in wet lower floors
      g.save();
      poly(g, quad); g.clip();
      g.fillStyle = linG(g, 0, Math.min(yt0, yt1), 0, VY + 330 / z0, [[0, 'rgba(8,2,20,0.7)'], [0.5, 'rgba(8,2,20,0.3)'], [1, 'rgba(255,120,60,0.18)']]);
      g.fillRect(Math.min(x0, x1) - 2, yt0 - 4, Math.abs(x1 - x0) + 4, yb0 - yt0 + 8);
      g.restore();
      // roof edge catching light
      g.strokeStyle = css(mixc('#ff9a60', '#ff7a50', hz), 0.35 * (1 - hz * 0.5)); g.lineWidth = Math.max(1, 3 / z0);
      g.beginPath(); g.moveTo(x0, yt0); g.lineTo(x1, yt1); g.stroke();
      // dividing edge between blocks: bright sun-side rim
      g.fillStyle = `rgba(255,170,110,${(0.25 * (1 - hz)).toFixed(2)})`;
      g.fillRect(Math.min(x0, x1), Math.min(yt0, yb1) , Math.abs(x1 - x0) < 2 ? 2 : 1.5, 0);
      // windows
      const wallW = Math.abs(x1 - x0);
      const cols = Math.max(2, Math.floor(wallW / (16 / Math.sqrt(z0 + 0.5) + 6)));
      const floorH = 90;
      const rows = Math.floor((Ht + 330) / floorH);
      const litp = 0.16 + 0.2 * (1 - depth);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (R() > litp) continue;
          const u0 = (c + 0.2) / cols, u1 = (c + 0.8) / cols;
          const hv0 = -Ht + r * floorH + 18, hv1 = hv0 + floorH * 0.5;
          const zz = lerp(z0, z1, (u0 + u1) / 2);
          const xa = lerp(x0, x1, u0), xb = lerp(x0, x1, u1);
          const ya = VY + hv0 / zz, yb = VY + hv1 / zz;
          if (yb > VY + 330 / zz) continue;
          const col = rgb(R.pick(WIN));
          const b = R.r(0.35, 1) * (1 - hz * 0.7);
          g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${b.toFixed(2)})`;
          g.fillRect(Math.min(xa, xb), ya, Math.abs(xb - xa), Math.max(1, yb - ya));
          if (b > 0.6 && depth < 0.5) { gg.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(b * 0.35).toFixed(2)})`; gg.fillRect(Math.min(xa, xb) - 3, ya - 3, Math.abs(xb - xa) + 6, yb - ya + 6); }
        }
      }
      // neon signs: vertical banners and horizontal bars on the wall plane
      const ns = R.chance(0.8) ? R.i(1, 3) : 0;
      for (let s = 0; s < ns; s++) {
        const nc = R.pick(pal);
        const u0 = R.r(0.1, 0.55), u1 = u0 + R.r(0.2, 0.4);
        const vert = R.chance(0.5);
        const hv0 = vert ? -R.r(300, 800) : -R.r(60, 380);
        const hv1 = vert ? hv0 + R.r(250, 450) : hv0 + R.r(50, 90);
        const za = lerp(z0, z1, u0), zb = lerp(z0, z1, u1);
        const xa = lerp(x0, x1, u0), xb = lerp(x0, x1, u1);
        const q: Pt[] = [[xa, VY + hv0 / za], [xb, VY + hv0 / zb], [xb, VY + hv1 / zb], [xa, VY + hv1 / za]];
        const a = (1 - hz * 0.5);
        gg.globalAlpha = Math.min(1, a);
        gg.fillStyle = nc; poly(gg, q); gg.fill();
        gg.globalAlpha = 1;
        g.globalAlpha = 0.9 * a; g.fillStyle = nc; poly(g, q); g.fill(); g.globalAlpha = 1;
        // hot core
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 * a; g.fillStyle = '#ffffff'; poly(g, q.map(([px, py], k) => [lerp(px, q[(k + 2) % 4][0], 0.3), lerp(py, q[(k + 2) % 4][1], 0.3)] as Pt)); g.fill(); g.restore();
        // wash of coloured light on the wall around it
        g.save(); g.globalCompositeOperation = 'lighter';
        spot(g, (xa + xb) / 2, (q[0][1] + q[2][1]) / 2, Math.abs(xb - xa) * 1.6 + 60 / zb, nc, 0.22 * a);
        g.restore();
      }
      // atmospheric haze veil on this block
      g.save();
      poly(g, quad); g.clip();
      g.fillStyle = css(haze, 0.03 + 0.3 * hz);
      g.fillRect(Math.min(x0, x1), 0, wallW + 1, H);
      g.restore();
    }
  };
  wall(-1);
  wall(1);

  // sun glow bleeding over the far buildings and haze down the street
  g.save();
  g.globalCompositeOperation = 'lighter';
  spot(g, VX, VY + 6, 520, '#ff8a3a', 0.6, 0.9);
  spot(g, VX, VY, 230, '#ffe0a0', 0.95, 0.9);
  spot(g, VX, VY + 100, 340, '#ff5a80', 0.3, 1.5);
  g.restore();

  // ------------------------------------------------------------------ street: lights on wet matt asphalt
  // vanishing-point lane streaks (soft, perspective-aligned)
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) {
    const tx = R.r(-1400, W + 1400), c = R.pick(['#ff7a30', '#ff3d9a', '#ffb050', '#ff4a6a']);
    const c3 = rgb(c), a = R.r(0.02, 0.08);
    g.fillStyle = linG(g, 0, VY, 0, H, [[0, `rgba(${c3[0]},${c3[1]},${c3[2]},${a * 2})`], [1, `rgba(${c3[0]},${c3[1]},${c3[2]},0)`]]);
    const wd = R.r(4, 26);
    g.beginPath(); g.moveTo(VX - 2, VY); g.lineTo(VX + 2, VY); g.lineTo(tx + wd, H); g.lineTo(tx - wd, H); g.fill();
  }
  g.restore();
  // puddle glints and asphalt grit
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const py = VY + 40 + Math.pow(R(), 1.6) * (H - VY - 40);
    const k = (py - VY) / (H - VY);
    const px = VX + R.n() * 420 * (0.3 + k);
    spot(g, px, py, 30 + 90 * k, R.pick(['#ff7a30', '#ff3d9a', '#ffb050']), 0.12 * (1 - k * 0.5), 0.2);
  }
  g.restore();
  for (let i = 0; i < 2200; i++) {
    const py = R.r(VY + 20, H), k = (py - VY) / (H - VY);
    g.fillStyle = R.chance(0.5) ? `rgba(0,0,0,${R.r(0.1, 0.35).toFixed(2)})` : `rgba(255,150,120,${R.r(0.03, 0.09).toFixed(2)})`;
    g.fillRect(R.r(0, W), py, R.r(1, 3) * (0.5 + k * 2), R.r(0.6, 1.4) * (0.5 + k));
  }
  // foreground darkening: bottom 15% is plain dark ground
  g.fillStyle = linG(g, 0, 600, 0, H, [[0, 'rgba(4,1,10,0)'], [0.45, 'rgba(4,1,10,0.55)'], [1, 'rgba(3,1,8,0.95)']]);
  g.fillRect(0, 600, W, H - 600);

  addGlow(g, GL, [[10, 0.8], [46, 0.8], [130, 0.5]]);

  // ------------------------------------------------------------------ lone figure, backlit by the sun
  const fx = VX, fy = 790;
  g.save();
  // long shadow toward the viewer
  g.fillStyle = linG(g, 0, fy, 0, H, [[0, 'rgba(2,0,6,0.7)'], [1, 'rgba(2,0,6,0)']]);
  poly(g, [[fx - 7, fy], [fx + 7, fy], [fx + 22, H], [fx - 22, H]]); g.fill();
  const fig = (c: string, dx: number, dy: number): void => {
    g.fillStyle = c;
    g.beginPath(); g.arc(fx + dx, fy - 96 + dy, 7, 0, Math.PI * 2); g.fill();
    poly(g, [[fx - 10 + dx, fy - 88 + dy], [fx + 10 + dx, fy - 88 + dy], [fx + 14 + dx, fy - 36 + dy], [fx + 17 + dx, fy - 8 + dy], [fx - 17 + dx, fy - 8 + dy], [fx - 14 + dx, fy - 36 + dy]]); g.fill();
    g.fillRect(fx - 8 + dx, fy - 40 + dy, 6, 40); g.fillRect(fx + 2 + dx, fy - 40 + dy, 6, 40);
  };
  fig('#ff9a50', 0, -2.5);
  fig('#ffd8a0', 0, -4.5);
  fig('#08030f', 0, 0);
  g.restore();

  // ------------------------------------------------------------------ finish
  bloom(out, { k: 0.1, alpha: 0.3, blur: 40 });
  g.save();
  g.globalCompositeOperation = 'lighter';
  rain(g, R, { n: 700, angle: 0.1, len: [18, 60], alpha: [0.03, 0.14], width: [0.8, 1.4], color: '#ffd0e0' });
  g.restore();
  // warm/cool grade and vignette keeping the centre bright
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = radG(g, VX, VY, 1250, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(235,215,235,1)'], [0.6, 'rgba(120,80,130,1)'], [1, 'rgba(36,16,56,1)']]);
  g.fillRect(0, 0, W, H);
  g.restore();
  // keep unused helper referenced for tree-shaking-free builds
  void blurred; void canvas;
}
