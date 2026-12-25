// Fullscreen 3D seat view. Owned by the 3D builder.
// Re-uses the one shared WebGL renderer (the canvas moves here from the side panel and back).
import './fullView.css';
import { REAL_FILMS, REAL_TIMES, cinemaById, dateLabel, filmById, formatLabel, getOccupied, hallById, showingById } from '../data/demo';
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
        <button class="fv-close" type="button" aria-label="Sluiten (Esc)"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Sluiten</span><kbd>Esc</kbd></button>
        <div class="fv-dock" role="group" aria-label="Stoel en zicht">
          <div class="fv-info"><span class="fv-title"></span><span class="fv-meta"></span></div>
          <div class="fv-nav" id="fv-nav" role="group" aria-label="Andere stoel" hidden>
            <button type="button" class="fv-btn" data-go="left"><span aria-hidden="true">‹</span> Stoel links</button>
            <button type="button" class="fv-btn" data-go="front"><span aria-hidden="true">↑</span> Rij naar voren</button>
            <button type="button" class="fv-btn" data-go="back"><span aria-hidden="true">↓</span> Rij naar achteren</button>
            <button type="button" class="fv-btn" data-go="right">Stoel rechts <span aria-hidden="true">›</span></button>
          </div>
          <div class="fv-pill">
            <span class="fv-demo" title="${REAL_TIMES ? 'Film, bioscoop en tijd zijn echt. De zaal is een voorbeeld' : REAL_FILMS ? 'Echte film. Zaal, tijd en stoelen zijn voorbeelden' : 'Alle gegevens zijn demogegevens'}">${REAL_FILMS ? 'TEST' : 'DEMO'}</span>
            <div class="fv-seat" aria-live="polite">
              <span class="fv-seatname"></span>
              <span class="fv-score"><b></b><small>kijkscore</small><em></em></span>
            </div>
            <button type="button" class="fv-swap" aria-expanded="false" aria-controls="fv-nav" title="Andere stoel kiezen (of gebruik de pijltjestoetsen)">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v13M6 16l-3-3M6 16l3-3M14 17V4M14 4l-3 3M14 4l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Stoel</span></button>
            <button type="button" class="fv-btn fv-primary" data-go="center" aria-label="Terug naar het doek">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 2.5v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span class="fv-long">Terug naar het doek</span><span class="fv-short">Centreer</span></button>
          </div>
        </div>
      </div>`;
    el = host.firstElementChild as HTMLElement;
    el.querySelector('.fv-close')!.addEventListener('click', close);
    el.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.go!;
      if (g === 'center') hallControls()?.recenter(); else move(g as Dir);
    }));
    const swap = el.querySelector('.fv-swap') as HTMLButtonElement, nav = el.querySelector('.fv-nav') as HTMLElement;
    swap.addEventListener('click', () => { nav.hidden = !nav.hidden; swap.setAttribute('aria-expanded', String(!nav.hidden)); });
    window.addEventListener('keydown', onKey);
    // idle HUD: after 2 s without input the info line fades and the pill dims; any input brings it back
    let idleT = 0;
    const root = el as HTMLElement;
    const wake = () => {
      if (!root.isConnected) { window.removeEventListener('keydown', wake); return; }
      root.classList.remove('fv-idle');
      clearTimeout(idleT);
      idleT = window.setTimeout(() => { if (root.isConnected) root.classList.add('fv-idle'); }, 2000);
    };
    for (const ev of ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'focusin']) root.addEventListener(ev, wake, { passive: true });
    window.addEventListener('keydown', wake);
    wake();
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
    q('.fv-meta').innerHTML = `${esc(c.cinema.name)} · ${esc(c.hall.name)}${formatLabel(c.s) ? ` · <b>${esc(formatLabel(c.s))}</b>` : ''}${REAL_TIMES ? ' (voorbeeldzaal)' : ''} · ${esc(dateLabel(c.s.date, 'short'))} ${esc(c.s.time)}`;
    q('.fv-seatname').textContent = `Rij ${c.seat.row} · Stoel ${c.seat.number}`;
    q('.fv-score b').textContent = String(c.seat.score);
    q('.fv-score em').textContent = seatVerdict(c.seat);
    q('.fv-score').dataset.tone = c.seat.score >= 75 ? 'good' : c.seat.score >= 60 ? 'ok' : 'low';
    const why: Record<Dir, string> = { left: 'Geen vrije stoel meer links in deze rij', right: 'Geen vrije stoel meer rechts in deze rij', front: 'Geen vrije stoel in de rijen hiervoor', back: 'Geen vrije stoel in de rijen hierachter' };
    for (const d of ['left', 'right', 'front', 'back'] as Dir[]) {
      const b = q(`[data-go="${d}"]`) as HTMLButtonElement, n = neighbour(d);
      b.disabled = !n;
      b.title = n ? `Naar rij ${n.row}, stoel ${n.number}` : why[d];
    }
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
