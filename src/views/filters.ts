// Filter bar: Datum, Tijdstip, Zaalbeleving, Bioscopen. Owned by the filter builder.
//
// Behaviour
//  - Each chip opens one dropdown (state.openMenu). Only one is open at a time.
//  - Single choice menus (Datum, Tijdstip) apply on click and close.
//  - Multiple choice menus (Zaalbeleving, Bioscopen) keep a draft while open. Ticking only changes
//    the draft; the big button "Toon N voorstellingen" applies it. Esc, outside click or the
//    backdrop close the menu and drop the draft. The footer says so in words.
//  - The open menu is rendered in <body> (absolute, anchored under its chip) so no column overflow
//    or stacking context can clip it; a dim backdrop sits between the page and the menu.
//  - Keyboard: Tab / Shift+Tab stay inside the open menu, arrows move between rows, Space / Enter
//    pick, Esc closes and returns focus to the chip. ArrowDown on a chip opens its menu.
import './filters.css';
import { EXPERIENCES, cinemas, dateLabel, monthShort, showings } from '../data/demo';
import type { Showing } from '../data/types';
import { allDates, filteredShowings, set, state, subscribe, type AppState, type TimeOfDay } from '../state';

type MenuKey = 'date' | 'time' | 'exp' | 'cinema';
const MENUS: MenuKey[] = ['date', 'time', 'exp', 'cinema'];

/* ---------- icons (24 px grid, stroked) ---------- */
const ICONS: Record<string, string> = {
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  zaal: '<path d="M10 3.5l1.6 4.4 4.4 1.6-4.4 1.6L10 15.5l-1.6-4.4L4 9.5l4.4-1.6z"/><path d="M17.5 13.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  chev: '<path d="M7 10l5 5 5-5"/>',
  x: '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/>',
  check: '<path d="M5.5 12.5l4 4 9-9.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.6v.4"/>',
  // Tijdstip
  day: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  sunset: '<path d="M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0M12 4.5v3M4.6 9.6 6 11M19.4 9.6 18 11M8 20.5h8"/>',
  moon: '<path d="M19.5 14.2A7.8 7.8 0 1 1 9.8 4.5a6.2 6.2 0 0 0 9.7 9.7z"/>',
  // Zaalbeleving
  knus: '<path d="M6 11V8.5A2.5 2.5 0 0 1 8.5 6h7A2.5 2.5 0 0 1 18 8.5V11"/><path d="M3.5 12.6a1.8 1.8 0 0 1 3.6 0V14h9.8v-1.4a1.8 1.8 0 0 1 3.6 0V18H3.5z"/><path d="M5.5 18v2M18.5 18v2"/>',
  groot: '<path d="M2.5 6.2c6.3-1.8 12.7-1.8 19 0v8.6c-6.3-1.8-12.7-1.8-19 0z"/><circle cx="7.5" cy="19.6" r="1.15"/><circle cx="12" cy="19.6" r="1.15"/><circle cx="16.5" cy="19.6" r="1.15"/>',
  atmos: '<path d="M4 18.5a8 8 0 0 1 16 0"/><circle cx="12" cy="17.6" r="1.9"/><g fill="currentColor" stroke="none"><circle cx="4" cy="18.5" r="1.45"/><circle cx="6.35" cy="12.85" r="1.45"/><circle cx="12" cy="10.5" r="1.45"/><circle cx="17.65" cy="12.85" r="1.45"/><circle cx="20" cy="18.5" r="1.45"/></g>',
  '4dx': '<path d="M3 8.5h10.5A2.5 2.5 0 1 0 11 6"/><path d="M3 12.5h14.5A2.5 2.5 0 1 1 15 15"/><path d="M3 16.5h6.5"/>',
  '3d': '<path d="M2.5 9.5h19M2.5 9.5 4.6 6M21.5 9.5 19.4 6"/><rect x="3.5" y="9.5" width="7" height="6.2" rx="1.9"/><rect x="13.5" y="9.5" width="7" height="6.2" rx="1.9"/><path d="M10.5 12h3"/>',
  luxe: '<path d="M5.5 6.6a1.6 1.6 0 0 1 3.2 0V13h7.6a2.6 2.6 0 0 1 2.6 2.6V17H7.1a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M8 17v3M17 17v3M17.6 3.2v4M15.6 5.2h4"/>',
};
const ic = (name: string, cls = '') =>
  `<svg class="mtf-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] ?? ''}</svg>`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const plural = (n: number) => (n === 1 ? 'voorstelling' : 'voorstellingen');

/* ---------- time of day ---------- */
const TIMES: { id: TimeOfDay; label: string; sub: string; icon: string }[] = [
  { id: 'alle', label: 'Alle tijden', sub: 'De hele dag', icon: 'day' },
  { id: 'middag', label: 'Middag', sub: 'Tot 17:00', icon: 'sun' },
  { id: 'avond', label: 'Avond', sub: '17:00 – 21:00', icon: 'sunset' },
  { id: 'laat', label: 'Laat', sub: 'Vanaf 21:00', icon: 'moon' },
];
function bucket(s: Showing): TimeOfDay {
  const h = Number(s.time.slice(0, 2));
  return h < 17 ? 'middag' : h < 21 ? 'avond' : 'laat';
}

/* ---------- dates ---------- */
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
function dparts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const long = dt.toLocaleDateString('nl-NL', { weekday: 'long' });
  const short = dt.toLocaleDateString('nl-NL', { weekday: 'short' }).replace('.', '');
  return { d, month: MONTHS[m - 1], long, short };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Chip text, kept short so the row stays on one line: "Vandaag", "Morgen", "Za 19 dec". */
const dateChip = (iso: string) => dateLabel(iso, 'short');
/** Inline, mid-sentence: "vandaag", "morgen", "za 19 dec". */
function dateInline(iso: string) {
  if (iso === allDates[0]) return 'vandaag';
  if (iso === allDates[1]) return 'morgen';
  const p = dparts(iso);
  return `${p.short} ${p.d} ${monthShort(iso)}`;
}
const onDate = (iso: string) => (iso === allDates[0] || iso === allDates[1] ? dateInline(iso) : `op ${dateInline(iso)}`);

/* ---------- counts ---------- */
const expMatch = (id: string) => EXPERIENCES.find((e) => e.id === id)!.match as (s: Showing) => boolean;
/** Where the counts in a menu apply: "op za 19 dec, avond, 2 bioscopen". */
function scopeText(skip: MenuKey) {
  const bits = [onDate(state.date)];
  if (skip !== 'time' && state.timeOfDay !== 'alle') bits.push(TIMES.find((t) => t.id === state.timeOfDay)!.label.toLowerCase());
  if (skip !== 'exp' && state.experiences.length) bits.push(state.experiences.length === 1 ? EXPERIENCES.find((e) => e.id === state.experiences[0])!.label : `${state.experiences.length} zaalbelevingen`);
  if (skip !== 'cinema' && state.cinemaIds.length) bits.push(state.cinemaIds.length === 1 ? cinemas.find((c) => c.id === state.cinemaIds[0])!.name : `${state.cinemaIds.length} bioscopen`);
  return bits.join(', ');
}
/** Why an option gives 0 showings, in one short line. */
function zeroReason(match: (s: Showing) => boolean, own: 'exp' | 'cinema', what: string) {
  const film = showings.filter((s) => s.filmId === state.filmId && match(s));
  if (!film.length) return `Deze film draait niet ${what}`;
  const free: AppState = { ...state, [own === 'exp' ? 'experiences' : 'cinemaIds']: [] };
  const days = [...new Set(filteredShowings(free, 'date').filter(match).map((s) => s.date))].sort();
  if (days.length) {
    const next = days.find((d) => d > state.date) ?? days[days.length - 1];
    return `Niet ${onDate(state.date)} · wel ${onDate(next)}`;
  }
  return 'Niet met je andere filters';
}

/* ---------- module state ---------- */
let host: HTMLElement;
let root: HTMLElement;
let menuEl: HTMLElement | null = null;
let scrimEl: HTMLElement | null = null;
let menuKey: MenuKey | null = null;
let draft: string[] = [];
let raf = 0;
let focusOnOpen = false;
let revealKey: MenuKey | null = null;
const mobile = window.matchMedia('(max-width: 640px)');

const openKey = (): MenuKey | null =>
  state.openMenu && (MENUS as string[]).includes(state.openMenu) && state.overlay === null && state.view === 'page' ? (state.openMenu as MenuKey) : null;
const applied = (k: 'exp' | 'cinema') => (k === 'exp' ? state.experiences : state.cinemaIds);
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
const draftCount = (k: 'exp' | 'cinema') =>
  filteredShowings(k === 'exp' ? { ...state, experiences: draft } : { ...state, cinemaIds: draft }).length;

/* ---------- chips ---------- */
function chipsHTML() {
  const open = openKey();
  const ex = state.experiences;
  const ci = state.cinemaIds;
  const names = (ids: string[], all: readonly { id: string; label?: string; name?: string }[]) =>
    ids.map((id) => { const x = all.find((y) => y.id === id); return x?.label ?? x?.name ?? id; }).join(', ');
  const chips: { key: MenuKey; icon: string; name: string; label: string; badge?: number; active: boolean; tip?: string }[] = [
    { key: 'date', icon: 'calendar', name: 'Datum', label: dateChip(state.date), active: false },
    { key: 'time', icon: 'clock', name: 'Tijdstip', label: state.timeOfDay === 'alle' ? 'Tijdstip' : TIMES.find((t) => t.id === state.timeOfDay)!.label, active: state.timeOfDay !== 'alle' },
    { key: 'exp', icon: 'zaal', name: 'Zaalbeleving', label: ex.length === 1 ? EXPERIENCES.find((e) => e.id === ex[0])!.label : 'Zaalbeleving', badge: ex.length > 1 ? ex.length : undefined, active: ex.length > 0, tip: ex.length ? names(ex, EXPERIENCES) : undefined },
    { key: 'cinema', icon: 'pin', name: 'Bioscopen', label: ci.length === 1 ? cinemas.find((c) => c.id === ci[0])!.name : 'Bioscopen', badge: ci.length > 1 ? ci.length : undefined, active: ci.length > 0, tip: ci.length ? names(ci, cinemas) : undefined },
  ];
  const nActive = chips.filter((c) => c.active).length;
  return `<div class="mtf-row" role="group" aria-label="Filters">${chips.map((c) => `
    <div class="mtf-chip${c.active ? ' is-active' : ''}${open === c.key ? ' is-open' : ''}" data-chip="${c.key}">
      <button type="button" class="mtf-chip-btn" data-open="${c.key}" data-fk="chip-${c.key}" aria-haspopup="dialog" aria-expanded="${open === c.key}"
        aria-label="${c.active || c.label !== c.name ? `${c.name}: ${esc(c.tip ?? c.label)}` : c.name}"${c.tip ? ` title="${c.name}: ${esc(c.tip)}"` : ''}>
        ${ic(c.icon, 'mtf-chip-ic')}<span class="mtf-chip-label">${esc(c.label)}</span>${c.badge ? `<span class="mtf-badge">${c.badge}</span>` : ''}${c.active ? '' : ic('chev', 'mtf-chev')}
      </button>${c.active ? `<button type="button" class="mtf-chip-x" data-reset="${c.key}" data-fk="reset-${c.key}" aria-label="Wis ${c.name.toLowerCase()}" title="Wis ${c.name.toLowerCase()}">${ic('x')}</button>` : ''}
    </div>`).join('')}${nActive > 1 ? `<button type="button" class="mtf-clear-all" data-reset="all" data-fk="reset-all">Wis filters</button>` : ''}
  </div>`;
}

/* ---------- menus ---------- */
function headHTML(key: MenuKey, title: string, sub: string, clear: boolean) {
  return `<span class="mtf-caret" aria-hidden="true"></span><span class="mtf-grab" aria-hidden="true"></span>
    <header class="mtf-head">
      <div class="mtf-head-txt"><h3 class="mtf-title" id="mtf-title-${key}">${title}</h3><p class="mtf-sub">${sub}</p></div>
      ${clear ? `<button type="button" class="mtf-link" data-act="clear" data-fk="clear">Wis keuze</button>` : ''}
    </header>`;
}

const FOOT = `<footer class="mtf-foot">
      <div class="mtf-status" aria-live="polite"></div>
      <button type="button" class="mtf-cta" data-act="apply" data-fk="apply"></button>
    </footer>`;

function expMenuHTML() {
  const base = filteredShowings(state, 'exp');
  const rows = EXPERIENCES.map((e) => {
    const n = base.filter(e.match as (s: Showing) => boolean).length;
    const on = draft.includes(e.id);
    const off = n === 0 && !on;
    const hint = off ? zeroReason(e.match as (s: Showing) => boolean, 'exp', e.where ? e.where : e.id === 'knus' ? 'in een knusse zaal' : e.id === 'groot' ? 'op een groot doek' : e.id === 'luxe' ? 'in een zaal met luxe stoelen' : `in ${e.label}`) : e.hint;
    return `<button type="button" class="mtf-opt${on ? ' is-on' : ''}${off ? ' is-off' : ''}" role="checkbox" aria-checked="${on}" data-opt="${e.id}" data-fk="opt-${e.id}"${off ? ' disabled' : ''}
        aria-label="${esc(e.label)}, ${n} ${plural(n)}${off ? `. ${esc(hint)}` : ''}">
      <span class="mtf-box">${ic('check')}</span>
      <span class="mtf-tile">${ic(e.id)}</span>
      <span class="mtf-txt"><span class="mtf-name">${esc(e.label)}</span><span class="mtf-hint">${esc(hint)}</span></span>
      <span class="mtf-count">${n}</span>
    </button>`;
  }).join('');
  return headHTML('exp', 'Zaalbeleving', `Kies één of meer · aantallen ${esc(scopeText('exp'))}`, true) +
    `<div class="mtf-list" role="group" aria-labelledby="mtf-title-exp">${rows}</div>` + FOOT;
}

function cinemaMenuHTML() {
  const base = filteredShowings(state, 'cinema');
  const rows = cinemas.map((c) => {
    const n = base.filter((s) => s.cinemaId === c.id).length;
    const on = draft.includes(c.id);
    const off = n === 0 && !on;
    const initials = c.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
    const hint = off ? zeroReason((s) => s.cinemaId === c.id, 'cinema', 'hier') : `${c.area} · ${c.travel}`;
    return `<button type="button" class="mtf-opt${on ? ' is-on' : ''}${off ? ' is-off' : ''}" role="checkbox" aria-checked="${on}" data-opt="${c.id}" data-fk="opt-${c.id}"${off ? ' disabled' : ''}
        aria-label="${esc(c.name)}, ${esc(c.area)}, ${n} ${plural(n)}${off ? `. ${esc(hint)}` : ''}">
      <span class="mtf-box">${ic('check')}</span>
      <span class="mtf-tile mtf-tile--txt">${esc(initials)}</span>
      <span class="mtf-txt"><span class="mtf-name">${esc(c.name)}</span><span class="mtf-hint">${esc(hint)}</span></span>
      <span class="mtf-count">${n}</span>
    </button>`;
  }).join('');
  return headHTML('cinema', 'Bioscopen', `Kies één of meer · aantallen ${esc(scopeText('cinema'))}`, true) +
    `<div class="mtf-list" role="group" aria-labelledby="mtf-title-cinema">${rows}</div>` + FOOT;
}

function dateMenuHTML() {
  const base = filteredShowings(state, 'date');
  const rows = allDates.map((iso) => {
    const n = base.filter((s) => s.date === iso).length;
    const on = iso === state.date;
    const off = n === 0 && !on;
    const p = dparts(iso);
    const name = iso === allDates[0] ? 'Vandaag' : iso === allDates[1] ? 'Morgen' : cap(p.long);
    const hint = iso === allDates[0] || iso === allDates[1] ? `${cap(p.long)} ${p.d} ${p.month}` : `${p.d} ${p.month}`;
    return `<button type="button" class="mtf-opt mtf-opt--radio${on ? ' is-on' : ''}${off ? ' is-off' : ''}" role="radio" aria-checked="${on}" data-date="${iso}" data-fk="date-${iso}"${off ? ' disabled' : ''}
        aria-label="${name}, ${hint}, ${n} ${plural(n)}">
      <span class="mtf-cal"><small>${p.short}</small><b>${p.d}</b></span>
      <span class="mtf-txt"><span class="mtf-name">${name}</span><span class="mtf-hint">${off ? 'Geen voorstellingen' : hint}</span></span>
      <span class="mtf-count">${n}</span>
      <span class="mtf-tick">${ic('check')}</span>
    </button>`;
  }).join('');
  const sub = scopeText('date').replace(/^(op |vandaag|morgen)[^,]*,? ?/, '');
  return headHTML('date', 'Datum', `Voorstellingen per dag${sub ? ` · ${esc(sub)}` : ''}`, false) +
    `<div class="mtf-list" role="radiogroup" aria-labelledby="mtf-title-date">${rows}</div>`;
}

function timeMenuHTML() {
  const base = filteredShowings(state, 'time');
  const rows = TIMES.map((t) => {
    const n = t.id === 'alle' ? base.length : base.filter((s) => bucket(s) === t.id).length;
    const on = t.id === state.timeOfDay;
    const off = n === 0 && !on;
    return `<button type="button" class="mtf-opt mtf-opt--radio${on ? ' is-on' : ''}${off ? ' is-off' : ''}" role="radio" aria-checked="${on}" data-time="${t.id}" data-fk="time-${t.id}"${off ? ' disabled' : ''}
        aria-label="${t.label}, ${t.sub}, ${n} ${plural(n)}">
      <span class="mtf-tile">${ic(t.icon)}</span>
      <span class="mtf-txt"><span class="mtf-name">${t.label}</span><span class="mtf-hint">${off ? `Geen voorstellingen · ${t.sub.toLowerCase()}` : t.sub}</span></span>
      <span class="mtf-count">${n}</span>
      <span class="mtf-tick">${ic('check')}</span>
    </button>`;
  }).join('');
  return headHTML('time', 'Tijdstip', `Aantallen ${esc(scopeText('time'))}`, false) +
    `<div class="mtf-list" role="radiogroup" aria-labelledby="mtf-title-time">${rows}</div>`;
}

const MENU_HTML: Record<MenuKey, () => string> = { date: dateMenuHTML, time: timeMenuHTML, exp: expMenuHTML, cinema: cinemaMenuHTML };

/** Parts of a multi-select menu that follow the draft: ticks, "Wis keuze", status line, CTA. */
function refreshDraft() {
  if (!menuEl || (menuKey !== 'exp' && menuKey !== 'cinema')) return;
  const k = menuKey;
  menuEl.querySelectorAll<HTMLButtonElement>('[data-opt]').forEach((b) => {
    const on = draft.includes(b.dataset.opt!);
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', String(on));
  });
  const clear = menuEl.querySelector<HTMLButtonElement>('[data-act="clear"]')!;
  clear.disabled = draft.length === 0;
  const n = draftCount(k);
  const now = filteredShowings().length;
  const dirty = !sameSet(draft, applied(k));
  const picked = draft.length === 0 ? 'Niets gekozen' : `${draft.length} gekozen`;
  const status = menuEl.querySelector<HTMLElement>('.mtf-status')!;
  status.classList.toggle('is-dirty', dirty);
  status.innerHTML = dirty
    ? `<span class="mtf-dot"></span><span>${picked} · <b>nog niet toegepast</b></span>${now !== n ? `<span class="mtf-delta"><s>${now}</s> → <b>${n}</b></span>` : ''}`
    : `${ic('info')}<span>${draft.length ? `${picked} · toegepast. Wijzig en klik op de knop` : 'Wordt pas toegepast als je op de knop klikt'}</span>`;
  const cta = menuEl.querySelector<HTMLButtonElement>('.mtf-cta')!;
  cta.disabled = n === 0;
  cta.innerHTML = n === 0 ? 'Geen voorstellingen' : draft.length === 0 ? `Toon alle <b>${n}</b> ${plural(n)}` : `Toon <b>${n}</b> ${plural(n)}`;
}

/* ---------- open / close / place ---------- */
function chipBtn(k: MenuKey) {
  return root.querySelector<HTMLButtonElement>(`[data-open="${k}"]`);
}
function close(returnFocus: boolean) {
  const k = menuKey;
  set({ openMenu: null });
  if (returnFocus && k) chipBtn(k)?.focus();
}
function focusables(): HTMLElement[] {
  return menuEl ? [...menuEl.querySelectorAll<HTMLElement>('button:not([disabled])')] : [];
}
function options(): HTMLElement[] {
  return menuEl ? [...menuEl.querySelectorAll<HTMLElement>('.mtf-opt:not([disabled])')] : [];
}

function place() {
  if (!menuEl || !menuKey) return;
  const sheet = mobile.matches;
  menuEl.classList.toggle('is-sheet', sheet);
  scrimEl?.classList.toggle('is-sheet', sheet);
  if (sheet) { menuEl.style.left = ''; menuEl.style.top = ''; return; }
  const chip = root.querySelector<HTMLElement>(`[data-chip="${menuKey}"]`);
  if (!chip) return;
  const r = chip.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const w = menuEl.offsetWidth;
  const left = Math.max(12, Math.min(r.left, vw - w - 12));
  const caret = Math.max(22, Math.min(w - 22, r.left + Math.min(r.width / 2, 34) - left));
  const L = `${Math.round(left + window.scrollX)}px`, T = `${Math.round(r.bottom + 10 + window.scrollY)}px`;
  if (menuEl.style.left !== L) menuEl.style.left = L;
  if (menuEl.style.top !== T) menuEl.style.top = T;
  menuEl.style.setProperty('--caret-x', `${Math.round(caret)}px`);
}
/** The backdrop dims the page but leaves a window over the chip row, whatever stacking the page uses. */
let lastClip = '';
function cutScrim() {
  if (!scrimEl) return;
  let clip = '';
  const chips = [...root.querySelectorAll<HTMLElement>('.mtf-row > *')].map((c) => c.getBoundingClientRect());
  if (!mobile.matches && chips.length) {
    const p = 6, vw = window.innerWidth, vh = window.innerHeight;
    const rr = root.querySelector<HTMLElement>('.mtf-row')!.getBoundingClientRect();
    const x0 = Math.max(rr.left, Math.min(...chips.map((r) => r.left))) - p, x1 = Math.min(rr.right, Math.max(...chips.map((r) => r.right))) + p;
    const y0 = Math.min(...chips.map((r) => r.top)) - p, y1 = Math.max(...chips.map((r) => r.bottom)) + p;
    const f = (n: number) => Math.round(n);
    clip = `path(evenodd, "M0 0H${vw}V${vh}H0Z M${f(x0)} ${f(y0)}H${f(x1)}V${f(y1)}H${f(x0)}Z")`;
  }
  if (clip !== lastClip) { scrimEl.style.clipPath = clip; lastClip = clip; }
}
/** Cap the panel at the room left below its chip. When it opens and does not fit, first scroll the page
 *  up (as far as the sticky header allows) so the whole decision, CTA included, is on screen. */
function fit(scroll: boolean) {
  if (!menuEl || !menuKey) return;
  if (mobile.matches) { menuEl.style.maxHeight = ''; return; }
  const chip = root.querySelector<HTMLElement>(`[data-chip="${menuKey}"]`);
  if (!chip) return;
  const r = chip.getBoundingClientRect();
  menuEl.style.maxHeight = '';
  const need = menuEl.offsetHeight;
  let avail = window.innerHeight - (r.bottom + 10) - 16;
  if (scroll && need > avail) {
    const headerBottom = document.querySelector('#top')?.getBoundingClientRect().bottom ?? 0;
    const dy = Math.max(0, Math.min(need - avail, r.top - headerBottom - 12));
    if (dy > 0) { window.scrollBy({ top: dy, behavior: 'smooth' }); avail += dy; }
  }
  menuEl.style.maxHeight = `${Math.max(240, Math.floor(avail))}px`;
}
function loop() {
  cutScrim();
  place();
  raf = menuEl ? requestAnimationFrame(loop) : 0;
}

function syncMenu() {
  const k = openKey();
  if (k !== menuKey) {
    menuEl?.remove(); scrimEl?.remove();
    menuEl = scrimEl = null;
    cancelAnimationFrame(raf);
    menuKey = k;
    root.classList.toggle('is-menu-open', !!k);
    if (!k) { const row = root.querySelector<HTMLElement>('.mtf-row'); if (row) row.scrollLeft = 0; return; }
    draft = k === 'exp' ? [...state.experiences] : k === 'cinema' ? [...state.cinemaIds] : [];
    // A chip half hidden in the sideways-scrolling row slides fully into view first.
    const row = root.querySelector<HTMLElement>('.mtf-row'), chip = root.querySelector<HTMLElement>(`[data-chip="${k}"]`);
    if (row && chip && !mobile.matches) {
      const cr = chip.getBoundingClientRect(), rr = row.getBoundingClientRect();
      if (cr.left < rr.left) row.scrollLeft -= rr.left - cr.left + 8;
      else if (cr.right > rr.right) row.scrollLeft += cr.right - rr.right + 36;
    }
    scrimEl = document.createElement('div');
    scrimEl.className = 'mtf-scrim';
    lastClip = '';
    scrimEl.addEventListener('click', () => close(false));
    menuEl = document.createElement('div');
    menuEl.className = `mtf-menu mtf-menu--${k}`;
    menuEl.id = `mtf-menu-${k}`;
    menuEl.setAttribute('role', 'dialog');
    menuEl.setAttribute('aria-labelledby', `mtf-title-${k}`);
    if (k === 'exp') menuEl.dataset.piece = 'filter-menu';
    menuEl.addEventListener('click', onMenuClick);
    menuEl.addEventListener('keydown', onMenuKey);
    menuEl.innerHTML = MENU_HTML[k]();
    refreshDraft();
    document.body.append(scrimEl, menuEl);
    place();
    cutScrim();
    raf = requestAnimationFrame(loop);
    fit(true);
    if (focusOnOpen) (menuEl.querySelector<HTMLElement>('.mtf-opt.is-on:not([disabled])') ?? options()[0])?.focus({ preventScroll: true });
    focusOnOpen = false;
    return;
  }
  if (!menuEl || !k) return;
  // Same menu, data changed (other filter, film): re-render and keep focus.
  const fk = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-fk]')?.dataset.fk;
  const hadFocus = menuEl.contains(document.activeElement);
  menuEl.innerHTML = MENU_HTML[k]();
  refreshDraft();
  if (hadFocus && fk) menuEl.querySelector<HTMLElement>(`[data-fk="${fk}"]`)?.focus();
  place();
}

/* ---------- events ---------- */
function onMenuClick(e: MouseEvent) {
  const t = e.target as HTMLElement;
  const opt = t.closest<HTMLButtonElement>('[data-opt]');
  if (opt && !opt.disabled) {
    const id = opt.dataset.opt!;
    draft = draft.includes(id) ? draft.filter((x) => x !== id) : [...draft, id];
    refreshDraft();
    return;
  }
  const d = t.closest<HTMLElement>('[data-date]');
  if (d) { const k = menuKey!; set({ date: d.dataset.date!, openMenu: null }); if (e.detail === 0) chipBtn(k)?.focus(); return; }
  const tm = t.closest<HTMLElement>('[data-time]');
  if (tm) { const k = menuKey!; set({ timeOfDay: tm.dataset.time as TimeOfDay, openMenu: null }); if (e.detail === 0) chipBtn(k)?.focus(); return; }
  const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
  if (act === 'clear') {
    draft = [];
    refreshDraft();
    options()[0]?.focus();
  } else if (act === 'apply' && (menuKey === 'exp' || menuKey === 'cinema')) {
    const k = menuKey;
    const kb = e.detail === 0;
    set(k === 'exp' ? { experiences: [...draft], openMenu: null } : { cinemaIds: [...draft], openMenu: null });
    if (kb) chipBtn(k)?.focus();
  }
}

function onMenuKey(e: KeyboardEvent) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
  if (e.key === 'Tab') {
    const f = focusables();
    if (!f.length) return;
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    return;
  }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
    const o = options();
    if (!o.length) return;
    e.preventDefault();
    const i = o.indexOf(document.activeElement as HTMLElement);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? o.length - 1
      : e.key === 'ArrowDown' ? (i + 1) % o.length : (i <= 0 ? o.length - 1 : i - 1);
    o[n].focus();
  }
}

function onRootClick(e: MouseEvent) {
  const t = e.target as HTMLElement;
  const reset = t.closest<HTMLElement>('[data-reset]')?.dataset.reset;
  if (reset) {
    const patch: Partial<AppState> = { openMenu: null };
    if (reset === 'time' || reset === 'all') patch.timeOfDay = 'alle';
    if (reset === 'exp' || reset === 'all') patch.experiences = [];
    if (reset === 'cinema' || reset === 'all') patch.cinemaIds = [];
    set(patch);
    // Keep keyboard users on the chip they just cleared.
    if (e.detail === 0) chipBtn(reset === 'all' ? 'time' : (reset as MenuKey))?.focus();
    return;
  }
  const open = t.closest<HTMLElement>('[data-open]')?.dataset.open as MenuKey | undefined;
  if (open) {
    focusOnOpen = e.detail === 0;
    set({ openMenu: state.openMenu === open ? null : open });
  }
}

function onRootKey(e: KeyboardEvent) {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-open]');
  if (!btn) return;
  const k = btn.dataset.open as MenuKey;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (state.openMenu === k) options()[0]?.focus();
    else { focusOnOpen = true; set({ openMenu: k }); }
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const all = [...root.querySelectorAll<HTMLElement>('[data-open]')];
    const i = all.indexOf(btn);
    all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]?.focus();
    e.preventDefault();
  }
}

/** Desktop: keep the chip row on one line in the 512 px column. Step 1 drops the icon of active chips and
 *  the "Wis filters" link (each chip keeps its own ×); step 2 drops all chip icons. */
function fitRow() {
  const row = root.querySelector<HTMLElement>('.mtf-row');
  if (!row) return;
  row.classList.remove('tight-1', 'tight-2');
  // Decided by column width only (not by which chips are active) so chip widths stay the same between states.
  if (!mobile.matches && row.clientWidth < 600) row.classList.add('tight-2');
}
function render() {
  const fk = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.fk : undefined;
  const keepScroll = root.querySelector<HTMLElement>('.mtf-row')?.scrollLeft ?? 0;
  root.innerHTML = chipsHTML();
  root.querySelector<HTMLElement>('.mtf-row')!.scrollLeft = keepScroll;
  const reveal = revealKey; revealKey = null;
  if (fk) {
    const again = root.querySelector<HTMLElement>(`[data-fk="${fk}"]`) ??
      root.querySelector<HTMLElement>(`[data-fk="chip-${fk.replace(/^reset-/, '').replace('all', 'time')}"]`);
    again?.focus();
  }
  root.classList.toggle('is-menu-open', !!openKey());
  const row = root.querySelector<HTMLElement>('.mtf-row')!;
  const fade = () => {
    const max = row.scrollWidth - row.clientWidth;
    row.classList.toggle('fade-l', max > 4 && row.scrollLeft > 4);
    row.classList.toggle('fade-r', max > 4 && row.scrollLeft < max - 4);
  };
  row.addEventListener('scroll', fade, { passive: true });
  fitRow();
  requestAnimationFrame(fade);
  syncMenu();
  // A filter was just applied: slide its chip fully into view (badge and x included), leaving the next chip peeking.
  const target = reveal && row.querySelector<HTMLElement>(`[data-chip="${reveal}"].is-active`);
  if (target && row.scrollWidth > row.clientWidth) {
    const rl = row.getBoundingClientRect().left, tl = target.getBoundingClientRect().left;
    row.scrollTo({ left: Math.max(0, row.scrollLeft + tl - rl - 2) });
  }
  requestAnimationFrame(fade);
}

export function mountFilters(el: HTMLElement) {
  host = el;
  host.classList.add('mtf-host');
  root = document.createElement('div');
  root.className = 'mtf';
  host.replaceChildren(root);
  root.addEventListener('click', onRootClick);
  root.addEventListener('keydown', onRootKey);

  // Outside click closes (the backdrop handles its own click so the page below never gets it).
  document.addEventListener('pointerdown', (e) => {
    if (!menuEl) return;
    const t = e.target as Node;
    if (menuEl.contains(t) || root.contains(t) || t === scrimEl) return;
    close(false);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuEl && !e.defaultPrevented) close(true);
  });
  window.addEventListener('resize', () => { fitRow(); place(); fit(false); root.querySelector('.mtf-row')?.dispatchEvent(new Event('scroll')); });
  mobile.addEventListener?.('change', place);

  subscribe((s, p) => {
    if (s.timeOfDay !== p.timeOfDay && s.timeOfDay !== 'alle') revealKey = 'time';
    else if (s.experiences !== p.experiences && s.experiences.length) revealKey = 'exp';
    else if (s.cinemaIds !== p.cinemaIds && s.cinemaIds.length) revealKey = 'cinema';
    if (s.filmId !== p.filmId || s.date !== p.date || s.timeOfDay !== p.timeOfDay || s.experiences !== p.experiences ||
        s.cinemaIds !== p.cinemaIds || s.openMenu !== p.openMenu || s.overlay !== p.overlay || s.view !== p.view) render();
  });
  render();
}
