// What tools/real_times.py and tools/real_films.py do together, for the build on the server (tools/build.mjs).
// Writes src/data/echt/films.json and week.json (not in git). Posters and stills are linked from TMDB, not copied.
// Keys: SHOWTIMES_TOKEN and TMDB_TOKEN. They are never printed or written to a file.
import { copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import jpeg from 'jpeg-js';

const env = (name, fallback = '') => process.env[name]?.trim() || fallback;
const SHOWTIMES = env('SHOWTIMES_API', 'https://api.showtimes-api.com/v5');
const API = env('TMDB_API', 'https://api.themoviedb.org/3');
const IMG = env('TMDB_IMG', 'https://image.tmdb.org/t/p');
const KEYS = { showtimes: env('SHOWTIMES_TOKEN'), tmdb: env('TMDB_TOKEN') };

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = `${ROOT}src/data/echt`;
const CACHE = `${ROOT}node_modules/.cache/movie-time`; // Vercel keeps node_modules/.cache between builds
const RAW = `${CACHE}/raw`;

const AREA = { latitude: 52.3545, longitude: 4.9, radius_km: 7 };
const DAYS = 7, KEEP_FREE = 10, FRESH_HOURS = 3.5 * 24;
const COUNT = 60; // films with the most showings: about 94% of all showings in Amsterdam
const CS = [52.3791, 4.9003]; // Amsterdam Centraal
const AGES = new Set(['AL', '6', '9', '12', '14', '16', '18']);

/** 'YYYY-MM-DDTHH:MM' in Amsterdam. */
const local = (date = new Date()) => date.toLocaleString('sv-SE', { timeZone: 'Europe/Amsterdam' }).replace(' ', 'T').slice(0, 16);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
const query = (q) => new URLSearchParams(q).toString();

class HttpError extends Error {
  constructor(who, status) {
    super(`${who} zegt nee (HTTP ${status})${status === 401 || status === 403 ? ': de sleutel ontbreekt of klopt niet' : ''}`);
    this.status = status;
  }
}

// --- Showtimes API: few requests, so every one counts ----------------------
let left = null, asked = 0;

async function showtimes(path, q) {
  if (left !== null && left <= KEEP_FREE) throw new Error(`Gestopt: nog ${left} aanvragen bij Showtimes API deze week`);
  await sleep(1050); // the free plan allows one request a second
  asked++;
  const r = await fetch(`${SHOWTIMES}${path}?${query(q)}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'movie-time-test/1.0', Authorization: `Bearer ${KEYS.showtimes}` },
    signal: AbortSignal.timeout(40000),
  });
  if (!r.ok) throw new HttpError('Showtimes API', r.status);
  left = Number(r.headers.get('X-RateLimit-Remaining') || 999);
  return r.json();
}

/** A list, page by page; every page is saved as it is. */
function list(dir, name, path, q) {
  const pages = { rows: [], meta: null, cursor: null, n: 0, done: false };
  pages.next = async () => {
    const d = await showtimes(path, { per_page: 50, ...q, ...(pages.cursor ? { cursor: pages.cursor } : {}) });
    await writeFile(`${dir}/${name}-${String(pages.n++).padStart(3, '0')}.json`, JSON.stringify(d));
    pages.meta ??= d.meta;
    pages.cursor = d.meta.next_cursor;
    pages.done = !pages.cursor;
  };
  /** Pages still to ask for. */
  pages.toGo = () => (pages.done ? 0 : Math.max(1, Math.ceil((pages.meta.total_count ?? 0) / 50) - pages.n));
  return pages;
}

async function collectRaw() {
  const age = await json(`${RAW}/done.json`).then((d) => (Date.now() - Date.parse(d.fetched)) / 3.6e6, () => Infinity);
  if (age >= 0 && age < FRESH_HOURS) {
    console.log(`Tijden van ${Math.round(age)} uur geleden gebruikt, geen aanvragen bij Showtimes API.`);
    return;
  }
  // collected next to the old answers, which stay until the new set is complete
  const dir = `${RAW}.new`, day = local().slice(0, 10);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const to = new Date(Date.parse(day) + DAYS * 864e5).toISOString().slice(0, 10);
  const lists = [
    list(dir, 'cinemas', '/cinemas', AREA),
    list(dir, 'films', '/films', { country: 'NL' }),
    list(dir, 'times', '/showtimes', { ...AREA, from: day, to }),
  ];
  for (const l of lists) await l.next();
  // the first pages say how long the lists are: stop now rather than use up requests on half a week
  const need = lists.reduce((sum, l) => sum + l.toGo(), 0);
  if (left - KEEP_FREE < need) throw new Error(`Gestopt: nog ${left} aanvragen bij Showtimes API deze week, nodig zijn er nog ${need}`);
  for (const l of lists) while (!l.done) await l.next();
  await writeFile(`${dir}/done.json`, JSON.stringify({ fetched: new Date().toISOString(), day }));
  await rm(RAW, { recursive: true, force: true });
  await rename(dir, RAW);
  console.log(`Nieuwe tijden opgehaald: ${asked} aanvragen bij Showtimes API, nog ${left} over.`);
}

/** The raw answers, as week() in real_films.py reads them. */
async function readRaw() {
  const names = (await readdir(RAW)).sort();
  const pages = async (name) => Promise.all(names.filter((f) => f.startsWith(`${name}-`)).map((f) => json(`${RAW}/${f}`)));
  const [cinemaPages, filmPages, timePages] = [await pages('cinemas'), await pages('films'), await pages('times')];
  const rows = (p) => p.flatMap((page) => page.data);
  const cinemas = new Map(rows(cinemaPages).filter((c) => (c.address ?? '').includes(', Amsterdam')).map((c) => [c.id, c]));
  const tmdb = new Map(rows(filmPages).filter((f) => f.tmdb_id).map((f) => [f.id, f.tmdb_id]));
  const times = rows(timePages).filter((t) => cinemas.has(t.cinema_id) && tmdb.get(t.film_ids[0]));
  return { cinemas, tmdb, times, updated: timePages[0].meta.data_as_of.NL, day: (await json(`${RAW}/done.json`)).day };
}

// --- TMDB ------------------------------------------------------------------
async function tmdbGet(url) {
  const headers = { 'User-Agent': 'movie-time-test/1.0' };
  if (url.startsWith(API)) Object.assign(headers, { Accept: 'application/json', Authorization: `Bearer ${KEYS.tmdb}` });
  // asking again costs nothing here, so one hiccup does not stop the build
  for (let tries = 1; ; tries++) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new HttpError('TMDB', r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (tries > 2 || (e.status && e.status < 500 && e.status !== 429)) throw e;
      await sleep(1000 * tries);
    }
  }
}

function slug(title, id) {
  const t = title.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase();
  return `${t.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'film'}-${id}`;
}

function short(text, n = 130) {
  const chars = [...text];
  if (chars.length <= n) return text;
  const head = chars.slice(0, n).join('');
  return `${head.slice(0, head.lastIndexOf(' ') >>> 0).replace(/[ ,.;:]+$/, '')}…`;
}

const hex = (rgb) => rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const sum = (c) => c[0] + c[1] + c[2];

/** null when the picture is not a JPEG that can be read; the film then goes without its colours. */
function pixels(buffer) {
  try { return jpeg.decode(buffer, { useTArray: true }); } catch { return null; }
}

/** Dominant dark, support and accent colour of the poster: ten colours by median cut, as Pillow does. */
function palette(im) {
  if (!im) return ['#101014', '#40404a', '#c8c8d0'];
  const all = [];
  for (let i = 0; i < im.data.length; i += 4) all.push([im.data[i], im.data[i + 1], im.data[i + 2]]);
  const range = (box, k) => box.reduce((r, c) => [Math.min(r[0], c[k]), Math.max(r[1], c[k])], [255, 0]);
  const boxes = [all];
  while (boxes.length < 10) {
    // halve the largest box that still holds more than one colour, along its widest channel
    const next = boxes
      .map((box, i) => ({ box, i, wide: [0, 1, 2].map((k) => { const [lo, hi] = range(box, k); return { k, d: hi - lo }; }).sort((a, b) => b.d - a.d)[0] }))
      .filter((b) => b.wide.d > 0)
      .sort((a, b) => b.box.length - a.box.length)[0];
    if (!next) break;
    const { k } = next.wide;
    next.box.sort((a, b) => a[k] - b[k]);
    // cut between two different values, as near the middle as possible
    const half = next.box.length >> 1, value = next.box[half][k];
    let cut = next.box.findIndex((c) => c[k] === value);
    const after = next.box.findIndex((c) => c[k] > value);
    if (cut === 0 || (after > 0 && after - half < half - cut)) cut = after;
    boxes.splice(next.i, 1, next.box.slice(0, cut), next.box.slice(cut));
  }
  const rgb = boxes.sort((a, b) => b.length - a.length).map((box) => [0, 1, 2].map((k) => Math.round(box.reduce((s, c) => s + c[k], 0) / box.length)));
  const weight = (c) => Math.max(...c) - Math.min(...c) + Math.max(...c) * 0.2;
  const vivid = rgb.reduce((a, b) => (weight(b) > weight(a) ? b : a));
  const dark = rgb.slice(0, 5).reduce((a, b) => (sum(b) < sum(a) ? b : a));
  const support = rgb.find((c) => c !== vivid && c !== dark) ?? dark;
  return [dark, support, vivid].map((c) => `#${hex(c)}`);
}

/** The part of the picture that the 2.39:1 screen shows, in 12 x 5 colours. */
function preview(im) {
  if (!im) return undefined;
  const { width, height, data } = im;
  const h = Math.min(height, Math.round((width * 857) / 2048)), top = Math.round((height - h) * 0.4);
  let out = '';
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 12; x++) {
      const total = [0, 0, 0];
      let n = 0;
      for (let py = top + Math.floor((y * h) / 5); py < top + Math.floor(((y + 1) * h) / 5); py++) {
        for (let px = Math.floor((x * width) / 12); px < Math.floor(((x + 1) * width) / 12); px++, n++) {
          for (let k = 0; k < 3; k++) total[k] += data[(py * width + px) * 4 + k];
        }
      }
      out += hex(total.map((v) => v / n));
    }
  }
  return out;
}

async function film(id) {
  let d;
  try {
    d = JSON.parse(await tmdbGet(`${API}/movie/${id}?${query({ language: 'nl-NL', append_to_response: 'credits,release_dates,translations' })}`));
  } catch (e) {
    if (e.status === 404) return null; // a film TMDB no longer has
    throw e;
  }
  if (d.adult || !(d.poster_path && d.backdrop_path && d.runtime)) return null;
  // no Dutch text, or a title in another script: take the English one
  const en = d.translations.translations.find((t) => t.iso_639_1 === 'en')?.data ?? {};
  if (en.title && !/[A-Za-z]/.test(d.title)) d.title = en.title;
  // small sizes are enough to measure the colours
  const [poster, still] = await Promise.all([`${IMG}/w92${d.poster_path}`, `${IMG}/w300${d.backdrop_path}`].map(tmdbGet));
  const nl = d.release_dates.results.find((r) => r.iso_3166_1 === 'NL')?.release_dates ?? [];
  const spoken = (d.spoken_languages ?? []).find((l) => l.iso_639_1 === d.original_language);
  const text = (d.overview || en.overview || '').trim();
  const first = text.split(/(?<=[.!?])(?<!\.\.\.)\s/)[0];
  return {
    id: slug(d.title, d.id), title: d.title, tagline: short(d.tagline || en.tagline || first), synopsis: text,
    genres: d.genres.length ? d.genres.slice(0, 3).map((g) => g.name) : ['Film'], minutes: d.runtime, rating: nl.find((x) => AGES.has(x.certification))?.certification ?? '',
    language: d.original_language === 'nl' ? 'Nederlands gesproken' : `Originele taal: ${spoken?.name || spoken?.english_name || d.original_language}`,
    director: d.credits.crew.filter((c) => c.job === 'Director').map((c) => c.name).join(', '),
    cast: d.credits.cast.slice(0, 5).map((c) => c.name),
    year: Number((d.release_date || '0').slice(0, 4)), score: Math.round((d.vote_average || 0) * 10) / 10,
    palette: palette(pixels(poster)), motif: '', poster: `${IMG}/w500${d.poster_path}`, still: `${IMG}/w1280${d.backdrop_path}`, stillPreview: preview(pixels(still)),
  };
}

/** The films with the most showings still to come, a few at a time. */
async function collectFilms({ times, tmdb }) {
  const most = new Map(), now = local();
  // answers from a few days ago also hold films that are not on anymore
  for (const t of times.filter((t) => t.starts_at.slice(0, 16) >= now)) {
    const k = tmdb.get(t.film_ids[0]);
    most.set(k, (most.get(k) ?? 0) + 1);
  }
  const ids = [...most].sort((a, b) => b[1] - a[1]).map(([id]) => id).slice(0, COUNT + 12);
  const found = new Array(ids.length);
  let next = 0, failed = false;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < ids.length && !failed) {
      const i = next++;
      found[i] = await film(ids[i]).catch((e) => { failed = true; throw e; });
    }
  }));
  return found.filter(Boolean).slice(0, COUNT);
}

// --- The week --------------------------------------------------------------
const LANG = { eng: 'Engels', nld: 'Nederlands', fra: 'Frans', deu: 'Duits', rus: 'Russisch', swe: 'Zweeds', nor: 'Noors', dan: 'Deens',
  hin: 'Hindi', tur: 'Turks', spa: 'Spaans', ita: 'Italiaans', ron: 'Roemeens', jpn: 'Japans', kor: 'Koreaans', zho: 'Chinees',
  por: 'Portugees', pol: 'Pools', ara: 'Arabisch', fas: 'Perzisch', tam: 'Tamil', tel: 'Telugu', mal: 'Malayalam', ukr: 'Oekraïens' };

function week(films, { cinemas, tmdb, times, updated, day }) {
  const where = new Map(films.map((f, i) => [Number(f.id.slice(f.id.lastIndexOf('-') + 1)), i]));
  const names = [...cinemas.values()].map((c) => {
    const chain = c.chain?.startsWith('pathe') ? 'Pathé' : c.chain?.startsWith('vue') ? 'Vue' : '';
    const name = c.name.replaceAll('Koninklijk Theater ', '');
    const dx = (c.longitude - CS[1]) * 111.32 * Math.cos((CS[0] * Math.PI) / 180), dy = (c.latitude - CS[0]) * 110.57;
    return { id: `c${c.id}`, name: `${chain} ${name}`.trim(), chain, address: c.address.split(',')[0], km: Math.round(Math.hypot(dx, dy) * 10) / 10 };
  });
  const order = new Map([...cinemas.keys()].map((id, i) => [id, i]));
  const halls = [], seen = new Map(), shows = [];
  for (const t of [...times].sort((a, b) => (a.starts_at < b.starts_at ? -1 : a.starts_at > b.starts_at ? 1 : a.id - b.id))) {
    const film = where.get(tmdb.get(t.film_ids[0]));
    if (film === undefined) continue;
    const hall = [order.get(t.cinema_id), (t.auditorium ?? '').replaceAll('SILO - ', '')], key = JSON.stringify(hall);
    if (!seen.has(key)) seen.set(key, halls.push(hall) - 1);
    const spoken = t.audio_languages ?? [], subs = t.subtitle_languages ?? [];
    let words = spoken.slice(0, 2).map((x) => LANG[x] ?? x).join('/');
    if (subs.length) words += `${words ? ', ' : ''}${subs.map((x) => (x === 'nld' ? 'NL' : LANG[x] ?? x)).join('/')} ondertiteld`;
    else if (words) words += ' gesproken';
    const link = t.booking_link ?? '';
    shows.push([film, seen.get(key), t.starts_at.slice(0, 10), t.starts_at.slice(11, 16), spoken.includes('nld') ? 'NL' : 'OV', words, t.sold_out ? 1 : 0, link.startsWith('https://') ? link : '']);
  }
  return { updated: local(new Date(updated)), day, cinemas: names, halls, shows };
}

// --- Run -------------------------------------------------------------------
const upcoming = (w) => w.shows.filter((s) => `${s[2]}T${s[3]}` >= local()).length;

async function collect() {
  await collectRaw();
  const raw = await readRaw();
  const films = await collectFilms(raw);
  const w = week(films, raw);
  if (!films.length || !w.cinemas.length || !upcoming(w)) throw new Error('Geen films of komende voorstellingen in de antwoorden');
  await writeFile(`${CACHE}/films.json`, JSON.stringify(films, null, 1));
  await writeFile(`${CACHE}/week.json`, JSON.stringify(w));
  console.log(`${films.length} films, ${w.cinemas.length} bioscopen, ${w.halls.length} zalen, ${w.shows.length} van de ${raw.times.length} voorstellingen.`);
}

/** An error text without keys in it. */
function safe(e) {
  const text = [e?.message ?? String(e), e?.cause?.code].filter(Boolean).join(' ');
  return Object.values(KEYS).filter(Boolean).reduce((t, key) => t.replaceAll(key, '***'), text).replace(/\s+/g, ' ');
}

async function main() {
  if (!KEYS.showtimes || !KEYS.tmdb) throw new Error('SHOWTIMES_TOKEN en TMDB_TOKEN moeten allebei gezet zijn');
  await mkdir(CACHE, { recursive: true });
  try {
    await collect();
  } catch (e) {
    // the last week that was complete, as long as it is not over
    const old = await json(`${CACHE}/week.json`).catch(() => null);
    if (!old || !upcoming(old)) throw e;
    console.warn(`Nieuwe gegevens ophalen lukte niet (${safe(e)}). De bewaarde week van ${old.updated} wordt gebruikt.`);
  }
  await mkdir(OUT, { recursive: true });
  for (const name of ['films.json', 'week.json']) await copyFile(`${CACHE}/${name}`, `${OUT}/${name}`);
}

main().catch((e) => {
  console.error(`Geen echte gegevens: ${safe(e)}.`);
  process.exitCode = 1;
});
