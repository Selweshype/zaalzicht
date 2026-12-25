// Film hero + showings list. Owned by the Voorstellingen builder.
import './filmPage.css';
import { REAL_FILMS, REAL_TIMES, endTime, filmById, formatLabel, getOccupied, hallById, seatsFree, timesUpdated } from '../data/demo';
import type { Cinema, Film, Hall, SeatInfo, Showing } from '../data/types';
import { bestSeat, seatVerdict, seatsOf } from '../hall/layout';
import { posterURL } from '../posters/posters';
import { filteredShowings, set, state, subscribe, type AppState, type SortKey } from '../state';
import { mountFilters } from './filters';

// --- Small helpers -----------------------------------------------------------------------------
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
const duration = (m: number) => `${Math.floor(m / 60)}u ${String(m % 60).padStart(2, '0')}m`;
const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.3-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z" fill="currentColor"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M7 3.8h10a1 1 0 0 1 1 1v15.4l-6-4.1-6 4.1V4.8a1 1 0 0 1 1-1z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  sort: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4.5v15M4 8l3.5-3.5L11 8M16.5 19.5v-15M13 16l3.5 3.5L20 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 11v5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.25" fill="currentColor"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// --- Toast (also used by the header) -------------------------------------------------------------
let toastEl: HTMLElement | null = null;
let toastTimer = 0;
export function toast(message: string) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'fp-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.innerHTML = `${ICON.info}<span>${esc(message)}</span>`;
  toastEl.classList.remove('is-on');
  void toastEl.offsetWidth; // restart the transition
  toastEl.classList.add('is-on');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl?.classList.remove('is-on'), 3200);
}

// --- Bookmarks: shared with the Alle films overlay through localStorage --------------------------
const BM_KEY = 'mt:bewaard';
let memorySaved = new Set<string>();
function loadSaved(): Set<string> {
  try {
    const raw = localStorage.getItem(BM_KEY);
    if (raw !== null) return new Set(JSON.parse(raw) as string[]);
  } catch { /* storage blocked: memory only */ }
  return memorySaved;
}
const isSaved = (id: string) => loadSaved().has(id);
function toggleSaved(id: string): boolean {
  const s = new Set(loadSaved());
  const on = !s.has(id);
  if (on) s.add(id); else s.delete(id);
  memorySaved = s;
  try { localStorage.setItem(BM_KEY, JSON.stringify([...s])); } catch { /* memory only */ }
  window.dispatchEvent(new CustomEvent('mt:bewaard', { detail: { id, on } }));
  return on;
}

// --- Per-showing facts (cached) ----------------------------------------------------------------
interface Facts { cinema: Cinema; hall: Hall; total: number; free: number; view: number; best: SeatInfo | undefined; recommend: number }
const factsCache = new Map<string, Facts>();
function facts(s: Showing): Facts {
  const hit = factsCache.get(s.id);
  if (hit) return hit;
  const { hall, cinema } = hallById(s.hallId)!;
  const total = seatsOf(hall).length;
  const free = seatsFree(s);
  const best = bestSeat(hall, getOccupied(s));
  const view = best?.score ?? 0;
  // "Aanbevolen": the best overall night out. Mostly how good the best free seat is and how much
  // room is left, then the screen experience (size + format), a sensible start time (not too early,
  // not too late) and a little bit of distance.
  const avail = clamp(free / total / 0.45);
  const t = minutesOf(s.time) / 60;
  const timeFit = t < 13 ? 1 - clamp((13 - t) / 4) : t > 21.5 ? 1 - clamp((t - 21.5) / 2.5) : 1;
  const near = 1 - clamp(cinema.distanceKm / 8);
  const FMT: Record<string, number> = { IMAX: 1, 'Dolby Atmos': 0.75, '4DX': 0.6, '3D': 0.35, '2D': 0 };
  const experience = 0.55 * clamp(hall.screen.width / 20) + 0.45 * (FMT[s.format] ?? 0);
  const recommend = REAL_TIMES ? (s.soldOut ? -1 : 0) + 0.6 * timeFit + 0.4 * near : (free === 0 ? -1 : 0) + 0.38 * (view / 100) + 0.24 * avail + 0.18 * experience + 0.12 * timeFit + 0.08 * near;
  const f = { cinema, hall, total, free, view, best, recommend };
  factsCache.set(s.id, f);
  return f;
}

const ALL_SORTS: { key: SortKey; label: string; hint: string }[] = [
  { key: 'aanbevolen', label: 'Aanbevolen', hint: REAL_TIMES ? 'Mix van tijd en afstand' : 'Mix van zicht, vrije stoelen en tijd' },
  { key: 'tijd', label: 'Tijd', hint: 'Vroegste voorstelling eerst' },
  { key: 'prijs', label: 'Prijs', hint: 'Goedkoopste eerst' },
  { key: 'afstand', label: 'Afstand', hint: 'Dichtst bij Amsterdam Centraal' },
  { key: 'zicht', label: 'Beste zicht', hint: 'Beste vrije stoel eerst' },
];
/** Prices and halls are not known with real showtimes, so those two sorts are left out. */
export const SORTS = REAL_TIMES ? ALL_SORTS.filter((s) => s.key !== 'prijs' && s.key !== 'zicht') : ALL_SORTS;

function sorted(list: Showing[], key: SortKey): Showing[] {
  const byTime = (a: Showing, b: Showing) => minutesOf(a.time) - minutesOf(b.time) || a.id.localeCompare(b.id);
  const cmp: Record<SortKey, (a: Showing, b: Showing) => number> = {
    aanbevolen: (a, b) => facts(b).recommend - facts(a).recommend || byTime(a, b),
    tijd: byTime,
    prijs: (a, b) => a.price - b.price || byTime(a, b),
    afstand: (a, b) => facts(a).cinema.distanceKm - facts(b).cinema.distanceKm || byTime(a, b),
    zicht: (a, b) => facts(b).view - facts(a).view || facts(b).free - facts(a).free || byTime(a, b),
  };
  return [...list].sort(cmp[key]);
}

/** The showings list exactly as the film page shows it (filters + current sort). The first item is
 *  the natural default selection. */
export function orderedShowings(st: AppState = state): Showing[] {
  return sorted(filteredShowings(st), st.sort);
}

// --- Hall thumbnail: a tiny perspective drawing of the hall, seen from the back ----------------
function hex(c: string): [number, number, number] {
  const v = c.replace('#', '');
  const n = parseInt(v.length === 3 ? v.split('').map((x) => x + x).join('') : v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number): string {
  const x = hex(a), y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

const thumbCache = new Map<string, string>();
export function hallThumb(hall: Hall, film: Film, format: Showing['format'] = '2D'): string {
  const key = `${hall.id}|${film.id}|${format}`;
  const hit = thumbCache.get(key);
  if (hit) return hit;
  const W = 96, H = 64;
  const nRows = hall.rows.length;
  const lastZ = hall.firstRowDistance + (nRows - 1) * hall.rowDepth;
  const lastFloor = (nRows - 1) * hall.riser;
  const scr = hall.screen;
  const camZ = lastZ + 2.4;
  const camY = lastFloor + 2.7;
  const aimY = scr.bottom + scr.height * 0.5;
  const aimZ = 0;
  const pitch = Math.atan2(camY - aimY, camZ - aimZ);
  const cs = Math.cos(pitch), sn = Math.sin(pitch);
  // Same metres-per-pixel on the screen wall for every hall: big halls show a big screen,
  // small halls a small one, so the thumbnails compare true sizes.
  const f = (76 * camZ) / 26, cx = W / 2, cy = 23;
  const P = (x: number, y: number, z: number): [number, number] => {
    const dy = y - camY, dz = z - camZ;
    const depth = -dy * sn - dz * cs;
    const up = dy * cs - dz * sn;
    return [cx + (f * x) / depth, cy - (f * up) / depth];
  };
  const pt = (p: [number, number]) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const poly = (pts: [number, number][]) => pts.map(pt).join(' ');

  const R = hall.roomWidth / 2;
  const ceil = Math.max(scr.bottom + scr.height + 1.4, lastFloor + 3.6);
  const zn = camZ - 0.7;
  const wall = mix(hall.wallColor, hall.seatColor, 0.22);
  const [, c1, c2] = film.palette;
  const glow = mix(mix(c1, c2, 0.5), '#ffffff', 0.35);

  // Screen, curved: the edges come forward by `curve` metres.
  const N = 12;
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const s = -scr.width / 2 + (scr.width * i) / N;
    const z = scr.curve * ((2 * s) / scr.width) ** 2;
    top.push(P(s, scr.bottom + scr.height, z));
    bot.push(P(s, scr.bottom, z));
  }
  const screenPath = `M${pt(top[0])} ${top.slice(1).map((p) => 'L' + pt(p)).join(' ')} ${[...bot].reverse().map((p) => 'L' + pt(p)).join(' ')}Z`;
  const sc = P(0, scr.bottom + scr.height / 2, 0);

  // Side wall light strips.
  const lights: string[] = [];
  for (let k = 0; k < 5; k++) {
    const z = 2 + ((lastZ - 2) * k) / 4;
    const y = Math.max(2.2, k * hall.riser * ((nRows - 1) / 4) + 2.2);
    for (const side of [-1, 1]) {
      const [x0, y0] = P(side * (R - 0.05), y, z);
      const [x1] = P(side * (R - 0.05), y, z + 0.6);
      const r = Math.min(0.9, Math.max(0.35, Math.abs(x1 - x0) * 0.3));
      lights.push(`<circle cx="${x0.toFixed(2)}" cy="${y0.toFixed(2)}" r="${r.toFixed(2)}" fill="#ffd9a0" opacity=".7"/>`);
    }
  }

  // Dolby Atmos: rows of speakers in the ceiling.
  const extras: string[] = [];
  if (format === 'Dolby Atmos') {
    for (let k = 0; k < 4; k++) for (const xs of [-0.55, -0.18, 0.18, 0.55]) {
      const z = 1.5 + (lastZ * 0.5 * k) / 3;
      const [x0, y0] = P(xs * R, ceil - 0.05, z);
      const [x1] = P(xs * R + 0.5, ceil - 0.05, z);
      const r = Math.min(0.95, Math.max(0.4, Math.abs(x1 - x0) * 0.45));
      extras.push(`<circle cx="${x0.toFixed(2)}" cy="${y0.toFixed(2)}" r="${r.toFixed(2)}" fill="#c9d4ff" opacity=".7"/>`);
    }
  }

  // Rows of seat backs, far to near, each as dashed strokes so every seat shows.
  const seats = seatsOf(hall);
  const rowsSvg: string[] = [];
  hall.rows.forEach((row, ri) => {
    const inRow = seats.filter((x) => x.rowIndex === ri);
    if (!inRow.length) return;
    const z = inRow[0].z + 0.35;
    const floor = inRow[0].floorY;
    const segs: typeof inRow[] = [[]];
    const gaps = new Set(row.gaps ?? []);
    for (const seat of inRow) {
      segs[segs.length - 1].push(seat);
      if (gaps.has(seat.number)) segs.push([]);
    }
    const sw = hall.seatWidth;
    const lift = row.kind === 'premium' || row.kind === 'love' ? 0.2 : 0;
    const base = mix(hall.seatColor, '#000000', 0.12 + 0.25 * (1 - ri / Math.max(1, nRows - 1)));
    const lit = format === '4DX' ? mix(hall.seatColor, '#7fe6ff', 0.75) : mix(hall.seatColor, glow, 0.45 + lift);
    for (const seg of segs) {
      if (!seg.length) continue;
      const x0 = seg[0].x - sw * 0.42, x1 = seg[seg.length - 1].x + sw * 0.42;
      const a = P(x0, floor + 0.62, z), b = P(x1, floor + 0.62, z);
      const topY = P(0, floor + 1.02, z)[1], botY = P(0, floor + 0.3, z)[1];
      const h = Math.abs(botY - topY);
      const pitchPx = Math.abs(P(sw, floor, z)[0] - P(0, floor, z)[0]);
      const dash = `${(pitchPx * 0.84).toFixed(2)} ${(pitchPx * 0.16).toFixed(2)}`;
      rowsSvg.push(`<path d="M${pt(a)}H${b[0].toFixed(2)}" stroke="${base}" stroke-width="${h.toFixed(2)}" stroke-dasharray="${dash}"/>`);
      rowsSvg.push(`<path d="M${(a[0]).toFixed(2)},${(topY + h * 0.14).toFixed(2)}H${b[0].toFixed(2)}" stroke="${lit}" stroke-width="${(h * 0.26).toFixed(2)}" stroke-dasharray="${dash}"/>`);
    }
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
<defs>
<linearGradient id="lw" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${mix(wall, glow, 0.13)}"/><stop offset=".55" stop-color="${mix(wall, glow, 0.035)}"/><stop offset="1" stop-color="${mix(wall, '#000000', 0.3)}"/></linearGradient>
<linearGradient id="rw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(wall, glow, 0.13)}"/><stop offset=".55" stop-color="${mix(wall, glow, 0.035)}"/><stop offset="1" stop-color="${mix(wall, '#000000', 0.3)}"/></linearGradient>
<linearGradient id="sc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(c1, '#ffffff', 0.45)}"/><stop offset=".55" stop-color="${mix(mix(c1, c2, 0.5), '#ffffff', 0.55)}"/><stop offset="1" stop-color="${mix(c2, '#ffffff', 0.4)}"/></linearGradient>
<radialGradient id="gl" cx="${(sc[0] / W).toFixed(3)}" cy="${(sc[1] / H).toFixed(3)}" r=".7"><stop offset="0" stop-color="${glow}" stop-opacity=".3"/><stop offset=".5" stop-color="${glow}" stop-opacity=".05"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
<filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>
<filter id="bx" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${mix(wall, '#000000', 0.45)}"/>
<polygon points="${poly([P(-R, ceil, 0), P(R, ceil, 0), P(R, ceil, zn), P(-R, ceil, zn)])}" fill="${mix(wall, '#000000', 0.55)}"/>
<polygon points="${poly([P(-R, 0, 0), P(R, 0, 0), P(R, ceil, 0), P(-R, ceil, 0)])}" fill="${mix(wall, '#000000', 0.25)}"/>
<polygon points="${poly([P(-R, 0, 0), P(-R, ceil, 0), P(-R, ceil, zn), P(-R, lastFloor, zn)])}" fill="url(#lw)"/>
<polygon points="${poly([P(R, 0, 0), P(R, ceil, 0), P(R, ceil, zn), P(R, lastFloor, zn)])}" fill="url(#rw)"/>
<polygon points="${poly([P(-R, 0, 0), P(R, 0, 0), P(R, lastFloor, zn), P(-R, lastFloor, zn)])}" fill="${mix(wall, '#000000', 0.6)}"/>
${lights.join('')}
<rect width="${W}" height="${H}" fill="url(#gl)"/>
<path d="${screenPath}" fill="${glow}" filter="url(#${format === 'IMAX' ? 'bx' : 'bl'})" opacity="${format === 'IMAX' ? 1 : 0.85}"/>
${extras.join('')}
<path d="${screenPath}" fill="url(#sc)"/>
<g fill="none">${rowsSvg.join('')}</g>
</svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  thumbCache.set(key, url);
  return url;
}

// --- Rendering ---------------------------------------------------------------------------------
function heroHTML(f: Film): string {
  const saved = isSaved(f.id);
  const age = f.rating === 'AL' ? 'AL' : f.rating;
  const ageLabel = f.rating === 'AL' ? 'Kijkwijzer: alle leeftijden' : `Kijkwijzer: ${f.rating} jaar en ouder`;
  return `
    <div class="fp-hero-bg" aria-hidden="true"><img src="${posterURL(f)}" alt=""></div>
    <div class="fp-hero-text">
      <h1 class="fp-title">${esc(f.title)}</h1>
      <p class="fp-meta">
        <span>${f.year}</span><i aria-hidden="true">·</i>
        <span>${duration(f.minutes)}</span><i aria-hidden="true">·</i>
        <span>${esc(f.genres.join(', '))}</span>
        ${age ? `<span class="fp-age" title="${ageLabel}" aria-label="${ageLabel}">${age}</span>` : ''}
      </p>
      <p class="fp-tagline">${esc(f.tagline)}</p>
      <div class="fp-actions">
        <button type="button" class="fp-btn fp-trailer">${ICON.play}<span>Bekijk trailer</span></button>
        <button type="button" class="fp-btn fp-icon fp-save" aria-pressed="${saved}" aria-label="${saved ? 'Bewaard, klik om te verwijderen' : 'Bewaar deze film'}" title="${saved ? 'Bewaard' : 'Bewaren'}">${ICON.bookmark}</button>
      </div>
    </div>
    <figure class="fp-poster">
      <img class="fp-poster-glow" src="${posterURL(f)}" alt="" aria-hidden="true">
      <img class="fp-poster-img" src="${posterURL(f)}" alt="Poster van ${esc(f.title)}" width="132" height="198">
    </figure>`;
}

function seatsLevel(fx: Facts): { cls: string; text: string } {
  if (fx.free === 0) return { cls: 'is-out', text: 'Uitverkocht' };
  const ratio = fx.free / fx.total;
  if (fx.free <= 15 || ratio < 0.1) return { cls: 'is-low', text: `Bijna vol · nog ${fx.free} ${fx.free === 1 ? 'stoel' : 'stoelen'}` };
  if (ratio < 0.3) return { cls: 'is-mid', text: `${fx.free} stoelen vrij` };
  return { cls: 'is-ok', text: `${fx.free} stoelen vrij` };
}

function cardHTML(s: Showing, film: Film, selected: boolean): string {
  const fx = facts(s);
  if (REAL_TIMES) return realCardHTML(s, film, selected, fx);
  const lvl = seatsLevel(fx);
  const badges = [s.format, s.language === 'OV' ? 'OV' : 'NL'];
  const label = `${fx.cinema.name}, ${fx.hall.name}, ${s.format}, ${s.time} tot ongeveer ${endTime(s)}, ${lvl.text}, ${euro.format(s.price)}`;
  return `
  <li>
    <button type="button" class="fp-card${selected ? ' is-sel' : ''}" data-showing="${s.id}" aria-pressed="${selected}" aria-label="${esc(label)}" ${fx.free === 0 ? 'aria-disabled="true"' : ''}>
      <img class="fp-thumb" src="${hallThumb(fx.hall, film, s.format)}" alt="" width="96" height="64" decoding="async">
      <span class="fp-info">
        <span class="fp-cinema"><b>${esc(fx.cinema.name)}</b><span class="fp-travel" title="${esc(fx.cinema.address)}, ${esc(fx.cinema.area)}">${fx.cinema.name.includes(fx.cinema.area) ? '' : `${esc(fx.cinema.area)} · `}${esc(fx.cinema.travel)}</span></span>
        <span class="fp-hall">${esc(fx.hall.name)}${badges.map((b) => `<span class="fp-badge${b === s.format && b !== '2D' ? ' is-fmt' : ''}">${b}</span>`).join('')}</span>
        <span class="fp-seats ${lvl.cls}"><i class="fp-dot" aria-hidden="true"></i>${lvl.text}${fx.free && fx.best ? `<span class="fp-view${fx.view >= 88 ? ' is-top' : ''}" title="Beste vrije stoel: rij ${fx.best.row}, stoel ${fx.best.number} · kijkscore ${fx.view} van 100">${ICON.eye}${seatVerdict(fx.best)}</span>` : ''}</span>
      </span>
      <span class="fp-when">
        <span class="fp-time">${s.time}</span>
        <span class="fp-end">tot ± ${endTime(s)}</span>
        <span class="fp-price">${euro.format(s.price)}</span>
      </span>
    </button>
  </li>`;
}

/** A real showing: no price, free seats or view score, because we do not know them. */
function realCardHTML(s: Showing, film: Film, selected: boolean, fx: Facts): string {
  const tag = formatLabel(s);
  const label = `${fx.cinema.name}, ${fx.hall.name}, ${s.time} tot ongeveer ${endTime(s)}, ${s.spoken}${s.soldOut ? ', uitverkocht' : ''}`;
  return `
  <li>
    <button type="button" class="fp-card${selected ? ' is-sel' : ''}" data-showing="${s.id}" aria-pressed="${selected}" aria-label="${esc(label)}">
      <img class="fp-thumb" src="${hallThumb(fx.hall, film, s.format)}" alt="" width="96" height="64" decoding="async">
      <span class="fp-info">
        <span class="fp-cinema"><b>${esc(fx.cinema.name)}</b><span class="fp-travel" title="${esc(fx.cinema.address)}">${esc(fx.cinema.travel)}</span></span>
        <span class="fp-hall">${esc(fx.hall.name)}${tag && !fx.hall.name.toUpperCase().includes(tag.toUpperCase()) ? `<span class="fp-badge is-fmt">${tag}</span>` : ''}<span class="fp-badge">${s.language}</span></span>
        <span class="fp-seats${s.soldOut ? ' is-out' : ''}">${s.soldOut ? '<i class="fp-dot" aria-hidden="true"></i>Uitverkocht' : esc(s.spoken ?? '')}</span>
      </span>
      <span class="fp-when">
        <span class="fp-time">${s.time}</span>
        <span class="fp-end">tot ± ${endTime(s)}</span>
      </span>
    </button>
  </li>`;
}

function sortMenuHTML(): string {
  const cur = SORTS.find((x) => x.key === state.sort) ?? SORTS[0];
  const open = state.openMenu === 'sort';
  return `
    <button type="button" class="fp-sort-btn" aria-haspopup="menu" aria-expanded="${open}" aria-controls="fp-sort-menu">
      ${ICON.sort}<span class="fp-sr">Sorteer op </span><span>${cur.label}</span>${ICON.chev}
    </button>
    <div class="fp-sort-menu" id="fp-sort-menu" role="menu" aria-label="Sorteer voorstellingen" ${open ? '' : 'hidden'}>
      <p class="fp-sort-head" aria-hidden="true">Sorteer op</p>
      ${SORTS.map((o) => `<button type="button" role="menuitemradio" aria-checked="${o.key === cur.key}" data-sort="${o.key}" tabindex="-1">
        <span class="fp-sort-txt"><b>${o.label}</b><small>${o.hint}</small></span>${o.key === cur.key ? ICON.check : ''}</button>`).join('')}
    </div>`;
}

// --- Mount ---------------------------------------------------------------------------------------
export function mountFilmPage(el: HTMLElement) {
  el.dataset.piece = 'voorstellingen';
  el.classList.add('fp');
  el.innerHTML = `
    <section class="fp-hero" aria-label="Film"></section>
    <div id="filters"></div>
    <section class="fp-shows" aria-labelledby="fp-shows-h">
      <div class="fp-listhead">
        <h2 id="fp-shows-h">Voorstellingen <span class="fp-count"></span></h2>
        <div class="fp-sort"></div>
      </div>
      <ul class="fp-list" role="list"></ul>
      <p class="fp-note">${ICON.info}<span>${REAL_TIMES ? `Test: film, bioscoop en tijd zijn echt (bijgewerkt ${timesUpdated()}). Hoe de zaal eruitziet is een voorbeeld.` : REAL_FILMS ? 'Test: de film is echt. Bioscopen, tijden, prijzen en vrije stoelen zijn voorbeelden.' : 'Demo: films, tijden, prijzen en vrije stoelen zijn verzonnen.'}</span></p>
    </section>`;
  mountFilters(el.querySelector<HTMLElement>('#filters')!);

  const hero = el.querySelector<HTMLElement>('.fp-hero')!;
  const list = el.querySelector<HTMLElement>('.fp-list')!;
  const count = el.querySelector<HTMLElement>('.fp-count')!;
  const sortBox = el.querySelector<HTMLElement>('.fp-sort')!;

  // Hero ------------------------------------------------------------------------------------------
  const fitTitle = () => {
    const h1 = hero.querySelector<HTMLElement>('.fp-title');
    if (!h1 || !h1.clientWidth) return;
    let size = 92;
    h1.style.fontSize = `${size}px`;
    const lines = () => Math.round(h1.offsetHeight / (size * 0.94));
    while (size > 40 && (h1.scrollWidth > h1.clientWidth + 1 || lines() > 2)) {
      size -= 2;
      h1.style.fontSize = `${size}px`;
    }
  };
  const renderHero = () => {
    const f = filmById(state.filmId)!;
    hero.innerHTML = heroHTML(f);
    hero.style.setProperty('--film-a', f.palette[1]);
    hero.style.setProperty('--film-b', f.palette[2]);
    fitTitle();
  };
  hero.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('.fp-trailer')) toast(REAL_FILMS ? 'De trailer is niet beschikbaar in deze testversie.' : 'De trailer is niet beschikbaar in deze demo.');
    const save = t.closest<HTMLButtonElement>('.fp-save');
    if (save) {
      const f = filmById(state.filmId)!;
      const on = toggleSaved(f.id);
      save.setAttribute('aria-pressed', String(on));
      save.setAttribute('aria-label', on ? 'Bewaard, klik om te verwijderen' : 'Bewaar deze film');
      save.title = on ? 'Bewaard' : 'Bewaren';
      toast(on ? `${f.title} is bewaard.` : `${f.title} staat niet meer bij je bewaarde films.`);
    }
  });
  new ResizeObserver(() => fitTitle()).observe(hero);
  document.fonts?.ready.then(fitTitle);

  // List --------------------------------------------------------------------------------------------
  let order: Showing[] = [];
  const renderList = () => {
    const film = filmById(state.filmId)!;
    const focusedId = (document.activeElement as HTMLElement | null)?.dataset?.showing;
    order = orderedShowings();
    count.textContent = String(order.length);
    if (!order.length) {
      list.innerHTML = `<li class="fp-empty"><b>Geen voorstellingen met deze filters</b><span>Probeer een andere dag of wis de filters.</span>
        <button type="button" class="fp-btn" data-reset>Wis filters</button></li>`;
      return;
    }
    list.innerHTML = order.map((s) => cardHTML(s, film, s.id === state.showingId)).join('');
    if (focusedId) list.querySelector<HTMLElement>(`[data-showing="${CSS.escape(focusedId)}"]`)?.focus();
  };
  const renderSelection = () => {
    list.querySelectorAll<HTMLElement>('[data-showing]').forEach((b) => {
      const on = b.dataset.showing === state.showingId;
      b.classList.toggle('is-sel', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  list.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-reset]')) { set({ experiences: [], cinemaIds: [], timeOfDay: 'alle' }); return; }
    const card = t.closest<HTMLElement>('[data-showing]');
    if (!card) return;
    if (card.dataset.showing !== state.showingId) set({ showingId: card.dataset.showing! });
    if (window.matchMedia('(max-width: 1000px)').matches) document.getElementById('right')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  list.addEventListener('keydown', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-showing]');
    if (!card) return;
    const cards = [...list.querySelectorAll<HTMLElement>('[data-showing]')];
    const i = cards.indexOf(card);
    let next = -1;
    if (e.key === 'ArrowDown') next = Math.min(cards.length - 1, i + 1);
    else if (e.key === 'ArrowUp') next = Math.max(0, i - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = cards.length - 1;
    if (next >= 0) { e.preventDefault(); cards[next].focus(); }
  });

  // Sort menu -------------------------------------------------------------------------------------
  const renderSort = (focusMenu = false) => {
    sortBox.innerHTML = sortMenuHTML();
    if (focusMenu && state.openMenu === 'sort') sortBox.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  };
  sortBox.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('.fp-sort-btn')) { set({ openMenu: state.openMenu === 'sort' ? null : 'sort' }); return; }
    const opt = t.closest<HTMLElement>('[data-sort]');
    if (opt) {
      set({ sort: opt.dataset.sort as SortKey, openMenu: null });
      sortBox.querySelector<HTMLElement>('.fp-sort-btn')?.focus();
    }
  });
  sortBox.addEventListener('keydown', (e) => {
    const opts = [...sortBox.querySelectorAll<HTMLElement>('[data-sort]')];
    const i = opts.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape' && state.openMenu === 'sort') {
      e.preventDefault();
      set({ openMenu: null });
      sortBox.querySelector<HTMLElement>('.fp-sort-btn')?.focus();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && state.openMenu !== 'sort') {
      e.preventDefault();
      set({ openMenu: 'sort' });
    } else if (e.key === 'ArrowDown' && opts.length) { e.preventDefault(); opts[(i + 1) % opts.length].focus(); }
    else if (e.key === 'ArrowUp' && opts.length) { e.preventDefault(); opts[(i - 1 + opts.length) % opts.length].focus(); }
    else if (e.key === 'Tab' && state.openMenu === 'sort') set({ openMenu: null });
  });
  document.addEventListener('pointerdown', (e) => {
    if (state.openMenu === 'sort' && !sortBox.contains(e.target as Node)) set({ openMenu: null });
  });

  // Wiring ------------------------------------------------------------------------------------------
  const listKeys: (keyof AppState)[] = ['filmId', 'date', 'timeOfDay', 'experiences', 'cinemaIds', 'sort'];
  subscribe((s, p) => {
    if (s.filmId !== p.filmId || (p.overlay === 'films' && s.overlay === null)) renderHero();
    if (listKeys.some((k) => s[k] !== p[k])) renderList();
    else if (s.showingId !== p.showingId) renderSelection();
    if (s.openMenu !== p.openMenu || s.sort !== p.sort) renderSort(s.openMenu === 'sort' && p.openMenu !== 'sort');
  });
  window.addEventListener('mt:bewaard', () => {
    const btn = hero.querySelector<HTMLElement>('.fp-save');
    const on = isSaved(state.filmId);
    btn?.setAttribute('aria-pressed', String(on));
  });
  renderHero();
  renderList();
  renderSort();
}
