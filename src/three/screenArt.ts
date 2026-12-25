// Screen artwork: one film still per film, 2.39:1 at 2048 x 857, made lazily and cached. Most are painted in code;
// a film in STILLS uses a picture file (made for this demo with an image generator).
// Owned by the screen-art builder. Painters live in ./art/.
import { filmById } from '../data/demo';
import type { Film } from '../data/types';
import { H, W, canvas, ctx } from './art/kit';
import { paintNeonregen } from './art/neonregen';
import { PAINTERS_A } from './art/filmsA';
import { PAINTERS_B } from './art/filmsB';
import neonregenStill from './art/stills/neonregen.webp';

export type Painter = (c: HTMLCanvasElement, film: Film) => void;

const PAINTERS: Record<string, Painter> = {
  neonregen: (c) => paintNeonregen(c),
  ...PAINTERS_A,
  ...PAINTERS_B,
};

const STILLS: Record<string, string> = { neonregen: neonregenStill };
const listeners = new Set<(filmId: string) => void>();
/** Called when a picture file has arrived on a canvas that screenArt() handed out earlier. Returns an unsubscribe. */
export function onScreenArt(fn: (filmId: string) => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
const files = new Map<string, HTMLImageElement>();
function still(id: string): HTMLImageElement {
  let im = files.get(id);
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = STILLS[id]; files.set(id, im); }
  return im;
}
/** Start loading the picture files, so they are ready before a 3D view opens. */
export function preloadScreenArt(): void { Object.keys(STILLS).forEach(still); }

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
  if (STILLS[film.id]) {
    const im = still(film.id), put = () => ctx(c).drawImage(im, 0, 0, W, H);
    cache.set(filmId, c);
    if (im.complete && im.naturalWidth) { put(); return c; }
    fallback(c, film); // plain film colours for the moment it takes to load
    im.addEventListener('load', () => { put(); listeners.forEach((f) => f(filmId)); }, { once: true });
    im.addEventListener('error', () => { paint?.(c, film); listeners.forEach((f) => f(filmId)); }, { once: true });
    return c;
  }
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
