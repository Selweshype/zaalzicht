// Posters. Owned by the poster builder.
// One original, hand-composed SVG one-sheet per demo film (src/posters/films/*), drawn from shapes,
// gradients and filters only. Titles use outlined glyphs (src/posters/glyphs.ts) so they look the
// same inside <img>, where page web fonts are unavailable.
import type { Film } from '../data/types';
import { generic } from './generic';
import { neonregen } from './films/neonregen';
import { zwarteZon } from './films/zwarteZon';
import { veerpont } from './films/veerpont';
import { orbitNegen } from './films/orbitNegen';
import { walvisWim } from './films/walvisWim';
import { tulpenkoorts } from './films/tulpenkoorts';
import { stilleGrachten } from './films/stilleGrachten';
import { polderstorm } from './films/polderstorm';
import { zilverenUur } from './films/zilverenUur';
import { groteSprong } from './films/groteSprong';
import { nachtwacht } from './films/nachtwacht';
import { koraal } from './films/koraal';
import { spookstad } from './films/spookstad';
import { vuurvogel } from './films/vuurvogel';
import { koudBloed } from './films/koudBloed';
import { stuntman } from './films/stuntman';
import { archief } from './films/archief';
import { zandvoort } from './films/zandvoort';

const DESIGNS: Record<string, (f: Film) => string> = {
  neonregen,
  'zwarte-zon': zwarteZon,
  'de-laatste-veerpont': veerpont,
  'orbit-negen': orbitNegen,
  'kleine-walvis-wim': walvisWim,
  tulpenkoorts,
  'stille-grachten': stilleGrachten,
  polderstorm,
  'het-zilveren-uur': zilverenUur,
  'de-grote-sprong': groteSprong,
  'bureau-nachtwacht': nachtwacht,
  koraal,
  spookstad,
  vuurvogel,
  'koud-bloed': koudBloed,
  'de-stuntman': stuntman,
  'het-archief': archief,
  'zomer-in-zandvoort': zandvoort,
};

export function posterSVG(f: Film): string {
  return (DESIGNS[f.id] ?? generic)(f);
}

const cache = new Map<string, string>();
export function posterURL(f: Film): string {
  if (f.posterUrl) return f.posterUrl;
  let u = cache.get(f.id);
  if (!u) {
    u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(posterSVG(f));
    cache.set(f.id, u);
  }
  return u;
}
