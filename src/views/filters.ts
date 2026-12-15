// Filter bar (datum, tijdstip, zaalbeleving, bioscopen). Owned by the filter builder. Placeholder.
import { EXPERIENCES, dateLabel } from '../data/demo';
import { allDates, set, state, subscribe } from '../state';
export function mountFilters(el: HTMLElement) {
  const render = () => {
    el.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:16px 0">
      <select id="f-date">${allDates.map((d) => `<option value="${d}" ${d === state.date ? 'selected' : ''}>${dateLabel(d)}</option>`).join('')}</select>
      <div style="position:relative"><button id="f-exp">Zaalbeleving</button>${state.openMenu === 'exp' ? `<div data-piece="filter-menu" style="position:absolute;top:40px;left:0;z-index:30;background:var(--panel);padding:12px;border-radius:12px;width:300px">${EXPERIENCES.map((e) => `<label style="display:block"><input type="checkbox" data-exp="${e.id}" ${state.experiences.includes(e.id) ? 'checked' : ''}> ${e.label}</label>`).join('')}</div>` : ''}</div>
    </div>`;
    el.querySelector<HTMLButtonElement>('#f-exp')!.onclick = () => set({ openMenu: state.openMenu === 'exp' ? null : 'exp' });
    el.querySelector<HTMLSelectElement>('#f-date')!.onchange = (e) => set({ date: (e.target as HTMLSelectElement).value });
    el.querySelectorAll<HTMLInputElement>('[data-exp]').forEach((i) => (i.onchange = () => {
      const id = i.dataset.exp!;
      set({ experiences: i.checked ? [...state.experiences, id] : state.experiences.filter((x) => x !== id) });
    }));
  };
  subscribe((s, p) => { if (s.date !== p.date || s.experiences !== p.experiences || s.filmId !== p.filmId || s.openMenu !== p.openMenu) render(); });
  render();
}
