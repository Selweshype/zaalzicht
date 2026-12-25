// "Alle films" overlay. Owned by the Alle films builder.
// Modal with live search, genre chips, a dense poster grid, bookmarks and keyboard support.
import './allFilms.css';
import { DEMO_TODAY, REAL_FILMS, REAL_TIMES, dateLabel, films, showings } from '../data/demo';
import type { Film } from '../data/types';
import { posterURL } from '../posters/posters';
import { set, state, subscribe } from '../state';

// --- Data ------------------------------------------------------------------------------------
interface FilmStats { week: number; first: Map<string, string> } // first: date -> earliest time
const stats = new Map<string, FilmStats>();
for (const f of films) stats.set(f.id, { week: 0, first: new Map() });
for (const s of showings) {
  const st = stats.get(s.filmId);
  if (!st) continue;
  st.week++;
  const cur = st.first.get(s.date);
  if (!cur || s.time < cur) st.first.set(s.date, s.time);
}
const totalShowings = showings.length;
// Most showings first, like a real box-office overview.
const ordered = [...films].sort((a, b) => stats.get(b.id)!.week - stats.get(a.id)!.week || b.score - a.score);

const genreCount = new Map<string, number>();
for (const f of films) for (const g of f.genres) genreCount.set(g, (genreCount.get(g) ?? 0) + 1);
const genres = [...genreCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'nl')).map(([g]) => g);

const nf = new Intl.NumberFormat('nl-NL');
const score = (n: number) => n.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const duration = (m: number) => `${Math.floor(m / 60)}u ${String(m % 60).padStart(2, '0')}m`;
function dayLong(iso: string): string {
  if (iso === DEMO_TODAY) return 'vandaag';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
}

// --- Bookmarks (localStorage when available, memory otherwise) -------------------------------
const BM_KEY = 'mt:bewaard';
const saved = new Set<string>();
try {
  const raw = localStorage.getItem(BM_KEY);
  if (raw) for (const id of JSON.parse(raw) as string[]) if (stats.has(id)) saved.add(id);
} catch { /* private mode or blocked storage: keep in memory */ }
function persist() {
  try { localStorage.setItem(BM_KEY, JSON.stringify([...saved])); } catch { /* memory only */ }
}

// --- Icons -----------------------------------------------------------------------------------
const I = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  bm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="af-bm" d="M7 3.8h10a1 1 0 0 1 1 1v15.4l-6-4.1-6 4.1V4.8a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  reel: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="24" cy="14.5" r="3.6" fill="currentColor"/><circle cx="24" cy="33.5" r="3.6" fill="currentColor"/><circle cx="14.5" cy="24" r="3.6" fill="currentColor"/><circle cx="33.5" cy="24" r="3.6" fill="currentColor"/><circle cx="24" cy="24" r="1.8" fill="currentColor"/></svg>',
};

// --- View ------------------------------------------------------------------------------------
type Filter = { kind: 'all' } | { kind: 'saved' } | { kind: 'genre'; genre: string };

export function mountAllFilms(root: HTMLElement) {
  const host = document.createElement('div');
  host.className = 'af-host';
  root.appendChild(host);

  let open = false;
  let filter: Filter = { kind: 'all' };
  let returnFocus: HTMLElement | null = null;
  let closeTimer = 0;
  let queryTimer = 0;
  let dom: {
    backdrop: HTMLElement; modal: HTMLElement; input: HTMLInputElement; clear: HTMLButtonElement;
    chips: HTMLElement; chipsWrap: HTMLElement; grid: HTMLElement; body: HTMLElement; sub: HTMLElement; live: HTMLElement;
  } | null = null;

  const query = () => dom?.input.value ?? state.query;

  function matches(f: Film, q: string): boolean {
    if (filter.kind === 'saved' && !saved.has(f.id)) return false;
    if (filter.kind === 'genre' && !f.genres.includes(filter.genre)) return false;
    if (!q) return true;
    const hay = fold(`${f.title} ${f.genres.join(' ')}`);
    return fold(q).split(/\s+/).every((w) => hay.includes(w));
  }

  function chipHTML(): string {
    const isAll = filter.kind === 'all';
    const isSaved = filter.kind === 'saved';
    const g = filter.kind === 'genre' ? filter.genre : '';
    const chip = (key: string, label: string, n: number | null, on: boolean, extra = '') =>
      `<button type="button" class="af-chip${on ? ' is-on' : ''}" data-chip="${esc(key)}" aria-pressed="${on}"${extra}>${label}${n === null ? '' : `<span class="af-chip-n">${n}</span>`}</button>`;
    return chip('*', 'Alle', films.length, isAll)
      + chip('saved', `<span class="af-chip-ic">${I.bm}</span>Bewaard`, saved.size || null, isSaved, ' data-saved')
      + '<span class="af-chip-sep" aria-hidden="true"></span>'
      + genres.map((name) => chip(`g:${name}`, esc(name), genreCount.get(name)!, g === name)).join('');
  }

  function cardHTML(f: Film, i: number): string {
    const st = stats.get(f.id)!;
    const first = st.first.get(state.date);
    const isSel = f.id === state.filmId;
    const isSaved = saved.has(f.id);
    const label = `${f.title}. ${st.week} voorstellingen deze week. Score ${score(f.score)}. ${first ? `Eerste voorstelling ${dayLong(state.date)} om ${first}` : 'Geen voorstelling op deze dag'}.${isSel ? ' Nu gekozen.' : ''}`;
    return `<li class="af-item${isSel ? ' is-sel' : ''}${isSaved ? ' is-saved' : ''}" style="--i:${i}">
      <button type="button" class="af-card" data-pick="${f.id}" aria-label="${esc(label)}"${isSel ? ' aria-current="true"' : ''}>
        <span class="af-poster">
          <img src="${posterURL(f)}" alt="" width="400" height="600" decoding="async" draggable="false">
          <span class="af-hover" aria-hidden="true"><span class="af-score">${I.star}${score(f.score)}</span><span class="af-hover-meta">${duration(f.minutes)}${f.rating ? ` · ${f.rating === 'AL' ? 'AL' : `${esc(f.rating)}+`}` : ''}</span><span class="af-hover-cta">${isSel ? `${I.check}Gekozen` : `${I.play}Kies film`}</span></span>
          ${isSel ? `<span class="af-badge" aria-hidden="true" title="Gekozen">${I.check}</span>` : ''}
        </span>
        <span class="af-text" aria-hidden="true">
          <span class="af-title">${esc(f.title)}</span>
          <span class="af-count">${nf.format(st.week)} voorstellingen</span>
          <span class="af-meta">${I.clock}${first ? `vanaf ${first}` : 'niet op deze dag'}</span>
        </span>
      </button>
      <button type="button" class="af-save" data-save="${f.id}" aria-pressed="${isSaved}" aria-label="${isSaved ? `${esc(f.title)} niet meer bewaren` : `${esc(f.title)} bewaren`}" title="${isSaved ? 'Bewaard' : 'Bewaren'}">${I.bm}</button>
    </li>`;
  }

  function emptyHTML(q: string): string {
    if (filter.kind === 'saved' && !q) {
      return `<div class="af-empty" role="status"><span class="af-empty-ic">${I.bm}</span><h3>Nog niets bewaard</h3><p>Tik op het bladwijzertje op een poster om een film te bewaren. Je vindt hem dan hier terug.</p><button type="button" class="af-empty-btn" data-reset>Toon alle films</button></div>`;
    }
    const scope = filter.kind === 'genre' ? ` in ${esc(filter.genre)}` : filter.kind === 'saved' ? ' bij je bewaarde films' : '';
    const what = q ? `voor ‘${esc(q)}’${scope}` : scope.trim();
    return `<div class="af-empty" role="status"><span class="af-empty-ic">${I.reel}</span><h3>Geen films gevonden</h3><p>We vonden niets ${what}. Probeer een andere titel of een genre, zoals <button type="button" class="af-link" data-try="Komedie">Komedie</button> of <button type="button" class="af-link" data-try="Thriller">Thriller</button>.</p><button type="button" class="af-empty-btn" data-reset>Wis zoekopdracht</button></div>`;
  }

  function renderGrid() {
    if (!dom) return;
    const q = query();
    const list = ordered.filter((f) => matches(f, q));
    // Remember focus so a re-render never drops the keyboard user.
    const a = document.activeElement as HTMLElement | null;
    const focusKey = a && dom.grid.contains(a) ? (a.dataset.pick ? `[data-pick="${a.dataset.pick}"]` : a.dataset.save ? `[data-save="${a.dataset.save}"]` : null) : null;
    dom.grid.innerHTML = list.length ? `<ul class="af-grid" role="list">${list.map(cardHTML).join('')}</ul>` : emptyHTML(q);
    const filtered = list.length !== films.length;
    const weekShows = list.reduce((n, f) => n + stats.get(f.id)!.week, 0);
    const day = dateLabel(state.date, 'long').toLowerCase();
    dom.sub.innerHTML = (!list.length ? `<b>0</b> van ${films.length} films` : filtered
      ? `<b>${list.length}</b> van ${films.length} films · ${nf.format(weekShows)} voorstellingen deze week`
      : `<b>${films.length}</b> films · ${nf.format(totalShowings)} voorstellingen deze week`)
      + ` · tijden voor ${day}`;
    dom.live.textContent = list.length ? `${list.length} ${list.length === 1 ? 'film' : 'films'} gevonden` : 'Geen films gevonden';
    dom.clear.hidden = !dom.input.value;
    if (focusKey) {
      const again = dom.grid.querySelector<HTMLElement>(focusKey) ?? dom.grid.querySelector<HTMLElement>('.af-card');
      (again ?? dom.input).focus({ preventScroll: false });
    }
  }

  function renderChips() {
    if (!dom) return;
    const a = document.activeElement as HTMLElement | null;
    const key = a && dom.chips.contains(a) ? a.dataset.chip : undefined;
    const left = dom.chips.scrollLeft;
    dom.chips.innerHTML = chipHTML();
    dom.chips.scrollLeft = left;
    if (key) dom.chips.querySelector<HTMLElement>(`[data-chip="${CSS.escape(key)}"]`)?.focus();
    updateChipEdges();
  }

  function updateChipEdges() {
    if (!dom) return;
    const c = dom.chips;
    dom.chipsWrap.classList.toggle('can-l', c.scrollLeft > 2);
    dom.chipsWrap.classList.toggle('can-r', c.scrollLeft + c.clientWidth < c.scrollWidth - 2);
  }

  function setFilter(next: Filter) {
    filter = next;
    renderChips();
    renderGrid();
    dom?.body.scrollTo({ top: 0 });
  }

  function focusables(): HTMLElement[] {
    if (!dom) return [];
    return [...dom.modal.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]), input, [tabindex="0"]')]
      .filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function close() { if (state.overlay === 'films') set({ overlay: null }); }

  function build() {
    window.clearTimeout(closeTimer);
    returnFocus = (document.activeElement as HTMLElement | null) ?? null;
    filter = { kind: 'all' };
    host.innerHTML = `
      <div class="af-backdrop" data-close></div>
      <div class="af-wrap">
        <section class="af-modal" data-piece="alle-films" role="dialog" aria-modal="true" aria-labelledby="af-h" tabindex="-1">
          <header class="af-head">
            <div class="af-titlerow">
              <div class="af-titles">
                <h2 id="af-h" class="af-h">Alle films</h2>
                <p class="af-subrow"><span class="af-demo" title="${REAL_TIMES ? 'Echte films en tijden: de films met de meeste voorstellingen in Amsterdam' : REAL_FILMS ? 'Echte films en posters. Tijden en aantallen zijn voorbeelden' : 'Alle films, tijden en aantallen zijn verzonnen'}">${REAL_FILMS ? 'TEST' : 'DEMO'}</span><span class="af-sub"></span></p>
              </div>
              <kbd class="af-kbd" aria-hidden="true">Esc</kbd>
              <button type="button" class="af-close" data-close aria-label="Sluiten">${I.x}</button>
            </div>
            <div class="af-search">
              <span class="af-search-ic">${I.search}</span>
              <input type="search" class="af-input" placeholder="Zoek op film of genre…" aria-label="Zoek op film of genre" autocomplete="off" spellcheck="false" enterkeyhint="search">
              <button type="button" class="af-clear" aria-label="Zoekopdracht wissen" hidden>${I.x}</button>
            </div>
            <div class="af-chips-wrap">
              <button type="button" class="af-arrow af-arrow-l" tabindex="-1" aria-hidden="true">${I.chevL}</button>
              <div class="af-chips" role="group" aria-label="Filter op genre"></div>
              <button type="button" class="af-arrow af-arrow-r" tabindex="-1" aria-hidden="true">${I.chevR}</button>
            </div>
          </header>
          <div class="af-body"><div class="af-results"></div></div>
          <p class="af-live" aria-live="polite"></p>
        </section>
      </div>`;
    const m = host.querySelector<HTMLElement>('.af-modal')!;
    dom = {
      backdrop: host.querySelector('.af-backdrop')!, modal: m,
      input: m.querySelector('.af-input')!, clear: m.querySelector('.af-clear')!,
      chips: m.querySelector('.af-chips')!, chipsWrap: m.querySelector('.af-chips-wrap')!,
      grid: m.querySelector('.af-results')!, body: m.querySelector('.af-body')!,
      sub: m.querySelector('.af-sub')!, live: m.querySelector('.af-live')!,
    };
    dom.input.value = state.query;
    renderChips();
    renderGrid();
    host.classList.remove('is-closing');
    host.classList.add('is-open', 'is-intro');
    window.setTimeout(() => host.classList.remove('is-intro'), 700);
    document.documentElement.classList.add('af-lock');
    wire();
    // Focus into the modal: the search field on desktop, the dialog itself on touch (no surprise keyboard).
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse) m.focus({ preventScroll: true });
    else { dom.input.focus({ preventScroll: true }); dom.input.select(); }
    requestAnimationFrame(updateChipEdges);
  }

  function teardown() {
    if (!dom) return;
    dom = null;
    document.documentElement.classList.remove('af-lock');
    host.classList.remove('is-open', 'is-intro');
    host.classList.add('is-closing');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    closeTimer = window.setTimeout(() => { host.innerHTML = ''; host.classList.remove('is-closing'); }, reduce ? 0 : 160);
    const back = returnFocus && returnFocus.isConnected && returnFocus !== document.body ? returnFocus : document.getElementById('all-films');
    back?.focus({ preventScroll: true });
    returnFocus = null;
  }

  function moveInGrid(from: HTMLElement, key: string) {
    if (!dom) return false;
    const cards = [...dom.grid.querySelectorAll<HTMLElement>('.af-card')];
    const i = cards.indexOf(from);
    if (i < 0) return false;
    const ul = dom.grid.querySelector('.af-grid');
    const cols = ul ? getComputedStyle(ul).gridTemplateColumns.split(' ').filter(Boolean).length : 1;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -i, End: cards.length - 1 - i }[key];
    if (step === undefined) return false;
    const next = cards[Math.max(0, Math.min(cards.length - 1, i + step))];
    if (key === 'ArrowUp' && i < cols) { dom.input.focus(); return true; }
    next?.focus();
    next?.scrollIntoView({ block: 'nearest' });
    return true;
  }

  function wire() {
    if (!dom) return;
    const d = dom;
    d.input.addEventListener('input', () => {
      renderGrid();
      d.body.scrollTo({ top: 0 });
      window.clearTimeout(queryTimer);
      queryTimer = window.setTimeout(() => { if (state.query !== d.input.value) set({ query: d.input.value }); }, 200);
    });
    d.input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); d.grid.querySelector<HTMLElement>('.af-card')?.focus(); }
      if (e.key === 'Enter') {
        const cards = d.grid.querySelectorAll<HTMLElement>('[data-pick]');
        if (cards.length === 1) cards[0].click(); else cards[0]?.focus();
      }
    });
    d.clear.addEventListener('click', () => { d.input.value = ''; d.input.dispatchEvent(new Event('input')); d.input.focus(); });
    d.chips.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-chip]');
      if (!b) return;
      const k = b.dataset.chip!;
      const next: Filter = k === '*' ? { kind: 'all' } : k === 'saved' ? { kind: 'saved' } : { kind: 'genre', genre: k.slice(2) };
      const same = JSON.stringify(next) === JSON.stringify(filter);
      setFilter(same && next.kind !== 'all' ? { kind: 'all' } : next);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    d.chips.addEventListener('scroll', updateChipEdges, { passive: true });
    d.chipsWrap.querySelector('.af-arrow-l')!.addEventListener('click', () => d.chips.scrollBy({ left: -260, behavior: 'smooth' }));
    d.chipsWrap.querySelector('.af-arrow-r')!.addEventListener('click', () => d.chips.scrollBy({ left: 260, behavior: 'smooth' }));
    d.grid.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const save = t.closest<HTMLElement>('[data-save]');
      if (save) {
        const id = save.dataset.save!;
        if (saved.has(id)) saved.delete(id); else saved.add(id);
        persist();
        if (filter.kind === 'saved') renderGrid();
        else {
          const on = saved.has(id);
          const title = films.find((f) => f.id === id)?.title ?? '';
          save.setAttribute('aria-pressed', String(on));
          save.setAttribute('aria-label', on ? `${title} niet meer bewaren` : `${title} bewaren`);
          save.title = on ? 'Bewaard' : 'Bewaren';
          save.closest('.af-item')?.classList.toggle('is-saved', on);
          save.classList.remove('pop'); void save.offsetWidth; if (on) save.classList.add('pop');
          d.live.textContent = on ? `${title} bewaard` : `${title} niet meer bewaard`;
        }
        renderChips();
        return;
      }
      const pick = t.closest<HTMLElement>('[data-pick]');
      if (pick) { set({ filmId: pick.dataset.pick!, overlay: null }); return; }
      if (t.closest('[data-reset]')) { d.input.value = ''; filter = { kind: 'all' }; set({ query: '' }); renderChips(); renderGrid(); d.input.focus(); return; }
      const tryG = t.closest<HTMLElement>('[data-try]');
      if (tryG) { d.input.value = ''; setFilter({ kind: 'genre', genre: tryG.dataset.try! }); set({ query: '' }); d.input.focus(); }
    });
    d.grid.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      if (t.classList.contains('af-card') && moveInGrid(t, e.key)) e.preventDefault();
    });
    host.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-close]')) close(); });
    // Clicking on the empty area around the card closes too (but not a drag that started inside).
    let downOutside = false;
    host.querySelector('.af-wrap')!.addEventListener('pointerdown', (e) => { downOutside = e.target === e.currentTarget; });
    host.querySelector('.af-wrap')!.addEventListener('click', (e) => { if (downOutside && e.target === e.currentTarget) close(); });
    d.modal.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      const a = document.activeElement;
      if (e.shiftKey && (a === first || a === d.modal)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    });
  }

  // Keep focus inside while open, wherever it tries to go.
  document.addEventListener('focusin', (e) => {
    if (!dom || !open) return;
    if (!dom.modal.contains(e.target as Node)) (focusables()[0] ?? dom.modal).focus();
  });
  window.addEventListener('resize', () => { if (dom) updateChipEdges(); });

  subscribe((s, p) => {
    const want = s.overlay === 'films';
    if (want !== open) {
      open = want;
      if (open) build(); else teardown();
      return;
    }
    if (!open || !dom) return;
    if (s.query !== p.query && s.query !== dom.input.value) { dom.input.value = s.query; renderGrid(); }
    if (s.filmId !== p.filmId || s.date !== p.date) renderGrid();
  });
  if (state.overlay === 'films') { open = true; build(); }
}
