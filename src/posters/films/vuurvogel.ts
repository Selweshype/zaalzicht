// VUURVOGEL — animated-film look: a round-eyed firebird with flame-feather wings spread wide under
// green-cyan aurora curtains, sparks flying. Arched, glowing outlined title.
import type { Film } from '../../data/types';
import { TIGHT8, footer, glyph, grainDef, grainRect, ider, lin, place, rad, r, rng, svgRoot, text, sw } from '../kit';

export function vuurvogel(f: Film): string {
  const id = ider(f);
  const [night, fire, ice] = f.palette;
  const dark = '#2a0b2e';
  const rand = rng(64);
  let stars = '';
  for (let i = 0; i < 40; i++) stars += `<circle cx="${r(rand() * 400)}" cy="${r(rand() * 330)}" r="${r(0.4 + rand() * 0.9)}"/>`;
  const feather = (L: number, W: number) => `M0 0C${r(L * 0.3)} ${-W} ${r(L * 0.75)} ${r(-W * 0.7)} ${L} ${r(-W * 0.2)}C${r(L * 0.7)} ${r(W * 0.25)} ${r(L * 0.3)} ${r(W * 0.6)} 0 0Z`;
  const wing = (s: number) => {
    const angs = [-78, -58, -38, -18, 2];
    const lens = [118, 136, 128, 110, 86];
    return angs.map((a, i) => `<g transform="scale(${s} 1) rotate(${a})"><path d="${feather(lens[i], 22)}" fill="url(#${id('fl')})" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/><path d="${feather(lens[i] * 0.6, 10)}" fill="#ffe27a" transform="translate(8 0)"/></g>`).join('');
  };
  const bird = `<g transform="translate(200 300)">
<g transform="translate(-6 -6)">${wing(-1)}</g><g transform="translate(6 -6)">${wing(1)}</g>
<path d="M-8 30C-30 80-10 120-40 150C0 130 4 90 0 40M8 30C30 80 14 120 44 152C6 128 0 90 0 40M0 34C-6 90 10 130 2 170C20 120 12 80 6 34" fill="url(#${id('fl')})" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
<path d="M0-40C24-40 30-10 22 20C16 40-16 40-22 20C-30-10-24-40 0-40Z" fill="${fire}" stroke="${dark}" stroke-width="3"/>
<path d="M-10 4C-6 20 6 20 10 4" fill="#ffd06a"/>
<path d="M-6-46C-14-60-8-70 0-80C0-66 6-62 4-48M4-46C10-58 20-60 22-70C24-56 16-48 10-42" fill="#ffd06a" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/>
<circle cx="-7" cy="-20" r="9" fill="#fff" stroke="${dark}" stroke-width="2.5"/><circle cx="-5" cy="-19" r="5.5" fill="${dark}"/><circle cx="-3" cy="-22" r="2" fill="#fff"/>
<circle cx="11" cy="-20" r="7" fill="#fff" stroke="${dark}" stroke-width="2.5"/><circle cx="12" cy="-19" r="4.5" fill="${dark}"/><circle cx="13" cy="-21" r="1.6" fill="#fff"/>
<path d="M0-10L8-6L0-1Z" fill="#ffd23f" stroke="${dark}" stroke-width="2" stroke-linejoin="round"/>
<ellipse cx="-16" cy="-4" rx="5" ry="3" fill="#ff8aa0" opacity=".7"/></g>`;
  let sparks = '';
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, d = 120 + rand() * 90;
    const x = 200 + Math.cos(a) * d, y = 290 + Math.sin(a) * d * 0.8, s = 1 + rand() * 2.5;
    sparks += `<path d="M${r(x)} ${r(y - s * 2)}L${r(x + s * 0.5)} ${r(y)}L${r(x)} ${r(y + s * 2)}L${r(x - s * 0.5)} ${r(y)}Z"/>`;
  }
  // arched title
  const T = 'VUURVOGEL';
  const ts = 62;
  const { glyphs, width } = place(TIGHT8, T, -10);
  const R = 420, cx = 200, cy = 470 + R;
  const title = glyphs.map((g) => {
    const mid = (g.x + g.adv / 2 - width / 2) * ts / 1000;
    const ang = mid / R;
    const x = cx + Math.sin(ang) * R, y = cy - Math.cos(ang) * R;
    const half = (g.adv * ts) / 2000;
    return glyph(TIGHT8, g.ch, x - half, y, ts, `fill="url(#${id('tf')})" stroke="${dark}" stroke-width="${sw(7, ts)}" stroke-linejoin="round" paint-order="stroke"`, `rotate(${r((ang * 180) / Math.PI)} ${r(half)} 0)`);
  }).join('');
  const defs = [
    lin(id('sky'), [[0, '#07041a'], [0.5, night], [1, '#3a1458']]),
    lin(id('au'), [[0, ice, 0], [0.4, ice, 0.7], [0.75, '#6dffb0', 0.45], [1, '#6dffb0', 0]]),
    lin(id('fl'), [[0, '#ffe27a'], [0.45, '#ff9a2e'], [1, fire]], 0, 0, 1, 0),
    lin(id('tf'), [[0, '#fff4b0'], [0.5, '#ffb43a'], [1, fire]]),
    rad(id('glow'), [[0, '#ffb070', 0.7], [0.4, fire, 0.25], [1, fire, 0]]),
    `<filter id="${id('ab')}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="9 4"/></filter>`,
    `<filter id="${id('sh')}" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="0" flood-color="#0b0418" flood-opacity=".8"/></filter>`,
    grainDef(id('n'), 0.85, 0.4),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<g fill="#fff" opacity=".8">${stars}</g>
<g filter="url(#${id('ab')})"><path d="M-20 60C60 20 120 120 200 70S330 20 420 80V260C330 220 260 280 200 240S60 230-20 270Z" fill="url(#${id('au')})" opacity=".8"/><path d="M-20 140C80 110 160 180 240 140S360 120 420 150V250C340 230 280 260 220 240S80 240-20 260Z" fill="url(#${id('au')})" opacity=".5"/></g>
<circle cx="200" cy="290" r="190" fill="url(#${id('glow')})"/>
<path d="M-10 470L50 410L90 440L150 380L210 430L260 392L320 440L360 410L410 450V600H-10Z" fill="#1a0b30"/><path d="M50 410L62 422L74 416L90 440M150 380L166 396L180 390M260 392L276 404L290 400" stroke="#cfd8ff" stroke-width="2" fill="none" opacity=".6"/>
${bird}
<g fill="#ffd06a">${sparks}</g>
<g filter="url(#${id('sh')})">${title}</g>
${text(200, 34, 'MET DE STEM VAN SAAR WIND', { size: 9.5, wt: 800, fill: ice, anchor: 'middle', ls: 2.4 })}
${text(200, 56, f.tagline, { size: 15, wt: 800, fill: '#fff', anchor: 'middle' })}
${text(200, 500, 'EEN ANIMATIEFILM VAN NOA VLAM', { size: 8.5, wt: 800, fill: ice, anchor: 'middle', ls: 2.6 })}
${footer(f, 524, { fill: '#c9b8e8', date: '#fff', op: 0.8 })}
${grainRect(id('n'), 0.3)}`;
  return svgRoot(f, defs, body);
}
