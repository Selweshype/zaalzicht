// ZOMER IN ZANDVOORT — retro travel-poster illustration: striped sunset sky, half sun on the sea,
// a beach pavilion on stilts, dunes with marram grass and a striped windbreak. Chunky retro title.
import type { Film } from '../../data/types';
import { TIGHT8, FAM, footer, grainDef, grainRect, ider, r, svgRoot, text, word, fit } from '../kit';

export function zandvoort(f: Film): string {
  const id = ider(f);
  const [cream, coral, teal] = f.palette;
  const HY = 292;
  const bands = ['#ffe7c2', '#ffd6a6', '#ffc08a', '#ffa678', '#ff8c66'];
  const sky = bands.map((c, i) => `<rect y="${i * 58}" width="400" height="${HY - i * 58}" fill="${c}"/>`).join('');
  const sunCuts = [0, 1, 2, 3].map((i) => `<rect x="100" y="${HY - 40 + i * 10}" width="200" height="${2 + i}" fill="#ff8c66"/>`).join('');
  let grass = '';
  for (let i = 0; i < 30; i++) { const x = 6 + i * 4.2, y = 392 - Math.sin(i / 5) * 18; grass += `M${r(x)} ${r(y)}q${(i % 3) - 1} -14 ${(i % 2 ? 6 : -4)} -24`; }
  const wb = [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${226 + i * 28} ${482 - i * 6}v-64l28-6v64z" fill="${i % 2 ? '#fff6ea' : coral}"/>`).join('');
  const s1 = fit(TIGHT8, 'ZOMER', 250, -20);
  const s3 = fit(TIGHT8, 'ZANDVOORT', 344, -20);
  const defs = [
    `<clipPath id="${id('hz')}"><rect width="400" height="${HY}"/></clipPath>`,
    `<pattern id="${id('ht')}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="${coral}" opacity=".35"/></pattern>`,
    grainDef(id('n'), 0.7, 0.45),
  ].join('');
  const body = `
${sky}
<g clip-path="url(#${id('hz')})"><circle cx="200" cy="${HY}" r="92" fill="${coral}"/>${sunCuts}</g>
<rect y="${HY}" width="400" height="52" fill="${teal}"/>
<path d="M150 ${HY + 8}h100M164 ${HY + 18}h72M178 ${HY + 28}h44M188 ${HY + 38}h24" stroke="#ffb08a" stroke-width="3"/>
<path d="M20 ${HY + 30}h40M300 ${HY + 22}h50M330 ${HY + 40}h40" stroke="#bff0f3" stroke-width="2"/>
<rect y="${HY + 52}" width="400" height="${600 - HY - 52}" fill="#ffdfae"/>
<rect y="${HY + 52}" width="400" height="${600 - HY - 52}" fill="url(#${id('ht')})"/>
<path d="M-10 420C40 360 90 350 140 372C170 386 190 400 210 420Z" fill="#f2c98a"/>
<path d="${grass}" stroke="#7a8f4a" stroke-width="2" fill="none" stroke-linecap="round"/>
<g transform="translate(250 310)"><path d="M6 40v48M40 40v48M74 40v48M100 40v48" stroke="#5b4636" stroke-width="4"/><rect x="0" y="0" width="108" height="42" fill="#fff6ea"/><rect x="0" y="0" width="108" height="42" fill="none" stroke="#5b4636" stroke-width="2"/>
<path d="M-8 0h124l-8-12H0z" fill="${teal}"/><rect x="10" y="12" width="16" height="16" fill="#ffd36b"/><rect x="34" y="12" width="16" height="16" fill="#ffd36b"/><rect x="58" y="12" width="16" height="16" fill="#ffd36b"/><rect x="82" y="12" width="16" height="16" fill="#ffd36b"/>
<path d="M54-12v-30" stroke="#5b4636" stroke-width="2"/><path d="M54-42l22 6-22 6z" fill="${coral}"/><path d="M-4 42h116" stroke="#5b4636" stroke-width="3"/></g>
${wb}<path d="M226 482v8M394 452v8" stroke="#5b4636" stroke-width="3"/>
${text(200, 32, 'MILA ZEE      JOEP STRAND', { size: 10, wt: 800, fill: '#7a3a22', anchor: 'middle', ls: 3 })}
${text(200, 54, f.tagline, { size: 13, wt: 700, fill: '#7a3a22', anchor: 'middle' })}
<g transform="translate(0 34) rotate(-5 200 120)">
${word(TIGHT8, 'ZOMER', 205, 92 + s1 * 0.728 + 4, s1, { anchor: 'middle', track: -20, a: `fill="${teal}"` })}
${word(TIGHT8, 'ZOMER', 200, 92 + s1 * 0.728, s1, { anchor: 'middle', track: -20, a: `fill="#fff6ea"` })}
${text(200, 92 + s1 * 0.728 + 34, 'in', { size: 34, fam: FAM.serif, italic: true, wt: 700, fill: '#7a3a22', anchor: 'middle' })}
${word(TIGHT8, 'ZANDVOORT', 204, 92 + s1 * 0.728 + 40 + s3 * 0.728 + 4, s3, { anchor: 'middle', track: -20, a: `fill="#7a3a22"` })}
${word(TIGHT8, 'ZANDVOORT', 200, 92 + s1 * 0.728 + 40 + s3 * 0.728, s3, { anchor: 'middle', track: -20, a: `fill="${coral}"` })}</g>
${text(200, 522, 'EEN ROMANTISCHE KOMEDIE VAN LISA DUINEN', { size: 7.5, wt: 800, fill: '#7a3a22', anchor: 'middle', ls: 1.4 })}
${footer(f, 534, { fill: '#6b3a26', date: '#7a3a22', op: 0.85 })}
${grainRect(id('n'), 0.35, 'multiply')}`;
  return svgRoot(f, defs, body);
}
