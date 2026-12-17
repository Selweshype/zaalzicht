// ZWARTE ZON — a black sun with a white corona hangs in a slate sky; under it a cracked salt flat
// runs to a pale horizon and a convoy of trucks snakes toward us, headlights burning orange.
// Black wide-tracked title set on the salt.
import type { Film } from '../../data/types';
import { TIGHT8, footer, grainDef, grainRect, ider, lin, rad, r, rng, svgRoot, text, word, fit } from '../kit';

type Pt = [number, number];

export function zwarteZon(f: Film): string {
  const id = ider(f);
  const [ink, ice, amber] = f.palette;
  const rand = rng(1717);
  const HY = 376; // horizon
  const VX = 200, FOC = 300, EYE = 2.2;
  const P = (X: number, z: number, Y = 0): Pt => [VX + (X * FOC) / z, HY + ((EYE - Y) * FOC) / z];
  const i2 = (n: number) => Math.round(n);

  // ---- salt crust: jittered perspective cells -------------------------------------------------
  const rows: number[] = [];
  for (let z = 2.6; z < 60; z *= 1.32) rows.push(z);
  const jit = new Map<string, Pt>();
  const vtx = (i: number, j: number): Pt => {
    const k = `${i},${j}`;
    let v = jit.get(k);
    if (!v) {
      const z = rows[i] * (1 + (rand() - 0.5) * 0.18);
      const X = (j + (i % 2) * 0.5) * 2.6 + (rand() - 0.5) * 1.3;
      v = P(X, z);
      jit.set(k, v);
    }
    return v;
  };
  let cracks = '';
  for (let i = 0; i < rows.length - 1; i++) {
    const half = Math.ceil(((rows[i + 1] * 200) / FOC) / 2.6) + 1;
    for (let j = -half; j <= half; j++) {
      const a = vtx(i, j), b = vtx(i, j + 1), c = vtx(i + 1, j);
      if (Math.max(a[0], b[0]) < -20 || Math.min(a[0], b[0]) > 420) continue;
      cracks += `M${i2(a[0])} ${i2(a[1])}L${i2(b[0])} ${i2(b[1])}M${i2(a[0])} ${i2(a[1])}L${i2(c[0])} ${i2(c[1])}`;
    }
  }

  // ---- convoy: front-view trucks snaking toward the camera --------------------------------------
  const route = (t: number): [number, number] => {
    // t 0 = far, 1 = lead truck
    const z = 160 * Math.pow(22 / 160, t);
    const X = -34 * Math.cos(t * 2.4) + 10 * t - 2;
    return [X, z];
  };
  let trucks = '';
  let beams = '';
  let dust = '';
  let lamps = '';
  const N = 9;
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1);
    const [X, z] = route(t);
    const s = FOC / z;
    const [x, y] = P(X, z);
    const w = 2.6 * s, h = 3.7 * s;
    // trailer behind (slightly offset), cab in front
    trucks += `<path d="M${r(x - w * 0.55)} ${r(y)}v${r(-h * 1.05)}h${r(w * 1.1)}v${r(h * 1.05)}z" fill="#0b0f18"/>`;
    trucks += `<path d="M${r(x - w / 2)} ${r(y)}v${r(-h * 0.72)}q0 ${r(-h * 0.1)} ${r(w * 0.1)} ${r(-h * 0.1)}h${r(w * 0.8)}q${r(w * 0.1)} 0 ${r(w * 0.1)} ${r(h * 0.1)}v${r(h * 0.72)}z" fill="${ink}"/>`;
    trucks += `<rect x="${r(x - w * 0.38)}" y="${r(y - h * 0.74)}" width="${r(w * 0.76)}" height="${r(h * 0.22)}" fill="#3a4350"/>`;
    const lr = Math.max(0.7, w * 0.08);
    lamps += `<circle cx="${r(x - w * 0.34)}" cy="${r(y - h * 0.2)}" r="${r(lr)}"/><circle cx="${r(x + w * 0.34)}" cy="${r(y - h * 0.2)}" r="${r(lr)}"/>`;
    beams += `<ellipse cx="${r(x)}" cy="${r(y + s * 0.8)}" rx="${r(w * 1.6)}" ry="${r(s * 0.9)}"/>`;
    dust += `<ellipse cx="${r(x - w * 0.2)}" cy="${r(y - h * 0.8)}" rx="${r(w * 1.8)}" ry="${r(h * 0.9)}"/>`;
  }

  // ---- distant city on the horizon -------------------------------------------------------------
  let city = '';
  let cx = 300;
  while (cx < 372) {
    const bw = 2 + rand() * 5, bh = 3 + rand() * 12 + (cx > 330 && cx < 345 ? 16 : 0);
    city += `M${r(cx)} ${HY}v${r(-bh)}h${r(bw)}v${r(bh)}z`;
    cx += bw + rand() * 1.5;
  }

  // ---- type ---------------------------------------------------------------------------------------
  const T1 = 'ZWARTE ZON';
  const tr = 160;
  const tSize = fit(TIGHT8, T1, 344, tr);
  const TY = 497;

  const defs = [
    lin(id('sky'), [[0, '#232a36'], [0.42, '#59677a'], [0.8, '#c7d2de'], [1, '#f4ece2']]),
    rad(id('cor'), [[0, '#ffffff', 1], [0.42, '#ffffff', 0.9], [0.5, '#f3f7ff', 0.55], [0.7, ice, 0.18], [1, ice, 0]]),
    lin(id('salt'), [[0, '#f2efe9'], [0.2, '#e3e8ee'], [1, '#c9d2dc']]),
    rad(id('hglow'), [[0, amber, 0.55], [1, amber, 0]]),
    `<filter id="${id('glow')}" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    `<filter id="${id('blur')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`,
    `<filter id="${id('streak')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter>`,
    grainDef(id('n'), 0.8, 0.45),
  ].join('');

  // corona streamers
  let rays = '';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.2;
    const l = 95 + rand() * 70 + (i % 5 === 0 ? 60 : 0);
    rays += `M${r(200 + Math.cos(a) * 66)} ${r(196 + Math.sin(a) * 66)}L${r(200 + Math.cos(a) * l)} ${r(196 + Math.sin(a) * l)}`;
  }

  const body = `
<rect width="400" height="600" fill="url(#${id('sky')})"/>
<ellipse cx="200" cy="${HY}" rx="300" ry="60" fill="url(#${id('hglow')})"/>
<circle cx="200" cy="196" r="150" fill="url(#${id('cor')})" opacity=".55"/>
<path d="${rays}" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".32" filter="url(#${id('streak')})"/>
<circle cx="200" cy="196" r="74" fill="#fff" filter="url(#${id('blur')})"/>
<circle cx="200" cy="196" r="66" fill="${ink}"/>
<circle cx="200" cy="196" r="66.6" fill="none" stroke="#fff" stroke-width="1.4"/>
<circle cx="241" cy="149" r="2.2" fill="#fff" filter="url(#${id('glow')})"/>
<path d="${city}" fill="#3d4654" opacity=".8"/>
<rect y="${HY}" width="400" height="${600 - HY}" fill="url(#${id('salt')})"/>
<path d="${cracks}" stroke="#ffffff" stroke-width="1.4" fill="none" transform="translate(0 -.8)" opacity=".9"/>
<path d="${cracks}" stroke="#9fb0c2" stroke-width=".7" fill="none" opacity=".75"/>
<g fill="${ice}" opacity=".55" filter="url(#${id('blur')})">${dust}</g>
<g fill="${amber}" opacity=".35" filter="url(#${id('blur')})">${beams}</g>
${trucks}
<g fill="#ffd9a8" filter="url(#${id('glow')})">${lamps}</g>
${text(200, 38, 'INES VAART     TEODOR BRANN     YUKI HAL', { size: 10, wt: 700, fill: '#e8eef6', anchor: 'middle', ls: 2.2 })}
${text(200, 330, f.tagline, { size: 12.5, fill: '#1c2430', anchor: 'middle', italic: true, fam: "'Times New Roman',Times,'Liberation Serif',serif", op: 0.9 })}
${text(200, TY - tSize * 0.73 - 14, 'EEN FILM VAN MARA OKONKWO', { size: 8.5, wt: 700, fill: ink, anchor: 'middle', ls: 3, op: 0.85 })}
${word(TIGHT8, T1, 200, TY, tSize, { anchor: 'middle', track: tr, a: `fill="${ink}"` })}
${footer(f, 530, { fill: '#2a3340', date: ink, op: 0.85 })}
${grainRect(id('n'), 0.45, 'multiply')}`;
  return svgRoot(f, defs, body);
}
