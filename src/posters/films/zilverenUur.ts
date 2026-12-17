// HET ZILVEREN UUR — a crystal chandelier pours silver light onto two old dancers in a last turn,
// her dress sweeping wide, mirrored in the polished floor. Silver italic serif title.
import type { Film } from '../../data/types';
import { FAM, footer, grainDef, grainRect, ider, lin, rad, r, svgRoot, text } from '../kit';

export function zilverenUur(f: Film): string {
  const id = ider(f);
  const [ink, silver, rose] = f.palette;
  let drops = '';
  const tiers: [number, number, number][] = [[54, 70, 9], [74, 52, 7], [92, 30, 5]];
  for (const [y, rx, n] of tiers) {
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * Math.PI;
      const x = 200 - Math.cos(a) * rx, yy = y + Math.sin(a) * rx * 0.18;
      drops += `<path d="M${r(x)} ${r(yy)}v10" stroke="${silver}" stroke-width=".8"/><path d="M${r(x)} ${r(yy + 10)}l2.4 4-2.4 5-2.4-5z" fill="#fff"/>`;
    }
    drops += `<ellipse cx="200" cy="${y}" rx="${rx}" ry="${r(rx * 0.18)}" fill="none" stroke="${silver}" stroke-width="1.6"/>`;
  }
  const dancers = `<circle cx="214" cy="206" r="11"/><path d="M204 220C196 240 195 270 198 300L195 404H207L211 322L215 404H227L226 300C229 270 229 240 222 220Z"/>
<path d="M207 236C196 246 186 254 176 262" stroke-width="8" stroke-linecap="round"/>
<circle cx="180" cy="214" r="10"/><path d="M182 226C186 246 190 266 194 288L202 286C200 262 196 242 190 224Z"/>
<path d="M184 232C160 222 140 210 122 196" stroke-width="5" stroke-linecap="round"/>
<path d="M188 284C170 320 124 372 84 404C140 398 200 408 240 400C224 362 210 322 200 284Z"/>`;
  const defs = [
    rad(id('bg'), [[0, '#3a3546'], [0.5, '#221f2b'], [1, '#09080c']], 0.5, 0.3, 0.8),
    lin(id('cone'), [[0, '#fff', 0.5], [1, silver, 0]]),
    rad(id('halo'), [[0, '#fff', 0.9], [0.3, silver, 0.4], [1, silver, 0]]),
    rad(id('pink'), [[0, rose, 0.35], [1, rose, 0]]),
    lin(id('floor'), [[0, '#2a2733'], [1, '#08070b']]),
    lin(id('ag'), [[0, '#ffffff'], [0.45, silver], [0.55, '#8d8a9c'], [1, '#f3f1fa']]),
    lin(id('rf'), [[0, '#fff', 0.45], [1, '#fff', 0]]),
    `<mask id="${id('m')}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="600"><rect y="404" width="400" height="90" fill="url(#${id('rf')})"/></mask>`,
    `<filter id="${id('b')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`,
    grainDef(id('n'), 0.85, 0.55),
  ].join('');
  const body = `
<rect width="400" height="600" fill="url(#${id('bg')})"/>
<path d="M200 70L30 404H370Z" fill="url(#${id('cone')})" opacity=".6"/><ellipse cx="196" cy="398" rx="150" ry="34" fill="url(#${id('halo')})" opacity=".55"/>
<ellipse cx="200" cy="300" rx="170" ry="120" fill="url(#${id('pink')})"/>
<rect y="404" width="400" height="196" fill="url(#${id('floor')})"/>
<path d="M0 404H400" stroke="${silver}" stroke-width=".6" opacity=".4"/>
<circle cx="200" cy="72" r="70" fill="url(#${id('halo')})"/>
<path d="M200 0V54" stroke="${silver}" stroke-width="1.4"/>
${drops}
<g transform="translate(200 404) scale(1.32) translate(-200 -404)"><g fill="#0a090e" stroke="#0a090e">${dancers}</g><g fill="none" stroke="#fff" stroke-width=".7" opacity=".55">${dancers.replace(/stroke-width="\d+"/g, 'stroke-width=".7"')}</g></g>
<g mask="url(#${id('m')})"><g transform="translate(0 808) scale(1 -1) translate(200 404) scale(1.32) translate(-200 -404)" fill="#0b0a10" stroke="#0b0a10" filter="url(#${id('b')})" opacity=".8">${dancers}</g></g>
<ellipse cx="190" cy="405" rx="120" ry="5" fill="${silver}" opacity=".18"/>
${text(200, 36, 'RIA BLOEM      HANS AKKER', { size: 10, wt: 600, fill: silver, anchor: 'middle', ls: 3.2 })}
${text(200, 444, 'ELKE LIEFDE HEEFT EEN LAATSTE DANS', { size: 8.5, wt: 700, fill: rose, anchor: 'middle', ls: 3 })}
${text(200, 496, 'Het Zilveren Uur', { size: 50, fam: FAM.serif, italic: true, fill: `url(#${id('ag')})`, anchor: 'middle', len: 330 })}
${text(200, 518, 'EEN FILM VAN SOFIE LANTAARN', { size: 8, wt: 600, fill: silver, anchor: 'middle', ls: 2.6, op: 0.8 })}
${footer(f, 540, { fill: '#b3afc2', date: silver, op: 0.75 })}
${grainRect(id('n'), 0.4)}`;
  return svgRoot(f, defs, body);
}
