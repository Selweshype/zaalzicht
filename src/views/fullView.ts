// Fullscreen 3D seat view. Owned by the 3D builder.
// Re-uses the one shared WebGL renderer (the canvas moves here from the side panel and back).
import './fullView.css';
import { cinemaById, dateLabel, filmById, getOccupied, hallById, showingById } from '../data/demo';
import { seatById, seatsOf, seatVerdict } from '../hall/layout';
import type { SeatInfo } from '../data/types';
import { getHallView, hallControls, restorePreview } from '../three/hallView';
import { set, state, subscribe } from '../state';

type Dir = 'left' | 'right' | 'front' | 'back';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export function mountFullView(root: HTMLElement) {
  const host = document.createElement('div');
  root.appendChild(host);
  let el: HTMLElement | null = null;

  function ctx() {
    const s = state.showingId ? showingById(state.showingId) : undefined;
    const h = s ? hallById(s.hallId) : undefined;
    if (!s || !h || !state.seatId) return null;
    const seat = seatById(h.hall, state.seatId);
    if (!seat) return null;
    return { s, hall: h.hall, cinema: h.cinema, occ: getOccupied(s), seat, film: filmById(s.filmId)! };
  }

  /** Nearest free seat in a direction (rows further away are tried when a row is full). */
  function neighbour(dir: Dir): SeatInfo | null {
    const c = ctx();
    if (!c) return null;
    const all = seatsOf(c.hall).filter((x) => !c.occ.has(x.id) && x.id !== c.seat.id);
    if (dir === 'left' || dir === 'right') {
      const row = all.filter((x) => x.rowIndex === c.seat.rowIndex && (dir === 'left' ? x.x < c.seat.x : x.x > c.seat.x));
      row.sort((a, b) => Math.abs(a.x - c.seat.x) - Math.abs(b.x - c.seat.x));
      return row[0] ?? null;
    }
    const step = dir === 'front' ? -1 : 1;
    for (let r = c.seat.rowIndex + step; r >= 0 && r < c.hall.rows.length; r += step) {
      const row = all.filter((x) => x.rowIndex === r).sort((a, b) => Math.abs(a.x - c.seat.x) - Math.abs(b.x - c.seat.x));
      if (row[0]) return row[0];
    }
    return null;
  }
  const move = (dir: Dir) => { const n = neighbour(dir); if (n) set({ seatId: n.id }); };
  const close = () => set({ view: 'page' });

  function onKey(e: KeyboardEvent) {
    if (state.view !== 'full' || e.altKey || e.ctrlKey || e.metaKey) return;
    const map: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'front', ArrowDown: 'back' };
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
    else if (e.key === 'c' || e.key === 'C') hallControls()?.recenter();
  }

  function open() {
    const c = ctx();
    if (!c) return;
    host.innerHTML = `
      <div class="fv" data-piece="fullview" role="dialog" aria-modal="true" aria-label="3D-zicht vanuit je stoel" tabindex="-1">
        <div class="fv-stage"></div>
        <div class="fv-shade fv-shade-top"></div><div class="fv-shade fv-shade-bottom"></div>
        <header class="fv-top">
          <div class="fv-film">
            <span class="fv-demo" title="Alle gegevens zijn demogegevens">DEMO</span>
            <span class="fv-title"></span>
          </div>
          <div class="fv-meta"></div>
        </header>
        <button class="fv-close" type="button" aria-label="Sluiten (Esc)"><span>Sluiten</span><kbd>Esc</kbd></button>
        <div class="fv-dock" role="group" aria-label="Stoel kiezen">
          <div class="fv-row">
            <div class="fv-seat" aria-live="polite">
              <span class="fv-seatname"></span>
              <span class="fv-sep"></span>
              <span class="fv-score"><b></b><small>kijkscore</small><em></em></span>
            </div>
            <button type="button" class="fv-btn fv-primary" data-go="center">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 2.5v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              Terug naar het doek</button>
          </div>
          <div class="fv-row fv-nav">
            <button type="button" class="fv-btn" data-go="left"><span aria-hidden="true">‹</span> Stoel links</button>
            <button type="button" class="fv-btn" data-go="front"><span aria-hidden="true">↑</span> Rij naar voren</button>
            <button type="button" class="fv-btn" data-go="back"><span aria-hidden="true">↓</span> Rij naar achteren</button>
            <button type="button" class="fv-btn" data-go="right">Stoel rechts <span aria-hidden="true">›</span></button>
          </div>
        </div>
        <p class="fv-hint">Sleep om rond te kijken · pijltjes wisselen van stoel</p>
      </div>`;
    el = host.firstElementChild as HTMLElement;
    el.querySelector('.fv-close')!.addEventListener('click', close);
    el.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.go!;
      if (g === 'center') hallControls()?.recenter(); else move(g as Dir);
    }));
    window.addEventListener('keydown', onKey);
    const view = getHallView(el.querySelector('.fv-stage') as HTMLElement, { hall: c.hall, filmId: c.s.filmId, occupied: c.occ, seatId: c.seat.id, mode: 'full' });
    view.setSeat(c.seat.id).catch(() => {});
    fill();
    el.focus({ preventScroll: true });
  }

  function fill() {
    const c = ctx();
    if (!el || !c) return;
    const q = (s: string) => el!.querySelector(s) as HTMLElement;
    q('.fv-title').textContent = c.film.title;
    q('.fv-meta').innerHTML = `${esc(c.cinema.name)} · ${esc(c.hall.name)} · <b>${esc(c.s.format)}</b> · ${esc(dateLabel(c.s.date, 'short'))} ${esc(c.s.time)}`;
    q('.fv-seatname').textContent = `Rij ${c.seat.row} · Stoel ${c.seat.number}`;
    q('.fv-score b').textContent = String(c.seat.score);
    q('.fv-score em').textContent = seatVerdict(c.seat);
    q('.fv-score').dataset.tone = c.seat.score >= 75 ? 'good' : c.seat.score >= 60 ? 'ok' : 'low';
    for (const d of ['left', 'right', 'front', 'back'] as Dir[]) (q(`[data-go="${d}"]`) as HTMLButtonElement).disabled = !neighbour(d);
  }

  function shut() {
    window.removeEventListener('keydown', onKey);
    host.innerHTML = '';
    el = null;
    // The side panel normally re-mounts the canvas itself; make sure it is never left detached.
    queueMicrotask(restorePreview);
  }

  subscribe((s, p) => {
    if (s.view !== p.view) { if (s.view === 'full') open(); else shut(); return; }
    if (s.view !== 'full' || !el) return;
    if (s.showingId !== p.showingId) { shut(); open(); return; }
    if (s.seatId !== p.seatId && s.seatId) {
      const c = ctx();
      if (c) getHallView(el.querySelector('.fv-stage') as HTMLElement, { hall: c.hall, filmId: c.s.filmId, occupied: c.occ, seatId: c.seat.id, mode: 'full' }).setSeat(c.seat.id).catch(() => {});
      fill();
    }
  });
  if (state.view === 'full') open();
}
