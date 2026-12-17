// Neonregen: Amsterdam, 2091. A long rain-soaked canal seen down its length into a neon-hazed
// horizon: gabled canal houses receding into fog on both sides, a lit three-arch bridge in the
// mid-distance, megatowers in a magenta and teal sky, a small figure with an umbrella on the quay.
// Painted as a dense matte painting: perspective facades with texture and lit windows, layered fog,
// a darkened blurred mirror of the whole scene in the water.
import {
  G, H, W, Pt, SANS, Rng, RGB,
  addGlow, blurred, bloom, canvas, cloudTexture, ctx, glowLayer, GlowLayer, linG, makeRng,
  mix, poly, branch, radG, rgb, rgba, ripple, smoothPath, spot, tintMask,
} from './kit';

const F = 1100;       // focal length (px)
const VX = 1000;      // vanishing point
const VY = 360;
const E = 7;          // eye height above the water
const ST = 1.8;       // street height above the water
const XF = 16;        // facade plane |X|
const XQ = 10;        // quay wall |X|
const ZB = 95;        // bridge front face
const ZFAR = 380;

const pj = (X: number, Y: number, z: number, m: number): Pt => [VX + (X * F) / z, VY + ((E - (m > 0 ? Y : -0.62 * Y)) * F) / z];
const fogT = (z: number): number => Math.min(0.9, Math.pow(Math.max(0, (z - 40) / 300), 1.1));
const fogCol = (z: number): string => { const k = Math.min(1, Math.max(0, (z - 14) / 330)); return k < 0.5 ? mix('#10082a', '#2a2a78', k / 0.5) : mix('#2a2a78', '#d060a8', (k - 0.5) / 0.5); };
const WIN = ['#ffb468', '#ffd7a0', '#ffc27a', '#5ff0e0', '#ff5fae', '#9ab4ff', '#ffe0b8'].map(rgb);
const col = (c: RGB, a: number): string => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
const NEON = ['#ff4fa8', '#3ff0e0', '#ffb03a', '#9a6bff', '#ff6a5a'];
const WORDS = ['BAR', 'HOTEL', 'RAMEN', 'KINO', 'CAFE', 'DISCO', 'SAKE', 'NOODLE', '24H'];
const BRICK = ['#3a1c2c', '#2a2440', '#4a2236', '#1e2c48', '#3a2a26', '#2c2038', '#40262e', '#22303e'];

type Draw = (g: G, gl: G, m: number) => void;
interface Item { z: number; draw: Draw }
interface House {
  s: number; z0: number; dz: number; h: number; base: string; prof: Pt[]; cols: number; floors: number;
  lit: number; sign: number; balc: number; bright: number; seed: number;
}

const PROFILES: Pt[][] = [
  [[0, 0], [0, 0.3], [1, 0.3], [1, 0]],
  [[0, 0], [0, 0.6], [0.18, 0.6], [0.18, 1.2], [0.34, 1.2], [0.34, 1.9], [0.66, 1.9], [0.66, 1.2], [0.82, 1.2], [0.82, 0.6], [1, 0.6], [1, 0]],
  [[0, 0], [0, 0.5], [0.22, 0.5], [0.3, 1.6], [0.36, 2.6], [0.64, 2.6], [0.7, 1.6], [0.78, 0.5], [1, 0.5], [1, 0]],
  [[0, 0], [0, 0.4], [0.5, 2.4], [1, 0.4], [1, 0]],
  Array.from({ length: 13 }, (_, i): Pt => { const t = i / 12; return [t, 0.4 + 2.2 * Math.pow(Math.sin(Math.PI * t), 0.9)]; }),
];

function brickTile(R: Rng): HTMLCanvasElement {
  const c = canvas(128, 64);
  const g = ctx(c);
  for (let row = 0; row < 16; row++) {
    for (let k = -1; k < 8; k++) {
      const x = k * 16 + (row % 2) * 8;
      const r = R();
      g.fillStyle = r < 0.2 ? `rgba(255,190,220,${R.r(0.05, 0.13)})` : r < 0.35 ? `rgba(120,200,255,${R.r(0.03, 0.08)})` : `rgba(0,0,0,${R.r(0.12, 0.38)})`;
      g.fillRect(x + 1, row * 4 + 1, 14, 3);
    }
  }
  return c;
}

export function paintNeonregen(out: HTMLCanvasElement): void {
  const R = makeRng('neonregen-matte');
  const g = ctx(out);

  // ------------------------------------------------------------------ textures
  const brickPat = g.createPattern(brickTile(R), 'repeat')!;
  const mottle = tintMask(cloudTexture(31, 512, 512, { contrast: 1.7 }), '#07040f');
  const mottlePat = g.createPattern(mottle, 'repeat')!;

  // ------------------------------------------------------------------ sky
  const sky = canvas(W / 2, (VY + 4) / 2);
  const sg = ctx(sky);
  sg.scale(0.5, 0.5);
  sg.fillStyle = linG(sg, 0, 0, 0, VY + 2, [
    [0, '#010208'], [0.3, '#050818'], [0.55, '#0d0c36'], [0.78, '#2c1058'], [0.9, '#8a2c88'], [0.97, '#e0529e'], [1, '#ffb0d8'],
  ]);
  sg.fillRect(0, 0, W, VY + 2);
  sg.fillStyle = '#ffb0d8';
  sg.fillRect(0, VY + 1, W, 4);
  spot(sg, 760, 150, 520, '#22d6c4', 0.35, 0.6);
  spot(sg, 1330, 220, 420, '#2a8cff', 0.18, 0.6);
  spot(sg, 1560, 200, 500, '#ff3d9a', 0.22, 0.6);
  
  spot(sg, VX, VY - 4, 620, '#ff6cb8', 0.8, 0.3);
  spot(sg, VX, VY - 6, 300, '#fff0f6', 0.95, 0.4);
  // clouds
  const cl = cloudTexture(77, W / 2, Math.round(VY * 0.45), { contrast: 2.3, stretch: 0.5 });
  const cg = ctx(cl);
  cg.globalCompositeOperation = 'source-in';
  cg.fillStyle = linG(cg, 0, 0, 0, cl.height, [[0, '#04040e'], [0.6, '#16103a'], [1, '#8a2a80']]);
  cg.fillRect(0, 0, W, cl.height);
  sg.globalAlpha = 0.3;
  sg.drawImage(cl, 0, 6, W, VY * 0.9);
  sg.globalAlpha = 1;
  // megatowers, softened so the far city stays low-contrast
  const tl = canvas(W / 2, VY / 2 + 4);
  const tg = ctx(tl);
  tg.scale(0.5, 0.5);
  const towers: Array<[number, number, number, number]> = [
    [330, 80, 215, 0.5], [430, 60, 250, 0.45], [560, 70, 150, 0.6], [640, 54, 90, 0.55], [720, 92, 190, 0.7], [790, 58, 50, 0.6],
    [860, 100, 130, 0.8], [940, 46, 24, 0.7], [1090, 62, 70, 0.8], [1170, 110, 150, 0.85], [1240, 48, 36, 0.7], [1320, 92, 105, 0.8],
    [1400, 60, 195, 0.7], [1480, 82, 130, 0.65], [1570, 50, 225, 0.55], [1660, 70, 190, 0.5], [1760, 90, 235, 0.45],
  ];
  for (const [tx, tw, top, k] of towers) {
    tg.fillStyle = linG(tg, 0, top, 0, VY, [[0, 'rgba(10,8,40,0)'], [0.1, `rgba(10,8,40,${0.95 * k})`], [0.6, `rgba(40,16,70,${k})`], [1, `rgba(190,70,150,${k})`]]);
    const tw2 = tw * 0.5;
    tg.fillRect(tx - tw2 / 2, top, tw2, VY - top + 4);
    tg.fillRect(tx - tw2 * 0.18, top - 26, tw2 * 0.36, 28);
    if (R() < 0.5) spot(tg, tx, top, 14, '#ff4060', 0.7);
  }
  sg.save();
  sg.filter = 'blur(1.4px)';
  sg.drawImage(tl, 0, 0, W, VY + 8);
  sg.restore();
  spot(sg, VX, VY - 8, 420, '#ff8cc8', 0.5, 0.3);

  // ------------------------------------------------------------------ world items
  const items: Item[] = [];

  // houses
  const houses: House[] = [];
  for (const s of [-1, 1]) {
    let z = 8 + R.r(0, 3);
    while (z < ZFAR) {
      const dz = 5 + 0.03 * z + R.r(-0.6, 1.4);
      const near = z < 130;
      houses.push({
        s, z0: z, dz, h: R.r(11, 19), base: R.pick(BRICK), prof: R.pick(PROFILES),
        cols: Math.max(2, Math.round(dz / 2.1)), floors: 0, lit: R.r(0.35, 0.75), sign: (houses.length + (s > 0 ? 1 : 0)) % (near ? 3 : 5) === 0 ? 1 : 0,
        balc: R() < 0.35 ? 1 : 0, bright: R.r(0.8, 1.15), seed: Math.floor(R() * 1e6),
      });
      houses[houses.length - 1].floors = Math.floor((houses[houses.length - 1].h - ST - 1.2) / 3.1);
      z += dz;
    }
  }
  const signWords: string[] = [];
  const drawHouse = (h: House): Draw => (g2, gl, m) => {
    const { s, z0, dz } = h;
    if (m < 0 && z0 < 24) return;
    const zc = z0 + dz / 2;
    const sc = F / zc;
    const t = fogT(zc);
    const fc = fogCol(zc);
    const P = (u: number, v: number): Pt => pj(s * XF, v, z0 + u * dz, m);
    const top = mix(mix(h.base, '#020208', 0.82), fc, t);
    const bot = mix(mix(h.base, '#d05090', 0.1), fc, t * 0.92);
    const pts: Pt[] = [P(0, ST)];
    for (const [u, v] of h.prof) pts.push(P(u, h.h + v));
    pts.push(P(1, ST));
    const yTop = P(0.5, h.h + 1)[1], yBot = P(0.5, ST)[1];
    g2.fillStyle = linG(g2, 0, yTop, 0, yBot, [[0, top], [1, bot]]);
    poly(g2, pts);
    g2.fill();
    if (sc > 16 && m === 1) {
      let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
      for (const p of pts) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
      bx0 = Math.max(0, bx0); by0 = Math.max(0, by0); bx1 = Math.min(W, bx1); by1 = Math.min(H, by1);
      g2.save();
      poly(g2, pts);
      g2.clip();
      brickPat.setTransform(new DOMMatrix().scale(sc / 128));
      g2.fillStyle = brickPat;
      g2.globalAlpha = 0.75 * (1 - t);
      g2.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
      g2.restore();
      // string courses between the floors
      g2.fillStyle = rgba('#06030e', 0.2 * (1 - t));
      for (let f = 1; f <= h.floors + 1; f++) {
        const v = ST + 0.2 + f * 3.0 - 0.1;
        poly(g2, [P(0, v), P(1, v), P(1, v + 0.28), P(0, v + 0.28)]);
        g2.fill();
      }
    }
    if (m === 1) {
    // cornice band under the roofline
    const cb: Pt[] = [P(0, h.h - 0.5), P(1, h.h - 0.5), P(1, h.h), P(0, h.h)];
    g2.fillStyle = rgba(mix('#e8a0c8', fc, t), 0.18);
    poly(g2, cb);
    g2.fill();
    }
    // windows
    const rr = makeRng(h.seed);
    const wa = 1 - 0.8 * t;
    const wu = 0.5 / dz;
    for (let f = 0; f <= h.floors; f++) {
      const v0 = ST + 0.9 + f * 3.0;
      const shop = f === 0;
      const cols = shop ? Math.max(1, h.cols - 1) : h.cols;
      const wuu = shop ? wu * 1.5 : wu;
      const hh = shop ? 2.1 : 1.7;
      for (let c = 0; c < cols; c++) {
        const uc = (c + 0.5) / cols;
        const lit = rr() < (shop ? 0.8 : h.lit);
        const wr = rr();
        const wc = WIN[wr < 0.5 ? Math.floor(rr() * 3) : wr < 0.75 ? 3 + (rr() < 0.5 ? 0 : 2) : wr < 0.9 ? 4 : 6];
        const inten = (0.45 + rr() * 0.55) * h.bright;
        const half = Math.min(wuu, 0.4 / cols);
        const q = [P(uc - half, v0), P(uc + half, v0), P(uc + half, v0 + hh), P(uc - half, v0 + hh)];
        if (sc > 30 && m === 1) {
          const e = 0.1 / dz;
          g2.fillStyle = rgba('#05030c', 0.5 * (1 - t));
          poly(g2, [P(uc - half - e, v0 - 0.12), P(uc + half + e, v0 - 0.12), P(uc + half + e, v0 + hh + 0.12), P(uc - half - e, v0 + hh + 0.12)]);
          g2.fill();
        }
        if (lit) {
          g2.fillStyle = sc > 30 ? linG(g2, 0, q[3][1], 0, q[0][1], [[0, col(wc, Math.min(1, inten * 0.75) * wa)], [1, col(wc, Math.min(1, inten * 1.1) * wa)]]) : col(wc, Math.min(1, inten) * wa);
          poly(g2, q);
          g2.fill();
          if (sc > 45 && m === 1) {
            g2.fillStyle = rgba('#12081f', 0.55);
            const mw = Math.max(2, 0.07 * sc);
            g2.fillRect((q[0][0] + q[1][0]) / 2 - mw / 2, Math.min(q[2][1], q[3][1]), mw, Math.abs(q[0][1] - q[3][1]));
          }
          gl.fillStyle = col(wc, 0.55 * inten * wa);
          gl.fillRect(Math.min(q[0][0], q[3][0]), Math.min(q[2][1], q[3][1]), Math.abs(q[1][0] - q[0][0]), Math.abs(q[0][1] - q[3][1]));
          if (sc > 22 && m === 1 && rr() < 0.45) {
            g2.fillStyle = rgba('#12081f', 0.4 * (1 - t));
            poly(g2, [q[3], q[2], P(uc + half, v0 + hh * 0.62), P(uc - half, v0 + hh * 0.62)]);
            g2.fill();
          }
        } else if (sc > 8 && m === 1) {
          g2.fillStyle = rgba(mix('#080618', '#c04a90', 0.08 + 0.12 * rr()), (0.7 + 0.2 * rr()) * wa);
          poly(g2, q);
          g2.fill();
        }
        if (h.balc && f > 0 && f % 2 === 1 && sc > 14 && m === 1) {
          g2.fillStyle = rgba('#0a0614', 0.65 * (1 - t));
          poly(g2, [P(uc - half * 1.3, v0 - 0.55), P(uc + half * 1.3, v0 - 0.55), P(uc + half * 1.3, v0 + 0.35), P(uc - half * 1.3, v0 + 0.35)]);
          g2.fill();
          if (lit) {
            g2.fillStyle = col(wc, 0.5 * inten * wa);
            poly(g2, [P(uc - half * 1.3, v0 + 0.35), P(uc + half * 1.3, v0 + 0.35), P(uc + half * 1.3, v0 + 0.5), P(uc - half * 1.3, v0 + 0.5)]);
            g2.fill();
          }
        }
      }
    }
    // blade sign
    if (h.sign && t < 0.8) {
      const neon = NEON[h.seed % NEON.length];
      const [sx, sy0] = pj(s * (XF - 0.9), ST + 6.5 + (h.seed % 3), z0 + 0.12 * dz, m);
      const sy1 = pj(s * (XF - 0.9), ST + 3.4 + (h.seed % 3), z0 + 0.12 * dz, m)[1];
      const sw = Math.max(2, 0.7 * sc);
      const a = 1 - t;
      g2.fillStyle = rgba(neon, 0.9 * a);
      g2.fillRect(sx - sw / 2, Math.min(sy0, sy1), sw, Math.abs(sy1 - sy0));
      gl.fillStyle = rgba(neon, 1.0 * a);
      gl.fillRect(sx - sw / 2, Math.min(sy0, sy1), sw, Math.abs(sy1 - sy0));
      if (m === 1 && sc > 22) {
        const word = WORDS[h.seed % WORDS.length];
        g2.font = `700 ${Math.round(sw * 0.8)}px ${SANS}`;
        g2.textAlign = 'center';
        g2.textBaseline = 'middle';
        const step = Math.abs(sy1 - sy0) / (word.length + 0.5);
        g2.fillStyle = rgba('#fff4f8', 0.95);
        for (let i = 0; i < word.length; i++) g2.fillText(word[i], sx, Math.min(sy0, sy1) + step * (i + 0.8));
      }
    }
  };
  for (const h of houses) items.push({ z: h.z0 + h.dz / 2, draw: drawHouse(h) });
  signWords.length = 0;

  // lamps
  for (const s of [-1, 1]) {
    for (let z = 21 + (s > 0 ? 9 : 0); z < 330; z *= 1.42) {
      items.push({
        z, draw: (g2, gl, m) => {
          const t = fogT(z), sc = F / z;
          const [x, yb] = pj(s * 11, ST, z, m);
          const [, yt] = pj(s * 11, ST + 4.4, z, m);
          const pw = Math.max(1.6, 0.14 * sc);
          g2.fillStyle = rgba(mix('#0c0818', fogCol(z), t), 0.95);
          g2.fillRect(x - pw / 2, Math.min(yb, yt), pw, Math.abs(yb - yt));
          const hr = Math.max(2.5, 0.32 * sc);
          if (m === 1) {
            spot(g2, x, yb, sc * 7, '#ff9a40', 0.6 * (1 - t), 0.22);
            spot(g2, x, yb + sc * 1.6, sc * 1.5, '#ffb060', 0.35 * (1 - t), 3.2);
          }
          spot(g2, x, yt, hr * 5, '#ffc890', 0.42 * (1 - t * 0.7));
          g2.fillStyle = rgba('#fff0d8', 0.95 * (1 - t * 0.6));
          g2.beginPath(); g2.arc(x, yt, hr, 0, 7); g2.fill();
          gl.fillStyle = rgba('#ffc890', 0.9 * (1 - t * 0.6));
          gl.beginPath(); gl.arc(x, yt, hr * 1.4, 0, 7); gl.fill();
        },
      });
    }
  }

  // trees
  const trees: Array<[number, number]> = [[-1, 33], [1, 28], [-1, 52], [1, 66], [-1, 88], [1, 120], [-1, 150], [1, 190], [-1, 240]];
  for (const [s, z] of trees) {
    const seed = Math.floor(R() * 99999);
    items.push({
      z, draw: (g2, _gl, m) => {
        const rr = makeRng(seed);
        const t = fogT(z), sc = F / z;
        const dark = mix('#0e1428', fogCol(z), t * 0.9);
        const [x, yb] = pj(s * 13, ST, z, m);
        const [, yk] = pj(s * 13, ST + 3.4, z, m);
        const tw = Math.max(1.5, 0.35 * sc);
        g2.fillStyle = dark;
        g2.fillRect(x - tw / 2, Math.min(yb, yk), tw, Math.abs(yb - yk));
        const lw = Math.max(1, 0.3 * sc);
        g2.strokeStyle = dark;
        g2.lineCap = 'round';
        const dir = m === 1 ? -1 : 1;
        for (let i = 0; i < 5; i++) {
          const ang = dir * Math.PI / 2 + (i - 2) * 0.5 + rr.r(-0.15, 0.15);
          branch(g2, rr, x, yk, ang, rr.r(1.4, 2.0) * sc, lw * 0.8, 5);
        }
        if (m === 1 && sc > 14) {
          for (let i = 0; i < 12; i++) spot(g2, x + rr.r(-2.6, 2.6) * sc, yk - rr.r(1, 4.5) * sc, sc * 0.3, i % 2 ? '#ffb468' : '#ff5aa8', 0.5 * (1 - t));
        }
      },
    });
  }

  // moored boats
  const boatCols = ['#0e0a1c', '#160c20', '#0a1424', '#180e18', '#0e0a16'];
  const box = (g2: G, m: number, X0: number, X1: number, Y0: number, Y1: number, z0: number, z1: number, s: number, c: string, t: number, fc: string): void => {
    const cs = mix(c, fc, t);
    const inner = s < 0 ? X1 : X0;
    g2.fillStyle = mix(cs, '#000010', 0.15);
    poly(g2, [pj(inner, Y0, z0, m), pj(inner, Y0, z1, m), pj(inner, Y1, z1, m), pj(inner, Y1, z0, m)]);
    g2.fill();
    g2.fillStyle = cs;
    poly(g2, [pj(X0, Y0, z0, m), pj(X1, Y0, z0, m), pj(X1, Y1, z0, m), pj(X0, Y1, z0, m)]);
    g2.fill();
    if (m === 1) {
      g2.fillStyle = mix(cs, '#ffa0d0', 0.12);
      poly(g2, [pj(X0, Y1, z0, m), pj(X1, Y1, z0, m), pj(X1, Y1, z1, m), pj(X0, Y1, z1, m)]);
      g2.fill();
    }
  };
  for (const s of [-1, 1]) {
    let z = 30 + R.r(0, 8);
    while (z < 200) {
      const len = R.r(6, 10) * (0.8 + z / 200), z0 = z;
      const seed = Math.floor(R() * 99999);
      const cab = R() < 0.65;
      const hullC = R.pick(boatCols);
      const xc = R.r(7.2, 8.6);
      items.push({
        z: z0, draw: (g2, gl, m) => {
          const rr = makeRng(seed);
          const t = fogT(z0), fc = fogCol(z0), sc = F / z0;
          const X0 = s * (xc - 1.15), X1 = s * (xc + 1.15);
          const xa = Math.min(X0, X1), xb = Math.max(X0, X1);
          box(g2, m, xa, xb, 0, 0.6, z0, z0 + len, s, hullC, t, fc);
          if (cab) {
            box(g2, m, xa + 0.35, xb - 0.35, 0.6, 1.9, z0 + len * 0.3, z0 + len * 0.78, s, mix(hullC, '#3a2a50', 0.3), t, fc);
            const inner = s < 0 ? xb - 0.35 : xa + 0.35;
            for (let i = 0; i < 3; i++) {
              const za = z0 + len * (0.32 + i * 0.16);
              const wc = WIN[Math.floor(rr() * 3)];
              const q = [pj(inner, 0.95, za, m), pj(inner, 0.95, za + len * 0.1, m), pj(inner, 1.6, za + len * 0.1, m), pj(inner, 1.6, za, m)];
              g2.fillStyle = col(wc, (0.5 + rr() * 0.5) * (1 - t * 0.8));
              poly(g2, q); g2.fill();
              gl.fillStyle = col(wc, 0.5 * (1 - t * 0.8));
              poly(gl, q); gl.fill();
            }
          }
          const [lx, ly] = pj(s * xc, 1.0 + (cab ? 1.3 : 0), z0 + len * 0.1, m);
          spot(g2, lx, ly, Math.max(3, sc * 1.2), rr() < 0.5 ? '#ffd0a0' : '#ff80c0', 0.8 * (1 - t));
        },
      });
      z += len + R.r(1, 9);
    }
  }

  // bridge (own layer so the arches can be cut out)
  const bl = canvas();
  const blg = ctx(bl);
  items.push({
    z: ZB, draw: (g2, gl, m) => {
      const t = fogT(ZB) * 0.7, fc = fogCol(ZB);
      blg.clearRect(0, 0, W, H);
      const b = blg;
      const dz = 9;
      const sc = F / ZB;
      const body = mix('#34223e', fc, t);
      b.fillStyle = linG(b, 0, pj(0, 4, ZB, m)[1], 0, pj(0, 0, ZB, m)[1], [[0, mix(body, '#10081c', 0.3)], [1, mix(body, '#a04a88', 0.2)]]);
      poly(b, [pj(-18, 0, ZB, m), pj(18, 0, ZB, m), pj(18, 3.8, ZB, m), pj(-18, 3.8, ZB, m)]);
      b.fill();
      b.save();
      poly(b, [pj(-18, 0, ZB, m), pj(18, 0, ZB, m), pj(18, 3.8, ZB, m), pj(-18, 3.8, ZB, m)]);
      b.clip();
      brickPat.setTransform(new DOMMatrix().scale(sc / 40));
      b.fillStyle = brickPat; b.globalAlpha = 0.45; b.fillRect(0, 0, W, H);
      b.restore();
      if (m === 1) {
        b.fillStyle = mix('#7a4a80', fc, t);
        poly(b, [pj(-18, 3.8, ZB, m), pj(18, 3.8, ZB, m), pj(18, 3.8, ZB + dz, m), pj(-18, 3.8, ZB + dz, m)]);
        b.fill();
      }
      b.globalCompositeOperation = 'destination-out';
      for (const cx of [-10.5, 0, 10.5]) {
        const arch: Pt[] = [];
        for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; arch.push(pj(cx + 4.4 * Math.cos(a), 2.3 * Math.sin(a), ZB, m)); }
        poly(b, arch);
        b.fill();
      }
      b.globalCompositeOperation = 'source-over';
      // warm underlight on the arch edges and lamps along the parapet
      for (const cx of [-10.5, 0, 10.5]) {
        const [ax, ay] = pj(cx, 0.4, ZB, m);
        spot(b, ax, ay, sc * 3.6, '#ffa860', 0.3 * (1 - t), 0.5);
      }
      for (let X = -17; X <= 17; X += 3.4) {
        const [lx, ly] = pj(X, 4.3, ZB, m);
        spot(b, lx, ly, sc * 1.3, '#ffd2a0', 0.8 * (1 - t * 0.6));
        gl.fillStyle = rgba('#ffd2a0', 0.8 * (1 - t * 0.5));
        gl.beginPath(); gl.arc(lx, ly, Math.max(1.5, sc * 0.3), 0, 7); gl.fill();
      }
      g2.drawImage(bl, 0, 0);
    },
  });

  // fog veils between depth groups
  const veil = (a: number): Draw => (g2) => {
    spot(g2, VX, VY + 14, 1500, '#ec84c4', a, 0.42);
    g2.fillStyle = linG(g2, 0, VY - 190, 0, VY + 150, [[0, rgba('#e070b8', 0)], [0.5, rgba('#f08cc8', a * 0.7)], [1, rgba('#e070b8', 0)]]);
    g2.fillRect(0, VY - 190, W, 340);
  };
  for (const [z, a] of [[300, 0.3], [205, 0.2], [140, 0.1], [88, 0.03], [58, 0.0], [36, 0.0]] as Array<[number, number]>) items.push({ z, draw: veil(a) });

  // the figure
  const fig = canvas(260, 220);
  {
    const f = ctx(fig);
    const s = 44, x0 = 90, yb = 185;
    const Q = (mx: number, my: number): Pt => [x0 + mx * s, yb - my * s];
    const body = '#0a0614';
    // legs with a slight stride
    const leg = (xh: number, xa: number, up: number) => {
      f.fillStyle = '#0d0818';
      poly(f, [Q(xh - 0.075, 0.68), Q(xh + 0.075, 0.68), Q(xa + 0.048, 0.08 + up), Q(xa - 0.048, 0.08 + up)]);
      f.fill();
      f.beginPath();
      f.ellipse(x0 + xa * s + 1.5, yb - (0.035 + up) * s, 0.1 * s, 0.04 * s, 0, 0, 7);
      f.fill();
    };
    leg(-0.07, -0.2, 0);
    leg(0.07, 0.19, 0.045);
    // coat
    f.fillStyle = body;
    smoothPath(f, [Q(-0.05, 1.52), Q(0.05, 1.52), Q(0.17, 1.47), Q(0.23, 1.35), Q(0.21, 1.15), Q(0.2, 0.95), Q(0.27, 0.68), Q(0.03, 0.6), Q(-0.27, 0.64), Q(-0.2, 0.95), Q(-0.21, 1.15), Q(-0.24, 1.35), Q(-0.17, 1.47)]);
    f.fill();
    // arm raised to the umbrella handle
    poly(f, [Q(0.15, 1.43), Q(0.24, 1.38), Q(0.34, 1.68), Q(0.27, 1.76)]);
    f.fill();
    // head
    f.beginPath(); f.ellipse(x0, yb - 1.62 * s, 0.085 * s, 0.105 * s, 0, 0, 7); f.fill();
    // pole
    f.fillRect(x0 + 0.3 * s, yb - 2.06 * s, 0.035 * s + 0.6, 0.45 * s);
    // umbrella canopy with a faint backlit glow
    const cx = x0 + 0.2 * s;
    f.beginPath();
    f.moveTo(cx - 0.62 * s, yb - 1.82 * s);
    f.quadraticCurveTo(cx - 0.5 * s, yb - 2.1 * s, cx, yb - 2.14 * s);
    f.quadraticCurveTo(cx + 0.5 * s, yb - 2.1 * s, cx + 0.62 * s, yb - 1.82 * s);
    for (let i = 0; i < 5; i++) f.quadraticCurveTo(cx + (0.62 - (i + 0.5) * 0.248) * s, yb - 1.74 * s, cx + (0.62 - (i + 1) * 0.248) * s, yb - 1.82 * s);
    f.closePath();
    f.fillStyle = linG(f, 0, yb - 2.14 * s, 0, yb - 1.74 * s, [[0, '#4a2a6c'], [0.5, '#24103c'], [1, '#12081e']]);
    f.fill();
    // soft rim light from the horizon on the shoulders and canopy (no stroke)
    f.globalCompositeOperation = 'source-atop';
    f.fillStyle = linG(f, x0 - 0.7 * s, 0, x0 + 0.9 * s, 0, [[0, 'rgba(255,120,190,0.10)'], [0.35, 'rgba(255,120,190,0)'], [0.75, 'rgba(255,120,190,0)'], [1, 'rgba(255,150,210,0.32)']]);
    f.fillRect(0, 0, 260, 220);
    f.globalCompositeOperation = 'source-over';
  }
  const figS = 44;
  items.push({
    z: 25, draw: (g2, _gl, m) => {
      if (m !== 1) return;
      const feetX = 503, feetY = VY + (E - ST) * figS;
      spot(g2, feetX + 6, feetY - 42, 120, '#ffa0d0', 0.34, 1.0);
      // wet street reflection: flipped, blurred, fading out
      const rf = canvas(260, 220);
      const rg = ctx(rf);
      rg.save();
      rg.translate(0, 185 * 2);
      rg.scale(1, -1);
      rg.drawImage(fig, 0, 0);
      rg.restore();
      rg.globalCompositeOperation = 'destination-in';
      rg.fillStyle = linG(rg, 0, 185, 0, 185 + 95, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
      rg.fillRect(0, 0, 260, 220);
      g2.save();
      g2.filter = 'blur(1.8px)';
      g2.drawImage(rf, feetX - 90, feetY - 185);
      g2.filter = 'blur(0.6px)';
      g2.drawImage(fig, feetX - 90, feetY - 185);
      g2.restore();
    },
  });

  items.sort((a, b) => b.z - a.z);

  // ------------------------------------------------------------------ base ground (street, quay wall)
  const bbox = (pts: Pt[]): [number, number, number, number] => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    return [Math.max(0, x0), Math.max(0, y0), Math.min(W, x1) - Math.max(0, x0), Math.min(H, y1) - Math.max(0, y0)];
  };
  const ground = (G2: G, m: number, mirrorOnly: boolean): void => {
    for (const s of [-1, 1]) {
      // wall face
      const wall: Pt[] = [pj(s * XQ, 0, ZFAR, m), pj(s * XQ, 0, 5, m), pj(s * XQ, ST, 5, m), pj(s * XQ, ST, ZFAR, m)];
      G2.fillStyle = linG(G2, 0, VY, 0, H, [[0, '#802c70'], [0.3, '#1a1028'], [1, '#08050f']]);
      poly(G2, wall); G2.fill();
      if (mirrorOnly) continue;
      // street surface
      const st: Pt[] = [pj(s * XQ, ST, ZFAR, m), pj(s * XF, ST, ZFAR, m), pj(s * XF, ST, 5, m), pj(s * XQ, ST, 5, m)];
      G2.fillStyle = linG(G2, 0, VY, 0, H, [[0, '#a04490'], [0.07, '#3a1c48'], [0.3, '#120a20'], [1, '#05030c']]);
      poly(G2, st); G2.fill();
      G2.save();
      poly(G2, st); G2.clip();
      mottlePat.setTransform(new DOMMatrix().scale(1.6));
      G2.fillStyle = mottlePat; G2.globalAlpha = 0.5;
      G2.fillRect(...bbox(st));
      // wet sheen toward the vanishing point
      spot(G2, VX + s * 120, VY + 40, 420, '#ff8cc8', 0.3, 0.3);
      G2.restore();
      // quay-edge lip
      G2.fillStyle = rgba('#ffb0dc', 0.08);
      poly(G2, [pj(s * XQ, ST, ZFAR, m), pj(s * (XQ + 0.5), ST, ZFAR, m), pj(s * (XQ + 0.5), ST, 5, m), pj(s * XQ, ST, 5, m)]);
      G2.fill();
    }
  };
  const run = (G2: G, gl: G, m: number): void => {
    for (const it of items) it.draw(G2, gl, m);
  };

  // ---- main frame: sky, ground
  g.drawImage(sky, 0, 0, W, VY + 4);
  ground(g, 1, false);

  // ---- water: flipped sky + mirrored scene, blurred, rippled, darkened
  const wc = canvas(W / 2, H / 2);
  const wg = ctx(wc);
  wg.scale(0.5, 0.5);
  wg.fillStyle = linG(wg, 0, VY, 0, H, [[0, '#a04490'], [0.12, '#2a1450'], [0.4, '#0a0620'], [1, '#03020a']]);
  wg.fillRect(0, VY, W, H - VY);
  wg.save();
  wg.translate(0, 2 * VY);
  wg.scale(1, -1);
  wg.globalAlpha = 0.5;
  wg.drawImage(sky, 0, 0, W, VY + 4);
  wg.restore();
  ground(wg, -1, true);
  const glW: GlowLayer = glowLayer(0.25);
  run(wg, glW.g, -1);
  addGlow(wg, glW, [[10, 0.7]]);
  {
    const gs = blurred(glW.c, 1, 1.2);
    wg.save();
    wg.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 9; i++) { wg.globalAlpha = 0.5 / (1 + i * 0.5); wg.drawImage(gs, 0, i * 16, W, H); }
    wg.restore();
  }
  // soften and break up
  const soft = blurred(wc, 1, 1.5);
  wg.save();
  wg.setTransform(1, 0, 0, 1, 0, 0);
  wg.clearRect(0, 0, wc.width, wc.height);
  wg.drawImage(soft, 0, 0);
  wg.restore();
  ripple(wc, VY / 2, (y) => 0.6 + (y - VY / 2) * 0.022, 12, 3, 0.12);
  wg.fillStyle = linG(wg, 0, VY, 0, H, [[0, rgba('#02010a', 0.3)], [0.4, rgba('#02010a', 0.5)], [1, rgba('#02010a', 0.4)]]);
  wg.fillRect(0, VY, W, H - VY);
  // soft horizontal ripple highlights, denser and wider toward the viewer
  wg.save();
  wg.globalCompositeOperation = 'lighter';
  const spr = (c: string): HTMLCanvasElement => {
    const sp = canvas(128, 8);
    const sx = ctx(sp);
    sx.translate(64, 4);
    sx.scale(1, 4 / 64);
    sx.fillStyle = radG(sx, 0, 0, 64, [[0, rgba(c, 1)], [0.4, rgba(c, 0.4)], [1, rgba(c, 0)]]);
    sx.fillRect(-64, -64, 128, 128);
    return sp;
  };
  const sprs = [spr('#ff7ac0'), spr('#4de0d4')];
  for (let i = 0; i < 150; i++) {
    const y = VY + 6 + Math.pow(R(), 1.7) * (H - VY - 8);
    const k = (y - VY) / (H - VY);
    const hw = ((y - VY) / E) * XQ;
    const x = VX + R.r(-1, 1) * hw * 0.95;
    wg.globalAlpha = 0.1 + k * 0.2;
    const w = 50 + k * 260, hh = 3 + k * 10;
    wg.drawImage(sprs[i % 2], x - w / 2, y - hh / 2, w, hh);
  }
  wg.restore();
  const clip = new Path2D();
  const L: Pt[] = [], Rr: Pt[] = [];
  for (const z of [ZFAR, 200, 60, 5]) { L.push(pj(-XQ, 0, z, 1)); Rr.push(pj(XQ, 0, z, 1)); }
  [...L, ...Rr.reverse()].forEach((p, i) => (i ? clip.lineTo(p[0], p[1]) : clip.moveTo(p[0], p[1])));
  clip.closePath();
  g.save();
  g.clip(clip);
  g.drawImage(wc, 0, 0, W, H);
  g.restore();

  // ---- scene items, far to near
  const glM: GlowLayer = glowLayer(0.25);
  run(g, glM.g, 1);
  addGlow(g, glM, [[8, 0.55], [32, 0.5]]);

  // ---- atmosphere: light shafts from the horizon, rain mist
  const sh = canvas(W / 4, H / 4);
  const shg = ctx(sh);
  shg.scale(0.25, 0.25);
  for (const [ang, wd, a] of [[-0.9, 0.12, 0.2], [-0.5, 0.08, 0.16], [-0.15, 0.1, 0.18], [0.3, 0.07, 0.15], [0.7, 0.1, 0.18], [1.05, 0.12, 0.14]] as Array<[number, number, number]>) {
    const ex = VX + Math.tan(ang) * 700, ey = -120;
    shg.fillStyle = linG(shg, VX, VY - 30, ex, ey, [[0, rgba('#ffc8e8', a)], [1, rgba('#ff80c0', 0)]]);
    poly(shg, [[VX - 10, VY - 30], [VX + 10, VY - 30], [ex + wd * 900, ey], [ex - wd * 900, ey]]);
    shg.fill();
  }
  const shb = blurred(sh, 1, 5);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.32;
  g.drawImage(shb, 0, 0, W, H);
  g.restore();
  const mist = tintMask(cloudTexture(9, W / 4, H / 4, { contrast: 1.7, stretch: 0.25 }), '#d8b8f0');
  g.save();
  g.globalAlpha = 0.03;
  g.drawImage(mist, 0, 0, W, H);
  g.restore();
  // horizon core: the brightest area of the frame
  spot(g, VX, VY + 4, 230, '#fff0f8', 0.45, 0.4);

  // ------------------------------------------------------------------ grade
  bloom(out, { alpha: 0.28, pre: 'brightness(0.85) contrast(2.4)', blur: 22 });
  g.fillStyle = linG(g, 0, 0, 0, H, [[0, rgba('#1a1060', 0.06)], [0.5, rgba('#ff80c0', 0.0)], [1, rgba('#2a1860', 0.1)]]);
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(VX, H * 0.5);
  g.scale(1, 0.5);
  g.fillStyle = radG(g, 0, 0, 1300, [[0, 'rgba(8,4,24,0)'], [0.55, 'rgba(8,4,24,0)'], [1, 'rgba(2,1,8,0.55)']]);
  g.fillRect(-1300, -1000, 2600, 2000);
  g.restore();
}
