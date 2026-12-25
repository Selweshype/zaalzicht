// REAL films and posters from TMDB, collected by tools/real_films.py into src/data/echt/ (not in git).
// Cinemas, times, prices and seats stay the invented examples of demo.ts, and the UI says so.
import type { Film } from './types';

export const REAL_FILMS = true;

type Row = Omit<Film, 'posterUrl' | 'stillUrl'> & { poster: string; still: string };
const data = import.meta.glob<Row[]>('./echt/films.json', { eager: true, import: 'default' });
const pictures = import.meta.glob<string>('./echt/img/*.jpg', { eager: true, query: '?url', import: 'default' });
const rows = Object.values(data)[0] ?? [];
if (!rows.length) throw new Error('Geen echte films gevonden. Draai eerst: npm run films:echt');

export const films: Film[] = rows.map(({ poster, still, ...f }) => ({ ...f, posterUrl: pictures[`./echt/img/${poster}`], stillUrl: pictures[`./echt/img/${still}`] }));

const now = new Date();
export const DEMO_TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
