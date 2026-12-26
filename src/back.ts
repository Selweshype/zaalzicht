// The browser's back button closes what is open on top of the page (full 3D view, film overview, a filter sheet on a
// phone) instead of leaving the site. Opening adds one step to the history; closing with the X takes it off again.
import { set, state, subscribe } from './state';

const sheet = window.matchMedia('(max-width: 640px)'); // the filters are a full-width sheet up to this width
const isOpen = () => state.view === 'full' || !!state.overlay || (!!state.openMenu && sheet.matches);
const hasStep = () => !!(history.state as { layer?: boolean } | null)?.layer;

/** Start before the code that writes the film in the address. */
export function mountBack() {
  let film = '', leaving = false;
  function sync() {
    if (leaving) return;
    if (isOpen() && !hasStep()) { film = state.filmId; history.pushState({ layer: true }, ''); }
    else if (!isOpen() && hasStep()) {
      // Another film was picked: keep the step, so back goes to the previous film.
      if (state.filmId !== film) history.replaceState(null, '');
      else { leaving = true; history.back(); }
    }
  }
  window.addEventListener('popstate', () => {
    if (leaving) { leaving = false; sync(); return; }
    if (isOpen() && !hasStep()) set({ view: 'page', overlay: null, openMenu: null });
    else if (!isOpen() && hasStep()) history.replaceState(null, '');
  });
  subscribe(sync);
}
