// Screen artwork: one film still per film, 2.39:1 at 2048 x 857, made lazily and cached. Most are painted in code;
// a film in STILLS uses a picture file (made for this demo with an image generator).
// Owned by the screen-art builder. Painters live in ./art/.
import { filmById, films } from '../data/demo';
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
/** 12 x 5 colours of each picture file: shown blurred while it loads, so the hall already has the right light. Update with the picture. */
const PREVIEWS: Record<string, string> = {
  neonregen: '2f1c185d212d4e35347c5e69b27978c98876c9837baa7a857a5b6458392e452e1b2c1a118d4d226d2735522e265f4746915d53e39b7cbb7f767a5b5564453e7143224c523e442c1a4e2a1744221e633925754d386f44337d4d446d473f7b4a3174564057362174461c3a2b20271b1a24181737221e4c2c2b77473c9f604f9c5c506f44425d4a413c2a233e2b1f271c1a523129712942633a37874d638a5249c07f61aa6b5482565368615b875d4272564232292a',
};
const listeners = new Set<(filmId: string) => void>();
/** Called when a picture file has arrived on a canvas that screenArt() handed out earlier. Returns an unsubscribe. */
export function onScreenArt(fn: (filmId: string) => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
const files = new Map<string, HTMLImageElement>();
const stillUrl = (id: string): string | undefined => filmById(id)?.stillUrl ?? STILLS[id];
function still(id: string): HTMLImageElement {
  let im = files.get(id);
  if (!im) {
    const url = stillUrl(id)!, el = (im = new Image());
    el.decoding = 'async';
    files.set(id, el);
    // Loaded as a blob, so WebGL may use the picture when the app runs inside a sandboxed frame too.
    fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { el.src = URL.createObjectURL(b); }).catch(() => { el.crossOrigin = 'anonymous'; el.src = url; });
  }
  return im;
}
/** Start loading the picture files, so they are ready before a 3D view opens. */
export function preloadScreenArt(): void { Object.keys(STILLS).filter((id) => filmById(id)).forEach(still); }

const cache = new Map<string, HTMLCanvasElement>();
/** Paint time per film in ms (for diagnostics). */
export const paintTimes: Record<string, number> = {};

export function screenArt(filmId: string): HTMLCanvasElement {
  const hit = cache.get(filmId);
  if (hit) return hit;
  const film = filmById(filmId) ?? films[0];
  const c = canvas(W, H);
  const t0 = performance.now();
  const paint = PAINTERS[film.id];
  if (stillUrl(film.id)) {
    // fill the 2.39:1 frame: a 16:9 picture loses a little at the top and bottom
    const im = still(film.id), put = () => {
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      ctx(c).drawImage(im, (W - w) / 2, (H - h) * 0.4, w, h);
    };
    cache.set(filmId, c);
    if (im.complete && im.naturalWidth) { put(); return c; }
    preview(c, film);
    im.addEventListener('load', () => { put(); listeners.forEach((f) => f(filmId)); }, { once: true });
    im.addEventListener('error', () => { if (paint) paint(c, film); listeners.forEach((f) => f(filmId)); }, { once: true });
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

function preview(c: HTMLCanvasElement, f: Film): void {
  const hex = f.stillPreview ?? PREVIEWS[f.id];
  if (!hex) { fallback(c, f); return; }
  const s = canvas(12, 5), g = ctx(s), d = g.createImageData(12, 5);
  for (let i = 0; i < 60; i++) {
    for (let k = 0; k < 3; k++) d.data[i * 4 + k] = parseInt(hex.slice(i * 6 + k * 2, i * 6 + k * 2 + 2), 16);
    d.data[i * 4 + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const o = ctx(c);
  o.imageSmoothingEnabled = true;
  o.imageSmoothingQuality = 'high';
  o.drawImage(s, 0, 0, W, H);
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
