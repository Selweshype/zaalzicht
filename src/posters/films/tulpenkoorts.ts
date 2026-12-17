// TULPENKOORTS — a Golden Age still life: one flamed red-and-cream tulip in a heavy gilt frame,
// four greedy hands in lace cuffs reaching in from all sides. Gilt serif title.
import type { Film } from '../../data/types';
import { FAM, footer, grainDef, grainRect, ider, lin, rad, svgRoot, text } from '../kit';

export function tulpenkoorts(f: Film): string {
  const id = ider(f);
  const [wine, red, cream] = f.palette;
  const gold = `url(#${id('gold')})`;
  const hand = `<g id="${id('hand')}"><path d="M-150-16h108v32h-108z" fill="#3b0f18"/><path d="M-150-16h108" stroke="#c9a24a" stroke-width="1.5"/><path d="M-46-22l6 6-6 5 6 5-6 5 6 5-6 5 6 5-6 6h10v-44z" fill="#f4ecdc"/><path d="M-36-14C-20-22 0-22 10-16L44-24C52-25 54-16 46-14L18-6L50-6C58-6 58 3 50 3L20 4L46 10C53 12 51 20 44 18L16 13L36 22C42 26 37 32 31 29L4 18C-10 20-26 18-36 12Z" fill="#ecc9a6" stroke="#8a5a3c" stroke-width="1.2" stroke-linejoin="round"/></g>`;
  const flame = (d: string) => `<path d="${d}" fill="${red}"/>`;
  const tulip = `<g transform="translate(200 262)">
<path d="M0 150C-4 100 4 60 0 18" stroke="#3f5f2c" stroke-width="5" fill="none"/>
<path d="M-2 140C-40 110-58 60-46 20C-30 60-14 100-2 140Z" fill="#4c7034"/><path d="M2 130C40 100 52 60 44 30C30 66 16 98 2 130Z" fill="#3a5a28"/>
<path d="M0 26C-30 24-46 0-42-40C-38-58-24-70-14-74C-22-50-18-20 0 26Z" fill="${cream}"/>
<path d="M0 26C30 24 46 0 42-40C38-58 24-70 14-74C22-50 18-20 0 26Z" fill="#e2cfa8"/>
<path d="M0 28C-22 20-28-20-16-56C-8-74 8-74 16-56C28-20 22 20 0 28Z" fill="${cream}"/>
${flame('M-8-66C-4-40-6-10-2 20C2-10 0-40-2-70Z')}${flame('M8-62C10-40 8-10 3 18C10-8 16-36 12-58Z')}${flame('M-14-54C-16-30-14-4-6 18C-16 0-24-28-18-48Z')}
${flame('M-34-50C-30-30-24-6-6 22C-30 4-40-22-38-44Z')}${flame('M34-50C30-30 24-6 6 22C30 4 40-22 38-44Z')}
<path d="M-16-56C-8-74 8-74 16-56" stroke="${red}" stroke-width="2" fill="none"/>
</g>`;
  const defs = [
    rad(id('bg'), [[0, '#5a1826'], [0.55, wine], [1, '#0e0306']], 0.5, 0.42, 0.75),
    lin(id('gold'), [[0, '#fff1b8'], [0.3, '#d8a63c'], [0.55, '#8a5f17'], [0.8, '#e6bd5a'], [1, '#6e4a12']], 0, 0, 1, 1),
    rad(id('paint'), [[0, '#3a3420'], [0.6, '#1a170d'], [1, '#080704']], 0.5, 0.45, 0.7),
    rad(id('spot'), [[0, '#fff1c8', 0.35], [1, '#fff1c8', 0]]),
    hand,
    `<filter id="${id('sh')}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".7"/></filter>`,
    grainDef(id('n'), 0.75, 0.55),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('bg')})"/>
<ellipse cx="200" cy="280" rx="190" ry="210" fill="url(#${id('spot')})"/><g transform="translate(0 -50)">
<g filter="url(#${id('sh')})"><rect x="78" y="138" width="244" height="290" fill="${gold}"/><rect x="88" y="148" width="224" height="270" fill="none" stroke="#5c3d0e" stroke-width="2"/>
<rect x="96" y="156" width="208" height="254" fill="#7a5313"/><rect x="102" y="162" width="196" height="242" fill="url(#${id('paint')})"/>
<path d="M78 138l24 24M322 138l-24 24M78 428l24-24M322 428l-24-24" stroke="#5c3d0e" stroke-width="1.5"/>
<circle cx="200" cy="141" r="9" fill="${gold}" stroke="#5c3d0e"/><circle cx="200" cy="425" r="9" fill="${gold}" stroke="#5c3d0e"/></g>
${tulip}
<ellipse cx="200" cy="412" rx="60" ry="5" fill="#000" opacity=".4"/>
<g filter="url(#${id('sh')})">
<use href="#${id('hand')}" transform="translate(150 250) rotate(-8)"/>
<use href="#${id('hand')}" transform="translate(252 236) rotate(186)"/>
<use href="#${id('hand')}" transform="translate(162 372) rotate(-38)"/>
<use href="#${id('hand')}" transform="translate(244 360) rotate(212) scale(1 -1)"/></g></g>
${text(200, 40, 'KEES DUIN   ·   MEREL VOS   ·   AB TURK', { size: 10, wt: 700, fill: cream, anchor: 'middle', ls: 2, op: 0.85 })}
${text(200, 64, 'AMSTERDAM 1637', { size: 11, fam: FAM.serif, fill: '#e6bd5a', anchor: 'middle', ls: 6 })}
${text(200, 434, 'TULPENKOORTS', { size: 44, fam: FAM.serif, wt: 700, fill: gold, anchor: 'middle', len: 340, a: 'stroke="#3a1a08" stroke-width=".6"' })}
${text(200, 466, 'Eén bol. Zes oplichters.', { size: 18, fam: FAM.serif, italic: true, fill: cream, anchor: 'middle' })}
${text(200, 488, 'EEN KOSTUUMKOMEDIE VAN HUGO VAN ZAND', { size: 8, wt: 700, fill: '#e6bd5a', anchor: 'middle', ls: 2.4 })}
${footer(f, 534, { fill: '#e8d6b4', date: cream, op: 0.75 })}
${grainRect(id('n'), 0.45)}`;
  return svgRoot(f, defs, body);
}
