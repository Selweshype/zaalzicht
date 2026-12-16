// DE GROTE SPRONG — pale winter sky, a low red sun on a frozen lake; a speed skater flies across the
// poster along a dashed 12-metre arc. Bold blue title stacked over the sky.
import type { Film } from '../../data/types';
import { ANTON, TIGHT8, footer, grainDef, grainRect, ider, lin, rad, r, svgRoot, text, word, fit } from '../kit';

export function groteSprong(f: Film): string {
  const id = ider(f);
  const [ice, blue, red] = f.palette;
  const HY = 404;
  const skater = `<g transform="translate(206 262) rotate(-8)">
<path d="M-28 6L-4 30L-14 52M-32 8L-86 24" stroke="${blue}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<path d="M-34 56L12 56M-106 32L-62 18" stroke="#1d2530" stroke-width="2.4" stroke-linecap="round"/>
<path d="M-24 54v-6M2 54v-6M-96 28l-2-5M-74 22l-2-5" stroke="#1d2530" stroke-width="1.6"/>
<path d="M36-16C16-18-14-10-36 0L-32 14C-10 8 14 2 34-2Z" fill="${blue}"/>
<path d="M30-12C10-12-14-6-34 4" stroke="${red}" stroke-width="2.6" fill="none"/>
<path d="M22-10L-28-18" stroke="${blue}" stroke-width="7" stroke-linecap="round"/>
<path d="M36-30c10-2 16 6 12 14c-3 6-12 7-17 3Z" fill="${blue}"/><path d="M42-20h8" stroke="#bcd6f0" stroke-width="3" stroke-linecap="round"/>
</g>`;
  let ticks = '';
  for (let x = 50; x <= 350; x += 25) ticks += `M${x} ${x % 75 === 50 ? 452 : 455}V462`;
  const defs = [
    lin(id('sky'), [[0, '#ffffff'], [0.55, ice], [0.88, '#ffd9cf'], [1, '#ffb3a1']]),
    rad(id('sun'), [[0, '#ff7a5e'], [0.7, red], [1, '#b81a17']]),
    rad(id('glow'), [[0, '#ff8a70', 0.6], [1, '#ff8a70', 0]]),
    lin(id('ice'), [[0, '#d9ebf8'], [0.4, '#b4d1ea'], [1, '#7fa7cf']]),
    `<clipPath id="${id('hz')}"><rect width="400" height="${HY}"/></clipPath>`,
    `<filter id="${id('b')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`,
    grainDef(id('n'), 0.9, 0.4),
  ].join('');
  const T = 'SPRONG';
  const ts = fit(ANTON, T, 330, 6);
  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<ellipse cx="300" cy="${HY}" rx="170" ry="90" fill="url(#${id('glow')})"/>
<circle cx="300" cy="${HY + 10}" r="38" fill="url(#${id('sun')})" clip-path="url(#${id('hz')})"/>
<path d="M0 ${HY}h400" stroke="#33475e" stroke-width="2"/>
<path d="M0 ${HY}L12 396L20 ${HY}L60 ${HY}L66 398L74 ${HY}L340 ${HY}L350 394L360 ${HY}Z" fill="#33475e"/>
<rect y="${HY}" width="400" height="${600 - HY}" fill="url(#${id('ice')})"/>
<rect x="292" y="${HY + 2}" width="16" height="70" fill="${red}" opacity=".45" filter="url(#${id('b')})"/>
<path d="M-20 590C60 520 140 470 240 440M20 600C120 520 220 470 420 430M-20 520C80 470 200 440 420 420" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/>
<ellipse cx="210" cy="${HY + 22}" rx="40" ry="3.5" fill="#33475e" opacity=".35"/>
<path d="M44 ${HY + 6}C110 180 300 180 360 ${HY + 6}" stroke="${blue}" stroke-width="1.6" stroke-dasharray="5 6" fill="none" opacity=".75"/>
${skater}
<path d="M50 462H350${ticks}" stroke="${blue}" stroke-width="1.2" fill="none"/>
${word(TIGHT8, '12 M', 200, 482, 15, { anchor: 'middle', track: 60, a: `fill="${blue}"` })}
${text(200, 32, 'WIETSKE PLOEG      MARCO ELST', { size: 10, wt: 700, fill: blue, anchor: 'middle', ls: 3 })}
${word(TIGHT8, 'DE GROTE', 200, 104, 22, { anchor: 'middle', track: 420, a: `fill="${red}"` })}
${word(ANTON, T, 200, 112 + ts * 0.86, ts, { anchor: 'middle', track: 6, a: `fill="${blue}"` })}
${text(200, 512, f.tagline, { size: 15, wt: 800, fill: '#14385f', anchor: 'middle' })}
${footer(f, 534, { fill: '#1d3a5e', date: blue, op: 0.85 })}
${grainRect(id('n'), 0.35, 'multiply')}`;
  return svgRoot(f, defs, body);
}
