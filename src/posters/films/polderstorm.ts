// POLDERSTORM — a windmill on the dike, black against a sick green storm light; behind it a wall of
// water higher than the mill curls over, lightning splits the sky. Heavy condensed title.
import type { Film } from '../../data/types';
import { ANTON, footer, grainDef, grainRect, ider, lin, rad, r, rng, svgRoot, text, word, fit } from '../kit';

export function polderstorm(f: Film): string {
  const id = ider(f);
  const [ink, acid, steel] = f.palette;
  const rand = rng(55);
  let foam = '';
  for (let i = 0; i < 22; i++) {
    const y = 120 + i * 11 + rand() * 6, x = 170 + rand() * 60 + i * 4;
    foam += `M${r(x)} ${r(y)}c${r(30 + rand() * 40)} ${r(-6 - rand() * 6)} ${r(70 + rand() * 50)} ${r(-4 + rand() * 6)} ${r(130 + rand() * 60)} ${r(rand() * 6)}`;
  }
  const sails = [0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 22})"><path d="M-2 0V-112" stroke="#050607" stroke-width="5"/><path d="M2-20h16v-92H2z" fill="none" stroke="#050607" stroke-width="2"/><path d="M2-36h16M2-52h16M2-68h16M2-84h16M2-100h16" stroke="#050607" stroke-width="1.4"/></g>`).join('');
  const T = 'POLDERSTORM';
  const ts = fit(ANTON, T, 352, 4);
  const defs = [
    lin(id('sky'), [[0, '#07090a'], [0.4, '#1d2618'], [0.72, '#56602a'], [0.86, acid], [1, '#e7ee9a']]),
    lin(id('wave'), [[0, '#d9e2ea'], [0.12, steel], [0.5, '#3d4c59'], [1, '#141a1f']], 0, 0, 0, 1),
    rad(id('bolt'), [[0, '#fbffd8', 0.9], [1, acid, 0]]),
    `<filter id="${id('gl')}" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feGaussianBlur stdDeviation="12" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    `<filter id="${id('cl')}" x="-20%" y="-50%" width="140%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 .05 0 0 0 0 .07 0 0 0 0 .06 0 0 0 2.2 -0.9"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    `<filter id="${id('sp')}" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="9" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="26"/><feGaussianBlur stdDeviation="2.5"/></filter>`,
    grainDef(id('n'), 0.8, 0.55),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<rect width="400" height="330" fill="#000" filter="url(#${id('cl')})"/>
<circle cx="96" cy="120" r="90" fill="url(#${id('bolt')})" opacity=".5"/>
<path d="M108 0L86 58L104 62L72 134L92 138L60 214L98 124L80 120L114 52L96 48Z" fill="#fbffd8" filter="url(#${id('gl')})"/>
<path d="M410 420V80C380 40 300 20 240 50C200 70 186 110 206 140C222 164 256 160 262 136C266 118 250 108 238 116C260 80 330 84 360 130C380 170 360 250 300 330L280 420Z" fill="url(#${id('wave')})"/>
<path d="${foam}" stroke="#eef4f8" stroke-width="1.6" fill="none" opacity=".55"/>
<path d="M206 140C190 110 214 64 260 52C230 74 222 110 236 128" fill="#f2f6f9" opacity=".8" filter="url(#${id('sp')})"/>
<path d="M250 330C300 300 360 300 410 320V420H240Z" fill="#e6eef4" opacity=".55" filter="url(#${id('sp')})"/>
<path d="M-10 420L60 372H290L360 420Z" fill="#0b0d0c"/>
<path d="M-10 420H410V600H-10Z" fill="#07090a"/>
<g transform="translate(150 250)"><path d="M-22 124L-14 6H14L22 124Z" fill="#050607"/><path d="M-20 8Q0-22 20 8Z" fill="#050607"/><path d="M-30 96H30V102H-30Z" fill="#050607"/>${sails}<circle r="5" fill="#050607"/><rect x="-5" y="104" width="10" height="20" fill="${acid}" opacity=".5"/></g>
<path d="M-10 420H410" stroke="${acid}" stroke-width="1" opacity=".4"/>
${text(200, 34, 'HANNA WIJK      JOOST EILAND', { size: 10, wt: 700, fill: '#e7ee9a', anchor: 'middle', ls: 3, op: 0.85 })}
${text(200, 448, f.tagline.toUpperCase(), { size: 10.5, wt: 800, fill: steel, anchor: 'middle', ls: 2.4 })}
${word(ANTON, T, 200, 460 + ts * 0.86, ts, { anchor: 'middle', track: 4, a: `fill="${acid}"` })}
${text(200, 460 + ts * 0.86 + 16, 'EEN RAMPENFILM VAN RUBEN KLEI', { size: 8, wt: 700, fill: '#e7ee9a', anchor: 'middle', ls: 2.6, op: 0.7 })}
${footer(f, 538, { fill: '#9aa7b3', date: '#e7ee9a', op: 0.8 })}
${grainRect(id('n'), 0.5)}`;
  void ink;
  return svgRoot(f, defs, body);
}
