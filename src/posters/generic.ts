// Typographic fallback poster for any film without a bespoke design.
import type { Film } from '../data/types';
import { ANTON, TIGHT8, fit, footer, ider, lin, svgRoot, text, word, grainDef, grainRect } from './kit';

export function generic(f: Film): string {
  const id = ider(f);
  const [a, b, c] = f.palette;
  const words = f.title.toUpperCase().split(' ');
  let y = 250;
  const title = words
    .map((w) => {
      const size = Math.min(150, fit(ANTON, w, 320));
      y += size * 0.86;
      const out = word(ANTON, w, 200, y, size, { anchor: 'middle', a: `fill="${b}"` });
      y += 8;
      return out;
    })
    .join('');
  const defs = lin(id('bg'), [[0, a], [1, '#000']]) + grainDef(id('n'));
  const body = `<rect width="400" height="600" fill="url(#${id('bg')})"/><circle cx="200" cy="200" r="120" fill="${c}" opacity=".85"/>${title}${text(200, y + 30, f.tagline, { size: 13, fill: b, anchor: 'middle' })}${word(TIGHT8, f.director.toUpperCase(), 200, 60, 9, { anchor: 'middle', track: 200, a: `fill="${b}"` })}${footer(f, 540, { fill: b })}${grainRect(id('n'), 0.4)}`;
  return svgRoot(f, defs, body);
}
