// Right panel: 3D preview + seat map + seat facts. Owned by the Stoelenkaart builder. Placeholder.
import { getOccupied, hallById, showingById } from '../data/demo';
import { seatById, seatsOf } from '../hall/layout';
import { getHallView } from '../three/hallView';
import { set, state, subscribe } from '../state';
export function mountSeatPanel(el: HTMLElement) {
  el.dataset.piece = 'stoelenkaart';
  el.innerHTML = `<div id="p3d" style="height:300px;border-radius:14px;overflow:hidden;background:#000;margin-top:24px"></div><div id="pinfo"></div><div id="pmap"></div><button id="pfull">Volledig scherm</button>`;
  const render = () => {
    const s = state.showingId ? showingById(state.showingId) : null;
    if (!s || !state.seatId) return;
    const { hall } = hallById(s.hallId)!;
    const occ = getOccupied(s);
    getHallView(el.querySelector('#p3d')!, { hall, filmId: s.filmId, occupied: occ, seatId: state.seatId, mode: 'preview' }).setSeat(state.seatId);
    const seat = seatById(hall, state.seatId)!;
    el.querySelector('#pinfo')!.innerHTML = `<h3>Rij ${seat.row} · Stoel ${seat.number}</h3><p>Kijkscore ${seat.score}</p>`;
    el.querySelector('#pmap')!.innerHTML = `<div style="display:grid;gap:3px">${hall.rows.map((r) => `<div style="display:flex;gap:3px;justify-content:center">${seatsOf(hall).filter((x) => x.row === r.label).map((x) => `<button data-seat="${x.id}" ${occ.has(x.id) ? 'disabled' : ''} style="width:14px;height:14px;padding:0;border:0;border-radius:3px;background:${x.id === state.seatId ? 'var(--accent)' : occ.has(x.id) ? 'var(--taken)' : 'var(--free)'}"></button>`).join('')}</div>`).join('')}</div>`;
    el.querySelectorAll<HTMLButtonElement>('[data-seat]').forEach((b) => (b.onclick = () => set({ seatId: b.dataset.seat! })));
  };
  el.querySelector('#pfull')!.addEventListener('click', () => set({ view: 'full' }));
  subscribe((s, p) => { if (s.showingId !== p.showingId || s.seatId !== p.seatId || (p.view === 'full' && s.view === 'page')) render(); });
  render();
}
