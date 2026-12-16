// SPOOKSTAD — flat graphic street at sunrise: row houses in perspective, a church tower, a red sun
// at the end of the empty street and two tiny figures whose shadows run the length of the poster.
import type { Film } from '../../data/types';
import { TIGHT8, footer, glyph, grainDef, grainRect, ider, place, r, svgRoot, text, fit } from '../kit';

export function spookstad(f: Film): string {
  const id = ider(f);
  const [paper, ink, red] = f.palette;
  const VX = 200, VY = 352;
  // fading title: letters disappear one by one
  const T = 'SPOOKSTAD';
  const ts = fit(TIGHT8, T, 344, -20);
  const { glyphs, width } = place(TIGHT8, T, -20);
  const x0 = 200 - (width * ts) / 2000;
  const title = glyphs.map((g, i) => glyph(TIGHT8, g.ch, x0 + (g.x * ts) / 1000, 186, ts, `fill="${ink}" opacity="${r(Math.max(0.42, 1 - Math.max(0, i - 4) * 0.14))}"`)).join('');
  // facades: blocks in perspective on both sides
  const side = (s: number) => {
    let d = '';
    const xs = [0, 46, 92, 128, 156, 174];
    for (let i = 0; i < xs.length - 1; i++) {
      const xa = VX + s * (VX - xs[i]) * -1, xb = VX + s * (VX - xs[i + 1]) * -1;
      const ka = (VX - xs[i]) / VX, kb = (VX - xs[i + 1]) / VX;
      const ha = 260 + (i % 2) * 40, hb = ha;
      d += `M${r(xa)} ${r(VY + 248 * ka)}L${r(xa)} ${r(VY - ha * ka)}L${r((xa + xb) / 2)} ${r(VY - (ha + 50) * (ka + kb) / 2)}L${r(xb)} ${r(VY - hb * kb)}L${r(xb)} ${r(VY + 248 * kb)}Z`;
    }
    return d;
  };
  const defs = [
    `<filter id="${id('s')}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .5 -.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    grainDef(id('n'), 0.75, 0.45),
  ].join('');
  const body = `
<rect width="400" height="600" fill="${paper}"/>
<circle cx="${VX}" cy="${VY - 8}" r="70" fill="${red}"/>
<path d="${side(1)}" fill="#3a3a3a"/>
<path d="${side(-1)}" fill="#1f1f1f"/>
<path d="M58 600L58 300H44V250L76 160L108 250V300H94V600Z" fill="${ink}"/>
<path d="M64 170L76 40L88 170Z" fill="${ink}"/><circle cx="76" cy="268" r="11" fill="${paper}"/><path d="M76 268V261M76 268l5 3" stroke="${ink}" stroke-width="2"/>
<path d="M0 600L${VX} ${VY}L400 600Z" fill="#d9d4c9"/>
<path d="M${VX} ${VY}L180 600M${VX} ${VY}L220 600" stroke="#bdb6a8" stroke-width="1"/>
<path d="M193 372L104 600H150ZM207 372L262 600H306Z" fill="${ink}" opacity=".82"/>
<g fill="${ink}"><circle cx="195" cy="358" r="2.6"/><path d="M192.6 361h4.8l.6 11h-6z"/><circle cx="205" cy="357" r="2.6"/><path d="M202.6 360h4.8l.6 12h-6z"/></g>
<rect y="124" width="400" height="100" fill="${paper}"/><path d="M0 124h400M0 224h400" stroke="${ink}" stroke-width="2"/>
${title}
${text(200, 210, 'IEDEREEN IS WEG. BEHALVE ZIJ.', { size: 11, wt: 800, fill: red, anchor: 'middle', ls: 2.6 })}
${text(200, 32, 'JADE TROMP      ILIAS BERK', { size: 10, wt: 700, fill: ink, anchor: 'middle', ls: 3 })}
<rect y="522" width="400" height="78" fill="${paper}" opacity=".9"/>
${text(200, 516, 'EEN FILM VAN KIM HAAR', { size: 8, wt: 800, fill: ink, anchor: 'middle', ls: 3 })}
${footer(f, 534, { fill: '#3a3a3a', date: ink, op: 0.9 })}
${grainRect(id('n'), 0.4, 'multiply')}`;
  return svgRoot(f, defs, body);
}
