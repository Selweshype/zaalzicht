// App entry and shell. Owned by the lead.
import './styles/tokens.css';
import './styles/app.css';
import { REAL_FILMS, REAL_TIMES, TAG, WEEK_OVER, filmById, showings, timesUpdated } from './data/demo';
import { set, state, subscribe } from './state';
import { mountHeader } from './views/header';
import { mountFilmPage, orderedShowings } from './views/filmPage';
import { mountSeatPanel } from './views/seatPanel';
import { mountAllFilms } from './views/allFilms';
import { mountFullView } from './views/fullView';
import { mountPhoneBar } from './views/phoneBar';
import { mountBack } from './back';
import { preloadScreenArt } from './three/screenArt';
import { TMDB_LOGO } from './tmdbLogo';
import './styles/touch.css';

const app = document.getElementById('app')!;
app.innerHTML = `
  <header class="top" id="top"></header>
  ${WEEK_OVER ? '<p class="week-over" role="status"><b>Let op:</b> deze week is voorbij. De tijden hieronder zijn oud.</p>' : ''}
  <main class="page"><section id="left"></section><aside id="right"></aside></main>
  ${REAL_FILMS ? `<footer class="credit"><a href="https://www.themoviedb.org/" target="_blank" rel="noopener">${TMDB_LOGO}</a><p><b>${TAG}</b> Films en posters komen van TMDB. ${REAL_TIMES ? `Bioscopen en tijden komen van Showtimes API, bijgewerkt ${timesUpdated()}. Tijden kunnen veranderen: kijk altijd bij de bioscoop zelf. Zalen, stoelen en het 3D-zicht zijn voorbeelden.` : 'Bioscopen, tijden, prijzen en stoelen zijn voorbeelden.'}<br><span lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</span></p></footer>` : ''}
  <div id="overlays"></div>`;
if (REAL_FILMS) document.title = __LIVE__ ? 'movie time · Amsterdam' : 'movie time · TEST met echte films';
const $ = (id: string) => document.getElementById(id)!;

preloadScreenArt();
mountHeader($('top'));
mountFilmPage($('left'));
mountSeatPanel($('right'));
mountAllFilms($('overlays'));
mountFullView($('overlays'));
mountPhoneBar($('overlays'), $('right'));
mountBack();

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
  if ((s.overlay !== p.overlay || s.filmId !== p.filmId) && location.hash !== want) history.replaceState(history.state, '', want);
});

// With real showtimes a film may not play on the chosen day: show its next day, and go back to the chosen day
// for the next film that does play then.
let chosenDay = state.date, moving = false;
function moveToPlayingDay() {
  const days = showings.filter((x) => x.filmId === state.filmId).map((x) => x.date);
  const day = days.includes(chosenDay) ? chosenDay : days.find((d) => d > chosenDay) ?? days[0];
  if (!day || day === state.date) return;
  moving = true;
  set({ date: day });
  moving = false;
}
subscribe((s, p) => {
  if (s.date !== p.date && !moving) chosenDay = s.date;
  if (s.filmId !== p.filmId) moveToPlayingDay();
});
moveToPlayingDay();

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
