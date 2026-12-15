// Header. Owned by the Voorstellingen builder. Placeholder.
import { logoSVG } from '../brand/logo';
import { set } from '../state';
export function mountHeader(el: HTMLElement) {
  el.innerHTML = `<a href="#film-zwarte-zon" class="logo">${logoSVG(28)}</a><span class="loc">Amsterdam</span><span class="grow"></span><button id="all-films">Alle films</button><span class="demo">DEMO</span>`;
  el.querySelector('#all-films')!.addEventListener('click', () => set({ overlay: 'films' }));
}
