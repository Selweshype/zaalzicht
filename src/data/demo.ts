// DEMO data. Every film, cinema, hall, time, price and occupancy below is invented for this demo.
// Neighbourhoods are real Amsterdam areas; cinema names and addresses are fictional.
// Owned by the lead. Builders read it; they do not change it.
import type { Cinema, Film, Format, Hall, RowSpec, Showing } from './types';
import { seatsOf } from '../hall/layout';

export const DEMO_TODAY = '2026-12-15'; // dinsdag

export const films: Film[] = [
  { id: 'neonregen', title: 'Neonregen', tagline: 'Amsterdam, 2091. Het regent al elf jaar.', synopsis: 'Een rechercheur zonder geheugen volgt een spoor door overstroomde grachten en lichtreclames. Elk antwoord kost hem een herinnering.', genres: ['Sciencefiction', 'Thriller'], minutes: 131, rating: '16', language: 'Nederlands gesproken', director: 'Joris de Lint', cast: ['Sem Achterberg', 'Noor Halsema'], year: 2026, score: 8.6, palette: ['#06121f', '#1fd1c1', '#ff3d9a'], motif: 'rain-soaked canal houses, neon reflections, figure with umbrella' },
  { id: 'zwarte-zon', title: 'Zwarte Zon', tagline: 'Als de zon dooft, rijdt het konvooi door.', synopsis: 'Een konvooi steekt een bevroren zoutvlakte over terwijl een eclips weigert te eindigen. Aan de horizon wacht een stad die niemand terug wil.', genres: ['Sciencefiction', 'Actie'], minutes: 148, rating: '12', language: 'Engels, NL ondertiteld', director: 'Mara Okonkwo', cast: ['Ines Vaart', 'Teodor Brann', 'Yuki Hal'], year: 2026, score: 8.4, palette: ['#05070d', '#d9e4f2', '#ff9a3c'], motif: 'a black sun with a thin white corona above a frozen salt flat, a convoy of tiny headlights crossing' },
  { id: 'de-laatste-veerpont', title: 'De Laatste Veerpont', tagline: 'Eén overtocht. Negen passagiers. Eén leugen.', synopsis: 'Op de laatste pont van de nacht over het IJ valt de stroom uit. Niemand mag van boord voordat de waarheid boven water is.', genres: ['Thriller', 'Drama'], minutes: 104, rating: '12', language: 'Nederlands gesproken', director: 'Fenna Rijk', cast: ['Bas Okafor', 'Lieke Strom'], year: 2026, score: 7.6, palette: ['#0b1526', '#f08a24', '#e8eef5'], motif: 'night ferry on dark water, single orange lamp, city lights behind' },
  { id: 'orbit-negen', title: 'Orbit Negen', tagline: 'Wie stuurt het signaal terug?', synopsis: 'Een bemanning van vier ontdekt dat hun station al jaren een antwoord ontvangt van zichzelf. De tijd loopt, maar niet vooruit.', genres: ['Sciencefiction', 'Avontuur'], minutes: 142, rating: '12', language: 'Engels, NL ondertiteld', director: 'Anouk Bel', cast: ['Rafael Moen', 'Dido Kras'], year: 2026, score: 8.1, palette: ['#03050c', '#f4f1ea', '#ff7a1a'], motif: 'ring station over a pale planet, tiny astronaut, hard light' },
  { id: 'kleine-walvis-wim', title: 'Kleine Walvis Wim', tagline: 'Een hele grote zee voor een kleine walvis.', synopsis: 'Wim is de kleinste walvis van de Noordzee en wil naar het Wad. Samen met een eigenwijze zeehond ontdekt hij dat groot zijn niet aan je lengte zit.', genres: ['Animatie', 'Familie'], minutes: 88, rating: 'AL', language: 'Nederlands gesproken', director: 'Pim Zout', cast: ['stem: Loes Brink', 'stem: Daan Mol'], year: 2026, score: 7.8, palette: ['#0f5fa8', '#ffd23f', '#ff6f59'], motif: 'cute small whale leaping, sun, waves, seal friend' },
  { id: 'tulpenkoorts', title: 'Tulpenkoorts', tagline: 'Amsterdam, 1637. Eén bol. Zes oplichters.', synopsis: 'Een bende charmante bedriegers wil de duurste tulpenbol ooit stelen, precies op de dag dat de markt instort. Een kostuumkomedie vol bedrog.', genres: ['Komedie', 'Misdaad'], minutes: 117, rating: '9', language: 'Nederlands gesproken', director: 'Hugo van Zand', cast: ['Kees Duin', 'Merel Vos', 'Ab Turk'], year: 2026, score: 7.3, palette: ['#2a0b12', '#e8304a', '#f3e3c3'], motif: 'single red striped tulip, gold frame, hands reaching' },
  { id: 'stille-grachten', title: 'Stille Grachten', tagline: 'Sommige huizen houden hun adem in.', synopsis: 'Een jonge restaurateur erft een grachtenpand waar alle klokken op 03:17 stilstaan. Hoe dieper ze graaft, hoe stiller het wordt.', genres: ['Horror', 'Mysterie'], minutes: 99, rating: '16', language: 'Nederlands gesproken', director: 'Iris Kalff', cast: ['Zoë Lamers', 'Wout Heem'], year: 2026, score: 7.0, palette: ['#08120e', '#7fa38b', '#e9e2d0'], motif: 'narrow canal house facade, one lit window, reflection wrong' },
  { id: 'polderstorm', title: 'Polderstorm', tagline: 'Het water heeft geen geduld meer.', synopsis: 'Als de dijken het begeven, moet een sluiswachter kiezen tussen haar dorp en haar dochter. Een rampenfilm op ware grootte.', genres: ['Actie', 'Drama'], minutes: 126, rating: '12', language: 'Nederlands gesproken', director: 'Ruben Klei', cast: ['Hanna Wijk', 'Joost Eiland'], year: 2026, score: 7.4, palette: ['#14181c', '#c9d23a', '#8aa0b4'], motif: 'windmill under green storm sky, wall of water, lightning' },
  { id: 'het-zilveren-uur', title: 'Het Zilveren Uur', tagline: 'Elke liefde heeft een laatste dans.', synopsis: 'Twee oude dansers ontmoeten elkaar opnieuw tijdens een afscheidsgala in een vervallen balzaal. Eén avond, vijftig jaar.', genres: ['Romantiek', 'Drama'], minutes: 112, rating: 'AL', language: 'Nederlands gesproken', director: 'Sofie Lantaarn', cast: ['Ria Bloem', 'Hans Akker'], year: 2026, score: 8.0, palette: ['#1b1a22', '#c9c6d6', '#e9a3b6'], motif: 'two dancers silhouetted, chandelier, silver light' },
  { id: 'de-grote-sprong', title: 'De Grote Sprong', tagline: 'Twaalf meter. Eén kans.', synopsis: 'Een schaatsster uit Friesland krijgt één seizoen om de grootste sprong van haar leven te maken, op en naast het ijs.', genres: ['Sport', 'Drama'], minutes: 109, rating: '6', language: 'Nederlands gesproken', director: 'Tjeerd Hoek', cast: ['Wietske Ploeg', 'Marco Elst'], year: 2026, score: 7.2, palette: ['#e9f3fb', '#1c4f8f', '#e5322d'], motif: 'skater mid-air over frozen lake, low winter sun' },
  { id: 'bureau-nachtwacht', title: 'Bureau Nachtwacht', tagline: 'Iemand heeft de Nachtwacht verplaatst. Vijf centimeter.', synopsis: 'Een onhandige museumbewaker en een gepensioneerde vervalser lossen samen de vreemdste kunstroof van de eeuw op.', genres: ['Komedie', 'Misdaad'], minutes: 101, rating: '6', language: 'Nederlands gesproken', director: 'Lotte Peer', cast: ['Gijs Mast', 'Anneke Rood'], year: 2026, score: 6.9, palette: ['#1a140c', '#d8a13a', '#f1e8d6'], motif: 'museum guard with flashlight, huge dark painting, beam of light' },
  { id: 'koraal', title: 'Koraal', tagline: 'Het laatste rif zingt nog.', synopsis: 'Een natuurdocumentaire over het laatste gezonde koraalrif van de Cariben, gefilmd over vier jaar en vertelt door de vissen zelf.', genres: ['Documentaire', 'Natuur'], minutes: 92, rating: 'AL', language: 'Nederlands gesproken', director: 'Esmee Riff', cast: ['verteller: Mo Bakker'], year: 2026, score: 8.3, palette: ['#04263a', '#ff8a5b', '#5ee6d0'], motif: 'coral reef shapes, school of fish spiral, light rays' },
  { id: 'spookstad', title: 'Spookstad', tagline: 'Iedereen is weg. Behalve zij.', synopsis: 'Op een ochtend is Groningen leeg, op twee tieners na. Ze hebben tot zonsondergang om te ontdekken waarom.', genres: ['Mysterie', 'Avontuur'], minutes: 96, rating: '12', language: 'Nederlands gesproken', director: 'Kim Haar', cast: ['Jade Tromp', 'Ilias Berk'], year: 2026, score: 7.1, palette: ['#f2efe8', '#262626', '#e2462b'], motif: 'empty street, church tower, two tiny figures, long shadows' },
  { id: 'vuurvogel', title: 'Vuurvogel', tagline: 'Uit de as komt een lied.', synopsis: 'Een animatiefilm over een jonge vogel van vuur die haar stem verloor en die terugvindt in het noorderlicht.', genres: ['Animatie', 'Fantasy'], minutes: 94, rating: '6', language: 'Nederlands gesproken', director: 'Noa Vlam', cast: ['stem: Saar Wind'], year: 2026, score: 7.7, palette: ['#140a2a', '#ff5e3a', '#7be0ff'], motif: 'phoenix of flame against aurora, sparks' },
  { id: 'koud-bloed', title: 'Koud Bloed', tagline: 'De winter vergeet niets.', synopsis: 'Een rechercheur keert terug naar haar eiland in de Waddenzee, waar een lichaam in het ijs is gevonden dat er al dertig jaar ligt.', genres: ['Misdaad', 'Thriller'], minutes: 118, rating: '16', language: 'Nederlands gesproken', director: 'Daan IJs', cast: ['Eva Storm', 'Kees Wad'], year: 2026, score: 7.5, palette: ['#dfe7ec', '#0d2230', '#b3121b'], motif: 'frozen mudflats, red scarf in ice, lighthouse' },
  { id: 'de-stuntman', title: 'De Stuntman', tagline: 'Hij valt voor de kost. Nu valt hij voor haar.', synopsis: 'Een uitgerangeerde stuntman moet de gevaarlijkste scène ooit doen in een Nederlandse film, met zijn ex als regisseur.', genres: ['Actie', 'Komedie'], minutes: 113, rating: '12', language: 'Nederlands gesproken', director: 'Fleur Rem', cast: ['Thijs Val', 'Romy Kraan'], year: 2026, score: 6.8, palette: ['#1d1d1d', '#ffcc00', '#ff3b30'], motif: 'man falling past film set scaffolding, explosion, bold type' },
  { id: 'het-archief', title: 'Het Archief', tagline: 'Alles wat je ooit zei, is bewaard.', synopsis: 'Een archivaris vindt in het stadsarchief een dossier over haar eigen toekomst. Een stille, slimme thriller.', genres: ['Thriller', 'Drama'], minutes: 107, rating: '12', language: 'Nederlands gesproken', director: 'Ward Kast', cast: ['Nina Lade', 'Pieter Map'], year: 2026, score: 7.6, palette: ['#20201c', '#d9cdb0', '#3b6cff'], motif: 'endless shelves of folders, one glowing file, tiny figure' },
  { id: 'zomer-in-zandvoort', title: 'Zomer in Zandvoort', tagline: 'Eén zomer, één strandtent, drie liefdes.', synopsis: 'Een romantische komedie over drie generaties die elke zomer dezelfde strandtent runnen, tot de laatste zomer aanbreekt.', genres: ['Romantiek', 'Komedie'], minutes: 103, rating: '6', language: 'Nederlands gesproken', director: 'Lisa Duinen', cast: ['Mila Zee', 'Joep Strand'], year: 2026, score: 6.7, palette: ['#ffe7c2', '#ff6b4a', '#2bb3c0'], motif: 'beach pavilion at sunset, striped windbreak, dunes' },
];

// --- Halls -------------------------------------------------------------------
function rows(count: number, seats: (i: number) => number, opts: (i: number) => Partial<RowSpec> = () => ({})): RowSpec[] {
  const L = 'ABCDEFGHIJKLMNOPQRSTUV';
  return Array.from({ length: count }, (_, i) => ({ label: L[i], seats: seats(i), ...opts(i) }));
}

const H = (h: Hall) => h;

export const cinemas: Cinema[] = [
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
  const d = new Date(2026, 11, 15 + i);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return iso;
});

export function dateLabel(iso: string, style: 'long' | 'short' = 'long'): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (iso === DEMO_TODAY) return style === 'long' ? `Vandaag ${d} dec` : 'Vandaag';
  if (iso === DATES[1]) return style === 'long' ? `Morgen ${d} dec` : 'Morgen';
  const day = dt.toLocaleDateString('nl-NL', { weekday: style === 'long' ? 'long' : 'short' });
  const cap = day.charAt(0).toUpperCase() + day.slice(1);
  return `${cap} ${d} dec`;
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
          const weekend = date >= '2026-12-18';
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

export const showings: Showing[] = buildShowings();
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

/** 'Zaalbeleving' categories used by the filter. */
export const EXPERIENCES = [
  { id: 'knus', label: 'Knus', hint: 'Kleine filmhuizen en intieme zalen', match: (s: Showing) => (hallById(s.hallId)?.hall.rows.length ?? 99) <= 9 },
  { id: 'groot', label: 'Groot doek', hint: 'IMAX en doeken vanaf 14 meter breed', match: (s: Showing) => s.format === 'IMAX' || (hallById(s.hallId)?.hall.screen.width ?? 0) >= 14 },
  { id: 'atmos', label: 'Dolby Atmos', hint: 'Geluid van alle kanten, ook van boven', match: (s: Showing) => s.format === 'Dolby Atmos' },
  { id: '4dx', label: '4DX', hint: 'Bewegende stoelen, wind en water', match: (s: Showing) => s.format === '4DX' },
  { id: '3d', label: '3D', hint: 'Met 3D-bril, diepte in beeld', match: (s: Showing) => s.format === '3D' },
  { id: 'luxe', label: 'Luxe stoelen', hint: 'Premium- of loveseats in de zaal', match: (s: Showing) => !!hallById(s.hallId)?.hall.rows.some((r) => r.kind === 'premium' || r.kind === 'love') },
] as const;
