// BUREAU NACHTWACHT — a huge dark painting in a gilt frame fills the museum wall; a guard's torch
// beam finds the unfaded strip of wallpaper where it used to hang: five centimetres off.
import type { Film } from '../../data/types';
import { ANTON, TIGHT8, footer, grainDef, grainRect, ider, lin, rad, svgRoot, text, word, fit } from '../kit';

export function nachtwacht(f: Film): string {
  const id = ider(f);
  const [brown, gold, cream] = f.palette;
  const T = 'NACHTWACHT';
  const ts = fit(ANTON, T, 344, 8);
  const figures = `<path d="M60 300V200l10-14 12 14v100M96 300V190q12-24 24 0v110M140 300v-90l14-20 14 20v90M196 300v-120q14-20 28 0v120M250 300v-96l12-18 14 18v96M292 300v-84q12-18 24 0v84" fill="#241b0e"/><path d="M90 300L120 96M210 300L200 84M270 300L300 110" stroke="#2a2010" stroke-width="2"/><path d="M200 84l30 10-30 12z" fill="#2a2010"/>`;
  const defs = [
    lin(id('wall'), [[0, '#0e0a05'], [0.5, brown], [1, '#090603']]),
    lin(id('gold'), [[0, '#fff0b0'], [0.3, gold], [0.6, '#7a5214'], [0.85, '#e8b852'], [1, '#5e3e0c']], 0, 0, 1, 1),
    lin(id('beam'), [[0, '#fff3cf', 0.55], [1, '#fff3cf', 0.02]], 1, 1, 0, 0),
    rad(id('spot'), [[0, '#fff6d8', 0.75], [0.6, '#ffe2a0', 0.3], [1, '#ffe2a0', 0]]),
    `<clipPath id="${id('sc')}"><ellipse cx="74" cy="282" rx="92" ry="74"/></clipPath>`,
    `<pattern id="${id('wp')}" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M9 2l4 7-4 7-4-7z" fill="#000" opacity=".18"/></pattern>`,
    `<filter id="${id('b')}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>`,
    grainDef(id('n'), 0.8, 0.6),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('wall')})"/>
<rect width="400" height="600" fill="url(#${id('wp')})"/>
<rect x="8" y="64" width="16" height="276" fill="#6b5536"/>
<rect x="28" y="64" width="364" height="276" fill="url(#${id('gold')})"/>
<rect x="40" y="76" width="340" height="252" fill="#3a2a0e"/>
<rect x="46" y="82" width="328" height="240" fill="#0c0905"/>
${figures}
<rect x="28" y="64" width="364" height="276" fill="none" stroke="#3a2608" stroke-width="2"/>
<path d="M326 378L18 240L130 230Z" fill="url(#${id('beam')})"/>
<g clip-path="url(#${id('sc')})"><rect x="8" y="64" width="16" height="276" fill="#c9a874"/><rect x="8" y="64" width="16" height="276" fill="url(#${id('wp')})"/><rect x="46" y="82" width="328" height="240" fill="#4a3a1e"/>${figures.replace(/#1c150b/g, '#3d2e17').replace(/#2a2010/g, '#8a6a3c')}<rect x="28" y="64" width="364" height="276" fill="none" stroke="#fff3c4" stroke-width="3" opacity=".5"/></g>
<ellipse cx="74" cy="282" rx="92" ry="74" fill="url(#${id('spot')})" style="mix-blend-mode:screen"/>
<path d="M8 352H28M8 346v12M28 346v12" stroke="${cream}" stroke-width="1.4"/>
${text(18, 372, '5 CM', { size: 10, wt: 800, fill: cream, anchor: 'middle' })}
<g transform="translate(340 388)"><path d="M-6 0l-10-16 10-4z" fill="#fff6d8" filter="url(#${id('b')})"/>
<path d="M-12-6L4-10L8-2L-8 2Z" fill="#111"/><path d="M2-6C10-4 18 2 20 12" stroke="#0a0805" stroke-width="7" stroke-linecap="round" fill="none"/>
<path d="M14 6C10 20 8 40 10 70H46C48 40 44 18 36 8C30 2 20 2 14 6Z" fill="#0a0805"/><circle cx="28" cy="-6" r="10" fill="#0a0805"/><path d="M14-12h28v-5c-6-7-22-7-28 0z" fill="#0a0805"/><path d="M14-12h30" stroke="${gold}" stroke-width="1.4"/></g>
<path d="M0 540H400" stroke="#000" stroke-width="80" opacity=".35"/>
${text(200, 34, 'GIJS MAST      ANNEKE ROOD', { size: 10, wt: 700, fill: cream, anchor: 'middle', ls: 3, op: 0.85 })}
${text(32, 402, 'Iemand heeft de Nachtwacht verplaatst.', { size: 12, wt: 700, fill: cream })}
${text(32, 418, 'Vijf centimeter.', { size: 12, wt: 800, fill: gold })}
${word(TIGHT8, 'BUREAU', 32, 446, 18, { track: 360, a: `fill="${cream}"` })}
${word(ANTON, T, 200, 452 + ts * 0.86, ts, { anchor: 'middle', track: 8, a: `fill="${gold}"` })}
${footer(f, 538, { fill: '#cbb894', date: cream, op: 0.8 })}
${grainRect(id('n'), 0.45)}`;
  return svgRoot(f, defs, body);
}
