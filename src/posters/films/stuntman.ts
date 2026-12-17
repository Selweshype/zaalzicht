// DE STUNTMAN — loud yellow one-sheet: a stuntman tumbles head first past black scaffolding in front
// of a red explosion; huge tilted black title with a red offset shadow.
import type { Film } from '../../data/types';
import { ANTON, footer, ider, rad, r, svgRoot, text, word, fit } from '../kit';

export function stuntman(f: Film): string {
  const id = ider(f);
  const [black, yellow, red] = f.palette;
  let burst = '';
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, rr = i % 2 ? 90 : 160 + (i % 4) * 18;
    burst += `${i ? 'L' : 'M'}${r(250 + Math.cos(a) * rr)} ${r(220 + Math.sin(a) * rr)}`;
  }
  const scaff = `<path d="M30 60V600M100 60V600M30 120H100M30 230H100M30 340H100M30 450H100M30 120L100 230M100 230L30 340M30 340L100 450M100 450L30 560" stroke="${black}" stroke-width="6" fill="none"/><path d="M20 120h90M20 230h90M20 340h90M20 450h90" stroke="${black}" stroke-width="3"/>`;
  const man = `<g transform="translate(228 236) rotate(160)"><circle cx="0" cy="-62" r="13" fill="${black}"/><path d="M-16-46H16L20 10H-20Z" fill="${black}"/><path d="M-14-42L-52-70L-60-58M14-42L44-80L58-76M-12 6L-30 56L-46 60M12 6L40 46L54 36" stroke="${black}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-4-46L0-20L4-46" fill="#fff"/></g>`;
  const s1 = fit(ANTON, 'STUNTMAN', 350, 0);
  const TY = 470;
  const big = (dx: number, dy: number, fill: string) => `<g transform="translate(${dx} ${dy})" fill="${fill}">${word(ANTON, 'STUNTMAN', 200, TY, s1, { anchor: 'middle' })}</g>`;
  const title = `<g transform="rotate(-7 200 440)">${word(ANTON, 'DE', 26, TY - s1 * 0.86 - 8, 46, { a: `fill="${black}"` })}${big(6, 6, red)}${big(0, 0, black)}</g>`;
  const defs = [
    rad(id('core'), [[0, '#fff6c2'], [0.35, '#ffb020'], [1, '#ff6a00', 0]]),
    `<pattern id="${id('dots')}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3.5" cy="3.5" r="1.3" fill="#e0a800"/></pattern>`,
    `<pattern id="${id('hz')}" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="24" fill="${black}"/></pattern>`,
  ].join('');
  const body = `
<rect width="400" height="600" fill="${yellow}"/>
<rect width="400" height="600" fill="url(#${id('dots')})" opacity=".55"/>
<path d="${burst}Z" fill="${red}"/>
<circle cx="250" cy="220" r="100" fill="url(#${id('core')})"/>
<g fill="${black}" opacity=".85"><circle cx="330" cy="110" r="22"/><circle cx="352" cy="130" r="16"/><circle cx="312" cy="92" r="12"/><circle cx="180" cy="110" r="9"/></g>
${scaff}
${man}
<path d="M150 150l-14-10M300 300l16 8M280 120l12-14M160 300l-16 6" stroke="${black}" stroke-width="3" stroke-linecap="round"/>
${text(200, 34, 'THIJS VAL      ROMY KRAAN', { size: 10.5, wt: 800, fill: black, anchor: 'middle', ls: 3 })}
${text(200, 56, f.tagline, { size: 13, wt: 800, fill: black, anchor: 'middle' })}
${title}
<rect y="528" width="400" height="72" fill="${yellow}"/>
<rect y="522" width="400" height="8" fill="url(#${id('hz')})"/>
${footer(f, 542, { fill: black, op: 0.9, badgeRing: black })}`;
  return svgRoot(f, defs, body);
}
