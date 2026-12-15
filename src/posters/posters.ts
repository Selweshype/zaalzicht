// Posters. Owned by the poster builder. Placeholder until replaced.
import type { Film } from '../data/types';
export function posterSVG(f: Film): string {
  const [a, b, c] = f.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="200" cy="230" r="110" fill="${c}" opacity=".8"/><text x="200" y="520" text-anchor="middle" fill="#fff" font-family="Anton, Impact, sans-serif" font-size="44">${f.title.toUpperCase()}</text></svg>`;
}
const cache = new Map<string, string>();
export function posterURL(f: Film): string {
  let u = cache.get(f.id);
  if (!u) { u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(posterSVG(f)); cache.set(f.id, u); }
  return u;
}
