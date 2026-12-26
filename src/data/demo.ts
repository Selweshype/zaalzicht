// DEMO data. Every film, cinema, hall, time, price and occupancy below is invented for this demo.
// The test version can swap in a real week of showtimes (realWeek); its halls and seats are still these examples.
// Neighbourhoods are real Amsterdam areas; cinema names and addresses are fictional.
// Owned by the lead. Builders read it; they do not change it.
import type { Cinema, Format, Hall, RealWeek, RowSpec, Showing } from './types';
import { seatsOf } from '../hall/layout';
import { DEMO_TODAY, REAL_FILMS, WEEK_OVER, films, realWeek } from './films';

export { DEMO_TODAY, REAL_FILMS, WEEK_OVER, films };
/** Cinemas and times are real; prices, free seats and halls are not known. */
export const REAL_TIMES = realWeek !== null;
/** The small label that says what kind of version this is. The live site has real data, but the halls are still examples. */
export const TAG = !REAL_FILMS ? 'DEMO' : __LIVE__ ? 'BETA' : 'TEST';

// --- Halls -------------------------------------------------------------------
function rows(count: number, seats: (i: number) => number, opts: (i: number) => Partial<RowSpec> = () => ({})): RowSpec[] {
  const L = 'ABCDEFGHIJKLMNOPQRSTUV';
  return Array.from({ length: count }, (_, i) => ({ label: L[i], seats: seats(i), ...opts(i) }));
}

const H = (h: Hall) => h;

const demoCinemas: Cinema[] = [
  {
    id: 'lumen-zuidas', name: 'Lumen Zuidas', area: 'Zuidas', address: 'Lichtbaan 4', distanceKm: 6.1, travel: '14 min metro', amenities: ['Bar', 'Parkeergarage', 'Rolstoeltoegankelijk'],
    halls: [
      H({ id: 'lumen-1', name: 'Zaal 1', formats: ['IMAX', '2D', '3D'], rows: rows(16, (i) => (i < 2 ? 22 : i > 13 ? 26 : 24), (i) => ({ gaps: [], kind: i === 15 ? 'premium' : 'standard' })), seatWidth: 0.6, rowDepth: 1.15, riser: 0.38, firstRowDistance: 6.5, screen: { width: 21, height: 11.2, bottom: 0.9, curve: 0.9 }, roomWidth: 25, wallColor: '#17141a', seatColor: '#7d1c2c' }),
      H({ id: 'lumen-2', name: 'Zaal 2', formats: ['Dolby Atmos', '2D'], rows: rows(12, (i) => (i < 1 ? 16 : 18), (i) => ({ gaps: [4, 14], kind: i === 11 ? 'love' : 'standard' })), seatWidth: 0.62, rowDepth: 1.2, riser: 0.32, firstRowDistance: 5.2, screen: { width: 14, height: 5.85, bottom: 1.1, curve: 0.4 }, roomWidth: 17, wallColor: '#121418', seatColor: '#26354d' }),
      H({ id: 'lumen-3', name: 'Zaal 3', formats: ['2D'], rows: rows(9, () => 14, (i) => ({ gaps: [7], kind: i === 0 ? 'wheelchair' : 'standard' })), seatWidth: 0.6, rowDepth: 1.1, riser: 0.26, firstRowDistance: 4.2, screen: { width: 9.5, height: 4, bottom: 1.1, curve: 0 }, roomWidth: 12, wallColor: '#1a1718', seatColor: '#6b2230' }),
    ],
  },
  {
    id: 'de-kade-noord', name: 'De Kade', area: 'Amsterdam-Noord', address: 'Veerkade 9', distanceKm: 1.4, travel: '8 min pont', amenities: ['Restaurant', 'Fietsenstalling', 'Rolstoeltoegankelijk'],
    halls: [
      H({ id: 'kade-1', name: 'Zaal 1', formats: ['4DX', '3D'], rows: rows(10, () => 16, () => ({ gaps: [8] })), seatWidth: 0.66, rowDepth: 1.3, riser: 0.34, firstRowDistance: 5.6, screen: { width: 13, height: 5.4, bottom: 1.2, curve: 0.2 }, roomWidth: 15, wallColor: '#101317', seatColor: '#1f2a36' }),
      H({ id: 'kade-2', name: 'Zaal 2', formats: ['2D'], rows: rows(11, (i) => 12 + Math.min(i, 4), () => ({})), seatWidth: 0.58, rowDepth: 1.05, riser: 0.24, firstRowDistance: 4.4, screen: { width: 10, height: 4.2, bottom: 1.15, curve: 0 }, roomWidth: 12.5, wallColor: '#191512', seatColor: '#8a2a1f' }),
    ],
  },
  {
    id: 'filmzaal-jordaan', name: 'Filmzaal Jordaan', area: 'Jordaan', address: 'Rozenhofje 3', distanceKm: 1.2, travel: '6 min fiets', amenities: ['Filmcafé', 'Arthouse'],
    halls: [
      H({ id: 'jordaan-groot', name: 'Grote zaal', formats: ['2D'], rows: rows(9, (i) => 12 + (i % 2), (i) => ({ offset: i % 2 ? -0.5 : 0, kind: i === 8 ? 'love' : 'standard' })), seatWidth: 0.6, rowDepth: 1.0, riser: 0.16, firstRowDistance: 4.0, screen: { width: 8, height: 3.35, bottom: 1.25, curve: 0 }, roomWidth: 10, wallColor: '#2a0f12', seatColor: '#9b1d2a' }),
      H({ id: 'jordaan-klein', name: 'Kleine zaal', formats: ['2D'], rows: rows(6, () => 10, () => ({})), seatWidth: 0.62, rowDepth: 1.05, riser: 0.12, firstRowDistance: 3.4, screen: { width: 5.6, height: 2.35, bottom: 1.2, curve: 0 }, roomWidth: 7.8, wallColor: '#141d1a', seatColor: '#2f4a3c' }),
    ],
  },
  {
    id: 'cinema-oost', name: 'Cinema Oost', area: 'Oost', address: 'Parkzicht 21', distanceKm: 3.0, travel: '11 min tram', amenities: ['Bar', 'Rolstoeltoegankelijk'],
    halls: [
      H({ id: 'oost-1', name: 'Zaal 1', formats: ['Dolby Atmos', '3D', '2D'], rows: rows(13, (i) => (i < 2 ? 18 : 20), (i) => ({ gaps: [5, 15], kind: i === 12 ? 'premium' : 'standard' })), seatWidth: 0.6, rowDepth: 1.12, riser: 0.33, firstRowDistance: 5.6, screen: { width: 15, height: 6.3, bottom: 1.0, curve: 0.3 }, roomWidth: 18, wallColor: '#151316', seatColor: '#5d1726' }),
      H({ id: 'oost-2', name: 'Zaal 2', formats: ['2D'], rows: rows(10, () => 14, (i) => ({ kind: i === 9 ? 'love' : 'standard' })), seatWidth: 0.6, rowDepth: 1.08, riser: 0.22, firstRowDistance: 4.4, screen: { width: 9.6, height: 4.0, bottom: 1.15, curve: 0 }, roomWidth: 11.5, wallColor: '#101820', seatColor: '#1d3a5c' }),
    ],
  },
  {
    id: 'studio-westerdok', name: 'Studio Westerdok', area: 'Westerdok', address: 'Dokweg 7', distanceKm: 1.6, travel: '7 min lopen', amenities: ['Bar', 'Lounge', 'Rolstoeltoegankelijk'],
    halls: [
      H({ id: 'westerdok-1', name: 'Zaal 1', formats: ['Dolby Atmos', '2D'], rows: rows(12, (i) => 18 + (i > 3 ? 2 : 0), (i) => ({ gaps: [4], kind: i === 11 ? 'premium' : 'standard' })), seatWidth: 0.64, rowDepth: 1.2, riser: 0.35, firstRowDistance: 5.4, screen: { width: 14.5, height: 6.05, bottom: 1.0, curve: 0.25 }, roomWidth: 17, wallColor: '#121212', seatColor: '#6e1a24' }),
      H({ id: 'westerdok-2', name: 'Zaal 2', formats: ['3D', '2D'], rows: rows(11, () => 16, () => ({ gaps: [8] })), seatWidth: 0.6, rowDepth: 1.1, riser: 0.28, firstRowDistance: 4.8, screen: { width: 11.5, height: 4.8, bottom: 1.1, curve: 0 }, roomWidth: 13.5, wallColor: '#16131c', seatColor: '#3a2350' }),
    ],
  },
];

// --- Real week (test version) ----------------------------------------------
const hallTag = (name: string) => (/\bIMAX\b/i.test(name) ? 'IMAX' : /\b4DX\b/i.test(name) ? '4DX' : /\bDOLBY\b/i.test(name) ? 'Dolby' : /^EPIC$/i.test(name) ? 'EPIC' : '');
const realHallId = (i: number) => `zaal-${i}`;
/** Real cinemas with their real hall names. The seats, sizes and colours of a hall are borrowed from an example hall. */
function realCinemas(w: RealWeek): Cinema[] {
  const example = new Map(demoCinemas.flatMap((c) => c.halls).map((h) => [h.id, h]));
  const special: Record<string, string> = { IMAX: 'lumen-1', EPIC: 'lumen-1', '4DX': 'kade-1', Dolby: 'oost-1' };
  const chainHalls = ['lumen-2', 'westerdok-1', 'westerdok-2', 'oost-2', 'lumen-3'];
  const smallHalls = ['jordaan-groot', 'jordaan-klein', 'oost-2', 'lumen-3', 'kade-2'];
  return w.cinemas.map((c, ci) => {
    const halls: Hall[] = [];
    w.halls.forEach(([cinema, name], i) => {
      if (cinema !== ci) return;
      const pool = c.chain ? chainHalls : smallHalls;
      const from = example.get(special[hallTag(name)] ?? pool[hash(`${c.id}|${name}`) % pool.length])!;
      halls.push({ ...from, id: realHallId(i), name: name || 'Zaal niet bekend' });
    });
    return { id: c.id, name: c.name, area: c.address, address: c.address, distanceKm: c.km, travel: `${c.km.toLocaleString('nl-NL')} km van CS`, amenities: c.chain ? [] : ['Filmtheater'], halls };
  });
}
function realShowings(w: RealWeek): Showing[] {
  const FORMAT: Record<string, Format> = { IMAX: 'IMAX', '4DX': '4DX', Dolby: 'Dolby Atmos' };
  return w.shows.map(([f, h, date, time, language, spoken, soldOut, link]) => {
    const tag = hallTag(w.halls[h][1]), id = `${films[f].id}--${h}--${date.slice(5).replace('-', '')}-${time.replace(':', '')}`;
    return {
      id, filmId: films[f].id, cinemaId: w.cinemas[w.halls[h][0]].id, hallId: realHallId(h), date, time,
      format: FORMAT[tag] ?? '2D', price: 0, language, occupancy: 0.2 + (hash(id) % 40) / 100, // example audience
      hallTag: tag, spoken, soldOut: !!soldOut, ticketUrl: link,
    };
  });
}
export const cinemas: Cinema[] = realWeek ? realCinemas(realWeek) : demoCinemas;
/** What the UI may say about the picture format: for real showings only what the cinema puts in the hall's name. */
export const formatLabel = (s: Showing): string => (REAL_TIMES ? s.hallTag ?? '' : s.format);
/** 'vandaag om 15:07' style stamp of the real showtimes. */
export const timesUpdated = (): string => (realWeek ? `${Number(realWeek.updated.slice(8, 10))} ${monthShort(realWeek.updated)}, ${realWeek.updated.slice(11, 16)} uur` : '');

// --- Helpers ---------------------------------------------------------------
export const filmById = (id: string) => films.find((f) => f.id === id);
export const cinemaById = (id: string) => cinemas.find((c) => c.id === id);
export function hallById(id: string): { hall: Hall; cinema: Cinema } | undefined {
  for (const c of cinemas) for (const h of c.halls) if (h.id === id) return { hall: h, cinema: c };
  return undefined;
}

export function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const DATES = Array.from({ length: 7 }, (_, i) => {
  const [y, m, day] = DEMO_TODAY.split('-').map(Number), d = new Date(y, m - 1, day + i);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return iso;
});

const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export const monthShort = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];

export function dateLabel(iso: string, style: 'long' | 'short' = 'long'): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (iso === DEMO_TODAY) return style === 'long' ? `Vandaag ${d} ${monthShort(iso)}` : 'Vandaag';
  if (iso === DATES[1]) return style === 'long' ? `Morgen ${d} ${monthShort(iso)}` : 'Morgen';
  const day = dt.toLocaleDateString('nl-NL', { weekday: style === 'long' ? 'long' : 'short' });
  const cap = day.charAt(0).toUpperCase() + day.slice(1);
  return `${cap} ${d} ${monthShort(iso)}`;
}

const BASE_PRICE: Record<Format, number> = { '2D': 12.5, '3D': 14.5, 'Dolby Atmos': 15.5, IMAX: 17.5, '4DX': 19 };
const TIMES = ['10:15', '11:30', '13:00', '14:10', '15:45', '16:30', '17:20', '18:40', '19:30', '20:15', '21:00', '21:45', '22:30'];

function buildShowings(): Showing[] {
  const out: Showing[] = [];
  films.forEach((film, fi) => {
    // Popular films play in more places.
    const reach = film.score >= 8 ? 5 : film.score >= 7.5 ? 4 : 3;
    const rnd = mulberry32(hash(film.id));
    // one fixed random key per cinema: a random comparator gave two different timetables between page loads
    const cinemaOrder = cinemas.map((c) => ({ c, k: rnd() })).sort((x, y) => x.k - y.k).slice(0, reach).map((x) => x.c);
    for (const date of DATES) {
      for (const c of cinemaOrder) {
        const r = mulberry32(hash(`${film.id}|${c.id}|${date}`));
        const perDay = 1 + Math.floor(r() * (film.score >= 8 ? 4 : 3));
        const used = new Set<number>();
        for (let k = 0; k < perDay; k++) {
          let ti = Math.floor(r() * TIMES.length);
          if (film.rating === 'AL' || film.rating === '6') ti = Math.min(ti, 7); // family films earlier
          if (used.has(ti)) continue;
          used.add(ti);
          // Big films prefer the big hall.
          const halls = c.halls;
          const hall = film.score >= 8 && r() < 0.7 ? halls[0] : halls[Math.floor(r() * halls.length)];
          const formats = hall.formats.filter((f) => f !== '3D' || /Animatie|Sciencefiction|Avontuur|Fantasy/.test(film.genres.join()));
          const format = formats[Math.floor(r() * formats.length)] ?? '2D';
          const time = TIMES[ti];
          const matinee = Number(time.slice(0, 2)) < 17;
          const price = Math.round((BASE_PRICE[format] - (matinee ? 1.5 : 0)) * 100) / 100;
          const evening = Number(time.slice(0, 2)) >= 19;
          const weekend = date >= DATES[3];
          const occupancy = Math.min(0.96, Math.max(0.04, 0.12 + r() * 0.5 + (evening ? 0.18 : 0) + (weekend ? 0.12 : 0) + (film.score - 7) * 0.06));
          out.push({
            id: `${film.id}--${hall.id}--${date.slice(5).replace('-', '')}-${time.replace(':', '')}`,
            filmId: film.id, cinemaId: c.id, hallId: hall.id, date, time, format, price,
            language: film.language.startsWith('Nederlands') ? 'NL' : 'OV', occupancy,
          });
        }
      }
    }
    void fi;
  });
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export const showings: Showing[] = realWeek ? realShowings(realWeek) : buildShowings();
export const showingById = (id: string) => showings.find((s) => s.id === id);

const occCache = new Map<string, Set<string>>();
/** Seat ids sold for a showing. Deterministic; people buy good seats first, in small groups. */
export function getOccupied(s: Showing): Set<string> {
  const hit = occCache.get(s.id);
  if (hit) return hit;
  const found = hallById(s.hallId);
  const set = new Set<string>();
  if (!found) return set;
  const seats = seatsOf(found.hall);
  const r = mulberry32(hash(s.id));
  const target = Math.round(seats.length * s.occupancy);
  // weight by view score with noise
  const ranked = seats
    .filter((x) => x.kind !== 'wheelchair')
    .map((x) => ({ x, w: x.score / 100 + r() * 0.75 }))
    .sort((a, b) => b.w - a.w);
  const byId = new Map(seats.map((x) => [x.id, x]));
  for (const { x } of ranked) {
    if (set.size >= target) break;
    if (set.has(x.id)) continue;
    const group = 1 + Math.floor(r() * 4); // groups of 1–4 sit together
    for (let g = 0; g < group && set.size < target; g++) {
      const id = `${x.row}${x.number + g}`;
      if (byId.has(id)) set.add(id);
    }
  }
  occCache.set(s.id, set);
  return set;
}

export function endTime(s: Showing): string {
  const film = filmById(s.filmId)!;
  const [h, m] = s.time.split(':').map(Number);
  const total = h * 60 + m + film.minutes + 15; // trailers
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function seatsFree(s: Showing): number {
  const found = hallById(s.hallId);
  if (!found) return 0;
  return seatsOf(found.hall).length - getOccupied(s).size;
}

export interface Experience { id: string; label: string; hint: string; match: (s: Showing) => boolean; where?: string }
/** With real showtimes only what the source tells us: special halls by their name, and the kind of cinema. */
const REAL_EXPERIENCES: Experience[] = [
  { id: 'groot', label: 'IMAX', hint: 'Zalen met IMAX in de naam', match: (s) => s.hallTag === 'IMAX', where: 'in IMAX' },
  { id: 'luxe', label: 'EPIC', hint: 'De EPIC-zaal van Vue', match: (s) => s.hallTag === 'EPIC', where: 'in EPIC' },
  { id: 'atmos', label: 'Dolby', hint: 'Zalen met Dolby in de naam', match: (s) => s.hallTag === 'Dolby', where: 'in Dolby' },
  { id: '4dx', label: '4DX', hint: 'Zalen met 4DX in de naam', match: (s) => s.hallTag === '4DX', where: 'in 4DX' },
  { id: 'knus', label: 'Filmtheater', hint: 'Alle bioscopen behalve Pathé en Vue', match: (s) => !!cinemaById(s.cinemaId)?.amenities.includes('Filmtheater'), where: 'in een filmtheater' },
];
/** 'Zaalbeleving' categories used by the filter. */
const DEMO_EXPERIENCES: Experience[] = [
  { id: 'knus', label: 'Knus', hint: 'Kleine filmhuizen en intieme zalen', match: (s: Showing) => (hallById(s.hallId)?.hall.rows.length ?? 99) <= 9 },
  { id: 'groot', label: 'Groot doek', hint: 'IMAX en doeken vanaf 14 meter breed', match: (s: Showing) => s.format === 'IMAX' || (hallById(s.hallId)?.hall.screen.width ?? 0) >= 14 },
  { id: 'atmos', label: 'Dolby Atmos', hint: 'Geluid van alle kanten, ook van boven', match: (s: Showing) => s.format === 'Dolby Atmos' },
  { id: '4dx', label: '4DX', hint: 'Bewegende stoelen, wind en water', match: (s: Showing) => s.format === '4DX' },
  { id: '3d', label: '3D', hint: 'Met 3D-bril, diepte in beeld', match: (s: Showing) => s.format === '3D' },
  { id: 'luxe', label: 'Luxe stoelen', hint: 'Premium- of loveseats in de zaal', match: (s: Showing) => !!hallById(s.hallId)?.hall.rows.some((r) => r.kind === 'premium' || r.kind === 'love') },
];
export const EXPERIENCES: Experience[] = REAL_TIMES ? REAL_EXPERIENCES : DEMO_EXPERIENCES;
