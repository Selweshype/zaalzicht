// KORAAL — documentary one-sheet: sun rays from the surface, a spiralling school of silver fish
// above the last living reef. Thin inset border and quiet, wide-spaced type.
import type { Film } from '../../data/types';
import { TIGHT4, FAM, footer, grainDef, grainRect, ider, lin, r, rng, svgRoot, text, word } from '../kit';

export function koraal(f: Film): string {
  const id = ider(f);
  const [deep, coral, aqua] = f.palette;
  const rand = rng(303);
  let fish = '';
  for (let i = 0; i < 150; i++) {
    const t = i / 150;
    const a = t * Math.PI * 9 + rand() * 0.5;
    const rr = 26 + t * 70 + rand() * 14;
    const x = 200 + Math.cos(a) * rr, y = 430 - t * 250 + Math.sin(a) * rr * 0.28 + (rand() - 0.5) * 12;
    const s = 0.7 + Math.sin(a) * 0.25 + t * 0.4;
    fish += `<use href="#${id('f')}" transform="translate(${r(x)} ${r(y)}) rotate(${Math.round((a * 180) / Math.PI + 90)}) scale(${r(s)})" opacity="${r(0.5 + rand() * 0.5)}"/>`;
  }
  const branch = (x: number, y: number, s: number, col: string) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0C-2-20-16-30-20-52M0 0C2-24 10-36 8-60M-6-24C-20-30-30-28-36-40M4-30C16-36 24-48 22-62M-12-40C-12-50-8-56-4-64" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  const fan = (x: number, y: number, s: number) => {
    let d = '';
    for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.12 + (i / 12) * 0.76); d += `M0 0q${r(Math.cos(a) * 20)} ${r(Math.sin(a) * 34)} ${r(Math.cos(a) * 34 + (i % 2 ? 6 : -6))} ${r(Math.sin(a) * 52)}`; }
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${d}" stroke="${aqua}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/><ellipse cx="0" cy="2" rx="12" ry="6" fill="#2a9d8f"/></g>`;
  };
  const defs = [
    lin(id('sea'), [[0, '#3fb7bf'], [0.25, '#0f6a84'], [0.6, deep], [1, '#01101a']]),
    lin(id('ray'), [[0, '#fff', 0.5], [1, '#fff', 0]]),
    `<path id="${id('f')}" d="M0-6C3-3 3 3 0 5L-2 8H2L0 5C-3 3-3-3 0-6Z" fill="#dffaf5"/>`,
    `<filter id="${id('b')}" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>`,
    grainDef(id('n'), 0.85, 0.5),
  ].join('');
  const rays = [[70, 40, 150, 470], [150, 30, 200, 520], [230, 30, 260, 500], [300, 40, 330, 460]].map(([x1, w1, x2, y2]) => `<path d="M${x1} -10h${w1}L${x2 + 30} ${y2}h-30Z"/>`).join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('sea')})"/>
<g fill="url(#${id('ray')})" opacity=".35" filter="url(#${id('b')})">${rays}</g>
<path d="M0 18Q50 8 100 18T200 18T300 18T400 18V0H0Z" fill="#9be9e6" opacity=".35"/>
${fish}
<path d="M-10 600V470C30 450 60 462 90 450C130 434 170 452 210 444C260 434 300 452 340 440C370 432 390 440 410 446V600Z" fill="#031a24"/>
${branch(70, 470, 1.3, coral)}${fan(150, 470, 0.7)}${branch(118, 476, 0.9, '#ff9e7a')}${branch(30, 480, 0.8, '#ffb08f')}${branch(380, 476, 0.9, coral)}${branch(300, 462, 1.1, coral)}${fan(352, 470, 1.1)}${branch(226, 456, 0.8, '#ffb08f')}
<ellipse cx="190" cy="466" rx="34" ry="20" fill="#e2704a"/><path d="M162 462q14-10 28 0t28 0M166 470q12-8 24 0t24 0" stroke="#a94a2f" stroke-width="1.6" fill="none"/>
<rect x="12" y="12" width="376" height="576" fill="none" stroke="#e9fbf8" stroke-width="1.2" opacity=".7"/>
${text(200, 48, 'EEN DOCUMENTAIRE VAN ESMEE RIFF', { size: 8.5, wt: 600, fill: '#e9fbf8', anchor: 'middle', ls: 3.2 })}
${word(TIGHT4, 'KORAAL', 200, 112, 54, { anchor: 'middle', track: 420, a: 'fill="#ffffff"' })}
${text(200, 138, f.tagline, { size: 15, fam: FAM.serif, italic: true, fill: '#e9fbf8', anchor: 'middle' })}
${text(200, 520, 'VERTELD DOOR MO BAKKER', { size: 8.5, wt: 700, fill: aqua, anchor: 'middle', ls: 3 })}
${footer(f, 534, { fill: '#a7d6d4', date: '#e9fbf8', op: 0.8, w: 290 })}
${grainRect(id('n'), 0.4)}`;
  return svgRoot(f, defs, body);
}
