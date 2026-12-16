// NEONREGEN — featured film. Low camera on a flooded canal at night: rows of gabled canal houses
// converge on a pink neon haze, neon strips and hanging signs streak in the water, a lone figure
// with an umbrella stands ankle-deep in the foreground. Neon-tube title with a rippled reflection.
import type { Film } from '../../data/types';
import { ANTON, TIGHT6, TIGHT8, FAM, footer, glyph, grainDef, grainRect, ider, lin, measure, rad, r, rng, svgRoot, text, word, fit, sw } from '../kit';

type Pt = [number, number];

export function neonregen(f: Film): string {
  const id = ider(f);
  const [, teal, pink] = f.palette;
  const rand = rng(91);
  const VX = 200, VY = 292, FOC = 250, EYE = 0.55;
  const P = (X: number, Y: number, z: number): Pt => [VX + (X * FOC) / z, VY - ((Y - EYE) * FOC) / z];
  const poly = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L') + 'Z';

  // ---- canal houses ------------------------------------------------------------------------
  type House = { side: number; z0: number; w: number; h: number; kind: number; shade: string };
  const houses: House[] = [];
  for (const side of [-1, 1]) {
    let z = side < 0 ? 6.5 : 7.2;
    while (z < 70) {
      const w = 3.6 + rand() * 2.6;
      // atmospheric depth: far houses fade into the magenta haze
      const t = Math.min(1, Math.max(0, (z - 4) / 60));
      const lv = Math.min(5, Math.floor(t * 6 + rand() * 0.9));
      houses.push({ side, z0: z, w, h: 10 + rand() * 5.5, kind: z > 38 ? 2 + Math.floor(rand() * 2) : Math.floor(rand() * 4), shade: ['#040a14', '#08122a', '#100f33', '#1d1240', '#2e154b', '#45195a'][lv] });
      z += w;
    }
  }
  const X0 = 9;
  // Gable outline in (t along house, Y) for 4 Amsterdam gable types.
  const gable = (k: number, h: number): Pt[] => {
    if (k === 0) return [[0, h], [0, h + 1], [0.16, h + 1], [0.16, h + 2], [0.32, h + 2], [0.32, h + 3], [0.44, h + 3], [0.44, h + 4.1], [0.56, h + 4.1], [0.56, h + 3], [0.68, h + 3], [0.68, h + 2], [0.84, h + 2], [0.84, h + 1], [1, h + 1], [1, h]];
    if (k === 1) return [[0, h], [0.12, h + 0.5], [0.28, h + 1], [0.3, h + 3.2], [0.42, h + 3.9], [0.5, h + 4.3], [0.58, h + 3.9], [0.7, h + 3.2], [0.72, h + 1], [0.88, h + 0.5], [1, h]];
    if (k === 2) return [[0, h], [0.5, h + 3.6], [1, h]];
    return [[0, h], [0, h + 0.7], [1, h + 0.7], [1, h]];
  };
  const housePts = (hs: House, m: number): Pt[] => {
    const X = hs.side * X0;
    const pts: Pt[] = [[0, 0], ...gable(hs.kind, hs.h), [1, 0]];
    return pts.map(([t, Y]) => P(X, m * Y, hs.z0 + t * hs.w));
  };
  const ordered = [...houses].sort((a, b) => b.z0 - a.z0);
  const houseSvg = (m: number) => {
    const by: Record<string, string> = {};
    for (const hs of ordered) by[hs.shade] = (by[hs.shade] ?? '') + poly(housePts(hs, m));
    return Object.entries(by).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('');
  };
  // Rim light along the gable contours (from the neon haze in the distance).
  const rimD = (side: number, near: boolean) =>
    ordered
      .filter((hs) => hs.side === side && (hs.z0 < 20) === near)
      .map((hs) => 'M' + gable(hs.kind, hs.h).map(([t, Y]) => P(hs.side * X0, Y, hs.z0 + t * hs.w)).map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L'))
      .join('');
  const rims = [-1, 1]
    .map((sd) => `<path d="${rimD(sd, true)}" stroke="${sd < 0 ? pink : teal}" stroke-opacity=".55"/><path d="${rimD(sd, false)}" stroke="${sd < 0 ? pink : teal}" stroke-opacity=".3"/>`)
    .join('');
  // Windows: lit ones only, warm, teal or pink; grouped by colour and brightness.
  const winCols = ['#ffb36b', '#ffcf8a', teal, pink, '#9fe9ff'];
  const wg: Record<string, string> = {};
  const wr: Record<string, string> = {};
  for (const hs of houses) {
    if (hs.z0 < 8.5) continue;
    const X = hs.side * X0;
    const floors = Math.floor((hs.h - 1.5) / 2.9);
    const lvl = hs.z0 < 20 ? 0.8 : hs.z0 < 40 ? 0.6 : 0.45;
    for (let fl = 0; fl < floors; fl++) {
      for (const c of [0.22, 0.5, 0.78]) {
        if (rand() > 0.3) continue;
        const col = winCols[Math.floor(rand() * winCols.length)];
        const Y0 = 1.6 + fl * 2.9, Y1 = Y0 + 1.5;
        const za = hs.z0 + (c - 0.075) * hs.w, zb = hs.z0 + (c + 0.075) * hs.w;
        const k = col + '|' + lvl;
        wg[k] = (wg[k] ?? '') + poly([P(X, Y0, za), P(X, Y1, za), P(X, Y1, zb), P(X, Y0, zb)]);
        if (fl < 1) wr[k] = (wr[k] ?? '') + poly([P(X, -Y0, za), P(X, -Y1, za), P(X, -Y1, zb), P(X, -Y0, zb)]);
      }
    }
  }
  const winPaths = (g: Record<string, string>, k: number) =>
    Object.entries(g).map(([key, d]) => { const [c, o] = key.split('|'); return `<path d="${d}" fill="${c}" opacity="${r(+o * k)}"/>`; }).join('');
  const wins = winPaths(wg, 1);
  const winRef = winPaths(wr, 0.7);

  // ---- neon: strips along the facades + hanging signs ---------------------------------------
  const strip = (side: number, Y: number, col: string, m: number, wdt: number) => {
    const a = P(side * (X0 - 0.05), m * Y, 2.4), b = P(side * (X0 - 0.05), m * Y, 140);
    return `<path d="M${r(a[0])} ${r(a[1])}L${r(b[0])} ${r(b[1])}" stroke="${col}" stroke-width="${wdt}" stroke-linecap="round"/>`;
  };
  // Sign boards facing the camera, hanging from the facade, with stacked tube letters.
  const sign = (side: number, z: number, Y0: number, Y1: number, wdt: number, word_: string, col: string, m: number) => {
    const xIn = side * (X0 - 0.35 - wdt), xOut = side * (X0 - 0.35);
    const [ax, ay] = P(Math.min(xIn, xOut), m * Y1, z);
    const [bx, by] = P(Math.max(xIn, xOut), m * Y0, z);
    const x = Math.min(ax, bx), y = Math.min(ay, by), w = Math.abs(bx - ax), h = Math.abs(by - ay);
    const n = word_.length;
    const cell = h / n;
    const size = Math.min(w * 1.15, cell * 1.05);
    let letters = '';
    [...word_].forEach((ch, i) => {
      const gw = ((TIGHT8.adv[ch] ?? 600) * size) / 1000;
      letters += glyph(TIGHT8, ch, x + w / 2 - gw / 2, y + cell * (i + 0.5) + (size * 0.728) / 2, size);
    });
    if (m < 0) return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${col}" opacity=".55"/>`;
    return `<rect x="${r(x - 1.5)}" y="${r(y - 1.5)}" width="${r(w + 3)}" height="${r(h + 3)}" rx="2" fill="#03060c" stroke="${col}" stroke-width="${r(Math.max(0.8, w / 20))}"/><g fill="none" stroke="${col}" stroke-linejoin="round" filter="url(#${id('glow')})">${letters.replace(/<path /g, `<path stroke-width="${sw(Math.max(1, w / 13), size)}" `)}</g>`;
  };

  // ---- bridge with arch lights at mid distance --------------------------------------------------
  const BZ = 24;
  const arch = (m: number) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * (i / 16);
      pts.push(P(-2.6 * Math.cos(a), m * (0.15 + 1.55 * Math.sin(a)), BZ));
    }
    return pts;
  };
  const deckTop = (m: number) => [P(-X0, m * 2.5, BZ), P(X0, m * 2.5, BZ), P(X0, m * 1.9, BZ), P(-X0, m * 1.9, BZ)] as Pt[];
  const bridgeBody = poly([P(-X0, 2.5, BZ), P(X0, 2.5, BZ), P(X0, 0, BZ), P(2.6, 0, BZ), ...arch(1).reverse(), P(-2.6, 0, BZ), P(-X0, 0, BZ)]);
  const lights = (m: number) =>
    arch(m)
      .filter((_, i) => i % 2 === 0)
      .map(([x, y]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${m > 0 ? 1.5 : 1.3}"/>`)
      .join('') +
    Array.from({ length: 9 }, (_, i) => P(-X0 + (i * 2 * X0) / 8, m * 2.6, BZ))
      .map(([x, y]) => `<circle cx="${r(x)}" cy="${r(y)}" r="1.2"/>`)
      .join('');

  // ---- figure with umbrella (px coords, feet at origin) --------------------------------------
  const FX = 268, FY = 356, FS = 1.06;
  const fig =
    'M-7-112C-15-110-23-107-25-98C-27-86-28-70-28-58L-25-51L-27-33C-19-31-15-31-12-32L-11-1H-2L-1-27H2L3-1H12L12-32C17-31 21-32 26-34L23-70L27-84C28-91 24-101 15-111L7-121L3-118C1-114-2-112-7-112Z' +
    'M0-131a9.5 10 0 1 0 .1 0Z';
  const canopy = 'M-64-138C-60-168-30-182 0-183C30-182 60-168 64-138Q50-145 38-139Q25-146 12-140Q0-147-12-140Q-25-146-38-139Q-50-145-64-138Z';
  const figure = (shadow: boolean) => `<g transform="translate(${FX} ${FY}) scale(${FS})">${
    shadow ? '' : `<path d="M0-183V-190" stroke="#02050a" stroke-width="2"/>`
  }<path d="${canopy}" fill="#03060c"/><path d="M1-139L5-117" stroke="#03060c" stroke-width="2.4"/><path d="${fig}" fill="#03060c"/>${
    shadow
      ? ''
      : `<path d="${canopy}" fill="none" stroke="url(#${id('rim')})" stroke-width="1.6"/><path d="${fig}" fill="none" stroke="url(#${id('rim')})" stroke-width="1.3"/><path d="M-50-150Q-30-172 0-176" fill="none" stroke="${pink}" stroke-width="1" opacity=".55"/>`
  }</g>`;

  // ---- type -------------------------------------------------------------------------------------
  const T = 'NEONREGEN';
  const tSize = fit(ANTON, T, 334, 12);
  const tW = measure(ANTON, T, tSize, 12);
  const TY = 494;
  const titleCore = word(ANTON, T, 200, TY, tSize, { anchor: 'middle', track: 12 });
  // one letter (the second E) flickers: dimmer core
  const tubes = `<g fill="#fff4fa">${titleCore}</g>`;
  const cast = text(112, 40, 'SEM ACHTERBERG', { size: 10.5, wt: 600, ls: 1.6, fill: '#d9f3f4', anchor: 'middle' }) + text(290, 40, 'NOOR HALSEMA', { size: 10.5, wt: 600, ls: 1.6, fill: '#d9f3f4', anchor: 'middle' });

  const defs = [
    lin(id('sky'), [[0, '#020812'], [0.55, '#081a33'], [1, '#2a0f3a']]),
    rad(id('haze'), [[0, '#ff7ab8', 0.95], [0.25, pink, 0.55], [0.6, '#7a1a6a', 0.18], [1, '#000', 0]], 0.5, 0.5, 0.5),
    rad(id('hazeT'), [[0, teal, 0.5], [1, teal, 0]], 0.5, 0.5, 0.5),
    lin(id('water'), [[0, '#0b1a33'], [0.25, '#060f1f'], [1, '#02060d']]),
    lin(id('rim'), [[0, pink], [0.3, pink, 0], [0.7, teal, 0], [1, teal]], 0, 0, 1, 0),
    lin(id('deep'), [[0, '#02060d', 0], [0.5, '#02060d', 0.55], [1, '#02060d', 0.9]]),
    lin(id('fade'), [[0, '#fff', 0.85], [1, '#fff', 0]]),
    `<mask id="${id('refm')}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="600"><rect y="${TY + 2}" width="400" height="${r(tSize * 0.6)}" fill="url(#${id('fade')})"/></mask>`,
    `<filter id="${id('glow')}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    `<filter id="${id('tglow')}" x="-20%" y="-60%" width="140%" height="220%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.2" result="d"/><feFlood flood-color="${pink}"/><feComposite in2="d" operator="in" result="p"/><feGaussianBlur in="p" stdDeviation="3" result="g1"/><feGaussianBlur in="p" stdDeviation="14" result="g2"/><feMerge><feMergeNode in="g2"/><feMergeNode in="g2"/><feMergeNode in="g1"/><feMergeNode in="p"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    `<filter id="${id('ripple')}" x="-10%" y="-10%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.16" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.6 3.5"/></filter>`,
    `<filter id="${id('rain')}" filterUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="800"><feTurbulence type="fractalNoise" baseFrequency="0.55 0.011" numOctaves="1" seed="11"/><feColorMatrix values="0 0 0 0 .85 0 0 0 0 .95 0 0 0 0 1 9 0 0 0 -5.6"/></filter>`,
    `<filter id="${id('soft')}"><feGaussianBlur stdDeviation="1.4"/></filter>`,
    grainDef(id('n'), 0.9, 0.5),
  ].join('');

  const strips = (m: number) =>
    strip(-1, 3.1, pink, m, 1.4) + strip(-1, 6.4, pink, m, 0.9) + strip(1, 3.4, teal, m, 1.4) + strip(1, 7.2, teal, m, 0.8);
  const signs = (m: number) =>
    sign(-1, 11, 3.4, 8.6, 1.1, 'HOTEL', pink, m) +
    sign(1, 12.5, 4, 8, 0.95, 'BAR', teal, m) +
    sign(-1, 22, 3.2, 6, 0.8, 'OPEN', teal, m) +
    sign(-1, 36, 5, 9, 0.8, 'NACHT', pink, m);

  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<ellipse cx="200" cy="262" rx="230" ry="260" fill="url(#${id('haze')})"/>
<ellipse cx="320" cy="200" rx="160" ry="160" fill="url(#${id('hazeT')})" opacity=".55"/>
<g>${houseSvg(1)}</g>
<g fill="none" stroke-width=".9">${rims}</g>
<g>${wins}</g>
<path d="${bridgeBody}" fill="#040913"/>
<path d="${poly(deckTop(1))}" fill="#0a1426"/>
<g fill="#ffe1c2" filter="url(#${id('glow')})">${lights(1)}</g>
<g filter="url(#${id('glow')})" fill="none">${strips(1)}</g>
${signs(1)}
<rect y="${VY + 2}" width="400" height="${600 - VY}" fill="url(#${id('water')})"/>
<g filter="url(#${id('ripple')})" opacity=".9">
  <ellipse cx="200" cy="${VY + 40}" rx="150" ry="70" fill="url(#${id('haze')})" opacity=".8"/>
  <g opacity=".55">${houseSvg(-1)}</g>
  <g>${winRef}</g>
  <g fill="#ffe1c2">${lights(-1)}</g>
  <g fill="none">${strips(-1)}</g>
  ${signs(-1)}
  <g transform="translate(0 ${2 * FY}) scale(1 -1)" opacity=".85">${figure(true)}</g>
</g>
<g filter="url(#${id('soft')})" opacity=".8" fill="none" stroke-width=".8">
  <ellipse cx="${FX - 6}" cy="${FY}" rx="22" ry="3" stroke="${pink}"/>
  <ellipse cx="${FX - 6}" cy="${FY + 1}" rx="40" ry="5.5" stroke="${teal}" opacity=".6"/>
  <ellipse cx="${FX - 6}" cy="${FY + 2}" rx="62" ry="8" stroke="${pink}" opacity=".35"/>
</g>
${figure(false)}
<g transform="rotate(9 200 300)"><rect x="-100" y="-100" width="600" height="800" filter="url(#${id('rain')})" opacity=".42"/></g>
<rect y="${VY + 60}" width="400" height="${540 - VY}" fill="url(#${id('deep')})"/>
<rect y="${TY - tSize}" width="400" height="${600 - TY + tSize}" fill="#02060d" opacity=".25"/>
${cast}
${text(200, 66, f.tagline, { size: 12.5, fill: '#bfe6ea', anchor: 'middle', ls: 0.3, op: 0.92 })}
${text(200, TY - tSize * 0.86 - 12, 'EEN FILM VAN JORIS DE LINT', { size: 8.5, wt: 700, ls: 2.4, fill: '#ffd3ea', anchor: 'middle', op: 0.9 })}
<g filter="url(#${id('tglow')})">${tubes}</g>
<g mask="url(#${id('refm')})" opacity=".55"><g transform="translate(0 ${TY + 3}) scale(1 -.62) translate(0 ${-TY})" filter="url(#${id('ripple')})"><g fill="${pink}">${word(ANTON, T, 200, TY, tSize, { anchor: 'middle', track: 12 })}</g></g></g>
${footer(f, 548, { fill: '#a9cfd6', date: '#e9f7f8', op: 0.8 })}
${grainRect(id('n'), 0.35)}`;
  void tW; void FAM; void TIGHT8;
  return svgRoot(f, defs, body);
}
