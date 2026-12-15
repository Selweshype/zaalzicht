// Film hero + showings list. Owned by the Voorstellingen builder. Placeholder.
import { cinemaById, endTime, filmById, hallById, seatsFree } from '../data/demo';
import { filteredShowings, set, state, subscribe } from '../state';
import { mountFilters } from './filters';
export function mountFilmPage(el: HTMLElement) {
  el.dataset.piece = 'voorstellingen';
  el.innerHTML = `<div id="hero"></div><div id="filters"></div><div id="list"></div>`;
  mountFilters(el.querySelector('#filters')!);
  const render = () => {
    const f = filmById(state.filmId)!;
    el.querySelector('#hero')!.innerHTML = `<h1 style="font-family:var(--font-display);font-size:64px;margin:28px 0 4px">${f.title.toUpperCase()}</h1><p>${f.year} · ${Math.floor(f.minutes / 60)}u ${f.minutes % 60}m · ${f.genres.join(', ')} · ${f.rating}</p>`;
    const list = filteredShowings();
    el.querySelector('#list')!.innerHTML = `<h2>Voorstellingen ${list.length}</h2>` + list.map((s) => {
      const c = cinemaById(s.cinemaId)!; const h = hallById(s.hallId)!.hall;
      return `<button class="show" data-showing="${s.id}" style="display:flex;width:100%;justify-content:space-between;margin:6px 0;padding:14px;background:var(--panel);border:1px solid ${s.id === state.showingId ? 'var(--accent)' : 'var(--line)'};border-radius:12px"><span>${c.name} · ${h.name} · ${s.format} · ${seatsFree(s)} vrij</span><b>${s.time} <small>tot ${endTime(s)}</small></b></button>`;
    }).join('');
    el.querySelectorAll<HTMLButtonElement>('.show').forEach((b) => b.addEventListener('click', () => set({ showingId: b.dataset.showing! })));
  };
  subscribe(render); render();
}
