// Neonregen: Amsterdam, 2091. A rain-soaked canal at night, seen over the shoulder of a figure
// with a lit umbrella. Neon blade signs on the canal houses, a lit three-arch bridge, megatowers
// in the haze, reflections in the canal and in the wet cobbles.
import {
  G, H, W, Pt, SANS, Rng,
  addGlow, blurred, canvas, cloudTexture, ctx, fillPoly, finish, glowLayer, linG, litByScene, makeRng,
  mix, poly, radG, rgba, ripple, smearV, smoothPath, spot, bloom,
} from './kit';
import { Cam, House, gableProfile, proj, quadX, quadZ, Gable } from './persp';

const XF = 18;      // facade plane |X|
const XQ = 11;      // quay edge |X|
const ST = 1.4;     // street height above water
const ZB = 45;      // bridge front face
const ZB1 = 52;     // bridge back face

// distance haze: deep violet up close, warm magenta-pink toward the horizon glow
const fogAt = (Z: number): [string, number] => [mix('#2a1846', '#a8408a', Math.min(1, Math.max(0, (Z - 18) / 260))), Math.min(0.94, 1 - Math.exp(-(Z - 6) / 78))];
const WIN = ['#ffb468', '#ffd7a0', '#5ff0e0', '#ff5fae', '#8fb0ff'];

interface Item { z: number; draw: (g: G, cam: Cam, glow: G | null) => void }
interface Sign { side: -1 | 1; z: number; h0: number; h1: number; text: string; color: string; core: string }

export function paintNeonregen(out: HTMLCanvasElement): void {
  const R = makeRng('neonregen-2091');
  const g = ctx(out);
  const base: Cam = { vx: 900, vy: 386, f: 1500, eye: 3.0, cx: -11.5, mirror: false };
  const camN: Cam = { ...base };
  const camW: Cam = { ...base, mirror: true, hm: 0 };
  const camS: Cam = { ...base, mirror: true, hm: ST };
  const { vx, vy } = base;

  // ---------------------------------------------------------------- sky
  const sky = canvas();
  const sg = ctx(sky);
  sg.fillStyle = linG(sg, 0, 0, 0, H, [
    [0, '#04070f'], [0.18, '#0d0c22'], [0.32, '#27164a'], [0.4, '#6a2468'], [vy / H, '#d2468f'], [vy / H + 0.04, '#e06aa6'], [1, '#e06aa6'],
  ]);
  sg.fillRect(0, 0, W, H);
  // the city glow behind the bridge, and a teal wash from the hologram
  spot(sg, 1260, vy - 30, 900, '#ff3d9a', 0.55, 0.42);
  spot(sg, 1200, vy - 8, 460, '#ffd2e8', 0.5, 0.34);
  spot(sg, 1560, 150, 520, '#1fd1c1', 0.32, 0.7);
  // low clouds: dark tops, pink undersides
  const cl = cloudTexture(77, W, Math.round(H * 0.55), { contrast: 2.6, stretch: 0.55 });
  const cg = ctx(cl);
  cg.globalCompositeOperation = 'source-in';
  cg.fillStyle = linG(cg, 0, 0, 0, cl.height, [[0, '#05060e'], [0.5, '#1b1032'], [1, '#7a2a6e']]);
  cg.fillRect(0, 0, W, cl.height);
  sg.globalAlpha = 0.85;
  sg.drawImage(cl, 0, -20);
  sg.globalAlpha = 1;
  // megatowers in the haze: drawn on their own layer, softened, so the far city is low-contrast
  const tl = canvas(W / 2, H / 2);
  const tg = ctx(tl);
  tg.scale(0.5, 0.5);
  const towers: Array<[number, number, number, number]> = [[930, 70, 200, 0.55], [1010, 56, 120, 0.5], [1110, 90, 60, 0.6], [1240, 70, 170, 0.7], [1395, 118, 30, 0.8], [1545, 150, 95, 0.95], [1720, 80, 140, 0.8], [1830, 120, 210, 0.9], [1960, 110, 150, 0.6]];
  for (const [tx, tw, top, k] of towers) {
    tg.fillStyle = linG(tg, 0, top, 0, vy, [[0, `rgba(44,24,72,${0.0})`], [0.12, `rgba(44,24,72,${0.7 * k})`], [0.6, `rgba(70,30,92,${k})`], [1, `rgba(150,52,126,${k})`]]);
    tg.fillRect(tx - tw / 2, top, tw, vy - top + 4);
    tg.fillRect(tx - tw * 0.32, top - 60, tw * 0.64, 70);
    tg.fillStyle = linG(tg, tx - tw / 2, 0, tx + tw / 2, 0, [[0, 'rgba(255,90,170,0.0)'], [0.85, 'rgba(255,90,170,0)'], [1, `rgba(255,120,190,${0.3 * k})`]]);
    tg.fillRect(tx - tw / 2, top, tw, vy - top);
    for (let y = top + 14; y < vy - 6; y += R.r(14, 26)) {
      if (R.chance(0.5)) continue;
      tg.fillStyle = rgba(R.pick(WIN), R.r(0.1, 0.28) * k);
      const x = tx - tw / 2 + R.r(4, tw - 14);
      tg.fillRect(x, y, R.r(5, 12), 6);
    }
  }
  sg.drawImage(blurred(tl, 1, 1.4), 0, 0, W, H);
  for (const [tx, , top] of towers) spot(sg, tx, top - 128, 14, '#ff2a2a', 0.45);
  // giant hologram billboard on the tallest tower, soft and glowing
  const hx = 1545, hy0 = 92, hy1 = 300;
  spot(sg, hx, (hy0 + hy1) / 2, 260, '#1fd1c1', 0.35, 1.1);
  sg.fillStyle = linG(sg, 0, hy0, 0, hy1, [[0, 'rgba(31,209,193,0.5)'], [1, 'rgba(31,209,193,0.18)']]);
  sg.fillRect(hx - 46, hy0, 92, hy1 - hy0);
  sg.save();
  sg.font = `800 30px ${SANS}`;
  sg.textAlign = 'center';
  sg.fillStyle = 'rgba(220,255,250,0.9)';
  'ONTHOUD'.split('').forEach((ch, i) => sg.fillText(ch, hx, hy0 + 34 + i * 28.5));
  sg.restore();
  // flying traffic: soft lights only
  for (let i = 0; i < 9; i++) {
    const x = R.r(960, 1900), y = R.r(120, 330);
    spot(sg, x, y, R.r(6, 12), R.chance(0.5) ? '#ffe0f0' : '#ff5a5a', 0.7);
  }
  // haze over the towers
  sg.fillStyle = linG(sg, 0, 0, 0, vy, [[0, 'rgba(20,12,40,0)'], [0.55, 'rgba(120,40,110,0.18)'], [1, 'rgba(230,110,170,0.55)']]);
  sg.fillRect(0, 0, W, vy);
  // ---------------------------------------------------------------- the world
  const items: Item[] = [];
  const houses: House[] = [];
  const signs: Sign[] = [
    { side: -1, z: 17.5, h0: 5.2, h1: 15, text: 'HOTEL', color: '#ff3d9a', core: '#ffd1e6' },
    { side: -1, z: 29, h0: 4.8, h1: 10.5, text: 'KOFFIE', color: '#1fd1c1', core: '#d8fffb' },
    { side: -1, z: 52, h0: 4.6, h1: 15.5, text: 'GEHEUGEN', color: '#ff3d9a', core: '#ffe0ef' },
    { side: -1, z: 84, h0: 5, h1: 11, text: 'BAR', color: '#ffb02e', core: '#fff0c8' },
    { side: -1, z: 130, h0: 5, h1: 13, text: 'APOTHEEK', color: '#1fd1c1', core: '#d8fffb' },
    { side: 1, z: 64, h0: 4.8, h1: 13, text: 'KAMERS', color: '#1fd1c1', core: '#d8fffb' },
    { side: 1, z: 96, h0: 5, h1: 12, text: 'NACHT', color: '#ff3d9a', core: '#ffd1e6' },
    { side: 1, z: 150, h0: 5, h1: 11, text: 'RAMEN', color: '#ffb02e', core: '#fff0c8' },
    { side: 1, z: 220, h0: 5, h1: 12, text: 'HOTEL', color: '#ff3d9a', core: '#ffd1e6' },
  ];
  const gables: Gable[] = ['step', 'neck', 'bell', 'spout', 'cornice', 'neck', 'bell', 'block', 'step'];
  const cols = ['#0c1220', '#130f1c', '#0b1519', '#18111c', '#0f1726', '#1a1214'];
  for (const side of [-1, 1] as const) {
    let z = side === -1 ? 4 : ZB1 + 0.5;
    while (z < 430) {
      if (side === -1 && z > ZB - 4 && z < ZB1 + 0.5) { z = ZB1 + 0.5; continue; }
      const wd = R.r(5.4, 9.2);
      const floors = R.i(4, 5);
      const he = ST + 0.8 + floors * R.r(2.9, 3.3);
      const cc = wd > 7.4 ? 3 : 2;
      const lit = Array.from({ length: floors * cc }, () => (R.chance(z < 60 ? 0.34 : 0.42) ? 1 + Math.min(4, Math.floor(Math.pow(R(), 1.3) * 5)) : 0));
      houses.push({ side, z0: z, wd, base: ST, he, hg: R.r(3.6, 6.4), gable: R.pick(gables), color: R.pick(cols), lit, floors, cols: cc });
      z += wd + (R.chance(0.06) ? R.r(1, 3) : 0.04);
    }
  }
  for (const hs of houses) {
    items.push({ z: hs.z0 + hs.wd, draw: (gg, cam, gl) => drawHouse2(gg, cam, hs, gl, R) });
  }
  // shopfronts on the left, ground floor, bright
  const shops: Array<[number, number, string, string]> = [[23, 6.5, '#ffb468', '#ff8a3a'], [33.5, 7, '#c8fff7', '#1fd1c1'], [41, 3.6, '#ff8cc6', '#ff3d9a'], [62, 6, '#ffd7a0', '#ff9b50']];
  for (const [z0, wd, c1, c2] of shops) {
    items.push({ z: z0 + wd - 0.01, draw: (gg, cam, gl) => {
      const X = -XF;
      const q: Pt[] = [proj(cam, X, ST + 0.25, z0 + 0.3), proj(cam, X, ST + 2.7, z0 + 0.3), proj(cam, X, ST + 2.7, z0 + wd - 0.3), proj(cam, X, ST + 0.25, z0 + wd - 0.3)];
      const [fog, ft] = fogAt(z0);
      const a = cam.mirror ? 0.75 : 1;
      poly(gg, q);
      const top = Math.min(q[1][1], q[2][1]), bot = Math.max(q[0][1], q[3][1]);
      gg.fillStyle = linG(gg, 0, top, 0, bot, [[0, rgba(mix(mix(c1, '#3a1a30', 0.3), fog, ft * 0.5), a)], [1, rgba(mix(mix(c2, '#2a1020', 0.25), fog, ft * 0.5), a)]]);
      gg.fill();
      // mullions and a silhouette or two inside
      gg.strokeStyle = 'rgba(10,8,16,0.55)';
      gg.lineWidth = Math.max(1, 1500 * 0.1 / z0);
      for (let k = 1; k < 4; k++) {
        const u = z0 + 0.3 + ((wd - 0.6) * k) / 4;
        const p0 = proj(cam, X, ST + 0.25, u), p1 = proj(cam, X, ST + 2.7, u);
        gg.beginPath(); gg.moveTo(p0[0], p0[1]); gg.lineTo(p1[0], p1[1]); gg.stroke();
      }
      // fascia sign band
      const band: Pt[] = [proj(cam, X, ST + 2.85, z0 + 0.3), proj(cam, X, ST + 3.3, z0 + 0.3), proj(cam, X, ST + 3.3, z0 + wd - 0.3), proj(cam, X, ST + 2.85, z0 + wd - 0.3)];
      fillPoly(gg, band, rgba(c2, 0.75 * a));
      if (gl) {
        poly(gl, q); gl.fillStyle = rgba(c2, cam.mirror ? 0.2 : 0.14); gl.fill(); poly(gl, band); gl.fill();
        const mx = (q[0][0] + q[2][0]) / 2, my = (q[0][1] + q[2][1]) / 2;
        spot(gl, mx, my, (bot - top) * 1.1, c2, cam.mirror ? 0.1 : 0.16, 0.8);
      }
    } });
  }
  // blade signs: neon boxes sticking out of the facades, facing us
  for (const s of signs) {
    items.push({ z: s.z - 0.02, draw: (gg, cam, gl) => drawSign(gg, cam, s, gl) });
  }
  // bridge
  items.push({ z: ZB + 0.01, draw: (gg, cam, gl) => drawBridge(gg, cam, gl) });
  // quay walls (right side, the left one faces away from us) and street surfaces
  items.push({ z: 600, draw: (gg, cam) => {
    const P = (X: number, h: number, Z: number) => proj(cam, X, h, Z);
    // right street + wall, behind and in front of the bridge as one long strip
    const yh = P(XQ, ST, 600)[1], yb = P(XQ, ST, 8)[1];
    const wallG = linG(gg, 0, yh, 0, yb, [[0, '#7a2f78'], [0.35, '#2a1838'], [1, '#0c0812']]);
    fillPoly(gg, [P(XQ, 0, 8), P(XQ, ST, 8), P(XQ, ST, 600), P(XQ, 0, 600)], wallG);
    fillPoly(gg, [P(XQ, ST, 8), P(XF, ST, 8), P(XF, ST, 600), P(XQ, ST, 600)], linG(gg, 0, yh, 0, yb, [[0, '#8a3484'], [0.3, '#3a2150'], [1, '#150e1e']]));
  } });
  // hazes between depth planes
  for (const [hz, a] of [[320, 0.35], [170, 0.28], [95, 0.2]] as Array<[number, number]>) {
    items.push({ z: hz, draw: (gg, cam) => {
      const y = cam.mirror ? vy + 6 : vy - 6;
      const h = 1500 * 12 / hz;
      gg.fillStyle = linG(gg, 0, y - (cam.mirror ? -h : h), 0, y, [[0, 'rgba(210,80,150,0)'], [1, `rgba(220,95,160,${a})`]]);
      if (cam.mirror) gg.fillRect(0, y, W, h); else gg.fillRect(0, y - h, W, h + 8);
    } });
  }
  // classic street lamp on the quay
  const lampZ = 24, lampX = -12.1;
  items.push({ z: lampZ, draw: (gg, cam, gl) => {
    const b = proj(cam, lampX, ST, lampZ), t = proj(cam, lampX, ST + 4.4, lampZ);
    const s = cam.f / lampZ;
    gg.strokeStyle = '#07060b';
    gg.lineWidth = 0.13 * s;
    gg.beginPath(); gg.moveTo(b[0], b[1]); gg.lineTo(t[0], t[1]); gg.stroke();
    gg.lineWidth = 0.22 * s;
    gg.beginPath(); gg.moveTo(b[0], b[1]); gg.lineTo(b[0], b[1] + (cam.mirror ? 0.5 : -0.5) * s); gg.stroke();
    const lx = t[0], ly = t[1] + (cam.mirror ? -0.15 : 0.15) * s;
    gg.fillStyle = cam.mirror ? 'rgba(255,214,160,0.7)' : '#ffe6c0';
    gg.beginPath(); gg.ellipse(lx, ly + (cam.mirror ? -0.2 : 0.2) * s, 0.16 * s, 0.28 * s, 0, 0, Math.PI * 2); gg.fill();
    gg.fillStyle = '#07060b';
    gg.fillRect(lx - 0.22 * s, ly - (cam.mirror ? -0.08 : 0.08) * s - 0.04 * s, 0.44 * s, 0.08 * s);
    if (gl) spot(gl, lx, ly + 0.2 * s, 0.9 * s, '#ffd29a', cam.mirror ? 0.5 : 1);
  } });
  // Amsterdammertjes along the quay edge
  for (let z = 7; z < 44; z += 2.3) {
    items.push({ z, draw: (gg, cam) => {
      const b = proj(cam, -XQ - 0.35, ST, z), t = proj(cam, -XQ - 0.35, ST + 0.85, z);
      const s = cam.f / z;
      gg.fillStyle = cam.mirror ? '#0e0910' : '#1c0d10';
      gg.fillRect(b[0] - 0.07 * s, Math.min(b[1], t[1]), 0.14 * s, Math.abs(t[1] - b[1]));
      gg.fillStyle = 'rgba(255,90,170,0.35)';
      gg.fillRect(b[0] - 0.07 * s, Math.min(b[1], t[1]), 0.03 * s, Math.abs(t[1] - b[1]));
    } });
  }
  // the figure: big, on the left third, standing on the quay
  const FZ = 6, FX = -12.3;
  items.push({ z: FZ, draw: (gg, cam, gl) => { if (cam.mirror) drawFigure(gg, cam, FX, FZ, gl); } });

  items.sort((a, b) => b.z - a.z);
  // ---------------------------------------------------------------- water (mirror in h = 0)
  const water = canvas(W / 2, H / 2);
  const wg = ctx(water);
  wg.scale(0.5, 0.5);
  wg.fillStyle = linG(wg, 0, vy, 0, H, [[0, '#5a2462'], [0.12, '#1c0f2e'], [1, '#07040e']]);
  wg.fillRect(0, vy, W, H - vy);
  wg.save();
  wg.translate(0, 2 * vy);
  wg.scale(1, -1);
  wg.drawImage(sky, 0, 0);
  wg.restore();
  const wglow = glowLayer(0.25);
  for (const it of items) it.draw(wg, camW, wglow.g);
  addGlow(wg, wglow, [[10, 0.8], [40, 0.6]]);
  wg.setTransform(1, 0, 0, 1, 0, 0);
  smearV(water, 2.6, vy / 2);
  ripple(water, vy / 2, (y) => 0.8 + Math.pow((y - vy / 2) / (H / 2 - vy / 2), 1.2) * 4.5, 4242, 3, 0.045);
  {
    // soften the mirror, then add soft glints and dark swells (no dashes)
    const soft = blurred(water, 0.5, 2.4);
    wg.clearRect(0, 0, water.width, water.height);
    wg.drawImage(soft, 0, 0, water.width, water.height);
    wg.scale(0.5, 0.5);
    const wr = makeRng('nr-water');
    for (let i = 0; i < 26; i++) {
      const k = Math.pow(wr(), 1.3), y = vy + 10 + k * (H - vy - 10), x = wr.r(0, W);
      spot(wg, x, y, wr.r(60, 200) * (0.5 + k), '#03010a', 0.3, 0.07 + 0.05 * k);
    }
    wg.save();
    wg.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const k = Math.pow(wr(), 1.2), y = vy + 8 + k * (H - vy - 10), x = wr.r(900, W);
      spot(wg, x, y, wr.r(30, 110) * (0.6 + k * 1.2), wr.pick(['#ff3d9a', '#1fd1c1', '#ffb02e', '#ff5fae']), 0.26 + 0.24 * wr(), 0.09 + 0.04 * k);
    }
    wg.restore();
    wg.scale(2, 2);
  }
  // water colour: deep, slightly teal, darker toward us
  wg.save();
  wg.scale(0.5, 0.5);
  wg.globalCompositeOperation = 'multiply';
  wg.fillStyle = linG(wg, 0, vy, 0, H, [[0, '#f0e0f4'], [0.25, '#b0a0cc'], [1, '#5a6a8c']]);
  wg.fillRect(0, vy, W, H - vy);
  wg.restore();
  // ---------------------------------------------------------------- compose: sky, water, world
  g.drawImage(sky, 0, 0);
  g.save();
  g.beginPath(); g.rect(0, vy + 1, W, H); g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(water, 0, 0, W, H);
  g.restore();

  // neon colour pooling on the canal, soft and patchy
  {
    const cr2 = makeRng('nr-pool');
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.beginPath(); g.rect(0, vy + 1, W, H); g.clip();
    for (let i = 0; i < 40; i++) {
      const y = vy + 14 + Math.pow(cr2(), 1.3) * (H - vy - 20), k = (y - vy) / (H - vy);
      const x = cr2.r(950, W);
      g.save();
      g.translate(x, y); g.scale(1, 0.07 + 0.05 * k);
      g.fillStyle = radG(g, 0, 0, cr2.r(60, 190) * (0.6 + k), [[0, rgba(cr2.pick(['#ff3d9a', '#1fd1c1', '#ffb02e', '#ff5fae']), 0.22)], [1, 'rgba(0,0,0,0)']]);
      g.fillRect(-400, -400, 800, 800);
      g.restore();
    }
    g.restore();
  }

  const glow = glowLayer(0.25);
  // street surface (left), then its puddle reflections
  const streetQ = (cam: Cam): Pt[] => [proj(cam, -XF, ST, 2), proj(cam, -XQ, ST, 2), proj(cam, -XQ, ST, 700), proj(cam, -XF, ST, 700)];
  fillPoly(g, streetQ(camN), linG(g, 0, vy, 0, H, [[0, '#8a3484'], [0.12, '#3a1f54'], [0.5, '#22143a'], [1, '#1a0f2c']]));
  {
    const refl = canvas(W / 2, H / 2);
    const rg = ctx(refl);
    rg.scale(0.5, 0.5);
    const rglow = glowLayer(0.25);
    for (const it of items) if (it.z < 90) it.draw(rg, camS, rglow.g);
    addGlow(rg, rglow, [[12, 0.9], [36, 0.7]]);
    rg.setTransform(1, 0, 0, 1, 0, 0);
    smearV(refl, 2, vy / 2);
    ripple(refl, vy / 2, (y) => 0.6 + ((y - vy / 2) / (H / 2 - vy / 2)) * 2.5, 77, 3, 0.04);
    const reflS = blurred(refl, 0.5, 1.2);
    const pm = cloudTexture(313, W / 2, H / 2, { contrast: 3.2, stretch: 0.35 });
    const pg = ctx(pm);
    pg.globalCompositeOperation = 'source-in';
    pg.drawImage(reflS, 0, 0);
    g.save();
    poly(g, streetQ(camN));
    g.clip();
    g.globalAlpha = 0.34;
    g.drawImage(reflS, 0, 0, W, H);
    g.globalAlpha = 0.85;
    g.drawImage(pm, 0, 0, W, H);
    g.globalAlpha = 1;
    // wet sheen toward the light, and soft pools of colour on the cobbles
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = radG(g, 700, H, 900, [[0, 'rgba(140,50,110,0.32)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(0, vy, W, H - vy);
    const cr = makeRng('cobbles');
    for (let i = 0; i < 14; i++) {
      const y = vy + 40 + Math.pow(cr(), 0.8) * (H - vy - 40), k = (y - vy) / (H - vy);
      spot(g, cr.r(0, 1000), y, cr.r(80, 220) * (0.5 + k), cr.pick(['#ff3d9a', '#1fd1c1', '#ffb468']), 0.12, 0.1 + 0.05 * k);
    }
    g.restore();
  }

  // world, in three depth planes: far ones are soft, near ones crisp
  const planes: Array<[number, number, number]> = [[500, 1e9, 0], [130, 500, 1.7], [0, 130, 0]];
  for (const [z0, z1, bl] of planes) {
    if (bl === 0) { for (const it of items) if (it.z >= z0 && it.z < z1) it.draw(g, camN, glow.g); continue; }
    const lay = canvas(W / 2, H / 2);
    const lg = ctx(lay);
    lg.scale(0.5, 0.5);
    for (const it of items) if (it.z >= z0 && it.z < z1) it.draw(lg, camN, glow.g);
    g.drawImage(blurred(lay, 0.5, bl * 0.9), 0, 0, W, H);
  }

  // volumetric shafts: soft fans of light falling from the signs, lamp and hologram
  {
    const sh = glowLayer(0.25);
    const fan = (x: number, y: number, len: number, spread: number, col: string, a: number, lean = 0) => {
      const g2 = sh.g;
      g2.fillStyle = linG(g2, 0, y, 0, y + len, [[0, rgba(col, a)], [1, rgba(col, 0)]]);
      poly(g2, [[x - 6, y], [x + 6, y], [x + lean + spread, y + len], [x + lean - spread, y + len]]);
      g2.fill();
    };
    const sg1 = quadZ(camN, 29, -XF, -(XF - 1.35), 4.8, 10.5), sg2 = quadZ(camN, 17.5, -XF, -(XF - 1.35), 5.2, 15);
    const sg3 = quadZ(camN, 52, -XF, -(XF - 1.35), 4.6, 15.5);
    fan((sg1[0][0] + sg1[2][0]) / 2, sg1[0][1], 520, 130, '#1fd1c1', 0.3, 40);
    fan((sg2[0][0] + sg2[2][0]) / 2, sg2[0][1], 560, 190, '#ff3d9a', 0.26, 80);
    fan((sg3[0][0] + sg3[2][0]) / 2, sg3[0][1], 330, 70, '#ff5fae', 0.4, 30);
    const lt = proj(camN, lampX, ST + 4.25, lampZ);
    fan(lt[0], lt[1], 380, 150, '#ffd29a', 0.35);
    fan(hx, hy1, 130, 120, '#1fd1c1', 0.3);
    addGlow(g, sh, [[26, 0.6]]);
  }
  // halos around the hottest lights
  {
    const lt = proj(camN, lampX, ST + 4.25, lampZ);
    spot(glow.g, lt[0], lt[1], 110, '#ffd29a', 0.5);
    spot(glow.g, 1560, 190, 300, '#1fd1c1', 0.18, 1.3);
  }
  addGlow(g, glow, [[3, 0.9], [8, 1.0], [26, 0.9], [90, 0.65], [220, 0.3]]);

  // low mist hugging the canal and the street
  {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = linG(g, 0, vy - 40, 0, vy + 90, [[0, 'rgba(200,70,150,0)'], [0.5, 'rgba(225,95,165,0.3)'], [1, 'rgba(150,50,120,0)']]);
    g.fillRect(0, vy - 40, W, 130);
    g.restore();
  }

  drawFigure(g, camN, FX, FZ, null);

  // ---------------------------------------------------------------- grade
  finish(out, {
    seed: 2091, bloom: 0.42, bloomPre: 'brightness(0.8) contrast(2.8)', bloomBlur: 44,
    highlights: '#ff5fae', shadows: '#0f6f74', gradeAlpha: 0.3,
    lift: '#010206', vignette: 0.8, vx: 950, vy: 420, grain: 0,
  });
  {
    g.save();
    g.filter = 'contrast(1.16) brightness(0.94) saturate(1.2)';
    g.drawImage(out, 0, 0);
    g.restore();
  }
}

// ------------------------------------------------------------------------------------------
/** Canal house: vertical-gradient facade, soft edge light, glowing windows. */
function drawHouse2(g: G, c: Cam, hs: House, gl: G | null, rnd: Rng): void {
  const X = hs.side * XF;
  const zm = hs.z0 + hs.wd / 2;
  const [fog, ft] = fogAt(zm);
  const prof = gableProfile(hs.gable, hs.wd, hs.base, hs.he, hs.hg).map(([u, h]) => proj(c, X, h, hs.z0 + u));
  const yB = proj(c, X, hs.base, zm)[1], yT = proj(c, X, hs.he + hs.hg * 0.5, zm)[1];
  const body = mix(hs.color, fog, ft);
  poly(g, prof);
  g.fillStyle = zm > 140 && c.mirror ? body : linG(g, 0, yT, 0, yB, [[0, mix(body, '#05040a', 0.35 * (1 - ft))], [0.55, body], [1, mix(mix(body, '#7a2c78', 0.3), fog, ft * 0.5)]]);
  g.fill();
  if (!c.mirror) {
    // neon bounce light along the near pilaster
    const e = quadX(c, X, hs.z0, hs.z0 + 0.45, hs.base, hs.he);
    poly(g, e);
    g.fillStyle = linG(g, 0, yT, 0, yB, [[0, 'rgba(255,110,190,0)'], [1, rgba(mix('#ff6ab4', fog, ft), 0.3 * (1 - ft * 0.6))]]);
    g.fill();
  }
  const fh = (hs.he - hs.base - 0.6) / hs.floors;
  const far = zm > 260;
  for (let fl = 0; fl < hs.floors; fl++) {
    for (let k = 0; k < hs.cols; k++) {
      const li = hs.lit[fl * hs.cols + k];
      const uc = (hs.wd * (k + 0.5)) / hs.cols;
      const ww = Math.min(1.15, (hs.wd / hs.cols) * 0.55);
      const wh = fh * (fl === 0 ? 0.62 : 0.56);
      const h0 = hs.base + 0.4 + fl * fh + fh * 0.18;
      const q = quadX(c, X, hs.z0 + uc - ww / 2, hs.z0 + uc + ww / 2, h0, h0 + wh);
      if (far && !li) continue;
      if (li) {
        const col = WIN[li - 1];
        const a = c.mirror ? 0.55 : 0.92;
        const ya = Math.min(q[0][1], q[1][1]), yb = Math.max(q[0][1], q[1][1]);
        poly(g, q);
        g.fillStyle = zm < 70 ? linG(g, 0, ya, 0, yb, [[0, rgba(mix(col, fog, ft * 0.7), a * 0.7)], [1, rgba(mix(col, '#fff4e0', 0.25), a)]]) : rgba(mix(col, fog, ft * 0.7), a * 0.85);
        g.fill();
        if (!far && !c.mirror && zm < 110) {
          const m0 = proj(c, X, h0 + wh * 0.62, hs.z0 + uc - ww / 2), m1 = proj(c, X, h0 + wh * 0.62, hs.z0 + uc + ww / 2);
          g.strokeStyle = rgba('#0a0d12', 0.35);
          g.lineWidth = Math.max(0.6, (c.f * 0.06) / zm);
          g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke();
        }
        if (gl) {
          poly(gl, q); gl.fillStyle = rgba(col, (c.mirror ? 0.35 : 0.8) * (1 - ft * 0.6)); gl.fill();
        }
      } else {
        poly(g, q);
        g.fillStyle = rgba(fog, 0.14 + rnd() * 0.08);
        g.fill();
      }
    }
  }
}

function drawSign(g: G, cam: Cam, s: Sign, gl: G | null): void {
  const X0 = s.side * XF, X1 = s.side * (XF - 1.35);
  const q = quadZ(cam, s.z, X0, X1, s.h0, s.h1);
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0, h = y1 - y0;
  if (x1 < -50 || x0 > W + 50) return;
  const [fog, ft] = fogAt(s.z);
  const fade = 1 - ft * 0.55;
  // backing box with a gradient lit from the tube
  g.fillStyle = linG(g, x0, 0, x1, 0, [[0, mix(mix('#0b0910', s.color, 0.25), fog, ft)], [0.5, mix(mix('#0b0910', s.color, 0.5), fog, ft)], [1, mix(mix('#0b0910', s.color, 0.2), fog, ft)]]);
  g.fillRect(x0, y0, w, h);
  g.strokeStyle = rgba(s.color, 0.95 * fade);
  g.lineWidth = Math.max(1, w * 0.06);
  g.strokeRect(x0 + w * 0.08, y0 + w * 0.08, w * 0.84, h - w * 0.16);
  const n = s.text.length;
  const step = (h - w * 0.3) / n;
  const fs = Math.min(w * 0.72, step * 0.92);
  if (fs > 3) {
    g.save();
    g.font = `800 ${fs}px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = cam.mirror ? rgba(s.color, 0.9 * fade) : mix(s.core, fog, ft * 0.4);
    for (let i = 0; i < n; i++) {
      const cy = y0 + w * 0.15 + step * (i + 0.5);
      if (cam.mirror) { g.save(); g.translate(x0 + w / 2, cy); g.scale(1, -1); g.fillText(s.text[n - 1 - i], 0, 0); g.restore(); }
      else g.fillText(s.text[i], x0 + w / 2, cy);
    }
    g.restore();
  } else {
    g.fillStyle = rgba(s.color, 0.8 * fade);
    g.fillRect(x0 + w * 0.3, y0 + w * 0.2, w * 0.4, h - w * 0.4);
  }
  if (gl) {
    gl.fillStyle = rgba(s.color, (cam.mirror ? 0.45 : 0.8) * fade);
    gl.fillRect(x0 - w * 0.1, y0, w * 1.2, h);
    spot(gl, x0 + w / 2, y0 + h / 2, Math.max(w, h) * 0.8, s.color, (cam.mirror ? 0.2 : 0.4) * fade, 1);
  }
}

function archPts(cam: Cam, cxm: number, half: number, spring: number, crown: number, Z: number, n = 14): Pt[] {
  const pts: Pt[] = [proj(cam, cxm - half, 0, Z), proj(cam, cxm - half, spring, Z)];
  for (let i = 1; i < n; i++) {
    const a = Math.PI - (Math.PI * i) / n;
    pts.push(proj(cam, cxm + Math.cos(a) * half, spring + Math.sin(a) * (crown - spring), Z));
  }
  pts.push(proj(cam, cxm + half, spring, Z), proj(cam, cxm + half, 0, Z));
  return pts;
}
const ARCHES: Array<[number, number, number, number]> = [[-6.6, 2.3, 0.6, 2.0], [0, 3.3, 0.6, 2.95], [6.6, 2.3, 0.6, 2.0]];
const deckH = (X: number) => ST + 2.75 * (1 - Math.pow(X / 13, 2));

function drawBridge(g: G, cam: Cam, gl: G | null): void {
  const [fog, ft] = fogAt(ZB);
  const P = (X: number, h: number, Z = ZB) => proj(cam, X, h, Z);
  // deck top surface (seen slightly from above on the near side)
  const topPts: Pt[] = [];
  for (let X = -XQ - 1; X <= XQ + 1.01; X += 1) topPts.push(P(X, deckH(X)));
  for (let X = XQ + 1; X >= -XQ - 1.01; X -= 1) topPts.push(P(X, deckH(X), ZB1));
  fillPoly(g, topPts, mix('#3a2040', fog, ft));
  // front face with the arches cut out of it
  const face: Pt[] = [P(-XQ - 1, 0)];
  for (const [cxm, half, sp, cr] of ARCHES) face.push(...archPts(cam, cxm, half, sp, cr, ZB));
  face.push(P(XQ + 1, 0));
  for (let X = XQ + 1; X >= -XQ - 1.01; X -= 0.5) face.push(P(X, deckH(X)));
  const yd = P(0, deckH(0))[1], y0b = P(0, 0)[1];
  fillPoly(g, face, linG(g, 0, yd, 0, y0b, [[0, mix('#26142a', fog, ft * 0.85)], [1, mix('#0c060e', fog, ft * 0.9)]]));
  if (gl) for (const [cxm, half, sp, cr] of ARCHES) { const c = P(cxm, (sp + cr) / 2); spot(gl, c[0], c[1], half * cam.f / ZB * 0.9, '#ff5fae', cam.mirror ? 0.15 : 0.3, 0.8); }
  // stone bands
  g.strokeStyle = rgba(mix('#5a2a4a', fog, ft), 0.6);
  g.lineWidth = Math.max(1, cam.f * 0.06 / ZB);
  g.beginPath();
  for (let X = -XQ - 1; X <= XQ + 1.01; X += 0.5) { const p = P(X, deckH(X) - 0.35); X === -XQ - 1 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); }
  g.stroke();
  // railing
  g.strokeStyle = mix('#08060c', fog, ft * 0.8);
  g.lineWidth = Math.max(1, cam.f * 0.05 / ZB);
  g.beginPath();
  for (let X = -XQ - 1; X <= XQ + 1.01; X += 0.5) { const p = P(X, deckH(X) + 1.0); X === -XQ - 1 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); }
  for (let X = -XQ - 1; X <= XQ + 1.01; X += 0.42) { const a = P(X, deckH(X)), b = P(X, deckH(X) + 1.0); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
  g.stroke();
  // bulbs along the arches and the deck edge
  const bulbs: Pt[] = [];
  for (const [cxm, half, sp, cr] of ARCHES) {
    const n = Math.round(half * 4.2);
    for (let i = 0; i <= n; i++) {
      const a = Math.PI - (Math.PI * i) / n;
      bulbs.push(P(cxm + Math.cos(a) * (half + 0.28), sp + Math.sin(a) * (cr - sp + 0.28)));
    }
  }
  for (let X = -XQ - 0.6; X <= XQ + 0.6; X += 0.62) bulbs.push(P(X, deckH(X) - 0.18));
  const bs = Math.max(1.2, cam.f * 0.07 / ZB);
  for (const [x, y] of bulbs) {
    g.fillStyle = cam.mirror ? 'rgba(255,220,170,0.8)' : '#fff1d8';
    g.beginPath(); g.arc(x, y, bs, 0, Math.PI * 2); g.fill();
    if (gl) { gl.fillStyle = cam.mirror ? 'rgba(255,200,140,0.5)' : 'rgba(255,205,150,1)'; gl.beginPath(); gl.arc(x, y, bs * 2.2, 0, Math.PI * 2); gl.fill(); }
  }
  // two bridge lanterns
  for (const X of [-XQ + 0.3, XQ - 0.3]) {
    const b = P(X, deckH(X)), t = P(X, deckH(X) + 3.6);
    g.strokeStyle = mix('#07060b', fog, ft * 0.7);
    g.lineWidth = Math.max(1, cam.f * 0.1 / ZB);
    g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(t[0], t[1]); g.stroke();
    g.fillStyle = cam.mirror ? 'rgba(255,220,170,0.7)' : '#ffeacc';
    g.beginPath(); g.arc(t[0], t[1], Math.max(2, cam.f * 0.2 / ZB), 0, Math.PI * 2); g.fill();
    if (gl) spot(gl, t[0], t[1], cam.f * 1.0 / ZB, '#ffd29a', cam.mirror ? 0.5 : 1);
  }
}

function drawFigure(g: G, cam: Cam, FX: number, FZ: number, gl: G | null): void {
  const s = cam.f / FZ;            // px per metre
  const [fx, fy] = proj(cam, FX, ST, FZ);
  const up = cam.mirror ? 1 : -1;  // screen direction of +h
  const mir = cam.mirror;
  const P = (dx: number, h: number): Pt => [fx + dx * s, fy + up * h * s];
  const dark = mir ? '#08060c' : '#050409';
  const rw = Math.max(2, s * 0.012);
  g.save();
  if (!mir) {
    // big soft neon glow behind the figure, so the silhouette pops
    const c = P(0.1, 1.5);
    g.save();
    g.globalCompositeOperation = 'lighter';
    spot(g, c[0], c[1], s * 2.4, '#ff2f94', 0.3, 1.15);
    spot(g, c[0], c[1] - 0.1 * s, s * 1.1, '#ff9acb', 0.26, 1.1);
    spot(g, c[0] + s * 1.0, c[1] - s * 0.7, s * 1.3, '#1fd1c1', 0.14, 1);
    const pf = P(0, 0);
    spot(g, pf[0] + s * 0.1, pf[1] + 6, s * 1.5, '#ff4aa0', 0.3, 0.1);
    spot(g, pf[0] + s * 0.1, pf[1] + 6, s * 0.6, '#ffc0e0', 0.25, 0.1);
    g.restore();
    
  }
  // a shape with a soft magenta/teal rim light on its edges
  const shape = (path: (ox: number, oy: number) => void, body: string | CanvasGradient, oy = 0): void => {
    if (!mir) {
      g.save();
      g.shadowColor = 'rgba(255,70,160,0.9)'; g.shadowBlur = s * 0.06;
      path(-rw, oy * rw); g.fillStyle = '#ff5ab0'; g.fill();
      g.restore();
      g.save();
      g.shadowColor = 'rgba(60,235,220,0.8)'; g.shadowBlur = s * 0.05;
      path(rw * 0.9, -rw * 0.3); g.fillStyle = 'rgba(100,245,230,0.85)'; g.fill();
      g.restore();
    }
    path(0, 0); g.fillStyle = body; g.fill();
  };
  const sh = (pts: Pt[]) => (ox: number, oy: number) => { smoothPath(g, pts.map(([x, y]) => [x + ox, y + oy] as Pt), true); };
  // legs and boots
  fillPoly(g, [P(-0.2, 0), P(-0.05, 0), P(-0.06, 0.3), P(-0.16, 0.3)], dark);
  fillPoly(g, [P(0.05, 0), P(0.21, 0.01), P(0.15, 0.3), P(0.04, 0.3)], dark);
  // long coat with a soft gradient: lifted by the neon at the hem
  const coat: Pt[] = [P(-0.23, 1.47), P(-0.27, 1.2), P(-0.3, 0.8), P(-0.37, 0.3), P(-0.18, 0.26), P(0.02, 0.28), P(0.31, 0.32), P(0.27, 0.9), P(0.25, 1.25), P(0.21, 1.47)];
  const cy0 = P(0, 1.5)[1], cy1 = P(0, 0.3)[1];
  shape(sh(coat), mir ? dark : linG(g, 0, cy0, 0, cy1, [[0, '#1a1426'], [0.5, '#0a0710'], [1, '#07050b']]));
  // head (hood up) and shoulders
  const [hx, hy] = P(-0.01, 1.64);
  shape((ox, oy) => { g.beginPath(); g.ellipse(hx + ox, hy + oy, 0.12 * s, 0.15 * s, 0, 0, Math.PI * 2); }, dark);
  shape(sh([P(-0.24, 1.46), P(-0.12, 1.56), P(0.1, 1.56), P(0.22, 1.46), P(0.2, 1.38), P(-0.22, 1.38)]), dark);
  shape(sh([P(0.18, 1.45), P(0.24, 1.3), P(0.12, 1.18), P(0.06, 1.24), P(0.13, 1.32)]), dark);
  // umbrella: canopy tilted against the wind
  const tilt = -0.12;
  const cx = 0.04, ch = 2.02, rx = 0.66, dome = 0.34;
  const rot = (u: number, v: number): Pt => {
    const x = u * Math.cos(tilt) - v * Math.sin(tilt), y = u * Math.sin(tilt) + v * Math.cos(tilt);
    return P(cx + x, ch + y);
  };
  const sh0 = P(0.08, 1.2), sh1 = rot(0, dome);
  const ribs = 8;
  const rim: Pt[] = [];
  for (let i = 0; i <= ribs * 4; i++) {
    const a = (Math.PI * 2 * i) / (ribs * 4);
    rim.push(rot(Math.cos(a) * rx, Math.sin(a) * 0.07 + 0.014 * Math.abs(Math.sin((a * ribs) / 2))));
  }
  const domePts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (Math.PI * i) / 24;
    domePts.push(rot(Math.cos(a) * rx, Math.pow(Math.sin(a), 0.75) * dome));
  }
  for (let i = 0; i <= ribs; i++) {
    const t = i / ribs;
    const u = rx - 2 * rx * t;
    domePts.push(rot(u, -0.02 + 0.014 * Math.abs(Math.sin(Math.PI * i))));
    if (i < ribs) domePts.push(rot(u - rx / ribs, 0.03));
  }
  const dy0 = rot(0, dome)[1], dy1 = rot(0, 0)[1];
  shape((ox, oy) => { poly(g, domePts.map(([x, y]) => [x + ox, y + oy] as Pt)); }, mir ? '#0a0810' : linG(g, 0, dy0, 0, dy1, [[0, '#1b1530'], [1, '#07060c']]), -1.6);
  // lit underside
  poly(g, rim);
  const uc = rot(0, 0.0);
  g.fillStyle = radG(g, uc[0], uc[1], rx * s, [[0, mir ? 'rgba(120,255,240,0.5)' : 'rgba(170,255,246,0.8)'], [0.4, 'rgba(25,150,145,0.6)'], [1, 'rgba(8,30,36,0.9)']]);
  g.fill();
  // faint ribs on the dome
  g.strokeStyle = 'rgba(80,230,215,0.22)';
  g.lineWidth = Math.max(1, s * 0.006);
  for (let i = 1; i < ribs; i++) {
    const u = -rx + (2 * rx * i) / ribs;
    const a = rot(u, 0.02), b = rot(u * 0.15, dome * 0.98);
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + (u > 0 ? 4 : -4), (a[1] + b[1]) / 2 - 6 * (mir ? -1 : 1), b[0], b[1]); g.stroke();
  }
  // the shaft and the hand
  g.strokeStyle = mir ? 'rgba(150,255,245,0.8)' : '#eafffd';
  g.lineWidth = Math.max(1.5, s * 0.02);
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(sh0[0], sh0[1]); g.lineTo(sh1[0], sh1[1]); g.stroke();
  const hand = P(0.085, 1.27);
  g.fillStyle = dark;
  g.beginPath(); g.ellipse(hand[0], hand[1], 0.045 * s, 0.05 * s, 0, 0, Math.PI * 2); g.fill();
  // teal light from the umbrella spilling on hood and shoulders
  if (!mir) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    spot(g, hx, hy - 0.04 * s, s * 0.42, '#5ff0e0', 0.35, 1);
    spot(g, P(-0.05, 1.45)[0], P(-0.05, 1.45)[1], s * 0.5, '#5ff0e0', 0.22, 0.7);
    g.restore();
  }
  g.restore();
  if (gl) {
    gl.strokeStyle = mir ? 'rgba(80,240,225,0.6)' : 'rgba(170,255,248,1)';
    gl.lineWidth = Math.max(2, s * 0.03);
    gl.beginPath(); gl.moveTo(sh0[0], sh0[1]); gl.lineTo(sh1[0], sh1[1]); gl.stroke();
    poly(gl, rim);
    gl.fillStyle = mir ? 'rgba(31,209,193,0.2)' : 'rgba(60,230,215,0.35)';
    gl.fill();
  }
}

export type { Rng };
