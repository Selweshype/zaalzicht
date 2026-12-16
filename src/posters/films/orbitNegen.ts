// ORBIT NEGEN — black space, a crescent planet lit hard from the upper left, a ring station tilted
// in front of it sending signal arcs out, one tiny orange astronaut on a tether. Swiss-style title.
import type { Film } from '../../data/types';
import { TIGHT8, TIGHT4, footer, grainDef, grainRect, ider, lin, rad, r, rng, svgRoot, text, word, fit } from '../kit';

export function orbitNegen(f: Film): string {
  const id = ider(f);
  const [black, warm, orange] = f.palette;
  const rand = rng(909);
  let stars = '';
  for (let i = 0; i < 60; i++) stars += `<circle cx="${r(rand() * 400)}" cy="${r(rand() * 420)}" r="${r(0.3 + rand() * 0.9)}" opacity="${r(0.3 + rand() * 0.7)}"/>`;
  let mods = '';
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (0.06 + (i / 11) * 0.88);
    const x = -128 * Math.cos(a), y = 36 * Math.sin(a);
    mods += `<rect x="${r(x - 7)}" y="${r(y - 5)}" width="14" height="10" rx="2"/>`;
  }
  const station = `<g transform="translate(176 300) rotate(-16)">
<path d="M-128 0A128 36 0 0 1 128 0" fill="none" stroke="#5a5650" stroke-width="10"/>
<path d="M0 0L-120 -14M0 0L120 -14M0 0L-40 -34M0 0L40 -34" stroke="#6b665e" stroke-width="2.4"/>
<rect x="-5" y="-62" width="10" height="62" fill="#8a857c"/><rect x="-30" y="-70" width="60" height="9" fill="${warm}"/><rect x="-30" y="-70" width="60" height="9" fill="url(#${id('panel')})"/>
<circle r="17" fill="${warm}"/><path d="M0-17A17 17 0 0 1 0 17Z" fill="#2b2723"/>
<path d="M0 0L-120 14M0 0L120 14M0 0L-40 34M0 0L40 34" stroke="${warm}" stroke-width="2.6"/>
<path d="M-128 0A128 36 0 0 0 128 0" fill="none" stroke="${warm}" stroke-width="11"/>
<path d="M-128 0A128 36 0 0 0 128 0" fill="none" stroke="#1d1a17" stroke-width="11" stroke-dasharray="2 18"/>
<g fill="${warm}">${mods}</g>
<path d="M-128 0A128 36 0 0 0 0 36" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="11"/>
</g>`;
  const arcs = [40, 62, 84, 106].map((rr, i) => `<path d="M${r(176 + rr * 0.6)} ${r(300 - rr * 0.8)}A${rr} ${rr} 0 0 1 ${r(176 + rr * 0.95)} ${r(300 - rr * 0.3)}" opacity="${r(0.9 - i * 0.18)}"/>`).join('');
  const astro = `<g transform="translate(306 178) rotate(18)"><path d="M-30 46C-10 30 -8 10 -2 2" fill="none" stroke="${warm}" stroke-width=".8" opacity=".7"/><rect x="-5" y="-2" width="10" height="13" rx="3" fill="${orange}"/><rect x="-7.5" y="0" width="3" height="9" rx="1.2" fill="#d8d2c6"/><circle cy="-5" r="5" fill="${warm}"/><path d="M-1-7h5v4h-5z" fill="#111"/><path d="M-4 10l-2 8M3 10l3 7" stroke="${orange}" stroke-width="3" stroke-linecap="round"/></g>`;
  const T1 = 'ORBIT';
  const s1 = fit(TIGHT8, T1, 340, -30);
  const defs = [
    rad(id('lit'), [[0, '#fffaf0'], [0.35, warm], [0.75, '#c9a77c'], [1, '#5a3d24']], 0.3, 0.2, 0.9),
    rad(id('flare'), [[0, '#fff', 1], [0.15, orange, 0.6], [1, orange, 0]]),
    lin(id('panel'), [[0, '#000', 0.6], [0.5, '#000', 0.1], [1, '#000', 0.6]], 0, 0, 1, 0),
    `<clipPath id="${id('pl')}"><circle cx="300" cy="640" r="330"/></clipPath>`,
    `<filter id="${id('term')}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>`,
    `<filter id="${id('atm')}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>`,
    grainDef(id('n'), 0.9, 0.5),
  ].join('');
  const body = `
<rect width="400" height="600" fill="${black}"/>
<g fill="#fff">${stars}</g>
<circle cx="300" cy="640" r="336" fill="none" stroke="#ffd9a8" stroke-width="6" opacity=".55" filter="url(#${id('atm')})"/>
<g clip-path="url(#${id('pl')})"><circle cx="300" cy="640" r="330" fill="url(#${id('lit')})"/>
<path d="M-40 420C100 360 260 340 420 370M-40 470C120 410 280 400 440 430" stroke="#8c6a48" stroke-width="10" fill="none" opacity=".25"/>
<circle cx="360" cy="690" r="350" fill="#060608" filter="url(#${id('term')})"/></g>
<circle cx="34" cy="250" r="60" fill="url(#${id('flare')})" opacity=".7"/><rect x="-40" y="249" width="300" height="1.4" fill="${orange}" opacity=".5"/>
${station}
<g fill="none" stroke="${orange}" stroke-width="1.6">${arcs}</g>
${astro}
${word(TIGHT8, T1, 200, 30 + s1 * 0.728, s1, { anchor: 'middle', track: -30, a: `fill="${warm}"` })}
${word(TIGHT8, 'NEGEN', 30, 30 + s1 * 0.728 + 40, 28, { track: 700, a: `fill="${orange}"` })}
${word(TIGHT4, '09', 370, 30 + s1 * 0.728 + 40, 28, { anchor: 'end', a: `fill="${warm}"` })}
${text(30, 30 + s1 * 0.728 + 66, 'RAFAEL MOEN · DIDO KRAS · EEN FILM VAN ANOUK BEL', { size: 8.5, wt: 700, fill: warm, ls: 1.6, op: 0.75 })}
${text(370, 496, f.tagline, { size: 14, wt: 600, fill: warm, anchor: 'end' })}
${footer(f, 540, { fill: '#cfc8bb', date: warm, op: 0.8 })}
${grainRect(id('n'), 0.35)}`;
  return svgRoot(f, defs, body);
}
