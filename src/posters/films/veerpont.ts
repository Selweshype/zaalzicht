// DE LAATSTE VEERPONT — aerial view straight down on black water: a lone ferry crosses at an angle,
// one orange lamp throws a pool of light over nine tiny passengers, the wake fans out behind.
import type { Film } from '../../data/types';
import { ANTON, TIGHT8, footer, grainDef, grainRect, ider, lin, rad, r, rng, svgRoot, text, word, fit } from '../kit';

export function veerpont(f: Film): string {
  const id = ider(f);
  const [navy, orange, pale] = f.palette;
  const rand = rng(404);
  // city lights along the far shore (top edge)
  let lights = '';
  for (let i = 0; i < 70; i++) {
    const x = rand() * 400, y = 6 + rand() * 26;
    lights += `<circle cx="${r(x)}" cy="${r(y)}" r="${r(0.5 + rand() * 0.9)}" fill="${rand() < 0.3 ? orange : '#ffe8c4'}" opacity="${r(0.4 + rand() * 0.6)}"/>`;
  }
  let streaks = '';
  for (let i = 0; i < 26; i++) {
    const x = rand() * 400;
    streaks += `<rect x="${r(x)}" y="34" width="${r(0.8 + rand() * 1.4)}" height="${r(14 + rand() * 30)}" fill="${rand() < 0.4 ? orange : '#ffe8c4'}" opacity=".35"/>`;
  }
  // passengers seen from above: head + shoulders
  const spots: [number, number][] = [[28, 62], [74, 50], [24, 120], [62, 98], [86, 136], [36, 172], [72, 186], [88, 84], [50, 146]];
  let heads = '';
  spots.forEach(([x, y], i) => {
    const liar = i === 4;
    heads += `<ellipse cx="${x + 4}" cy="${y + 4}" rx="9" ry="6" fill="#000" opacity=".5"/><ellipse cx="${x}" cy="${y}" rx="8.5" ry="5.5" fill="${liar ? '#7a1418' : '#141a24'}"/><circle cx="${x}" cy="${y}" r="3.8" fill="${liar ? '#2a1410' : '#0c1018'}"/>`;
  });
  let planks = '';
  for (let x = 14; x < 110; x += 12) planks += `M${x} 26V204`;
  const ferry = `<g transform="translate(205 318) rotate(-24) translate(-55 -115)">
<rect x="8" y="10" width="110" height="230" rx="20" fill="#000" opacity=".55" filter="url(#${id('b6')})"/>
<rect x="0" y="0" width="110" height="230" rx="18" fill="#1b2433"/>
<path d="M0 26h110M0 204h110" stroke="#c9d3df" stroke-width="2" opacity=".5"/>
<path d="${planks}" stroke="#121925" stroke-width="1.2"/>
<rect x="2" y="2" width="106" height="226" rx="17" fill="none" stroke="#3d4b60" stroke-width="3"/>
<path d="M12 0h86l-8-14H20zM12 230h86l-8 14H20z" fill="#2b3647"/>
<rect x="94" y="88" width="30" height="58" rx="4" fill="#2c3849"/><rect x="98" y="92" width="22" height="50" rx="3" fill="#d9e2ec" opacity=".85"/>
<circle cx="55" cy="116" r="120" fill="url(#${id('lamp')})"/>
${heads}
<circle cx="55" cy="116" r="4" fill="#fff3d6" filter="url(#${id('g')})"/>
</g>`;
  const wake = `<g transform="translate(205 318) rotate(-24)" fill="none" stroke="#dfe9f3" stroke-linecap="round" filter="url(#${id('b2')})">
<path d="M-48 118C-70 230-110 320-170 420" stroke-width="5" opacity=".55"/><path d="M48 118C70 230 120 320 190 420" stroke-width="5" opacity=".55"/>
<path d="M-30 122C-30 200-20 300-30 420M30 122C30 200 20 300 30 420" stroke-width="10" opacity=".14"/>
<path d="M-56 104C-80 60-90 -40-60 -126M56 104C80 60 90 -40 60 -126" stroke-width="1.5" opacity=".25"/></g>`;
  const T = 'VEERPONT';
  const ts = fit(ANTON, T, 344, 6);
  const defs = [
    lin(id('w'), [[0, '#03070f'], [0.12, '#081224'], [0.6, navy], [1, '#050a14']]),
    rad(id('lamp'), [[0, '#ffd08a', 0.95], [0.3, orange, 0.5], [1, orange, 0]]),
    `<filter id="${id('rip')}" filterUnits="userSpaceOnUse" x="0" y="0" width="400" height="600"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.05" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .6 0 0 0 0 .75 0 0 0 0 .95 0 0 0 1.6 -.85"/></filter>`,
    `<filter id="${id('b6')}"><feGaussianBlur stdDeviation="6"/></filter><filter id="${id('b2')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`,
    `<filter id="${id('g')}" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    grainDef(id('n'), 0.85, 0.5),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('w')})"/>
<rect width="400" height="600" filter="url(#${id('rip')})" opacity=".5"/>
<rect width="400" height="34" fill="#02050b"/>${streaks}${lights}
<ellipse cx="200" cy="320" rx="260" ry="200" fill="url(#${id('lamp')})" opacity=".18"/>
${wake}${ferry}
${text(200, 100, 'BAS OKAFOR       LIEKE STROM', { size: 10, wt: 700, fill: pale, anchor: 'middle', ls: 2.4, op: 0.9 })}
${word(TIGHT8, 'DE LAATSTE', 200, 132, 17, { anchor: 'middle', track: 520, a: `fill="${orange}"` })}
${word(ANTON, T, 200, 140 + ts * 0.86, ts, { anchor: 'middle', track: 6, a: `fill="${pale}"` })}
${text(28, 450, 'Eén overtocht.', { size: 17, wt: 700, fill: pale })}
${text(28, 471, 'Negen passagiers.', { size: 17, wt: 700, fill: pale })}
${text(28, 492, 'Eén leugen.', { size: 17, wt: 800, fill: orange })}
${text(28, 512, 'EEN FILM VAN FENNA RIJK', { size: 8, wt: 700, fill: pale, ls: 2.2, op: 0.7 })}
${footer(f, 540, { fill: '#b8c4d2', date: pale, op: 0.8 })}
${grainRect(id('n'), 0.35)}`;
  return svgRoot(f, defs, body);
}
