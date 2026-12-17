// Shared painting toolkit for the screen stills. Canvas 2D only, seeded randomness only.
import { hash, mulberry32 } from '../../data/demo';

export const W = 2048;
export const H = 857;
export type G = CanvasRenderingContext2D;
export type Pt = [number, number];
export const SANS = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';

export function canvas(w = W, h = H): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
export function ctx(c: HTMLCanvasElement): G {
  return c.getContext('2d')!;
}

// --- randomness ----------------------------------------------------------------
export interface Rng {
  (): number;
  r(a: number, b: number): number;
  i(a: number, b: number): number;
  pick<T>(a: readonly T[]): T;
  chance(p: number): boolean;
  n(): number; // roughly normal, mean 0, sd 1
}
export function makeRng(seed: string | number): Rng {
  const base = mulberry32(typeof seed === 'number' ? seed : hash(seed));
  const f = (() => base()) as Rng;
  f.r = (a, b) => a + (b - a) * base();
  f.i = (a, b) => Math.floor(a + (b - a + 1) * base());
  f.pick = (a) => a[Math.floor(base() * a.length)];
  f.chance = (p) => base() < p;
  f.n = () => (base() + base() + base() + base() - 2) * 1.732;
  return f;
}

// --- colour -------------------------------------------------------------------------
export type RGB = [number, number, number];
const cache = new Map<string, RGB>();
export function rgb(c: string): RGB {
  const hit = cache.get(c);
  if (hit) return hit;
  if (c.startsWith('rgb')) {
    const m = c.match(/[\d.]+/g)!.map(Number);
    const v: RGB = [m[0], m[1], m[2]];
    cache.set(c, v);
    return v;
  }
  let h = c.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const v: RGB = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  cache.set(c, v);
  return v;
}
const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a), y = rgb(b);
  return `rgb(${cl(x[0] + (y[0] - x[0]) * t)},${cl(x[1] + (y[1] - x[1]) * t)},${cl(x[2] + (y[2] - x[2]) * t)})`;
}
export function mixA(a: string, b: string, t: number, al: number): string {
  const x = rgb(a), y = rgb(b);
  return `rgba(${cl(x[0] + (y[0] - x[0]) * t)},${cl(x[1] + (y[1] - x[1]) * t)},${cl(x[2] + (y[2] - x[2]) * t)},${al})`;
}
export function rgba(c: string, a: number): string {
  const x = rgb(c);
  return `rgba(${x[0]},${x[1]},${x[2]},${Math.max(0, Math.min(1, a))})`;
}
export function scale(c: string, k: number): string {
  const x = rgb(c);
  return `rgb(${cl(x[0] * k)},${cl(x[1] * k)},${cl(x[2] * k)})`;
}
export function hexOf(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => cl(v).toString(16).padStart(2, '0')).join('');
}
export function mixHex(a: string, b: string, t: number): string {
  const x = rgb(a), y = rgb(b);
  return hexOf(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}

// --- shapes and gradients -----------------------------------------------------------
export function linG(g: G, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>): CanvasGradient {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) gr.addColorStop(Math.max(0, Math.min(1, o)), c);
  return gr;
}
export function radG(g: G, x: number, y: number, r: number, stops: Array<[number, string]>, r0 = 0): CanvasGradient {
  const gr = g.createRadialGradient(x, y, r0, x, y, Math.max(r, r0 + 0.01));
  for (const [o, c] of stops) gr.addColorStop(Math.max(0, Math.min(1, o)), c);
  return gr;
}
export function poly(g: G, pts: Pt[], close = true): void {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
}
export function fillPoly(g: G, pts: Pt[], style: string | CanvasGradient): void {
  poly(g, pts);
  g.fillStyle = style;
  g.fill();
}
/** Soft round light: colour at the centre fading to nothing. */
export function spot(g: G, x: number, y: number, r: number, color: string, a = 1, sy = 1): void {
  if (r <= 0.5) return;
  g.save();
  g.translate(x, y);
  g.scale(1, sy);
  g.fillStyle = radG(g, 0, 0, r, [[0, rgba(color, a)], [0.25, rgba(color, a * 0.55)], [0.6, rgba(color, a * 0.14)], [1, rgba(color, 0)]]);
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}
export function ellipse(g: G, x: number, y: number, rx: number, ry: number, rot = 0): void {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

/** Smooth closed blob through points (Catmull-Rom to Bezier). */
export function smoothPath(g: G, pts: Pt[], closed = true): void {
  const n = pts.length;
  g.beginPath();
  if (n < 3) { poly(g, pts, closed); return; }
  const P = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  g.moveTo(P(0)[0], P(0)[1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}

// --- noise ---------------------------------------------------------------------------
/** 1D value noise, smooth, deterministic per seed. */
export function noise1(seed: number) {
  const r = mulberry32(seed);
  const t = Array.from({ length: 512 }, () => r());
  return (x: number) => {
    const i = Math.floor(x), f = x - i;
    const a = t[((i % 512) + 512) % 512], b = t[(((i + 1) % 512) + 512) % 512];
    const s = f * f * (3 - 2 * f);
    return a + (b - a) * s;
  };
}
/** Fractal 1D noise in [0,1]. */
export function fbm1(seed: number, oct = 4) {
  const ns = Array.from({ length: oct }, (_, i) => noise1(seed + i * 7919));
  return (x: number) => {
    let v = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { v += ns[i](x * f) * a; n += a; a *= 0.5; f *= 2; }
    return v / n;
  };
}

/** A soft cloud texture at low resolution, stretched. Returns a canvas of size w x h. */
export function cloudTexture(seed: number, w: number, h: number, opts: { cells?: number; stretch?: number; contrast?: number } = {}): HTMLCanvasElement {
  const cw = 96, ch = Math.max(8, Math.round(96 * (h / w) * (opts.stretch ?? 1)));
  const small = canvas(cw, ch);
  const sg = ctx(small);
  const img = sg.createImageData(cw, ch);
  const r = mulberry32(seed);
  // layered value noise grid
  const layers = [4, 8, 16, 32].map((n) => {
    const gw = n + 1, gh = Math.max(2, Math.round(n * ch / cw) + 1);
    return { n, gw, gh, v: Array.from({ length: gw * gh }, () => r()) };
  });
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    let v = 0, a = 0.5, s = 0;
    for (const L of layers) {
      const fx = (x / cw) * L.n, fy = (y / ch) * (L.gh - 1);
      const ix = Math.min(L.gw - 2, Math.floor(fx)), iy = Math.min(L.gh - 2, Math.floor(fy));
      const tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const p = (i: number, j: number) => L.v[j * L.gw + i];
      const top = p(ix, iy) + (p(ix + 1, iy) - p(ix, iy)) * sx;
      const bot = p(ix, iy + 1) + (p(ix + 1, iy + 1) - p(ix, iy + 1)) * sx;
      v += (top + (bot - top) * sy) * a; s += a; a *= 0.5;
    }
    v /= s;
    const k = opts.contrast ?? 2.2;
    v = Math.max(0, Math.min(1, (v - 0.5) * k + 0.5));
    const o = (y * cw + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
    img.data[o + 3] = Math.round(v * 255);
  }
  sg.putImageData(img, 0, 0);
  const out = canvas(w, h);
  const og = ctx(out);
  og.imageSmoothingQuality = 'high';
  og.drawImage(small, 0, 0, w, h);
  return out;
}

/** Tint a white alpha mask into a colour (in place). */
export function tintMask(c: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const g = ctx(c);
  g.save();
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.restore();
  return c;
}

// --- glow / bloom ---------------------------------------------------------------------
export interface GlowLayer { c: HTMLCanvasElement; g: G; k: number }
/** Low-resolution layer for emissive things. Draw into it in full-frame coordinates. */
export function glowLayer(k = 0.25): GlowLayer {
  const c = canvas(W * k, H * k);
  const g = ctx(c);
  g.scale(k, k);
  return { c, g, k };
}
/** Add the blurred glow layer to the frame with several radii (full-frame pixels). */
export function addGlow(dst: G, L: GlowLayer, passes: Array<[number, number]>): void {
  const t = canvas(L.c.width, L.c.height);
  const tg = ctx(t);
  dst.save();
  dst.globalCompositeOperation = 'lighter';
  for (const [blur, a] of passes) {
    tg.clearRect(0, 0, t.width, t.height);
    tg.filter = `blur(${Math.max(0.3, blur * L.k)}px)`;
    tg.drawImage(L.c, 0, 0);
    tg.filter = 'none';
    dst.globalAlpha = a;
    dst.drawImage(t, 0, 0, W, H);
  }
  dst.restore();
}
/** Threshold-ish bloom from the frame itself. */
export function bloom(dst: HTMLCanvasElement, o: { k?: number; pre?: string; blur?: number; alpha?: number; op?: GlobalCompositeOperation } = {}): void {
  const k = o.k ?? 0.125;
  const s = canvas(W * k, H * k);
  const sg = ctx(s);
  sg.filter = `${o.pre ?? 'brightness(0.9) contrast(2.6)'} blur(${(o.blur ?? 24) * k}px)`;
  sg.drawImage(dst, 0, 0, s.width, s.height);
  const g = ctx(dst);
  g.save();
  g.globalCompositeOperation = o.op ?? 'screen';
  g.globalAlpha = o.alpha ?? 0.5;
  g.drawImage(s, 0, 0, W, H);
  g.restore();
}
/** Small blurred copy of a canvas (for lit rain, light spill, etc). */
export function blurred(src: HTMLCanvasElement, k: number, blur: number, extra = ''): HTMLCanvasElement {
  const s = canvas(src.width * k, src.height * k);
  const g = ctx(s);
  g.filter = `${extra} blur(${blur * k}px)`;
  g.drawImage(src, 0, 0, s.width, s.height);
  return s;
}

// --- film finishing -------------------------------------------------------------------
let grainTile: HTMLCanvasElement | null = null;
function grainPattern(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const c = canvas(256, 256);
  const g = ctx(c);
  const img = g.createImageData(256, 256);
  const r = mulberry32(90210);
  for (let i = 0; i < 256 * 256; i++) {
    const v = 128 + ((r() + r() + r()) / 3 - 0.5) * 255 * 1.6;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = cl(v);
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}
export function grain(g: G, amount = 0.1, seed = 0): void {
  const tile = grainPattern();
  const pat = g.createPattern(tile, 'repeat')!;
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = amount;
  g.translate(-(seed % 256), -((seed >> 8) % 256));
  g.fillStyle = pat;
  g.fillRect(seed % 256, (seed >> 8) % 256, W, H);
  g.restore();
}
export function vignette(g: G, amount = 0.55, cx = W / 2, cy = H / 2, inner = 0.42, color = '#000000'): void {
  g.save();
  g.translate(cx, cy);
  g.scale(1, H / W * 1.6);
  const R = Math.hypot(W, H) * 0.62;
  g.fillStyle = radG(g, 0, 0, R, [[0, rgba(color, 0)], [inner, rgba(color, 0)], [0.8, rgba(color, amount * 0.6)], [1, rgba(color, amount)]]);
  g.fillRect(-W * 2, -H * 4, W * 4, H * 8);
  g.restore();
}
export function overlayFill(g: G, style: string | CanvasGradient, op: GlobalCompositeOperation, alpha = 1): void {
  g.save();
  g.globalCompositeOperation = op;
  g.globalAlpha = alpha;
  g.fillStyle = style;
  g.fillRect(0, 0, W, H);
  g.restore();
}
/** Standard finishing pass: grade, lifted blacks, vignette, grain. */
export function finish(c: HTMLCanvasElement, o: {
  seed: number;
  shadows?: string; highlights?: string; gradeAlpha?: number;
  lift?: string; vignette?: number; vx?: number; vy?: number; grain?: number;
  bloom?: number; bloomPre?: string; bloomBlur?: number; contrast?: number;
}): void {
  const g = ctx(c);
  if (o.bloom) bloom(c, { alpha: o.bloom, pre: o.bloomPre, blur: o.bloomBlur });
  if (o.shadows || o.highlights) {
    const gr = linG(g, 0, 0, 0, H, [[0, o.highlights ?? '#808080'], [1, o.shadows ?? '#808080']]);
    overlayFill(g, gr, 'soft-light', o.gradeAlpha ?? 0.35);
  }
  if (o.contrast) {
    // gentle S-curve via overlay of the frame with itself is costly; use a mid-grey soft-light instead
    overlayFill(g, '#9a9a9a', 'soft-light', o.contrast);
  }
  if (o.lift) overlayFill(g, o.lift, 'lighten', 1);
  vignette(g, o.vignette ?? 0.55, o.vx ?? W / 2, o.vy ?? H / 2);
  grain(g, o.grain ?? 0.09, o.seed);
}

// --- weather / particles ---------------------------------------------------------------
export interface RainOpts {
  n: number; angle?: number; len?: [number, number]; alpha?: [number, number]; width?: [number, number];
  color?: string; y0?: number; y1?: number; x0?: number; x1?: number;
}
/** Rain streaks, batched by alpha bucket. */
export function rain(g: G, rnd: Rng, o: RainOpts): void {
  const buckets = 5;
  const paths: Path2D[] = Array.from({ length: buckets }, () => new Path2D());
  const widths: number[] = Array.from({ length: buckets }, () => 1);
  const ang = o.angle ?? 0.12;
  const [l0, l1] = o.len ?? [18, 60];
  const [w0, w1] = o.width ?? [1, 1.6];
  for (let i = 0; i < o.n; i++) {
    const b = Math.floor(rnd() * buckets);
    const x = rnd.r(o.x0 ?? -60, o.x1 ?? W + 60), y = rnd.r(o.y0 ?? -60, o.y1 ?? H);
    const L = rnd.r(l0, l1) * (0.6 + b / buckets * 0.8);
    paths[b].moveTo(x, y);
    paths[b].lineTo(x + Math.sin(ang) * L, y + Math.cos(ang) * L);
    widths[b] = w0 + (w1 - w0) * (b / (buckets - 1));
  }
  const [a0, a1] = o.alpha ?? [0.06, 0.3];
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = o.color ?? '#cfe6ff';
  for (let b = 0; b < buckets; b++) {
    g.globalAlpha = a0 + (a1 - a0) * (b / (buckets - 1));
    g.lineWidth = widths[b];
    g.stroke(paths[b]);
  }
  g.restore();
}
/** Colour a white mask with a (brightened, blurred) copy of the scene and add it: rain lit by what is behind it. */
export function litByScene(dst: G, mask: HTMLCanvasElement, sceneSmall: HTMLCanvasElement, alpha = 1): void {
  const mg = ctx(mask);
  mg.save();
  mg.globalCompositeOperation = 'source-atop';
  mg.drawImage(sceneSmall, 0, 0, mask.width, mask.height);
  mg.restore();
  dst.save();
  dst.globalCompositeOperation = 'lighter';
  dst.globalAlpha = alpha;
  dst.drawImage(mask, 0, 0, W, H);
  dst.restore();
}

/** Vertical smear by squashing then stretching (bilinear). */
export function smearV(c: HTMLCanvasElement, factor: number, y0 = 0): void {
  const h = c.height - y0;
  const s = canvas(c.width, Math.max(2, h / factor));
  const sg = ctx(s);
  sg.drawImage(c, 0, y0, c.width, h, 0, 0, s.width, s.height);
  const g = ctx(c);
  g.clearRect(0, y0, c.width, h);
  g.imageSmoothingQuality = 'high';
  g.drawImage(s, 0, 0, s.width, s.height, 0, y0, c.width, h);
}
/** Horizontal ripple displacement by row strips; amplitude grows toward the bottom. */
export function ripple(c: HTMLCanvasElement, y0: number, amp: (y: number) => number, seed: number, strip = 3, freq = 0.05): void {
  const src = canvas(c.width, c.height);
  ctx(src).drawImage(c, 0, 0);
  const g = ctx(c);
  g.clearRect(0, y0, c.width, c.height - y0);
  const n1 = noise1(seed), n2 = noise1(seed + 101);
  for (let y = Math.floor(y0); y < c.height; y += strip) {
    const a = amp(y);
    const dx = (n1(y * freq) - 0.5) * 2 * a + (n2(y * freq * 3.7) - 0.5) * a * 0.8;
    g.drawImage(src, 0, y, c.width, strip, dx, y, c.width, strip);
  }
}

export function stars(g: G, rnd: Rng, n: number, x0: number, y0: number, x1: number, y1: number, color = '#ffffff', maxA = 0.9, sizes: [number, number] = [0.5, 1.6]): void {
  g.save();
  for (let i = 0; i < n; i++) {
    const x = rnd.r(x0, x1), y = rnd.r(y0, y1);
    const s = sizes[0] + Math.pow(rnd(), 3) * (sizes[1] - sizes[0]);
    g.globalAlpha = rnd.r(0.15, maxA);
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, s, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** Volumetric light: soft wedges from a point, drawn additively. */
export function rays(g: G, rnd: Rng, x: number, y: number, o: {
  n: number; dir: number; spread: number; len: number; color: string; alpha: number; width?: [number, number];
}): void {
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < o.n; i++) {
    const a = o.dir + (rnd() - 0.5) * o.spread;
    const wdt = rnd.r(o.width?.[0] ?? 0.01, o.width?.[1] ?? 0.05);
    const L = o.len * rnd.r(0.6, 1.1);
    const x1 = x + Math.cos(a - wdt) * L, y1 = y + Math.sin(a - wdt) * L;
    const x2 = x + Math.cos(a + wdt) * L, y2 = y + Math.sin(a + wdt) * L;
    const gr = g.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L);
    const al = o.alpha * rnd.r(0.3, 1);
    gr.addColorStop(0, rgba(o.color, al));
    gr.addColorStop(0.5, rgba(o.color, al * 0.35));
    gr.addColorStop(1, rgba(o.color, 0));
    g.fillStyle = gr;
    poly(g, [[x, y], [x1, y1], [x2, y2]]);
    g.fill();
  }
  g.restore();
}

/** Anamorphic horizontal flare streak through a light. */
export function streak(g: G, x: number, y: number, len: number, color: string, a = 0.6, th = 3): void {
  g.save();
  g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(x - len, 0, x + len, 0);
  gr.addColorStop(0, rgba(color, 0));
  gr.addColorStop(0.42, rgba(color, a * 0.35));
  gr.addColorStop(0.5, rgba(color, a));
  gr.addColorStop(0.58, rgba(color, a * 0.35));
  gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr;
  g.fillRect(x - len, y - th / 2, len * 2, th);
  g.globalAlpha = 0.35;
  g.fillRect(x - len * 0.6, y - th * 2, len * 1.2, th * 4);
  g.restore();
}

/** Particles: soft dots (dust, embers, snow, sparks). */
export function motes(g: G, rnd: Rng, n: number, area: [number, number, number, number], color: string, size: [number, number], alpha: [number, number]): void {
  g.save();
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = rnd.r(area[0], area[2]), y = rnd.r(area[1], area[3]);
    const s = rnd.r(size[0], size[1]);
    g.globalAlpha = rnd.r(alpha[0], alpha[1]);
    g.beginPath();
    g.arc(x, y, s, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** Recursive bare tree / branch silhouette. */
export function branch(g: G, rnd: Rng, x: number, y: number, ang: number, len: number, wdt: number, depth: number): void {
  if (depth <= 0 || len < 2) return;
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  g.lineWidth = Math.max(0.6, wdt);
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + Math.cos(ang + 0.2) * len * 0.5, y + Math.sin(ang + 0.2) * len * 0.5, x2, y2);
  g.stroke();
  const kids = depth > 3 ? 2 + (rnd() < 0.4 ? 1 : 0) : 2;
  for (let i = 0; i < kids; i++) {
    branch(g, rnd, x2, y2, ang + rnd.r(-0.6, 0.6), len * rnd.r(0.62, 0.8), wdt * 0.68, depth - 1);
  }
}
