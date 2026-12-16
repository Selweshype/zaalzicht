// KLEINE WALVIS WIM — animated-film look: sunny sky, layered cartoon waves, a small round whale
// leaping with a splash, a seal friend on a buoy. Bouncy outlined title.
import type { Film } from '../../data/types';
import { TIGHT8, footer, glyph, ider, lin, rad, r, svgRoot, text, sw, place } from '../kit';

export function walvisWim(f: Film): string {
  const id = ider(f);
  const [blue, sun, coral] = f.palette;
  const dark = '#0a3d73';
  // bouncy per-letter title
  const bouncy = (t: string, cx: number, y: number, size: number, fill: string, amp: number, strokePx: number) => {
    const { glyphs, width } = place(TIGHT8, t, -10);
    const x0 = cx - (width * size) / 2000;
    return glyphs.map((g, i) => {
      if (g.ch === ' ') return '';
      const gx = x0 + (g.x * size) / 1000;
      const rot = (i % 2 ? 1 : -1) * amp;
      const dy = (i % 2 ? -1 : 1) * amp * 0.6;
      const c = gx + (g.adv * size) / 2000;
      const a = `fill="${fill}" stroke="${dark}" stroke-width="${sw(strokePx, size)}" stroke-linejoin="round" paint-order="stroke"`;
      return glyph(TIGHT8, g.ch, gx, y + dy, size, a, `rotate(${rot} ${r(c - gx)} ${r(-size * 0.36)})`);
    }).join('');
  };
  let rays = '';
  for (let i = 0; i < 12; i++) rays += `<rect x="-5" y="-92" width="10" height="26" rx="5" transform="rotate(${i * 30})"/>`;
  const whale = `<g transform="translate(176 318) rotate(-22)">
<path d="M-86 2C-88-52-34-74 18-64C62-56 90-30 104-8L132-36C138-42 150-38 144-28L124 2L148 26C152 34 140 40 134 32L108 14C84 44 22 54-22 48C-64 42-86 28-86 2Z" fill="#3b8de0" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
<path d="M-82 14C-62 40 2 52 46 40C20 30-40 30-82 14Z" fill="#d4ecff"/>
<path d="M-60 30L-58 38M-44 34L-43 42M-28 36L-28 44M-12 38L-12 45" stroke="#9cc8ee" stroke-width="2" stroke-linecap="round"/>
<path d="M-20 34C-14 56-34 66-44 58C-38 50-30 42-20 34Z" fill="#2f78c4" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
<path d="M-30-52C-10-62 30-60 56-44" stroke="#8cc4ff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
<circle cx="-44" cy="-16" r="12" fill="#fff" stroke="${dark}" stroke-width="3"/><circle cx="-41" cy="-14" r="7" fill="#10243d"/><circle cx="-38" cy="-17" r="2.6" fill="#fff"/>
<ellipse cx="-62" cy="6" rx="8" ry="5" fill="${coral}" opacity=".6"/>
<path d="M-82 8Q-70 18-56 10" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round"/>
</g>`;
  const drops = [[86, 356, 7], [70, 330, 5], [110, 338, 4], [60, 372, 4], [250, 372, 6], [270, 350, 4], [236, 344, 3]].map(([x, y, s]) => `<path d="M${x} ${y - s * 1.6}C${x + s} ${y - s * 0.3} ${x + s} ${y + s} ${x} ${y + s}C${x - s} ${y + s} ${x - s} ${y - s * 0.3} ${x} ${y - s * 1.6}Z"/>`).join('');
  const seal = `<g transform="translate(332 404)">
<path d="M-34 30h68l-6-26h-56z" fill="#ff6f59" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/><path d="M-30 14h60" stroke="#fff" stroke-width="7"/>
<path d="M-22 6C-30-20-20-56 4-58C24-60 30-40 26-20C24-6 22 2 22 6Z" fill="#8b9aa8" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
<path d="M-10-10C-4 0 10 0 16-8" fill="#c9d3dc"/>
<circle cx="-2" cy="-40" r="4.5" fill="#10243d"/><circle cx="14" cy="-40" r="4.5" fill="#10243d"/><circle cx="-1" cy="-42" r="1.4" fill="#fff"/><circle cx="15" cy="-42" r="1.4" fill="#fff"/>
<ellipse cx="7" cy="-31" rx="4" ry="3" fill="#10243d"/><path d="M-6-29h-10M-6-26l-9 3M20-29h10M20-26l9 3" stroke="${dark}" stroke-width="1"/>
<path d="M-22 0C-34 4-36 12-30 16" fill="#8b9aa8" stroke="${dark}" stroke-width="3" stroke-linecap="round"/></g>`;
  const wave = (y: number, amp: number, n: number, fill: string, foam: boolean) => {
    const w = 400 / n;
    let d = `M-10 ${y}`;
    for (let i = 0; i < n; i++) d += `q${r(w / 4)} ${-amp} ${r(w / 2)} 0t${r(w / 2)} 0`;
    d += `V600H-10Z`;
    return `<path d="${d}" fill="${fill}"${foam ? ` stroke="#fff" stroke-width="4" stroke-opacity=".8"` : ''}/>`;
  };
  const defs = [
    lin(id('sky'), [[0, '#58b8f5'], [0.6, '#a9dcff'], [1, '#e2f4ff']]),
    rad(id('sun'), [[0, '#fff6c4'], [0.6, sun], [1, '#ffb020']]),
    lin(id('sea'), [[0, '#1f78c8'], [1, '#0a3d73']]),
    `<filter id="${id('sh')}" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="4" stdDeviation="0" flood-color="${dark}" flood-opacity=".55"/></filter>`,
  ].join('');
  const cloud = (x: number, y: number, s: number) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-40 10C-56 10-56-12-38-12C-36-30-10-34 0-20C8-34 34-30 34-10C50-10 52 10 36 10Z" fill="#fff"/>`;
  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<g transform="translate(318 118)"><g fill="#ffe27a">${rays}</g><circle r="56" fill="url(#${id('sun')})" stroke="#ffb020" stroke-width="3"/><path d="M-18 8Q0 24 18 8" stroke="#c46a00" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-16" cy="-8" r="4" fill="#c46a00"/><circle cx="16" cy="-8" r="4" fill="#c46a00"/><ellipse cx="-28" cy="6" rx="7" ry="4" fill="${coral}" opacity=".5"/><ellipse cx="28" cy="6" rx="7" ry="4" fill="${coral}" opacity=".5"/></g>
${cloud(78, 150, 1)}${cloud(196, 196, 0.7)}
${wave(352, 12, 5, '#4fa3e6', false)}
${wave(372, 10, 4, '#2f86d4', true)}
${whale}
<g fill="#fff" stroke="${dark}" stroke-width="2">${drops}</g>
<path d="M40 392C70 360 100 372 120 394M226 396C248 372 280 374 296 398" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
${seal}
${wave(404, 14, 3, `url(#${id('sea')})`, true)}
<path d="M30 452q20-8 40 0M300 470q20-8 40 0M150 500q16-6 32 0" stroke="#7cc0f5" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
${text(200, 34, 'MET DE STEMMEN VAN LOES BRINK EN DAAN MOL', { size: 9, wt: 800, fill: dark, anchor: 'middle', ls: 1.4 })}
${text(200, 58, f.tagline, { size: 14, wt: 800, fill: '#fff', anchor: 'middle', a: `stroke="${dark}" stroke-width="3" paint-order="stroke" stroke-linejoin="round"` })}
<g filter="url(#${id('sh')})">${bouncy('KLEINE WALVIS', 200, 446, 34, '#fff', 4, 6)}${bouncy('WIM', 200, 532, 96, sun, 6, 9)}</g>
${footer(f, 552, { fill: '#e6f3ff', date: '#fff', op: 0.85, w: 290 })}`;
  return svgRoot(f, defs, body);
}
