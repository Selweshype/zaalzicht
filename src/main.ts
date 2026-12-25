// App entry and shell. Owned by the lead.
import './styles/tokens.css';
import './styles/app.css';
import { REAL_FILMS, filmById } from './data/demo';
import { set, state, subscribe } from './state';
import { mountHeader } from './views/header';
import { mountFilmPage, orderedShowings } from './views/filmPage';
import { mountSeatPanel } from './views/seatPanel';
import { mountAllFilms } from './views/allFilms';
import { mountFullView } from './views/fullView';
import { preloadScreenArt } from './three/screenArt';

const app = document.getElementById('app')!;
app.innerHTML = `
  <header class="top" id="top"></header>
  <main class="page"><section id="left"></section><aside id="right"></aside></main>
  ${REAL_FILMS ? '<footer class="credit"><b>TEST</b> Films en posters komen van TMDB. Bioscopen, tijden, prijzen en stoelen zijn voorbeelden.<br><span lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</span></footer>' : ''}
  <div id="overlays"></div>`;
if (REAL_FILMS) document.title = 'movie time · TEST met echte films';
const $ = (id: string) => document.getElementById(id)!;

preloadScreenArt();
mountHeader($('top'));
mountFilmPage($('left'));
mountSeatPanel($('right'));
mountAllFilms($('overlays'));
mountFullView($('overlays'));

// Hash routing: #film-<id> picks a film, #films opens the film overview.
function fromHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'films') set({ overlay: 'films' });
  else if (h.startsWith('film-') && filmById(h.slice(5))) set({ filmId: h.slice(5), overlay: null });
}
window.addEventListener('hashchange', fromHash);
fromHash();
subscribe((s, p) => {
  const want = s.overlay === 'films' ? '#films' : `#film-${s.filmId}`;
  if ((s.overlay !== p.overlay || s.filmId !== p.filmId) && location.hash !== want) history.replaceState(null, '', want);
});

// The right panel is never empty: keep a showing selected that matches the filters.
function ensureShowing() {
  const list = orderedShowings(); // filters + current sort, so the top card is the default pick
  if (!list.length) return;
  if (!state.showingId || !list.some((x) => x.id === state.showingId)) set({ showingId: list[0].id });
}
subscribe((s, p) => {
  if (s.filmId !== p.filmId || s.date !== p.date || s.timeOfDay !== p.timeOfDay || s.experiences !== p.experiences || s.cinemaIds !== p.cinemaIds || s.sort !== p.sort) ensureShowing();
});
ensureShowing();
