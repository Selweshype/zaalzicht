// Screen artwork: one painted film still per film, 2.39:1 at 2048 x 857, painted lazily and cached.
// Owned by the screen-art builder. Painters live in ./art/.
import { filmById } from '../data/demo';
import type { Film } from '../data/types';
import { H, W, canvas, ctx } from './art/kit';
import { paintNeonregen } from './art/neonregen';
import { PAINTERS_A } from './art/filmsA';
import { PAINTERS_B } from './art/filmsB';

export type Painter = (c: HTMLCanvasElement, film: Film) => void;

const PAINTERS: Record<string, Painter> = {
  neonregen: (c) => paintNeonregen(c),
  ...PAINTERS_A,
  ...PAINTERS_B,
};

const cache = new Map<string, HTMLCanvasElement>();
/** Paint time per film in ms (for diagnostics). */
export const paintTimes: Record<string, number> = {};

export function screenArt(filmId: string): HTMLCanvasElement {
  const hit = cache.get(filmId);
  if (hit) return hit;
  const film = filmById(filmId) ?? filmById('neonregen')!;
  const c = canvas(W, H);
  const t0 = performance.now();
  const paint = PAINTERS[film.id];
  try {
    if (paint) paint(c, film);
    else fallback(c, film);
  } catch (e) {
    console.error('screenArt', film.id, e);
    fallback(c, film);
  }
  paintTimes[film.id] = Math.round(performance.now() - t0);
  cache.set(filmId, c);
  return c;
}

function fallback(c: HTMLCanvasElement, f: Film): void {
  const g = ctx(c);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.filter = 'none';
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, f.palette[1]);
  gr.addColorStop(1, f.palette[0]);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
}
