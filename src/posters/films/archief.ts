// HET ARCHIEF — an endless corridor of archive shelves in one-point perspective, one folder glowing
// blue, a tiny figure in the light at the far end. Title typed on a manila folder tab.
import type { Film } from '../../data/types';
import { TIGHT8, FAM, footer, grainDef, grainRect, ider, lin, rad, r, svgRoot, text, word } from '../kit';

export function archief(f: Film): string {
  const id = ider(f);
  const [dark, paper, blue] = f.palette;
  const VX = 200, VY = 236;
  const P = (X: number, Y: number, z: number): [number, number] => [VX + (X * 220) / z, VY - (Y * 220) / z];
  const zs: number[] = [];
  for (let z = 1.4; z < 40; z *= 1.16) zs.push(z);
  const shelves = (s: number) => {
    let bands = '', gaps = '', boards = '';
    for (let row = 0; row < 6; row++) {
      const y0 = -1.5 + row * 0.62, y1 = y0 + 0.46;
      const a = P(s * 1.6, y0, 1.4), b = P(s * 1.6, y1, 1.4), c = P(s * 1.6, y1, 40), d = P(s * 1.6, y0, 40);
      bands += `M${r(a[0])} ${r(a[1])}L${r(b[0])} ${r(b[1])}L${r(c[0])} ${r(c[1])}L${r(d[0])} ${r(d[1])}Z`;
      const e = P(s * 1.6, y0 - 0.04, 1.4), g = P(s * 1.6, y0 - 0.04, 40);
      boards += `M${r(e[0])} ${r(e[1])}L${r(g[0])} ${r(g[1])}`;
      zs.forEach((z, i) => { const t = P(s * 1.6, y1, z * (1 + (((i * 7 + row * 3) % 5) - 2) * 0.03)), u = P(s * 1.6, y0, z); gaps += `M${r(t[0])} ${r(t[1])}L${r(u[0])} ${r(u[1])}`; });
    }
    return { bands, gaps, boards };
  };
  const L = shelves(-1), R = shelves(1);
  const g = P(1.6, -1.5 + 2 * 0.62, 3.2), g2 = P(1.6, -1.5 + 2 * 0.62 + 0.46, 3.6);
  const defs = [
    lin(id('fl'), [[0, '#0d0d0b'], [1, '#2a2a24']]),
    rad(id('end'), [[0, '#fffbe8'], [0.5, paper, 0.6], [1, paper, 0]]),
    rad(id('bl'), [[0, blue, 0.85], [0.4, blue, 0.35], [1, blue, 0]]),
    lin(id('tab'), [[0, '#e6dcc0'], [1, '#c9b98f']]),
    grainDef(id('n'), 0.85, 0.55),
  ].join('');
  const body = `
<rect width="400" height="600" fill="${dark}"/>
<path d="M0 600L${VX} ${VY}L400 600Z" fill="url(#${id('fl')})"/>
<path d="M0 0L${VX} ${VY}L400 0Z" fill="#141411"/>
<rect x="${VX - 6}" y="${VY - 12}" width="12" height="20" fill="#fffbe8"/>
<circle cx="${VX}" cy="${VY - 2}" r="60" fill="url(#${id('end')})" opacity=".6"/>
<path d="${L.bands}${R.bands}" fill="${paper}" opacity=".78"/>
<path d="${L.gaps}${R.gaps}" stroke="#3b382e" stroke-width="1.2"/>
<path d="${L.boards}${R.boards}" stroke="#0c0c0a" stroke-width="4"/>
<path d="M${VX - 1.5} ${VY + 8}v-9h3v9z" fill="#0c0c0a"/><circle cx="${VX}" cy="${VY - 3}" r="1.8" fill="#0c0c0a"/>
<path d="M${VX - 1} ${VY + 8}L188 420H212Z" fill="#000" opacity=".35"/>
<circle cx="${r(g[0])}" cy="${r((g[1] + g2[1]) / 2)}" r="110" fill="url(#${id('bl')})"/>
<path d="M${r(g[0] - 12)} ${r(g[1] + 4)}L${r(g2[0] - 12)} ${r(g2[1] - 4)}L${r(g2[0] + 6)} ${r(g2[1] - 6)}L${r(g[0] + 6)} ${r(g[1] + 6)}Z" fill="#9fb7ff" stroke="${blue}" stroke-width="2"/>
${text(200, 34, 'NINA LADE      PIETER MAP', { size: 10, wt: 700, fill: paper, anchor: 'middle', ls: 3, op: 0.85 })}
${text(200, 58, f.tagline, { size: 14, fam: FAM.serif, italic: true, fill: paper, anchor: 'middle' })}
<path d="M42 432h110l12-20h-110z" fill="url(#${id('tab')})"/>
<rect x="42" y="432" width="316" height="86" fill="url(#${id('tab')})"/>
<path d="M42 432h316" stroke="#a8996f" stroke-width="1"/>
${text(60, 427, 'DOSSIER Nº 2091-0317', { size: 8.5, fam: FAM.mono, wt: 700, fill: '#5a4f35' })}
${word(TIGHT8, 'HET ARCHIEF', 200, 486, 46, { anchor: 'middle', track: -10, a: `fill="#1c1a14"` })}
${text(200, 506, 'EEN THRILLER VAN WARD KAST', { size: 8.5, wt: 700, fill: '#5a4f35', anchor: 'middle', ls: 3 })}
<g transform="rotate(-8 320 420) translate(0 -36)"><rect x="286" y="448" width="66" height="22" fill="none" stroke="${blue}" stroke-width="2"/>${text(319, 463, 'VERTROUWELIJK', { size: 7, wt: 800, fill: blue, anchor: 'middle', len: 58 })}</g>
${footer(f, 538, { fill: '#c8bea4', date: paper, op: 0.8 })}
${grainRect(id('n'), 0.45)}`;
  return svgRoot(f, defs, body);
}
