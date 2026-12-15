// "Alle films" overlay. Owned by the Alle films builder. Placeholder.
import { films, showings } from '../data/demo';
import { posterURL } from '../posters/posters';
import { set, state, subscribe } from '../state';
export function mountAllFilms(root: HTMLElement) {
  const el = document.createElement('div');
  root.appendChild(el);
  const render = () => {
    if (state.overlay !== 'films') { el.innerHTML = ''; return; }
    el.innerHTML = `<div style="position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:60;overflow:auto;padding:40px"><div data-piece="alle-films" style="background:var(--panel);border-radius:16px;padding:20px;max-width:1100px;margin:auto"><h2>Alle films</h2><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:14px">${films.map((f) => `<button data-f="${f.id}" style="background:none;border:0;text-align:left;padding:0"><img src="${posterURL(f)}" style="width:100%;border-radius:10px"><div>${f.title}</div><small>${showings.filter((s) => s.filmId === f.id).length} voorstellingen</small></button>`).join('')}</div></div></div>`;
    el.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) => (b.onclick = () => set({ filmId: b.dataset.f!, overlay: null })));
  };
  subscribe((s, p) => { if (s.overlay !== p.overlay) render(); });
  render();
}
