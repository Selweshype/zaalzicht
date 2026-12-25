// Poster toolkit: outlined type, billing block, Kijkwijzer badge, DEMO mark, grain.
// Every poster is a standalone SVG (viewBox 0 0 400 600) that must render inside <img>,
// so titles are drawn from glyph outlines and small text uses widely available font stacks.
import type { Film } from '../data/types';
import { ANTON, TIGHT4, TIGHT6, TIGHT8, type GlyphFont } from './glyphs';

export { ANTON, TIGHT4, TIGHT6, TIGHT8 };
export type { GlyphFont };

export const W = 400;
export const H = 600;

/** Round for compact markup. */
export const r = (n: number) => Math.round(n * 10) / 10;
export const r3 = (n: number) => Math.round(n * 1000) / 1000;

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Seeded PRNG so every poster is identical on every render. */
export function rng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Id helper: prefixes ids with the film id so inlined posters never collide. */
export const ider = (f: Film) => (s: string) => `${f.id}-${s}`;

// ---------------------------------------------------------------------------------------------
// Outlined type

const FIRST_MOVE = /^m(-?\d+)(?: |(?=-))(-?\d+)/;

export interface Placed { ch: string; d: string; x: number; adv: number }

/** Glyph positions in font units (1000/em). track is extra spacing in units. */
export function place(font: GlyphFont, text: string, track = 0): { glyphs: Placed[]; width: number } {
  const glyphs: Placed[] = [];
  let x = 0;
  let prev = '';
  for (const ch of text) {
    if (prev) x += font.kern[prev + ch] ?? 0;
    const adv = font.adv[ch] ?? (ch === ' ' ? 0 : 500);
    const sp = ch === ' ' ? Math.round((font === ANTON ? 220 : 260)) : 0;
    glyphs.push({ ch, d: font.d[ch] ?? '', x, adv: adv + sp });
    x += adv + sp + track;
    prev = ch;
  }
  return { glyphs, width: Math.max(0, x - track) };
}

/** One combined path (font units) for a string. */
export function pathOf(font: GlyphFont, text: string, track = 0): { d: string; width: number } {
  const { glyphs, width } = place(font, text, track);
  let d = '';
  for (const g of glyphs) {
    if (!g.d) continue;
    d += g.d.replace(FIRST_MOVE, (_m, a: string, b: string) => `M${+a + g.x} ${b}`);
  }
  return { d, width };
}

export function measure(font: GlyphFont, text: string, size: number, track = 0): number {
  return (pathOf(font, text, track).width * size) / 1000;
}

/** Font size that makes text exactly `width` px wide. */
export function fit(font: GlyphFont, text: string, width: number, track = 0): number {
  return (width * 1000) / Math.max(1, pathOf(font, text, track).width);
}

export interface WordOpts {
  track?: number;
  anchor?: 'start' | 'middle' | 'end';
  /** extra attributes on the <path>, e.g. fill="..." */
  a?: string;
  /** horizontal stretch factor (1 = normal) */
  sx?: number;
}

/** A word as a single outlined path. (x, y) is the baseline origin; size is the em size in px. */
export function word(font: GlyphFont, text: string, x: number, y: number, size: number, o: WordOpts = {}): string {
  const { d, width } = pathOf(font, text, o.track ?? 0);
  const s = size / 1000;
  const sx = s * (o.sx ?? 1);
  const w = width * sx;
  const ox = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
  const sc = sx === s ? `${r3(s)}` : `${r3(sx)} ${r3(s)}`;
  return `<path transform="translate(${r(ox)} ${r(y)}) scale(${sc})" d="${d}" ${o.a ?? ''}/>`;
}

/** Single glyph path with its own transform (for per-letter animation-like layouts). */
export function glyph(font: GlyphFont, ch: string, x: number, y: number, size: number, a = '', extra = ''): string {
  const d = font.d[ch];
  if (!d) return '';
  return `<path transform="translate(${r(x)} ${r(y)})${extra ? ' ' + extra : ''} scale(${r3(size / 1000)})" d="${d}" ${a}/>`;
}

/** Stroke width in px expressed in the glyph coordinate system of a given size. */
export const sw = (px: number, size: number) => r((px * 1000) / size);

// ---------------------------------------------------------------------------------------------
// Live text (small type). Stacks are metric-compatible across platforms where possible.

export const FAM = {
  sans: "'Inter Tight',Inter,'Helvetica Neue',Arial,sans-serif",
  serif: "'Times New Roman',Times,'Liberation Serif',serif",
  mono: "'Courier New',Courier,'Liberation Mono',monospace",
};

export interface TextOpts {
  size: number;
  fill?: string;
  fam?: string;
  wt?: number | string;
  anchor?: 'start' | 'middle' | 'end';
  ls?: number; // letter-spacing px
  len?: number; // force width (textLength, spacingAndGlyphs)
  op?: number;
  italic?: boolean;
  a?: string;
}

export function text(x: number, y: number, s: string, o: TextOpts): string {
  const at = [
    `x="${r(x)}" y="${r(y)}"`,
    `font-family="${o.fam ?? FAM.sans}"`,
    `font-size="${o.size}"`,
    o.wt ? `font-weight="${o.wt}"` : '',
    o.fill ? `fill="${o.fill}"` : '',
    o.anchor && o.anchor !== 'start' ? `text-anchor="${o.anchor}"` : '',
    o.ls ? `letter-spacing="${o.ls}"` : '',
    o.len ? `textLength="${r(o.len)}" lengthAdjust="spacingAndGlyphs"` : '',
    o.op !== undefined ? `opacity="${o.op}"` : '',
    o.italic ? 'font-style="italic"' : '',
    o.a ?? '',
  ].filter(Boolean).join(' ');
  return `<text ${at}>${esc(s)}</text>`;
}

// ---------------------------------------------------------------------------------------------
// Real-poster details

const RELEASE: Record<string, string> = {
  neonregen: 'VANAF 10 DECEMBER IN DE BIOSCOOP',
  'zwarte-zon': 'VANAF 3 DECEMBER IN DE BIOSCOOP',
  'de-laatste-veerpont': 'NU IN DE BIOSCOOP',
  'orbit-negen': 'VANAF 26 NOVEMBER IN DE BIOSCOOP',
  'kleine-walvis-wim': 'VANAF 10 DECEMBER IN DE BIOSCOOP',
  tulpenkoorts: 'VANAF 19 NOVEMBER IN DE BIOSCOOP',
  'stille-grachten': 'VANAF 12 NOVEMBER IN DE BIOSCOOP',
  polderstorm: 'VANAF 3 DECEMBER IN DE BIOSCOOP',
  'het-zilveren-uur': 'NU IN DE BIOSCOOP',
  'de-grote-sprong': 'VANAF 26 NOVEMBER IN DE BIOSCOOP',
  'bureau-nachtwacht': 'VANAF 10 DECEMBER IN DE BIOSCOOP',
  koraal: 'VANAF 5 NOVEMBER IN DE BIOSCOOP',
  spookstad: 'VANAF 19 NOVEMBER IN DE BIOSCOOP',
  vuurvogel: 'VANAF 3 DECEMBER IN DE BIOSCOOP',
  'koud-bloed': 'VANAF 12 NOVEMBER IN DE BIOSCOOP',
  'de-stuntman': 'NU IN DE BIOSCOOP',
  'het-archief': 'VANAF 29 OKTOBER IN DE BIOSCOOP',
  'zomer-in-zandvoort': 'VANAF 10 DECEMBER IN DE BIOSCOOP',
};
export const release = (f: Film) => RELEASE[f.id] ?? 'NU IN DE BIOSCOOP';

/** Cast names without role prefixes, upper case. */
export function castNames(f: Film): string[] {
  return f.cast.map((c) => c.replace(/^[a-z]+:\s*/i, '').toUpperCase());
}
function castRole(f: Film): string {
  if (f.cast.some((c) => /^stem/i.test(c))) return 'MET DE STEMMEN VAN';
  if (f.cast.some((c) => /^verteller/i.test(c))) return 'VERTELD DOOR';
  return 'MET';
}

/** Rough natural width of a string in em for a sans face (for condensing by textLength). */
const emw = (s: string) => s.length * 0.56;

/**
 * Billing block: condensed credit lines squeezed to an exact width, like the small print under a
 * one-sheet. Role words small, names large. Returns markup and the height used.
 */
export function billing(
  f: Film,
  cx: number,
  y: number,
  w: number,
  fill: string,
  o: { op?: number; squeeze?: number; anchor?: 'middle' | 'start'; wt?: number } = {},
): { svg: string; h: number } {
  const sq = o.squeeze ?? 1.75; // natural width / target width
  const names = castNames(f);
  const dir = f.director.toUpperCase();
  const title = f.title.toUpperCase();
  type Part = [string, boolean]; // [text, big]
  const l1: Part[] = [
    ['MOVIE TIME DEMO PRESENTEERT', false], [' ', true], ['EEN FILM VAN', false], [` ${dir}  `, true],
    [castRole(f), false], [` ${names.join('  ')}  `, true], ['IN', false], [` “${title}”`, true],
  ];
  const l2: Part[] = [
    ['REGIE', false], [` ${dir}  `, true], ['SCENARIO', false], [` ${dir}  `, true],
    ['GENRE', false], [` ${f.genres.join(' · ').toUpperCase()}  `, true],
    ['SPEELDUUR', false], [` ${f.minutes} MIN  `, true], ['TAAL', false], [` ${f.language.toUpperCase()}`, true],
  ];
  const ratio = 0.6;
  const lineSvg = (parts: Part[], yy: number) => {
    const nat = parts.reduce((a, [t, big]) => a + emw(t) * (big ? 1 : ratio), 0);
    const size = Math.min(13, (w * sq) / nat);
    const x = o.anchor === 'start' ? cx : cx - w / 2;
    const spans = parts
      .map(([t, big]) => `<tspan font-size="${r(big ? size : size * ratio)}"${big ? '' : ' dy="0"'}>${esc(t)}</tspan>`)
      .join('');
    return {
      size,
      svg: `<text x="${r(x)}" y="${r(yy)}" font-family="${FAM.sans}" font-weight="${o.wt ?? 600}" fill="${fill}" textLength="${r(w)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${spans}</text>`,
    };
  };
  const a = lineSvg(l1, y);
  const b = lineSvg(l2, y + a.size * 0.95);
  const smallY = y + a.size * 0.95 + b.size * 0.9;
  const note = `DEMO-POSTER · ALLE NAMEN, DATA EN VOORSTELLINGEN ZIJN FICTIEF · © ${f.year} MOVIE TIME`;
  const c = `<text x="${r(o.anchor === 'start' ? cx : cx - w / 2)}" y="${r(smallY)}" font-family="${FAM.sans}" font-size="4.6" font-weight="500" fill="${fill}" textLength="${r(w)}" lengthAdjust="spacingAndGlyphs">${esc(note)}</text>`;
  return { svg: `<g opacity="${o.op ?? 0.85}">${a.svg}${b.svg}${c}</g>`, h: smallY - y + 4 };
}

const BADGE: Record<Film['rating'], string> = {
  '': 'none', AL: '#29a04a', '6': '#8cc63f', '9': '#f2c500', '12': '#f39200', '14': '#e85d0c', '16': '#e2001a', '18': '#1d1d1b',
};

/** Kijkwijzer-style age badge (generic roundel, not the official pictogram). Top-left corner at x,y. */
export function badge(f: Film, x: number, y: number, s = 20, ring = '#ffffff'): string {
  const col = BADGE[f.rating];
  const label = f.rating;
  const size = label === 'AL' ? s * 0.5 : label.length > 1 ? s * 0.56 : s * 0.62;
  const ty = y + s / 2 + (size * TIGHT8.cap) / 2000;
  return `<g><rect x="${r(x)}" y="${r(y)}" width="${s}" height="${s}" rx="${r(s * 0.22)}" fill="${col}" stroke="${ring}" stroke-width="${r(s * 0.06)}"/>${word(TIGHT8, label, x + s / 2, ty, size, { anchor: 'middle', a: `fill="${f.rating === '9' ? '#1d1d1b' : '#fff'}"`, track: -10 })}</g>`;
}

/** Tiny DEMO tag. (x, y) top-left. */
export function demoMark(x: number, y: number, col: string, op = 0.9): string {
  const size = 6.4;
  const tw = measure(TIGHT8, 'DEMO', size, 160);
  const w = tw + 8;
  return `<g opacity="${op}"><rect x="${r(x + 0.4)}" y="${r(y + 0.4)}" width="${r(w)}" height="11" rx="2.5" fill="none" stroke="${col}" stroke-width=".8"/>${word(TIGHT8, 'DEMO', x + 4, y + 8.1, size, { track: 160, a: `fill="${col}"` })}</g>`;
}

/** Release line (live bold sans, squeezed to a fixed width so every platform lays it out the same). */
export function dateLine(f: Film, cx: number, y: number, size: number, fill: string, wdt = 0, o: { wt?: number; fam?: string; ls?: number } = {}): string {
  const t = release(f);
  const nat = t.length * size * 0.66 + t.length * (o.ls ?? size * 0.16);
  const len = wdt || Math.min(nat, 230);
  return text(cx, y, t, { size, fill, wt: o.wt ?? 800, anchor: 'middle', len, fam: o.fam, ls: o.ls ?? r(size * 0.16) });
}

/**
 * Standard bottom block: billing, then a row with badge, release line and DEMO tag.
 * Returns markup. `y` is the top of the billing block.
 */
export function footer(
  f: Film,
  y: number,
  o: { fill: string; date?: string; w?: number; badgeRing?: string; op?: number; dateSize?: number; cx?: number } = { fill: '#fff' },
): string {
  const w = o.w ?? 300;
  const cx = o.cx ?? 200;
  const bill = billing(f, cx, y, w, o.fill, { op: o.op });
  const rowY = y + bill.h + 5;
  const ds = o.dateSize ?? 9.5;
  const date = dateLine(f, cx, rowY + 10, ds, o.date ?? o.fill, Math.min(w - 84, release(f).length * ds * 0.78));
  return `${bill.svg}${date}${badge(f, cx - w / 2, rowY - 1, 15, o.badgeRing ?? 'none')}${demoMark(cx + w / 2 - 31, rowY + 1, o.fill, 0.85)}`;
}

// ---------------------------------------------------------------------------------------------
// Texture

/** Film grain filter def. Use with grainRect. */
export function grainDef(id: string, freq = 0.85, alpha = 0.55): string {
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 ${alpha * 2} ${-alpha * 0.55}"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
}
export function grainRect(id: string, op = 0.5, blend = 'overlay'): string {
  return `<rect width="${W}" height="${H}" fill="#808080" filter="url(#${id})" opacity="${op}" style="mix-blend-mode:${blend}"/>`;
}

/** Radial vignette def + rect. */
export function vignette(id: string, col = '#000', op = 0.7, cx = 0.5, cy = 0.45, rr = 0.75): { def: string; rect: string } {
  return {
    def: `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}"><stop offset=".55" stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity="${op}"/></radialGradient>`,
    rect: `<rect width="${W}" height="${H}" fill="url(#${id})"/>`,
  };
}

export function lin(id: string, stops: [number, string, number?][], x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = ''): string {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${extra ? ' ' + extra : ''}>${stops
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`)
    .join('')}</linearGradient>`;
}
export function rad(id: string, stops: [number, string, number?][], cx = 0.5, cy = 0.5, rr = 0.5, extra = ''): string {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}"${extra ? ' ' + extra : ''}>${stops
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`)
    .join('')}</radialGradient>`;
}

/** Wrap body in the poster root. */
export function svgRoot(f: Film, defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(`Poster ${f.title} (demo)`)}"><defs><clipPath id="${f.id}-frame"><rect width="${W}" height="${H}"/></clipPath>${defs}</defs><g clip-path="url(#${f.id}-frame)">${body}</g></svg>`;
}
