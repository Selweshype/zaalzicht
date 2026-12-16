// Neonregen: Amsterdam, 2091. A rain-soaked canal at night, seen over the shoulder of a figure
// with a lit umbrella. Neon blade signs on the canal houses, a lit three-arch bridge, megatowers
// in the haze, reflections in the canal and in the wet cobbles.
import {
  G, H, W, Pt, SANS, Rng,
  addGlow, blurred, canvas, cloudTexture, ctx, fillPoly, finish, glowLayer, linG, litByScene, makeRng,
  mix, poly, radG, rain, rgba, ripple, smearV, spot, streak, tintMask,
} from './kit';
import { Cam, House, drawHouse, proj, quadZ, Gable } from './persp';

const XF = 18;      // facade plane |X|
const XQ = 11;      // quay edge |X|
const ST = 1.4;     // street height above water
const ZB = 45;      // bridge front face
const ZB1 = 52;     // bridge back face

const FOG = '#3a2350';
const fogAt = (Z: number): [string, number] => [Z > 160 ? '#5a2c66' : FOG, Math.min(0.93, 1 - Math.exp(-(Z - 6) / 95))];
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
  // megatowers in the haze
  const towers: Array<[number, number, number]> = [[1010, 56, 120], [1110, 90, 60], [1240, 70, 170], [1395, 118, 30], [1545, 150, 95], [1720, 80, 140], [1830, 120, 210]];
  for (const [tx, tw, top] of towers) {
    sg.fillStyle = linG(sg, 0, top, 0, vy, [[0, 'rgba(40,22,64,0.0)'], [0.12, 'rgba(38,22,62,0.75)'], [0.6, '#3a1d55'], [1, '#7a3274']]);
    sg.fillRect(tx - tw / 2, top, tw, vy - top + 4);
    // setbacks
    sg.fillRect(tx - tw * 0.32, top - 60, tw * 0.64, 70);
    sg.globalAlpha = 0.5;
    sg.fillRect(tx - 2, top - 130, 4, 80);
    sg.globalAlpha = 1;
    // lit floors and window dots
    for (let y = top + 10; y < vy - 6; y += R.r(5, 9)) {
      if (R.chance(0.08)) { sg.fillStyle = rgba(R.pick(['#1fd1c1', '#ff3d9a', '#ffb468']), 0.35); sg.fillRect(tx - tw / 2, y, tw, 2); }
      for (let x = tx - tw / 2 + 3; x < tx + tw / 2 - 3; x += 6) {
        if (R.chance(0.12)) { sg.fillStyle = rgba(R.pick(WIN), R.r(0.12, 0.4)); sg.fillRect(x, y, 2, 2); }
      }
    }
    spot(sg, tx, top - 128, 6, '#ff2a2a', 0.9);
  }
  // giant hologram billboard on the tallest tower
  const hx = 1545, hy0 = 92, hy1 = 300;
  sg.fillStyle = linG(sg, 0, hy0, 0, hy1, [[0, 'rgba(31,209,193,0.55)'], [1, 'rgba(31,209,193,0.25)']]);
  sg.fillRect(hx - 46, hy0, 92, hy1 - hy0);
  sg.save();
  sg.font = `800 30px ${SANS}`;
  sg.textAlign = 'center';
  sg.fillStyle = 'rgba(220,255,250,0.92)';
  'ONTHOUD'.split('').forEach((ch, i) => sg.fillText(ch, hx, hy0 + 34 + i * 28.5));
  sg.restore();
  for (let y = hy0; y < hy1; y += 3) { sg.fillStyle = 'rgba(0,20,30,0.18)'; sg.fillRect(hx - 46, y, 92, 1); }
  sg.strokeStyle = 'rgba(255,61,154,0.85)';
  sg.lineWidth = 2;
  sg.strokeRect(hx - 50, hy0 - 4, 100, hy1 - hy0 + 8);
  // flying traffic
  for (let i = 0; i < 9; i++) {
    const x = R.r(960, 1900), y = R.r(120, 330), L = R.r(20, 70);
    sg.fillStyle = rgba(R.chance(0.5) ? '#ffe0f0' : '#ff4a4a', 0.7);
    sg.fillRect(x, y, L, 1.5);
    spot(sg, x + L, y + 0.7, 5, '#ffffff', 0.9);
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
    items.push({ z: hs.z0 + hs.wd, draw: (gg, cam, gl) => drawHouse(gg, cam, hs, XF, fogAt, WIN, gl, R) });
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
      gg.fillStyle = linG(gg, 0, top, 0, bot, [[0, rgba(mix(c1, fog, ft * 0.5), a)], [1, rgba(mix(c2, fog, ft * 0.5), a)]]);
      gg.fill();
      // mullions and a silhouette or two inside
      gg.strokeStyle = 'rgba(10,8,16,0.8)';
      gg.lineWidth = Math.max(1, 1500 * 0.1 / z0);
      for (let k = 1; k < 4; k++) {
        const u = z0 + 0.3 + ((wd - 0.6) * k) / 4;
        const p0 = proj(cam, X, ST + 0.25, u), p1 = proj(cam, X, ST + 2.7, u);
        gg.beginPath(); gg.moveTo(p0[0], p0[1]); gg.lineTo(p1[0], p1[1]); gg.stroke();
      }
      // fascia sign band
      const band: Pt[] = [proj(cam, X, ST + 2.85, z0 + 0.3), proj(cam, X, ST + 3.3, z0 + 0.3), proj(cam, X, ST + 3.3, z0 + wd - 0.3), proj(cam, X, ST + 2.85, z0 + wd - 0.3)];
      fillPoly(gg, band, rgba(c2, 0.75 * a));
      if (gl) { poly(gl, q); gl.fillStyle = rgba(c2, cam.mirror ? 0.4 : 0.85); gl.fill(); poly(gl, band); gl.fill(); }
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
    fillPoly(gg, [P(XQ, 0, 8), P(XQ, ST, 8), P(XQ, ST, 600), P(XQ, 0, 600)], '#120d1a');
    fillPoly(gg, [P(XQ, ST, 8), P(XF, ST, 8), P(XF, ST, 600), P(XQ, ST, 600)], '#2a1a36');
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
  // the figure
  const FZ = 10, FX = -13.0;
  items.push({ z: FZ, draw: (gg, cam, gl) => drawFigure(gg, cam, FX, FZ, gl) });

  items.sort((a, b) => b.z - a.z);

  // ---------------------------------------------------------------- water (mirror in h = 0)
  const water = canvas(W / 2, H / 2);
  const wg = ctx(water);
  wg.scale(0.5, 0.5);
  wg.fillStyle = '#0b0716';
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
  smearV(water, 2.2, vy / 2);
  ripple(water, vy / 2, (y) => 1 + Math.pow((y - vy / 2) / (H / 2 - vy / 2), 1.2) * 7, 4242, 2, 0.1);
  ripple(water, vy / 2, (y) => 0.5 + ((y - vy / 2) / (H / 2 - vy / 2)) * 5, 991, 2, 0.31);
  wg.scale(0.5, 0.5);
  // broken reflections: dark ripple troughs and neon glints, horizontal and uneven
  {
    const wr = makeRng('nr-water');
    for (let i = 0; i < 1500; i++) {
      const k = Math.pow(wr(), 1.4), y = vy + 3 + k * (H - vy), x = wr.r(0, W), kk = (y - vy) / (H - vy);
      wg.fillStyle = `rgba(4,2,10,${0.18 + 0.3 * wr()})`;
      wg.fillRect(x, y, wr.r(20, 90) * (0.5 + kk * 1.5), 1 + 3 * kk * wr());
    }
    wg.save();
    wg.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 900; i++) {
      const k = Math.pow(wr(), 1.2), y = vy + 4 + k * (H - vy), x = wr.r(880, W), kk = (y - vy) / (H - vy);
      wg.fillStyle = rgba(wr.pick(['#ff3d9a', '#1fd1c1', '#ffb02e', '#ff5fae', '#8fb0ff']), 0.1 + 0.28 * wr());
      wg.fillRect(x, y, wr.r(8, 50) * (0.5 + kk * 1.6), 1 + 2.2 * kk);
    }
    wg.restore();
  }
  // water colour: deep, slightly teal, darker toward us
  wg.save();
  wg.globalCompositeOperation = 'multiply';
  wg.fillStyle = linG(wg, 0, vy, 0, H, [[0, '#f0e0f4'], [0.25, '#b8a8d0'], [1, '#6a7a9a']]);
  wg.fillRect(0, vy, W, H - vy);
  wg.restore();

  // ---------------------------------------------------------------- compose: sky, water, world
  g.drawImage(sky, 0, 0);
  g.save();
  g.beginPath(); g.rect(0, vy + 1, W, H); g.clip();
  g.drawImage(water, 0, 0, W, H);
  g.restore();
  // rain rings on the canal
  {
    const rr = makeRng('nr-rings');
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 900; i++) {
      const y = vy + 4 + Math.pow(rr(), 1.6) * (H - vy);
      const k = (y - vy) / (H - vy);
      const x = rr.r(900, W);
      g.strokeStyle = `rgba(255,190,225,${0.05 + 0.12 * k})`;
      g.lineWidth = 1;
      g.beginPath(); g.ellipse(x, y, 2 + 14 * k * rr(), 0.6 + 2.6 * k * rr(), 0, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  // neon colour pooling on the canal, soft and patchy
  {
    const cr2 = makeRng('nr-pool');
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.beginPath(); g.rect(0, vy + 1, W, H); g.clip();
    for (let i = 0; i < 46; i++) {
      const y = vy + 14 + Math.pow(cr2(), 1.3) * (H - vy - 20), k = (y - vy) / (H - vy);
      const x = cr2.r(950, W);
      g.save();
      g.translate(x, y); g.scale(1, 0.07 + 0.05 * k);
      g.fillStyle = radG(g, 0, 0, cr2.r(60, 190) * (0.6 + k), [[0, rgba(cr2.pick(['#ff3d9a', '#1fd1c1', '#ffb02e', '#ff5fae']), 0.3)], [1, 'rgba(0,0,0,0)']]);
      g.fillRect(-400, -400, 800, 800);
      g.restore();
    }
    g.restore();
  }

  const glow = glowLayer(0.25);
  // street surface (left) drawn as part of the world, then its puddle reflections
  const street = (gg: G, cam: Cam) => fillPoly(gg, [proj(cam, -XF, ST, 2), proj(cam, -XQ, ST, 2), proj(cam, -XQ, ST, 700), proj(cam, -XF, ST, 700)], '#0c0a12');
  street(g, camN);
  {
    const refl = canvas(W / 2, H / 2);
    const rg = ctx(refl);
    rg.scale(0.5, 0.5);
    const rglow = glowLayer(0.25);
    for (const it of items) if (it.z < 90) it.draw(rg, camS, rglow.g);
    addGlow(rg, rglow, [[12, 0.9], [36, 0.7]]);
    rg.setTransform(1, 0, 0, 1, 0, 0);
    smearV(refl, 2, vy / 2);
    ripple(refl, vy / 2, (y) => 1 + ((y - vy / 2) / (H / 2 - vy / 2)) * 3.5, 77, 2, 0.07);
    // puddle mask: wide, flat blobs
    const pm = cloudTexture(313, W / 2, H / 2, { contrast: 3.2, stretch: 0.35 });
    const pg = ctx(pm);
    pg.globalCompositeOperation = 'source-in';
    pg.drawImage(refl, 0, 0);
    // clip to the street
    g.save();
    poly(g, [proj(camN, -XF, ST, 2), proj(camN, -XQ, ST, 2), proj(camN, -XQ, ST, 700), proj(camN, -XF, ST, 700)]);
    g.clip();
    g.globalAlpha = 0.32;
    g.drawImage(refl, 0, 0, W, H);
    g.globalAlpha = 0.85;
    g.drawImage(pm, 0, 0, W, H);
    g.globalAlpha = 1;
    // wet sheen toward the light
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = radG(g, 700, H, 900, [[0, 'rgba(120,40,90,0.18)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(0, vy, W, H - vy);
    // cobble glints
    const cr = makeRng('cobbles');
    for (let i = 0; i < 2600; i++) {
      const y = vy + 20 + Math.pow(cr(), 0.7) * (H - vy);
      const x = cr.r(0, 1100);
      const k = (y - vy) / (H - vy);
      g.fillStyle = `rgba(255,${cr.chance(0.5) ? 120 : 210},${cr.chance(0.5) ? 200 : 230},${0.03 + 0.08 * k})`;
      g.fillRect(x, y, 2 + 6 * k, 1 + 1.5 * k);
    }
    g.restore();
  }
  for (const it of items) it.draw(g, camN, glow.g);

  // light cone under the street lamp, through the rain
  {
    const t = proj(camN, lampX, ST + 4.25, lampZ), b = proj(camN, lampX, ST, lampZ);
    const s = camN.f / lampZ;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = linG(g, 0, t[1], 0, b[1], [[0, 'rgba(255,214,160,0.32)'], [1, 'rgba(255,214,160,0.02)']]);
    poly(g, [[t[0] - 0.1 * s, t[1]], [t[0] + 0.1 * s, t[1]], [b[0] + 2.2 * s, b[1]], [b[0] - 2.2 * s, b[1]]]);
    g.fill();
    g.restore();
  }
  addGlow(g, glow, [[3, 0.9], [8, 1.0], [26, 0.9], [90, 0.65], [220, 0.3]]);

  // ---------------------------------------------------------------- rain
  const sceneSmall = blurred(out, 0.125, 40, 'brightness(1.9) saturate(1.3)');
  rain(g, makeRng('nr-rain-a'), { n: 650, angle: 0.14, len: [10, 30], alpha: [0.03, 0.08], color: '#d8d0ff' });
  const mask = canvas(W / 2, H / 2);
  const mk = ctx(mask);
  mk.scale(0.5, 0.5);
  rain(mk, makeRng('nr-rain-b'), { n: 600, angle: 0.14, len: [10, 46], alpha: [0.08, 0.35], width: [1, 1.7], color: '#ffffff' });
  litByScene(g, mask, sceneSmall, 0.5);

  // anamorphic streaks through the hottest lights
  const lampTop = proj(camN, lampX, ST + 4.25, lampZ);
  streak(g, lampTop[0], lampTop[1], 420, '#ffd6a6', 0.4, 2);
  const shaft = figureShaftTop(camN, FX, FZ);
  streak(g, shaft[0], shaft[1], 520, '#7ff6ea', 0.45, 2.5);

  finish(out, {
    seed: 2091, bloom: 0.7, bloomPre: 'brightness(0.8) contrast(2.8)', bloomBlur: 40,
    highlights: '#ff5fae', shadows: '#0f6f74', gradeAlpha: 0.32,
    lift: '#020308', vignette: 0.72, vx: 950, vy: 420, grain: 0.1,
  });
}

// ------------------------------------------------------------------------------------------
function drawSign(g: G, cam: Cam, s: Sign, gl: G | null): void {
  const X0 = s.side * XF, X1 = s.side * (XF - 1.35);
  const q = quadZ(cam, s.z, X0, X1, s.h0, s.h1);
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0, h = y1 - y0;
  if (x1 < -50 || x0 > W + 50) return;
  const [fog, ft] = fogAt(s.z);
  const fade = 1 - ft * 0.55;
  // bracket
  g.fillStyle = mix('#0b0910', fog, ft);
  g.fillRect(x0, y0, w, h);
  // tube border
  g.strokeStyle = rgba(s.color, 0.95 * fade);
  g.lineWidth = Math.max(1, w * 0.06);
  g.strokeRect(x0 + w * 0.08, y0 + w * 0.08, w * 0.84, h - w * 0.16);
  // letters stacked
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
      if (cam.mirror) { g.save(); g.translate(x0 + w / 2, cy); g.scale(1, -1); g.fillText(s.text[cam.mirror ? n - 1 - i : i], 0, 0); g.restore(); }
      else g.fillText(s.text[i], x0 + w / 2, cy);
    }
    g.restore();
  } else {
    g.fillStyle = rgba(s.color, 0.8 * fade);
    g.fillRect(x0 + w * 0.3, y0 + w * 0.2, w * 0.4, h - w * 0.4);
  }
  if (gl) {
    gl.fillStyle = rgba(s.color, (cam.mirror ? 0.55 : 1) * fade);
    gl.fillRect(x0 - w * 0.1, y0, w * 1.2, h);
    spot(gl, x0 + w / 2, y0 + h / 2, Math.max(w, h) * 0.7, s.color, (cam.mirror ? 0.25 : 0.45) * fade, 1);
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
  fillPoly(g, topPts, mix('#2a1830', fog, ft));
  // front face with the arches cut out of it
  const face: Pt[] = [P(-XQ - 1, 0)];
  for (const [cxm, half, sp, cr] of ARCHES) face.push(...archPts(cam, cxm, half, sp, cr, ZB));
  face.push(P(XQ + 1, 0));
  for (let X = XQ + 1; X >= -XQ - 1.01; X -= 0.5) face.push(P(X, deckH(X)));
  fillPoly(g, face, mix('#160c16', fog, ft * 0.9));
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

function figureShaftTop(cam: Cam, FX: number, FZ: number): Pt {
  return proj(cam, FX + 0.06, ST + 2.02, FZ);
}

function drawFigure(g: G, cam: Cam, FX: number, FZ: number, gl: G | null): void {
  const s = cam.f / FZ;            // px per metre
  const [fx, fy] = proj(cam, FX, ST, FZ);
  const up = cam.mirror ? 1 : -1;  // screen direction of +h
  const P = (dx: number, h: number): Pt => [fx + dx * s, fy + up * h * s];
  const dark = cam.mirror ? '#08060c' : '#050409';
  g.save();
  // legs and boots
  g.fillStyle = dark;
  fillPoly(g, [P(-0.17, 0), P(-0.07, 0), P(-0.05, 0.5), P(-0.16, 0.5)], dark);
  fillPoly(g, [P(0.06, 0), P(0.17, 0.01), P(0.15, 0.5), P(0.04, 0.5)], dark);
  // long coat, slightly flared, catching the wind to the left
  const coat: Pt[] = [P(-0.23, 1.47), P(-0.27, 1.2), P(-0.3, 0.8), P(-0.36, 0.42), P(-0.18, 0.38), P(0.02, 0.4), P(0.3, 0.44), P(0.27, 0.9), P(0.25, 1.25), P(0.21, 1.47)];
  // rim light first (slightly larger), then the dark body
  if (!cam.mirror) {
    g.save();
    g.translate(-1.6, 0);
    fillPoly(g, coat, 'rgba(255,80,160,0.9)');
    g.restore();
    g.save();
    g.translate(1.6, 0);
    fillPoly(g, coat, 'rgba(90,240,225,0.8)');
    g.restore();
  }
  fillPoly(g, coat, dark);
  // shoulders + collar + head (hood up)
  g.beginPath();
  const [hx, hy] = P(-0.01, 1.64);
  g.ellipse(hx, hy, 0.12 * s, 0.15 * s, 0, 0, Math.PI * 2);
  g.fillStyle = dark;
  g.fill();
  fillPoly(g, [P(-0.24, 1.46), P(-0.12, 1.56), P(0.1, 1.56), P(0.22, 1.46), P(0.2, 1.38), P(-0.22, 1.38)], dark);
  // raised right arm holding the shaft
  fillPoly(g, [P(0.18, 1.45), P(0.24, 1.3), P(0.12, 1.18), P(0.06, 1.24), P(0.13, 1.32)], dark);
  // umbrella: canopy seen slightly from below, tilted against the wind
  const tilt = -0.12;
  const cx = 0.04, ch = 2.02, rx = 0.66, dome = 0.34;
  const rot = (u: number, v: number): Pt => {
    const x = u * Math.cos(tilt) - v * Math.sin(tilt), y = u * Math.sin(tilt) + v * Math.cos(tilt);
    return P(cx + x, ch + y);
  };
  // shaft (glowing)
  const sh0 = P(0.08, 1.2), sh1 = rot(0, dome);
  // underside: thin ellipse of the canopy, lit by the shaft
  const ribs = 8;
  const rim: Pt[] = [];
  for (let i = 0; i <= ribs * 4; i++) {
    const a = (Math.PI * 2 * i) / (ribs * 4);
    const scallop = 0.035 * Math.abs(Math.sin((a * ribs) / 2));
    rim.push(rot(Math.cos(a) * rx, Math.sin(a) * 0.07 + scallop));
  }
  // dome
  const domePts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (Math.PI * i) / 24;
    domePts.push(rot(Math.cos(a) * rx, Math.pow(Math.sin(a), 0.75) * dome));
  }
  for (let i = 0; i <= ribs; i++) {
    const t = i / ribs;
    const u = rx - 2 * rx * t;
    const sc = 0.035 * Math.abs(Math.sin(Math.PI * i));
    domePts.push(rot(u, -0.02 + sc));
    if (i < ribs) domePts.push(rot(u - rx / ribs, 0.03));
  }
  if (!cam.mirror) {
    g.save();
    g.translate(0, -1.8);
    fillPoly(g, domePts, 'rgba(255,90,170,0.95)');
    g.restore();
  }
  fillPoly(g, domePts, cam.mirror ? '#0a0810' : '#07060c');
  // lit underside
  poly(g, rim);
  const uc = rot(0, 0.0);
  g.fillStyle = radG(g, uc[0], uc[1], rx * s, [[0, cam.mirror ? 'rgba(120,255,240,0.5)' : 'rgba(170,255,246,0.8)'], [0.4, 'rgba(25,150,145,0.6)'], [1, 'rgba(8,30,36,0.9)']]);
  g.fill();
  // ribs on the dome catching the teal from below
  g.strokeStyle = 'rgba(80,230,215,0.35)';
  g.lineWidth = Math.max(1, s * 0.008);
  for (let i = 1; i < ribs; i++) {
    const u = -rx + (2 * rx * i) / ribs;
    const a = rot(u, 0.02), b = rot(u * 0.15, dome * 0.98);
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + (u > 0 ? 4 : -4), (a[1] + b[1]) / 2 - 6 * (cam.mirror ? -1 : 1), b[0], b[1]); g.stroke();
  }
  // the shaft
  g.strokeStyle = cam.mirror ? 'rgba(150,255,245,0.8)' : '#eafffd';
  g.lineWidth = Math.max(1.5, s * 0.022);
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(sh0[0], sh0[1]); g.lineTo(sh1[0], sh1[1]); g.stroke();
  // hand over the shaft
  const hand = P(0.085, 1.27);
  g.fillStyle = dark;
  g.beginPath(); g.ellipse(hand[0], hand[1], 0.045 * s, 0.05 * s, 0, 0, Math.PI * 2); g.fill();
  // teal light on the shoulders and hood
  if (!cam.mirror) {
    g.strokeStyle = 'rgba(120,250,235,0.75)';
    g.lineWidth = Math.max(1, s * 0.012);
    g.beginPath();
    const a1 = P(-0.2, 1.47), a2 = P(-0.05, 1.56), a3 = P(0.12, 1.55);
    g.moveTo(a1[0], a1[1]); g.quadraticCurveTo(a2[0], a2[1] - 3, a3[0], a3[1]); g.stroke();
    g.beginPath(); g.ellipse(hx, hy, 0.12 * s, 0.15 * s, 0, -Math.PI * 0.95, -Math.PI * 0.2); g.stroke();
  }
  // drips falling from the rim tips
  if (!cam.mirror) {
    const dr = makeRng('drips');
    g.strokeStyle = 'rgba(200,255,250,0.55)';
    g.lineWidth = 1.2;
    for (let i = 0; i <= ribs; i++) {
      const tip = rot(rx - (2 * rx * i) / ribs, -0.02);
      for (let k = 0; k < 3; k++) {
        const y = tip[1] + dr.r(4, 0.9 * s);
        g.beginPath(); g.moveTo(tip[0] + k * 0.6, y); g.lineTo(tip[0] + k * 0.6 + 1, y + dr.r(4, 12)); g.stroke();
      }
    }
  }
  g.restore();
  if (gl) {
    gl.strokeStyle = cam.mirror ? 'rgba(80,240,225,0.6)' : 'rgba(170,255,248,1)';
    gl.lineWidth = Math.max(2, s * 0.03);
    gl.beginPath(); gl.moveTo(sh0[0], sh0[1]); gl.lineTo(sh1[0], sh1[1]); gl.stroke();
    poly(gl, rim);
    gl.fillStyle = cam.mirror ? 'rgba(31,209,193,0.2)' : 'rgba(60,230,215,0.3)';
    gl.fill();
  }
}

// keep tree-shaking honest for helpers that are only used in some builds
void tintMask;
export type { Rng };
