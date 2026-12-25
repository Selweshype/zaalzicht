// Header: logo, DEMO label, location, film search with suggestions, "Alle films".
// Owned by the Voorstellingen builder.
import './header.css';
import { logoMark, logoSVG } from '../brand/logo';
import { REAL_FILMS, REAL_TIMES, cinemas, films, showings, timesUpdated } from '../data/demo';
import type { Film } from '../data/types';
import { posterURL } from '../posters/posters';
import { set, state, subscribe } from '../state';
import { toast } from './filmPage';

const ICON = {
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2s-6.6-6-6.6-11.3a6.6 6.6 0 0 1 13.2 0c0 5.3-6.6 11.3-6.6 11.3z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="9.9" r="2.4" fill="currentColor"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.6 15.6 4.6 4.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="9" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="13.5" y="3.5" width="7" height="9" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3.5 17h7M13.5 17h7M3.5 20.5h5M13.5 20.5h5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6.5 18.5 12 13 17.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const weekCount = new Map<string, number>();
for (const s of showings) weekCount.set(s.filmId, (weekCount.get(s.filmId) ?? 0) + 1);
const popular = [...films].sort((a, b) => (weekCount.get(b.id) ?? 0) - (weekCount.get(a.id) ?? 0) || b.score - a.score).slice(0, 5);

function matches(q: string): Film[] {
  const f = fold(q);
  if (!f) return [];
  const scored = films
    .map((film) => {
      const t = fold(film.title);
      const g = fold(film.genres.join(' '));
      let rank = -1;
      if (t.startsWith(f)) rank = 0;
      else if (t.split(/\s+/).some((w) => w.startsWith(f))) rank = 1;
      else if (t.includes(f)) rank = 2;
      else if (g.includes(f) || fold(film.director).includes(f) || film.cast.some((c) => fold(c).includes(f))) rank = 3;
      return { film, rank };
    })
    .filter((x) => x.rank >= 0)
    .sort((a, b) => a.rank - b.rank || b.film.score - a.film.score);
  return scored.map((x) => x.film);
}

/** Wrap the matched part of a title in <mark>. */
function highlight(title: string, q: string): string {
  const i = fold(title).indexOf(fold(q));
  if (i < 0 || !q.trim()) return esc(title);
  const n = fold(q).length;
  return `${esc(title.slice(0, i))}<mark>${esc(title.slice(i, i + n))}</mark>${esc(title.slice(i + n))}`;
}

export function mountHeader(el: HTMLElement) {
  el.innerHTML = `
  <div class="hd">
    <div class="hd-main">
      <a class="hd-logo" href="#film-${films[0].id}" aria-label="movie time, naar de uitgelichte film"><span class="hd-logo-full">${logoSVG(28)}</span><span class="hd-logo-mark">${logoMark(28)}</span></a>
      <span class="hd-demo" title="${REAL_TIMES ? 'Test: films, bioscopen en tijden zijn echt. Zalen en stoelen zijn voorbeelden' : REAL_FILMS ? 'Test: films en posters zijn echt. Bioscopen, tijden, prijzen en stoelen zijn voorbeelden' : 'Demo: films, tijden, prijzen en stoelen zijn verzonnen'}">${REAL_FILMS ? 'TEST' : 'DEMO'}</span>
      <button type="button" class="hd-loc" aria-label="Locatie: Amsterdam">${ICON.pin}<span>Amsterdam</span></button>
      <div class="hd-search">
        <span class="hd-search-ic">${ICON.search}</span>
        <input id="hd-q" class="hd-input" type="text" inputmode="search" enterkeyhint="search" placeholder="Zoek een film…" autocomplete="off" spellcheck="false"
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hd-sug" aria-label="Zoek een film">
        <button type="button" class="hd-clear" aria-label="Zoekveld leegmaken" hidden>${ICON.x}</button>
        <div class="hd-sug" id="hd-sug" role="listbox" aria-label="Films" hidden></div>
      </div>
    </div>
    <div class="hd-side">
      <button type="button" class="hd-all" id="all-films" aria-label="Alle films">${ICON.grid}<span>Alle films</span></button>
    </div>
  </div>`;

  const input = el.querySelector<HTMLInputElement>('#hd-q')!;
  const sug = el.querySelector<HTMLElement>('#hd-sug')!;
  const clear = el.querySelector<HTMLButtonElement>('.hd-clear')!;
  const box = el.querySelector<HTMLElement>('.hd-search')!;
  let active = -1;
  let items: Film[] = [];

  el.querySelector('#all-films')!.addEventListener('click', () => set({ overlay: 'films', query: '' }));
  el.querySelector('.hd-logo')!.addEventListener('click', (e) => {
    e.preventDefault();
    set({ filmId: films[0].id, overlay: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  el.querySelector('.hd-loc')!.addEventListener('click', () => toast(REAL_TIMES ? `Echte tijden van ${cinemas.length} bioscopen in Amsterdam, bijgewerkt ${timesUpdated()}.` : REAL_FILMS ? 'Voorbeeldtijden: de bioscopen en tijden zijn nog niet echt.' : 'In deze demo spelen alle voorstellingen in Amsterdam.'));

  const openOverlay = () => {
    const query = input.value.trim();
    close();
    input.blur();
    set({ overlay: 'films', query });
  };
  const pick = (film: Film) => {
    input.value = '';
    clear.hidden = true;
    close();
    input.blur();
    set({ filmId: film.id, overlay: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function close() {
    sug.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  function paint() {
    const q = input.value;
    const has = !!q.trim();
    clear.hidden = !q;
    items = has ? matches(q).slice(0, 6) : popular;
    const rows = items.map((f, i) => `
      <div class="hd-opt" role="option" id="hd-opt-${i}" data-i="${i}" aria-selected="${i === active}">
        <img src="${posterURL(f)}" alt="" width="30" height="45" loading="lazy">
        <span class="hd-opt-txt"><span class="hd-opt-title">${has ? highlight(f.title, q) : esc(f.title)}</span>
        <span class="hd-opt-meta">${esc(f.genres.join(', '))} · ${weekCount.get(f.id) ?? 0} voorstellingen</span></span>
        ${f.id === state.filmId ? '<span class="hd-opt-now">Nu open</span>' : ''}
      </div>`).join('');
    const label = has ? `Alle films met “${esc(q.trim())}”` : 'Bekijk alle films';
    const all = `<div class="hd-opt hd-opt-all" role="option" id="hd-opt-${items.length}" data-i="${items.length}" aria-selected="${active === items.length}">
        <span class="hd-opt-ic">${ICON.arrow}</span><span>${label}</span><kbd>Enter</kbd></div>`;
    const head = has ? '' : '<p class="hd-sug-head">Populair deze week</p>';
    sug.innerHTML = head + (items.length ? rows : `<p class="hd-none">Geen film gevonden voor “${esc(q.trim())}”.</p>`) + all;
    sug.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (active >= 0) input.setAttribute('aria-activedescendant', `hd-opt-${active}`);
    else input.removeAttribute('aria-activedescendant');
    sug.querySelector(`#hd-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
  }

  input.addEventListener('input', () => { active = -1; paint(); });
  input.addEventListener('focus', () => { active = -1; paint(); });
  input.addEventListener('keydown', (e) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && sug.hidden) paint();
    const n = items.length + 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % n; paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = active <= 0 ? n - 1 : active - 1; paint(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && active < items.length) pick(items[active]);
      else openOverlay();
    } else if (e.key === 'Escape') {
      if (!sug.hidden) { e.preventDefault(); close(); }
      else if (input.value) { input.value = ''; clear.hidden = true; }
      else input.blur();
    }
  });
  input.addEventListener('click', () => { if (sug.hidden) paint(); });
  sug.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the input
  sug.addEventListener('click', (e) => {
    const opt = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (!opt) return;
    const i = Number(opt.dataset.i);
    if (i < items.length) pick(items[i]); else openOverlay();
  });
  clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; close(); input.focus(); });
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target as Node)) close(); });
  document.addEventListener('keydown', (e) => {
    // "/" focuses search, like most film sites.
    if (e.key === '/' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement) && state.overlay === null && state.view === 'page') {
      e.preventDefault();
      input.focus();
    }
  });
  subscribe((s, p) => { if (s.overlay !== p.overlay && s.overlay) close(); });
}
