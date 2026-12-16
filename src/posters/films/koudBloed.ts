// KOUD BLOED — white winter flats, a lighthouse on the horizon, and under the ice in the foreground a
// red scarf frozen mid-flutter. The title sinks into the ice.
import type { Film } from '../../data/types';
import { ANTON, FAM, footer, grainDef, grainRect, ider, lin, r, rng, svgRoot, text, word, fit } from '../kit';

export function koudBloed(f: Film): string {
  const id = ider(f);
  const [snow, navy, red] = f.palette;
  const rand = rng(1212);
  const HY = 236;
  let cracks = '';
  for (let i = 0; i < 16; i++) {
    let x = rand() * 400, y = HY + 20 + rand() * 330;
    cracks += `M${r(x)} ${r(y)}`;
    for (let k = 0; k < 4; k++) { x += (rand() - 0.5) * 90; y += (rand() - 0.3) * 30; cracks += `L${r(x)} ${r(y)}`; }
  }
  const T = 'KOUD BLOED';
  const ts = fit(ANTON, T, 350, 6);
  const TY = 500;
  const defs = [
    lin(id('sky'), [[0, '#c9d6df'], [0.6, '#eef3f6'], [1, '#ffffff']]),
    lin(id('ice'), [[0, '#f4f8fa'], [0.5, snow], [1, '#b9cad6']]),
    lin(id('scarf'), [[0, '#7a0a12'], [0.5, red], [1, '#e0303a']], 0, 0, 1, 1),
    lin(id('beam'), [[0, '#fff8e0', 0.9], [1, '#fff8e0', 0]], 1, 0, 0, 0),
    lin(id('frost'), [[0, '#fff', 0], [0.5, '#fff', 0.35], [1, '#fff', 0.8]]),
    `<filter id="${id('fr')}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.4 -.45"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    `<filter id="${id('b')}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>`,
    grainDef(id('n'), 0.8, 0.4),
  ].join('');
  const body = `
<rect width="400" height="${HY}" fill="url(#${id('sky')})"/>
<path d="M298 ${HY - 40}L120 ${HY - 70}L120 ${HY - 20}Z" fill="url(#${id('beam')})" opacity=".8"/>
<path d="M292 ${HY}l3-36h8l3 36z" fill="${navy}"/><rect x="293" y="${HY - 44}" width="12" height="8" fill="#fff3c4"/><path d="M291 ${HY - 44}h16l-8-7z" fill="${navy}"/><path d="M295 ${HY - 24}h8M294 ${HY - 12}h10" stroke="${red}" stroke-width="3"/>
<path d="M0 ${HY}h400" stroke="${navy}" stroke-width="1.5" opacity=".8"/><path d="M0 ${HY + 3}h150M210 ${HY + 4}h190" stroke="${navy}" stroke-width=".8" opacity=".35"/>
<rect y="${HY}" width="400" height="${600 - HY}" fill="url(#${id('ice')})"/>
<g transform="translate(200 352) rotate(-10)" fill="none" stroke-linecap="butt">
<path d="M-170 20C-120-30-80 30-30-6S50-40 90-4S150 20 176-12" stroke="url(#${id('scarf')})" stroke-width="30"/>
<path d="M-170 20C-120-30-80 30-30-6S50-40 90-4S150 20 176-12" stroke="#5a050c" stroke-width="1.6" stroke-dasharray="2 7" opacity=".5"/>
<path d="M-120-8C-96-4-80 6-60 8M40-26C60-16 76-10 100-2" stroke="#ff7a84" stroke-width="3" opacity=".55"/>
<path d="M-184 12l-12 8M-180 18l-12 10M-176 24l-10 12M-172 30l-7 13M-168 34l-4 13M170-28l11-10M175-22l12-7M180-16l13-3M184-10l12 2M186-4l11 6" stroke="${red}" stroke-width="2.4" stroke-linecap="round"/></g>
<rect y="${HY}" width="400" height="${600 - HY}" fill="#fff" filter="url(#${id('fr')})" opacity=".55"/>
<path d="${cracks}" stroke="#fff" stroke-width="1.6" fill="none"/><path d="${cracks}" stroke="#8aa2b4" stroke-width=".7" fill="none" transform="translate(.8 1)"/>
${text(200, 34, 'EVA STORM      KEES WAD', { size: 10, wt: 700, fill: navy, anchor: 'middle', ls: 3 })}
${text(200, 86, 'De winter vergeet niets.', { size: 20, fam: FAM.serif, italic: true, fill: navy, anchor: 'middle' })}
${text(200, TY - ts * 0.86 - 12, 'EEN FILM VAN DAAN IJS', { size: 8.5, wt: 800, fill: navy, anchor: 'middle', ls: 3 })}
${word(ANTON, T, 200, TY, ts, { anchor: 'middle', track: 6, a: `fill="${navy}"` })}
<rect y="${r(TY - ts * 0.4)}" width="400" height="${r(ts * 0.42)}" fill="url(#${id('frost')})"/>
<path d="M30 ${TY - 20}l60 8 40-12M240 ${TY - 30}l50 14 60-6" stroke="#fff" stroke-width="1.4" fill="none"/>
${footer(f, 530, { fill: '#2b4152', date: navy, op: 0.85 })}
${grainRect(id('n'), 0.35, 'multiply')}`;
  return svgRoot(f, defs, body);
}
