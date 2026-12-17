// Neonregen: Amsterdam, 2091. A panorama across the IJ at night: a huge magenta-to-amber sky lit from
// below, a skyline of gabled canal houses and neon towers parallel to the picture plane, long neon
// reflections in the water, and a small rim-lit figure with an umbrella on the quay.
import {
  G, H, W, Pt, Rng,
  addGlow, bloom, blurred, canvas, cloudTexture, ctx, glowLayer, GlowLayer, linG, makeRng,
  poly, radG, rgb, ripple, smearV, spot, tintMask,
} from './kit';

const HY = 492; // horizon
const WIN = ['#ffb468', '#ffd7a0', '#ffc27a', '#5ff0e0', '#ff5fae', '#9ab4ff', '#ffe0b8', '#ffe9c8'];
const NEON = ['#ff3d9a', '#2ff0e0', '#ffb030', '#a06bff', '#ff6a4a'];

interface Layer {
  top: string; bot: string; hmin: number; hmax: number; wmin: number; wmax: number;
  lit: number; wb: number; towers: number; scale: number;
}

function gablePts(type: number, x: number, w: number, top: number, gh: number): Pt[] {
  const r = x + w;
  switch (type) {
    case 0: { // step gable
      const s = gh / 3, d = w * 0.16;
      return [[x, top], [x + d, top], [x + d, top - s], [x + 2 * d, top - s], [x + 2 * d, top - 2 * s], [x + 3 * d, top - 2 * s], [x + 3 * d, top - 3 * s],
        [r - 3 * d, top - 3 * s], [r - 3 * d, top - 2 * s], [r - 2 * d, top - 2 * s], [r - 2 * d, top - s], [r - d, top - s], [r - d, top], [r, top]];
    }
    case 1: { // bell gable
      const p: Pt[] = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; p.push([x + w * t, top - gh * Math.pow(Math.sin(Math.PI * t), 0.85)]); }
      return p;
    }
    case 2: return [[x, top], [x + w * 0.22, top], [x + w * 0.3, top - gh * 0.6], [x + w * 0.36, top - gh], [x + w * 0.64, top - gh], [x + w * 0.7, top - gh * 0.6], [x + w * 0.78, top], [r, top]];
    case 3: return [[x, top], [x + w / 2, top - gh], [r, top]];
    default: return [[x, top], [x, top - 4], [r, top - 4], [r, top]];
  }
}

export function paintNeonregen(out: HTMLCanvasElement): void {
  const R: Rng = makeRng('neonregen-panorama');
  const g = ctx(out);
  const GL: GlowLayer = glowLayer(0.25);
  const gg = GL.g;

  // ------------------------------------------------------------------ sky
  g.fillStyle = linG(g, 0, 0, 0, HY, [
    [0, '#12062e'], [0.2, '#4a1166'], [0.45, '#8a1670'], [0.7, '#e03a40'], [0.88, '#ff8a14'], [1, '#ffc860'],
  ]);
  g.fillRect(0, 0, W, HY + 2);
  const cloudLayer = (seed: number, color: string, op: GlobalCompositeOperation, alpha: number, y0: number, y1: number, strongAt: 'top' | 'bottom', contrast = 1.7): void => {
    const c = tintMask(cloudTexture(seed, 1024, 256, { contrast, stretch: 1 }), color);
    const t = canvas(W / 2, HY / 2);
    const tg = ctx(t);
    tg.drawImage(c, 0, y0 / 2, W / 2, (y1 - y0) / 2);
    tg.globalCompositeOperation = 'destination-in';
    tg.fillStyle = strongAt === 'top' ? linG(tg, 0, 0, 0, HY / 2, [[0, 'rgba(0,0,0,1)'], [0.7, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0)']]) : linG(tg, 0, 0, 0, HY / 2, [[0, 'rgba(0,0,0,0)'], [0.35, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,1)']]);
    tg.fillRect(0, 0, W / 2, HY / 2);
    g.save();
    g.globalCompositeOperation = op;
    g.globalAlpha = alpha;
    g.drawImage(t, 0, 0, W, HY);
    g.restore();
  };
  cloudLayer(11, '#0c0220', 'source-over', 0.8, 0, HY, 'top', 2.3);
  cloudLayer(23, '#ff3aa0', 'screen', 0.3, 0, HY, 'bottom');
  cloudLayer(37, '#ffb040', 'lighter', 0.3, 0, HY, 'bottom', 2.2);
  spot(g, 1250, HY - 10, 900, '#ffc060', 0.5, 0.4);
  spot(g, 420, HY - 30, 760, '#ff4aa8', 0.6, 0.5);
  spot(g, 1780, HY - 60, 800, '#30e8dc', 0.7, 0.6);
  spot(g, 1500, HY - 160, 500, '#20c8e0', 0.3, 0.6);
  spot(g, 1250, 200, 600, '#ff7a30', 0.12, 0.6);
  // ------------------------------------------------------------------ skyline
  const hazeStrip = (alpha: number, c0: string, h: number): void => {
    g.fillStyle = linG(g, 0, HY - h, 0, HY, [[0, 'rgba(255,170,120,0)'], [1, c0.replace('A', alpha.toFixed(2))]]);
    g.fillRect(0, HY - h, W, h + 1);
  };
  const L: Layer[] = [
    { top: '#7a2478', bot: '#d05a70', hmin: 40, hmax: 120, wmin: 24, wmax: 60, lit: 0.12, wb: 0.5, towers: 3, scale: 0.55 },
    { top: '#3e1260', bot: '#84285c', hmin: 70, hmax: 160, wmin: 34, wmax: 76, lit: 0.3, wb: 0.7, towers: 3, scale: 0.8 },
    { top: '#0e0420', bot: '#431446', hmin: 100, hmax: 190, wmin: 42, wmax: 92, lit: 0.5, wb: 1, towers: 3, scale: 1.15 },
  ];
  const hazeA = [0.3, 0.22, 0.12];
  L.forEach((ly, li) => {
    const lg = li === 0 ? g : g;
    let x = -30 + R.r(0, 20);
    const towerAt = new Set<number>();
    for (let i = 0; i < ly.towers; i++) towerAt.add(R.i(0, 30));
    let idx = 0;
    while (x < W + 30) {
      const tower = towerAt.has(idx++);
      const w = tower ? R.r(ly.wmin * 0.8, ly.wmax * 1.1) : R.r(ly.wmin, ly.wmax);
      const h = tower ? R.r(ly.hmax * 1.1, ly.hmax * 1.6) : R.r(ly.hmin, ly.hmax);
      const top = HY - h;
      const body = linG(lg, 0, top, 0, HY, [[0, ly.top], [1, ly.bot]]);
      if (tower) {
        const taper = R.chance(0.4) ? w * 0.18 : 0;
        const pts: Pt[] = [[x, HY], [x + taper, top], [x + w - taper, top], [x + w, HY]];
        lg.fillStyle = body;
        poly(lg, pts); lg.fill();
        // crown + spire
        const crown = R.chance(0.5);
        lg.fillStyle = ly.top;
        if (crown) { lg.fillRect(x + w * 0.25, top - 14 * ly.scale, w * 0.5, 14 * ly.scale); }
        lg.fillRect(x + w * 0.5 - 1, top - 50 * ly.scale, 2, 50 * ly.scale);
        const nc = R.pick(NEON);
        spot(gg, x + w * 0.5, top - 50 * ly.scale, 22, '#ff4040', 0.9);
        // neon edge strips
        gg.fillStyle = nc;
        gg.globalAlpha = 0.9 * (0.4 + ly.wb * 0.6);
        gg.fillRect(x + taper + 1, top, 3, h);
        if (R.chance(0.6)) gg.fillRect(x + w - taper - 4, top, 3, h);
        gg.fillRect(x + 2, top + R.r(0.2, 0.5) * h, w - 4, 4 * ly.scale);
        gg.globalAlpha = 1;
        lg.fillStyle = nc; lg.globalAlpha = 0.75;
        lg.fillRect(x + taper + 1, top, 2, h);
        lg.globalAlpha = 1;
        // windows: dense grid
        const cw = 7 * ly.scale + 2, ch = 9 * ly.scale + 2;
        for (let yy = top + 6; yy < HY - 6; yy += ch) for (let xx = x + 6 + taper; xx < x + w - 6 - taper; xx += cw) {
          if (R() > ly.lit + 0.25) continue;
          const c = rgb(R.pick(WIN)), b = R.r(0.2, 1) * ly.wb;
          lg.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${b.toFixed(2)})`;
          lg.fillRect(xx, yy, cw * 0.55, ch * 0.55);
        }
        x += w + R.r(2, 10);
        continue;
      }
      const gh = w * R.r(0.35, 0.8);
      const type = R.i(0, 4);
      const prof = gablePts(type, x, w, top, gh);
      const pts: Pt[] = [[x, HY], ...prof, [x + w, HY]];
      lg.fillStyle = linG(lg, 0, top - gh, 0, HY, [[0, ly.top], [0.25, ly.top], [1, ly.bot]]);
      poly(lg, pts); lg.fill();
      // side edge light
      lg.fillStyle = `rgba(255,120,190,${(0.18 * ly.wb).toFixed(2)})`;
      lg.fillRect(x, top, 1.5, h);
      // windows
      const cols = Math.max(2, Math.floor(w / (11 * ly.scale + 3)));
      const rows = Math.max(2, Math.floor(h / (16 * ly.scale + 4)));
      const cw = w / cols, ch = h / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (R() > ly.lit) continue;
        const col = rgb(R.chance(0.7) ? R.pick(WIN.slice(0, 3)) : R.pick(WIN));
        const b = Math.pow(R(), 0.8) * ly.wb;
        const wx = x + c * cw + cw * 0.28, wy = top + r * ch + ch * 0.25;
        lg.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(0.25 + b * 0.75).toFixed(2)})`;
        lg.fillRect(wx, wy, cw * 0.44, ch * 0.5);
        if (b > 0.5 && li > 0) { gg.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(b * 0.5).toFixed(2)})`; gg.fillRect(wx - 2, wy - 2, cw * 0.44 + 4, ch * 0.5 + 4); }
      }
      // neon shop sign at street level
      if (li > 0 && R.chance(0.28)) {
        const nc = R.pick(NEON);
        gg.fillStyle = nc; gg.globalAlpha = 0.9;
        gg.fillRect(x + w * 0.15, HY - R.r(10, 26) * ly.scale, w * R.r(0.4, 0.7), 4);
        gg.globalAlpha = 1;
      }
      x += w + R.r(0, 4);
    }
    g.save();
    hazeStrip(hazeA[li], 'rgba(255,140,90,A)', 260);
    g.restore();
    if (li < 2) spot(g, R.r(500, 1600), HY - 20, 800, '#ffa070', 0.2, 0.25);
  });
  // quay line on the far bank
  g.fillStyle = linG(g, 0, HY - 8, 0, HY + 4, [[0, 'rgba(20,6,40,0)'], [0.6, 'rgba(36,10,56,0.9)'], [1, '#12052a']]);
  g.fillRect(0, HY - 8, W, 12);
  // far bank lamps
  for (let x = 20; x < W; x += R.r(40, 90)) {
    spot(gg, x, HY - 3, 14, R.chance(0.5) ? '#ffcf80' : '#ff7ac0', 0.9);
  }
  addGlow(g, GL, [[14, 0.8], [70, 0.9]]);

  // ------------------------------------------------------------------ water
  const WH = H - HY;
  const refl = canvas(W, WH);
  const rg = ctx(refl);
  rg.fillStyle = linG(rg, 0, 0, 0, WH, [[0, '#a03060'], [0.2, '#58165a'], [0.55, '#200a3a'], [1, '#060210']]);
  rg.fillRect(0, 0, W, WH);
  rg.save();
  rg.translate(0, WH);
  rg.scale(1, -1);
  rg.globalAlpha = 0.36;
  rg.drawImage(out, 0, HY - WH, W, WH, 0, 0, W, WH);
  rg.restore();
  smearV(refl, 9);
  // neon streaks
  rg.save();
  rg.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const x = R.r(0, W), len = R.r(90, 360), w = R.r(2, 9), c = R.pick(NEON.concat(['#ffd080', '#ffd080', '#ff9ac8']));
    const c3 = rgb(c);
    rg.fillStyle = linG(rg, 0, 0, 0, len, [[0, `rgba(${c3[0]},${c3[1]},${c3[2]},${R.r(0.3, 0.7).toFixed(2)})`], [1, `rgba(${c3[0]},${c3[1]},${c3[2]},0)`]]);
    rg.fillRect(x, 0, w, len);
  }
  rg.restore();
  ripple(refl, 0, (y) => 0.8 + (y / WH) * 5, 77, 2, 0.05);
  // soft water: the mirror is already weakened and smeared; a gentle darkening toward us and a soft seam, no hard bands
  rg.save();
  rg.fillStyle = linG(rg, 0, 0, 0, WH, [[0, 'rgba(10,4,24,0.45)'], [0.12, 'rgba(10,4,24,0.08)'], [1, 'rgba(6,2,16,0.35)']]);
  rg.fillRect(0, 0, W, WH);
  rg.restore();
  {
    const soft = blurred(refl, 1, 2.5);
    rg.clearRect(0, 0, W, WH);
    rg.drawImage(soft, 0, 0, W, WH);
  }
  // soft horizontal sheen bands
  rg.save();
  rg.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) {
    const y = Math.pow(R(), 1.5) * WH, w = R.r(60, 380);
    rg.fillStyle = linG(rg, 0, y, 0, y + 3, [[0, 'rgba(255,170,200,0)'], [0.5, `rgba(255,190,220,${R.r(0.06, 0.18).toFixed(2)})`], [1, 'rgba(255,170,200,0)']]);
    rg.fillRect(R.r(0, W), y, w, 3);
  }
  rg.restore();
  g.drawImage(refl, 12, 0, W - 24, WH, 0, HY, W, WH);
  // water edge glow
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = linG(g, 0, HY, 0, HY + 40, [[0, 'rgba(255,200,140,0.35)'], [1, 'rgba(255,200,140,0)']]);
  g.fillRect(0, HY, W, 40);
  g.restore();

  // ------------------------------------------------------------------ foreground quay
  const quay: Pt[] = [[0, 716], [320, 712], [640, 720], [960, 742], [1120, 790], [1260, 857], [0, 857]];
  g.fillStyle = linG(g, 0, 700, 0, H, [[0, '#6a3478'], [0.35, '#4a2258'], [1, '#2a1238']]);
  poly(g, quay); g.fill();
  // the lamp and the city glow light the wet paving: a lit quay, not a dark wedge
  g.save();
  g.globalCompositeOperation = 'lighter';
  spot(g, 666, 760, 420, '#ffb070', 0.32, 0.2);
  spot(g, 300, 740, 380, '#ff70c0', 0.22, 0.16);
  g.restore();
  // wet rim along the quay edge (gradient strip, not an outline)
  g.fillStyle = linG(g, 0, 709, 0, 724, [[0, 'rgba(255,120,200,0.0)'], [0.3, 'rgba(255,140,200,0.55)'], [1, 'rgba(255,140,200,0)']]);
  poly(g, [[0, 711], [320, 707], [640, 715], [960, 737], [1030, 752], [1030, 764], [960, 752], [640, 730], [320, 722], [0, 726]]); g.fill();
  // puddles on the paving
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const px = R.r(40, 900), py = R.r(740, 835);
    const pc = R.pick(['#ff4fa8', '#ffb050', '#40e8e0']);
    spot(g, px, py, R.r(60, 160), pc, 0.3, 0.14);
  }
  g.restore();
  // bollards
  for (const bx of [120, 560, 840]) {
    const by = bx === 840 ? 735 : 716;
    g.fillStyle = '#0a0414';
    g.fillRect(bx - 5, by - 18, 10, 20);
    g.fillStyle = 'rgba(255,150,210,0.55)';
    g.fillRect(bx + 3, by - 18, 2, 20);
  }
  // lamp post with halo
  g.fillStyle = '#080310';
  g.fillRect(668, 560, 5, 160);
  g.fillRect(650, 556, 32, 5);
  spot(g, 666, 562, 160, '#ffc070', 0.7);
  spot(g, 666, 562, 34, '#fff0d0', 1);

  // the figure with umbrella, rim-lit (offset copy, no outline)
  const fx = 300, fy = 716;
  const figure = (c: string, dx: number, dy: number): void => {
    g.fillStyle = c;
    // umbrella canopy
    g.beginPath();
    g.moveTo(fx - 33 + dx, fy - 66 + dy);
    g.quadraticCurveTo(fx - 28 + dx, fy - 88 + dy, fx + dx, fy - 88 + dy);
    g.quadraticCurveTo(fx + 28 + dx, fy - 88 + dy, fx + 33 + dx, fy - 66 + dy);
    g.quadraticCurveTo(fx + 22 + dx, fy - 70 + dy, fx + 11 + dx, fy - 66 + dy);
    g.quadraticCurveTo(fx + dx, fy - 71 + dy, fx - 11 + dx, fy - 66 + dy);
    g.quadraticCurveTo(fx - 22 + dx, fy - 70 + dy, fx - 33 + dx, fy - 66 + dy);
    g.fill();
    g.fillRect(fx - 0.8 + dx, fy - 90 + dy, 1.6, 4);
    g.fillRect(fx + 3 + dx, fy - 68 + dy, 1.4, 26);
    // head
    g.beginPath(); g.arc(fx + dx, fy - 56 + dy, 5, 0, Math.PI * 2); g.fill();
    // coat
    poly(g, [[fx - 7 + dx, fy - 50 + dy], [fx + 8 + dx, fy - 50 + dy], [fx + 12 + dx, fy - 16 + dy], [fx - 12 + dx, fy - 16 + dy]].map(([a, b]) => [a, b] as Pt)); g.fill();
    // arm to umbrella
    g.fillRect(fx + 5 + dx, fy - 46 + dy, 7, 3);
    // legs
    g.fillRect(fx - 6 + dx, fy - 17 + dy, 4.5, 17);
    g.fillRect(fx + 1.5 + dx, fy - 17 + dy, 4.5, 17);
  };
  figure('#ff6ab8', 2.5, -1.5);
  figure('#ffb860', -2.5, -1);
  figure('#07020e', 0, 0);
  spot(g, fx + 20, fy - 40, 110, '#ff5aa8', 0.16, 1.2);

  // ------------------------------------------------------------------ finish
  bloom(out, { k: 0.1, alpha: 0.3, blur: 36 });
  // a little fine rain
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'butt';
  g.strokeStyle = 'rgba(255,215,240,0.1)';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 160; i++) {
    const x = R.r(0, W), y = R.r(0, H), l = R.r(10, 22);
    g.moveTo(x, y); g.lineTo(x - l * 0.18, y + l);
  }
  g.stroke();
  g.restore();
  // contrast grade: deepen blacks, keep highlights
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = radG(g, W / 2, HY - 80, 1300, [[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,1)'], [1, 'rgba(90,50,120,1)']]);
  g.fillRect(0, 0, W, H);
  g.restore();
}
