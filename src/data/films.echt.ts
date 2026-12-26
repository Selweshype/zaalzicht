// REAL films and posters from TMDB, collected by tools/real_films.py into src/data/echt/ (not in git), or for the
// build on the server by tools/live_data.mjs, which links the pictures on TMDB instead of copying them.
// With src/data/echt/week.json the cinemas and times are real too (Showtimes API). Prices are not shown then, and
// the halls and seats stay examples. Without it the cinemas and times are the examples of demo.ts. The UI says which.
import type { Film, RealWeek } from './types';

export const REAL_FILMS = true;

type Row = Omit<Film, 'posterUrl' | 'stillUrl'> & { poster: string; still: string };
const data = import.meta.glob<Row[]>('./echt/films.json', { eager: true, import: 'default' });
const pictures = import.meta.glob<string>('./echt/img/*.jpg', { eager: true, query: '?url', import: 'default' });
const rows = Object.values(data)[0] ?? [];
if (!rows.length) throw new Error('Geen echte films gevonden. Draai eerst: npm run films:echt');

/** A full address on TMDB, or the name of a file in echt/img/. */
const url = (name: string) => (name.startsWith('https://') ? name : pictures[`./echt/img/${name}`]);
export const films: Film[] = rows.map(({ poster, still, ...f }) => ({ ...f, posterUrl: url(poster), stillUrl: url(still) }));

const weeks = import.meta.glob<RealWeek>('./echt/week.json', { eager: true, import: 'default' });
/** 'YYYY-MM-DDTHH:MM' in Amsterdam, wherever the visitor is. */
const now = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Amsterdam' }).replace(' ', 'T').slice(0, 16);

const week = Object.values(weeks)[0];
const upcoming = week?.shows.filter((s) => `${s[2]}T${s[3]}` >= now) ?? [];
/** Past showings are left out. When the whole week is over it is shown as it was, with a warning (WEEK_OVER). */
export const WEEK_OVER = !!week && !upcoming.length;
export const realWeek: RealWeek | null = week ? { ...week, shows: upcoming.length ? upcoming : week.shows } : null;
export const DEMO_TODAY = WEEK_OVER ? week.day : now.slice(0, 10);
