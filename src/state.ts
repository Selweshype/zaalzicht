// App state store. Owned by the lead. Views read state and call set(); they do not change this file.
import { DATES, DEMO_TODAY, EXPERIENCES, cinemas, films, getOccupied, hallById, showings } from './data/demo';
import type { Showing } from './data/types';
import { bestSeat } from './hall/layout';

export type TimeOfDay = 'alle' | 'middag' | 'avond' | 'laat';
export type SortKey = 'aanbevolen' | 'tijd' | 'prijs' | 'afstand' | 'zicht';

export interface AppState {
  filmId: string;
  date: string;
  timeOfDay: TimeOfDay;
  experiences: string[];   // ids from EXPERIENCES
  cinemaIds: string[];     // empty = all
  sort: SortKey;
  showingId: string | null;
  seatId: string | null;
  party: number;           // number of people (1–6)
  view: 'page' | 'full';   // 'full' = fullscreen 3D seat view
  overlay: 'films' | null;
  openMenu: 'date' | 'time' | 'exp' | 'cinema' | 'sort' | null;
  query: string;
}

type Listener = (s: AppState, prev: AppState) => void;
const listeners = new Set<Listener>();

export let state: AppState = {
  filmId: films[0].id,
  date: DEMO_TODAY,
  timeOfDay: 'alle',
  experiences: [],
  cinemaIds: [],
  sort: 'aanbevolen',
  showingId: null,
  seatId: null,
  party: 1,
  view: 'page',
  overlay: null,
  openMenu: null,
  query: '',
};

export function set(patch: Partial<AppState>) {
  const prev = state;
  state = { ...state, ...patch };
  // Picking a showing auto-selects the best free seat when no seat is chosen yet.
  if (patch.showingId !== undefined && patch.showingId && patch.seatId === undefined) {
    state.seatId = defaultSeatFor(patch.showingId);
  }
  if (patch.filmId && patch.filmId !== prev.filmId && patch.showingId === undefined) {
    state.showingId = null;
    state.seatId = null;
    state.view = 'page'; // the full view belongs to a seat, and that is gone now (browser back button)
  }
  for (const l of listeners) l(state, prev);
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function defaultSeatFor(showingId: string): string | null {
  const s = showings.find((x) => x.id === showingId);
  if (!s) return null;
  const h = hallById(s.hallId);
  if (!h) return null;
  return bestSeat(h.hall, getOccupied(s))?.id ?? null;
}

function timeOk(s: Showing, t: TimeOfDay) {
  const h = Number(s.time.slice(0, 2));
  if (t === 'middag') return h < 17;
  if (t === 'avond') return h >= 17 && h < 21;
  if (t === 'laat') return h >= 21;
  return true;
}

/** Showings for the current film with every filter except `skip` applied. Used for counts in menus. */
export function filteredShowings(st: AppState = state, skip?: 'date' | 'time' | 'exp' | 'cinema'): Showing[] {
  return showings.filter((s) =>
    s.filmId === st.filmId &&
    (skip === 'date' || s.date === st.date) &&
    (skip === 'time' || timeOk(s, st.timeOfDay)) &&
    (skip === 'exp' || st.experiences.length === 0 || st.experiences.some((id) => EXPERIENCES.find((e) => e.id === id)?.match(s))) &&
    (skip === 'cinema' || st.cinemaIds.length === 0 || st.cinemaIds.includes(s.cinemaId)),
  );
}

export const allDates = DATES;
export const allCinemas = cinemas;

// Test/automation hook used by tools/capture.mjs and the critics. Not part of the UI.
declare global { interface Window { __mt: { set: typeof set; get: () => AppState } } }
window.__mt = { set, get: () => state };
