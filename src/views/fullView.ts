// Fullscreen 3D seat view. Owned by the 3D builder. Placeholder.
import { getOccupied, hallById, showingById } from '../data/demo';
import { getHallView } from '../three/hallView';
import { set, state, subscribe } from '../state';
export function mountFullView(root: HTMLElement) {
  const el = document.createElement('div');
  root.appendChild(el);
  const render = () => {
    if (state.view !== 'full') { el.innerHTML = ''; return; }
    const s = showingById(state.showingId!)!;
    el.innerHTML = `<div data-piece="fullview" style="position:fixed;inset:0;z-index:70;background:#000"><div id="f3d" style="position:absolute;inset:0"></div><button id="fback" style="position:absolute;bottom:20px;left:50%;transform:translateX(-50%)">Terug</button></div>`;
    getHallView(el.querySelector('#f3d')!, { hall: hallById(s.hallId)!.hall, filmId: s.filmId, occupied: getOccupied(s), seatId: state.seatId!, mode: 'full' });
    el.querySelector('#fback')!.addEventListener('click', () => set({ view: 'page' }));
  };
  subscribe((s, p) => { if (s.view !== p.view) render(); });
  render();
}
