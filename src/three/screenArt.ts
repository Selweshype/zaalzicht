// Screen artwork. Owned by the screen-art builder. Placeholder until replaced.
import { filmById } from '../data/demo';
const cache = new Map<string, HTMLCanvasElement>();
export function screenArt(filmId: string): HTMLCanvasElement {
  const hit = cache.get(filmId);
  if (hit) return hit;
  const f = filmById(filmId)!;
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 857;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, c.height);
  gr.addColorStop(0, f.palette[1]); gr.addColorStop(1, f.palette[0]);
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = f.palette[2]; g.beginPath(); g.arc(1024, 380, 220, 0, Math.PI * 2); g.fill();
  cache.set(filmId, c);
  return c;
}
