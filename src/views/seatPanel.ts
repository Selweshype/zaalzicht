// Right panel: 3D seat-view preview + seat facts + seat map. Owned by the Stoelenkaart builder.
// Built once per showing; a seat switch only touches the seats that changed, the fact cells and the 3D camera.
import './seatPanel.css';
import type { HallView } from '../contracts';
import { REAL_FILMS, REAL_TIMES, cinemaById, dateLabel, endTime, formatLabel, getOccupied, hallById, showingById } from '../data/demo';
import type { Hall, SeatInfo, Showing } from '../data/types';
import { bestSeat, seatsOf, seatVerdict } from '../hall/layout';
import { getHallView } from '../three/hallView';
import { set, state, subscribe } from '../state';

// --- icons (stroke, currentColor) --------------------------------------------------------------
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  cube: svg('<path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/>'),
  expand: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  move: svg('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
  eye: svg('<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  dist: svg('<path d="M3 12h18M6.5 8.5 3 12l3.5 3.5M17.5 8.5 21 12l-3.5 3.5M3 5v14M21 5v14" />'),
  up: svg('<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>'),
  down: svg('<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>'),
  side: svg('<path d="M12 21V4" stroke-dasharray="2.2 2.8"/><path d="M12 21 18.5 6"/><path d="M12 15.5a5.5 5.5 0 0 0 2.6-.7"/>'),
  gauge: svg('<path d="M3.8 16.5a8.5 8.5 0 1 1 16.4 0"/><path d="M12 15.2 16 10"/><circle cx="12" cy="15.6" r="1.2"/>'),
  users: svg('<circle cx="9" cy="8.2" r="3.1"/><path d="M3.2 19c.6-3.3 2.9-5 5.8-5s5.2 1.7 5.8 5"/><circle cx="17" cy="9.2" r="2.3"/><path d="M16.6 14c2.3.2 3.8 1.6 4.3 4"/>'),
  star: svg('<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>'),
  arrowR: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  info: svg('<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.5M12 7.6v.4"/>'),
  seat: svg('<path d="M6.5 11V6.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2V11"/><path d="M4.5 11h15v5h-15zM6.5 16v3.5M17.5 16v3.5"/>'),
  wheel: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ic-fill"><circle cx="11" cy="4.2" r="2"/><path d="M10 7.6h2v4h4.6l2.6 5.2-1.8.9-2-4.1H10.6a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M8.3 10.2v2.1a4.4 4.4 0 1 0 6.1 5.2l1.5 1.1a6.3 6.3 0 1 1-7.6-8.4z"/></svg>',
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
};

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const EUR = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
const dec1 = (n: number) => n.toFixed(1).replace('.', ',');

/** Free-seat tint by kijkscore: dim green (poor view) to bright mint (top view). */
function heatColor(score: number): string {
  const t = Math.max(0, Math.min(1, (score - 22) / 70));
  const lo = [66, 128, 98], mid = [84, 168, 124], hi = [190, 250, 214];
  const [a, b, u] = t < 0.5 ? [lo, mid, t * 2] : [mid, hi, (t - 0.5) * 2];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * u));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** One plain-language line about what you will see from this seat. */
function seatStory(s: SeatInfo): string {
  const size = s.hAngle >= 62 ? 'Het doek is breder dan je blikveld'
    : s.hAngle >= 46 ? 'Groot, meeslepend beeld'
    : s.hAngle >= 31 ? 'Het doek vult je blik precies goed'
    : 'Het doek oogt vrij klein';
  const side = s.offAxis < 4 ? 'recht voor het midden' : s.offAxis < 13 ? 'iets uit het midden' : 'flink schuin op het doek';
  const up = s.vAngle > 18 ? 'Je kijkt ver omhoog.' : s.vAngle > 8 ? 'Je kijkt licht omhoog.' : s.vAngle < -3 ? 'Je kijkt iets omlaag.' : 'Ontspannen kijkhoogte.';
  return `${size}, ${side}. ${up}`;
}

const verdictClass = (score: number) => (score >= 75 ? 'v-good' : score >= 60 ? 'v-ok' : 'v-bad');
const KIND_NL: Record<string, string> = { premium: 'Premium', love: 'Loveseat', wheelchair: 'Rolstoelplek' };

interface Ctx {
  showing: Showing;
  hall: Hall;
  occ: Set<string>;
  seats: SeatInfo[];
  byId: Map<string, SeatInfo>;
  rows: SeatInfo[][];               // by rowIndex, left to right
  segs: SeatInfo[][][];             // per row: runs of seats without an aisle in between
  btn: Map<string, HTMLButtonElement>;
  rowEl: HTMLElement[];
  best: Set<string>;
  free: number;
}

export function mountSeatPanel(el: HTMLElement) {
  el.dataset.piece = 'stoelenkaart';
  el.innerHTML = `
  <div class="sp">
    <div class="sp-show" aria-live="polite"></div>
    <div class="sp-stage">
      <div class="sp-canvas"></div>
      <div class="sp-chip sp-tag">${I.cube}<span class="sp-tagname">3D-stoelzicht${REAL_TIMES ? ' · voorbeeldzaal' : ''}</span><span class="sp-tagseat" aria-hidden="true"></span></div>
      <button class="sp-fs" type="button" aria-label="3D-zicht op volledig scherm" title="Volledig scherm">${I.expand}</button>
      <div class="sp-chip sp-hint">${I.move}<span>Sleep om rond te kijken</span></div>
      <div class="sp-nogl" hidden>3D-zicht is niet beschikbaar in deze browser.</div>
    </div>
    <div class="sp-seat">
      <div class="sp-titlerow">
        <h2 class="sp-title"></h2>
        <span class="sp-verdict"></span>
      </div>
      <p class="sp-story"></p>
      <ul class="sp-facts">
        <li data-f="h"><i>${I.eye}</i><b></b><span>beeldhoek</span></li>
        <li data-f="d"><i>${I.dist}</i><b></b><span>tot het doek</span></li>
        <li data-f="v"><i>${I.up}</i><b></b><span></span></li>
        <li data-f="o"><i>${I.side}</i><b></b><span></span></li>
        <li data-f="s" class="sp-score"><i>${I.gauge}</i><b></b><span>kijkscore</span><em class="sp-bar"><s></s></em></li>
      </ul>
    </div>
    <section class="sp-mapsec" aria-label="Stoelenkaart">
      <div class="sp-maphead">
        <h3>Stoelenkaart</h3><span class="sp-free"></span>
        <span class="sp-grow"></span>
        <button class="sp-heat" type="button" aria-pressed="true" title="Kleur vrije stoelen naar kijkscore"><span class="sp-ramp"></span>Kijkscore</button>
        <div class="sp-party" role="radiogroup" aria-label="Aantal personen">${I.users}${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" role="radio" data-n="${n}" aria-label="${n} ${n === 1 ? 'persoon' : 'personen'}">${n}</button>`).join('')}</div>
      </div>
      <div class="sp-map heat">
        <div class="sp-screen"><svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true"><path class="glow" d="M1 12 Q50 1 99 12 L99 14 L1 14 Z"/><path class="arc" d="M1 12 Q50 1 99 12" vector-effect="non-scaling-stroke"/></svg><span class="sp-screenlbl"></span></div>
        <div class="sp-rows" role="group"></div>
        <div class="sp-tip" hidden></div>
      </div>
      <div class="sp-legend"></div>
    </section>
    <div class="sp-actions">
      <button type="button" data-act="front">${I.up}<span>Rij naar voren</span></button>
      <button type="button" data-act="best" class="sp-bestbtn">${I.star}<span>Beste vrije plek</span></button>
      <button type="button" data-act="back">${I.down}<span>Rij naar achteren</span></button>
    </div>
    <div class="sp-foot">
      <p class="sp-disc">${I.info}<span>Kijkhoeken en afstanden zijn schattingen. <b>${REAL_FILMS ? 'TEST' : 'DEMO'}</b>: ${REAL_TIMES ? 'film, bioscoop en tijd zijn echt; de zaal en stoelen zijn een voorbeeld.' : REAL_FILMS ? 'de film is echt; bioscoop, tijd, prijs en stoelen zijn voorbeelden.' : 'stoelen, tijden en prijzen zijn verzonnen.'}</span></p>
      <p class="sp-price"><b></b><span></span></p>
      <button type="button" class="sp-cta" aria-haspopup="dialog" aria-expanded="false">Naar tickets ${I.arrowR}</button>
      <div class="sp-demo" role="dialog" aria-modal="false" aria-labelledby="sp-demo-t" hidden>
        <div class="sp-demo-h"><span class="sp-demo-badge">${REAL_FILMS ? 'TEST' : 'DEMO'}</span><b id="sp-demo-t">${REAL_TIMES ? 'Tickets koop je bij de bioscoop' : 'Geen echte tickets'}</b><button type="button" class="sp-demo-x" aria-label="Sluiten">${I.x}</button></div>
        <p>${REAL_TIMES ? 'De zaal en je stoel hier zijn een voorbeeld en worden niet gereserveerd. Je echte stoel kies je op de site van de bioscoop.' : `Dit is een ${REAL_FILMS ? 'testversie' : 'demo'}. Er wordt niets verkocht of gereserveerd en je betaalt niets.`}</p>
        <p class="sp-demo-pick"></p>
        ${REAL_TIMES ? `<a class="sp-demo-link" target="_blank" rel="noopener noreferrer">Open de ticketpagina ${I.arrowR}</a>` : ''}
        <button type="button" class="sp-demo-ok">${REAL_TIMES ? 'Sluiten' : 'Begrepen'}</button>
      </div>
    </div>
  </div>`;

  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as unknown as T;
  const showEl = q('.sp-show'), stage = q('.sp-stage'), canvasHost = q('.sp-canvas'), noGl = q('.sp-nogl');
  const tagSeat = q('.sp-tagseat');
  const titleEl = q('.sp-title'), verdictEl = q('.sp-verdict'), storyEl = q('.sp-story');
  const fact = (k: string) => ({ b: q(`[data-f="${k}"] b`), span: q(`[data-f="${k}"] span`), li: q(`[data-f="${k}"]`) });
  const fH = fact('h'), fD = fact('d'), fV = fact('v'), fO = fact('o'), fS = fact('s');
  const scoreBar = q('.sp-bar s');
  const map = q('.sp-map'), rowsEl = q('.sp-rows'), tip = q('.sp-tip'), screenEl = q('.sp-screen'), screenLbl = q('.sp-screenlbl');
  const freeEl = q('.sp-free'), legend = q('.sp-legend'), heatBtn = q<HTMLButtonElement>('.sp-heat');
  const partyBtns = [...el.querySelectorAll<HTMLButtonElement>('.sp-party [data-n]')];
  const btnFront = q<HTMLButtonElement>('[data-act="front"]'), btnBack = q<HTMLButtonElement>('[data-act="back"]'), btnBest = q<HTMLButtonElement>('[data-act="best"]');
  const priceB = q('.sp-price b'), priceS = q('.sp-price span'), cta = q<HTMLButtonElement>('.sp-cta'), demo = q('.sp-demo'), demoPick = q('.sp-demo-pick');

  let ctx: Ctx | null = null;
  let view: HallView | null = null;
  let lastSent: string | null = null;
  let heat = true;
  let group: string[] = [];          // seats currently drawn as selected
  let primary: string | null = null;  // seat the 3D camera sits in
  let pendingGroup: string[] | null = null;
  let groupShort = false;             // party did not fit next to each other

  // --- seat geometry helpers ---------------------------------------------------------------------
  const isFree = (s: SeatInfo) => !!ctx && !ctx.occ.has(s.id);
  function windowsIn(rowIndex: number, n: number, noWheel = false): SeatInfo[][] {
    const out: SeatInfo[][] = [];
    if (!ctx) return out;
    for (const seg of ctx.segs[rowIndex]) {
      for (let i = 0; i + n <= seg.length; i++) {
        const w = seg.slice(i, i + n);
        if (w.every((s) => isFree(s) && !(noWheel && s.kind === 'wheelchair'))) out.push(w);
      }
    }
    return out;
  }
  const centerX = (w: SeatInfo[]) => w.reduce((a, s) => a + s.x, 0) / w.length;
  const avgScore = (w: SeatInfo[]) => w.reduce((a, s) => a + s.score, 0) / w.length;
  const closestTo = (w: SeatInfo[], x: number) => w.reduce((a, s) => (Math.abs(s.x - x) < Math.abs(a.x - x) ? s : a));

  function groupAround(seat: SeatInfo, n: number, prev: string[]): string[] | null {
    if (n <= 1) return [seat.id];
    const prevSet = new Set(prev);
    const ws = windowsIn(seat.rowIndex, n).filter((w) => w.some((s) => s.id === seat.id));
    if (!ws.length) return null;
    ws.sort((a, b) =>
      b.filter((s) => prevSet.has(s.id)).length - a.filter((s) => prevSet.has(s.id)).length ||
      Math.abs(centerX(a) - seat.x) - Math.abs(centerX(b) - seat.x) ||
      avgScore(b) - avgScore(a));
    return ws[0].map((s) => s.id);
  }

  /** Nearest block of n free seats, searching this row first, then rows further away. */
  function nearestBlock(from: SeatInfo, n: number, dir: 0 | 1 | -1 = 0): SeatInfo[] | null {
    if (!ctx) return null;
    const order: number[] = [];
    const R = ctx.rows.length;
    if (dir === 0) {
      order.push(from.rowIndex);
      for (let d = 1; d < R; d++) { if (from.rowIndex - d >= 0) order.push(from.rowIndex - d); if (from.rowIndex + d < R) order.push(from.rowIndex + d); }
    } else for (let r = from.rowIndex + dir; r >= 0 && r < R; r += dir) order.push(r);
    const gx = group.length ? centerX(group.map((id) => ctx!.byId.get(id)!).filter(Boolean)) : from.x;
    for (const r of order) {
      const ws = windowsIn(r, n);
      if (!ws.length) continue;
      ws.sort((a, b) => Math.abs(centerX(a) - gx) - Math.abs(centerX(b) - gx) || avgScore(b) - avgScore(a));
      return ws[0];
    }
    return null;
  }

  function bestBlock(n: number): SeatInfo[] | null {
    if (!ctx) return null;
    if (n <= 1) { const b = bestSeat(ctx.hall, ctx.occ); return b ? [b] : null; }
    let best: SeatInfo[] | null = null, bs = -1;
    for (let r = 0; r < ctx.rows.length; r++) for (const w of windowsIn(r, n, true)) { const a = avgScore(w); if (a > bs) { bs = a; best = w; } }
    return best;
  }

  function choose(seatId: string, block?: SeatInfo[] | null) {
    pendingGroup = block ? block.map((s) => s.id) : null;
    if (seatId === state.seatId) { pendingGroup && applyGroup(pendingGroup, seatId, false); pendingGroup = null; return; }
    set({ seatId });
  }

  // --- build per showing ----------------------------------------------------------------------------
  function buildShowing() {
    const s = state.showingId ? showingById(state.showingId) : undefined;
    const found = s ? hallById(s.hallId) : undefined;
    el.classList.toggle('sp-empty', !s || !found);
    if (!s || !found) { ctx = null; showEl.textContent = 'Kies links een voorstelling'; rowsEl.innerHTML = ''; return; }
    const hall = found.hall;
    const occ = getOccupied(s);
    const seats = seatsOf(hall);
    const rows: SeatInfo[][] = hall.rows.map(() => []);
    for (const x of seats) rows[x.rowIndex].push(x);
    rows.forEach((r) => r.sort((a, b) => a.x - b.x));
    const sw = hall.seatWidth;
    const segs = rows.map((r) => {
      const out: SeatInfo[][] = [];
      let cur: SeatInfo[] = [];
      for (const x of r) { if (cur.length && x.x - cur[cur.length - 1].x > sw * 1.5) { out.push(cur); cur = []; } cur.push(x); }
      if (cur.length) out.push(cur);
      return out;
    });
    const freeSeats = seats.filter((x) => !occ.has(x.id));
    // "Beste plekken": the top free seats, within a few points of the best one.
    const ranked = freeSeats.filter((x) => x.kind !== 'wheelchair').sort((a, b) => b.score - a.score);
    const top = ranked[0]?.score ?? 0;
    const best = new Set(ranked.filter((x) => x.score >= top - 4).slice(0, 10).map((x) => x.id));
    ctx = { showing: s, hall, occ, seats, byId: new Map(seats.map((x) => [x.id, x])), rows, segs, btn: new Map(), rowEl: [], best, free: freeSeats.length };

    // Header
    const cin = cinemaById(s.cinemaId);
    showEl.classList.toggle('is-real', REAL_TIMES);
    showEl.innerHTML = `${formatLabel(s) ? `<span class="sp-fmt">${formatLabel(s)}</span>` : ''}<b>${esc(cin?.name ?? '')}</b><span class="sp-sep">·</span><span>${esc(hall.name)}</span><span class="sp-grow"></span><span class="sp-when">${dateLabel(s.date, 'short')} · <b>${s.time}</b>–${endTime(s)}</span>`;
    freeEl.textContent = REAL_TIMES ? 'voorbeeldzaal' : `${ctx.free} vrij`;

    // Map
    const minX = Math.min(...seats.map((x) => x.x)), maxX = Math.max(...seats.map((x) => x.x));
    const units = (maxX - minX) / sw + 1;
    map.style.setProperty('--units', units.toFixed(3));
    const screenFrac = Math.min(1.06, hall.screen.width / (units * sw));
    screenEl.style.setProperty('--sw', String(screenFrac));
    screenLbl.innerHTML = `DOEK <span>${Number.isInteger(hall.screen.width) ? hall.screen.width : dec1(hall.screen.width)} m breed</span>`;
    const kinds = new Set<string>();
    rowsEl.innerHTML = rows.map((r, ri) => {
      const label = hall.rows[ri].label;
      const cells = r.map((x) => {
        const taken = occ.has(x.id);
        if (x.kind !== 'standard') kinds.add(x.kind);
        const love = x.kind === 'love' ? (x.number % 2 ? ' love-l' : ' love-r') : '';
        const cls = `st k-${x.kind}${love}${taken ? ' is-taken' : ''}${!taken && best.has(x.id) ? ' is-best' : ''}`;
        const lbl = `Rij ${x.row}, stoel ${x.number}${KIND_NL[x.kind] ? `, ${KIND_NL[x.kind]}` : ''}, ${taken ? 'bezet' : `kijkscore ${x.score}`}`;
        return `<button type="button" class="${cls}" data-seat="${x.id}" style="--u:${((x.x - minX) / sw).toFixed(3)};--h:${heatColor(x.score)}" tabindex="-1" aria-label="${lbl}"${taken ? ' disabled' : ''}>${x.kind === 'wheelchair' ? I.wheel : ''}</button>`;
      }).join('');
      return `<div class="sp-row" data-row="${ri}"><span class="sp-rl">${label}</span><div class="sp-track">${cells}</div><span class="sp-rl">${label}</span></div>`;
    }).join('');
    rowsEl.querySelectorAll<HTMLButtonElement>('[data-seat]').forEach((b) => ctx!.btn.set(b.dataset.seat!, b));
    ctx.rowEl = [...rowsEl.querySelectorAll<HTMLElement>('.sp-row')];

    // Legend: only what this hall has
    const sw2 = (c: string, inner = '') => `<i class="lg ${c}">${inner}</i>`;
    legend.innerHTML = [
      `<span>${sw2('st is-sel is-primary')}Jouw plek</span>`,
      `<span class="lg-free">${sw2('st lg-ramp')}${sw2('st lg-flat')}Vrij<em class="lg-heatnote"> · lichter = beter zicht</em></span>`,
      `<span>${sw2('st is-taken')}Bezet</span>`,
      `<span>${sw2('st is-best')}Beste plekken</span>`,
      kinds.has('premium') ? `<span>${sw2('st k-premium')}Premium</span>` : '',
      kinds.has('love') ? `<span>${sw2('st k-love love-l')}${sw2('st k-love love-r')}Loveseat</span>` : '',
      kinds.has('wheelchair') ? `<span>${sw2('st k-wheelchair', I.wheel)}Rolstoelplek</span>` : '',
    ].join('');

    group = []; primary = null;
    renderSeat();
    sync3D(true);
  }

  // --- scrollable map on narrow screens: fade cues + keep the chosen seat visible ----------------
  function updateFades() {
    const max = map.scrollWidth - map.clientWidth;
    map.classList.toggle('fade-l', map.scrollLeft > 4);
    map.classList.toggle('fade-r', max > 4 && map.scrollLeft < max - 4);
  }
  function scrollSeatIntoView() {
    if (state.view === 'full') return; // hidden behind the 3D view; done when it closes
    const b = primary && ctx ? ctx.btn.get(primary) : null;
    if (b && map.scrollWidth > map.clientWidth + 4) {
      const mr = map.getBoundingClientRect(), br = b.getBoundingClientRect();
      map.scrollTo({ left: map.scrollLeft + (br.left - mr.left) - (mr.width - br.width) / 2, behavior: 'smooth' });
    }
    updateFades();
  }
  map.addEventListener('scroll', updateFades, { passive: true });
  window.addEventListener('resize', updateFades);

  // --- per seat (cheap) -------------------------------------------------------------------------------
  function applyGroup(ids: string[], prim: string, animate = true) {
    if (!ctx) return;
    const next = new Set(ids);
    for (const id of group) if (!next.has(id)) ctx.btn.get(id)?.classList.remove('is-sel');
    for (const id of ids) ctx.btn.get(id)?.classList.add('is-sel');
    if (primary !== prim) {
      const old = primary ? ctx.btn.get(primary) : null;
      if (old) { old.classList.remove('is-primary'); old.tabIndex = -1; old.removeAttribute('aria-current'); }
      const nb = ctx.btn.get(prim);
      if (nb) { nb.classList.add('is-primary'); nb.tabIndex = 0; nb.setAttribute('aria-current', 'true'); if (!animate) nb.style.animation = 'none'; else nb.style.animation = ''; }
      const oldRow = primary ? ctx.byId.get(primary)?.rowIndex : undefined;
      const newRow = ctx.byId.get(prim)?.rowIndex;
      if (oldRow !== undefined) ctx.rowEl[oldRow]?.classList.remove('is-cur');
      if (newRow !== undefined) ctx.rowEl[newRow]?.classList.add('is-cur');
    }
    group = ids; primary = prim;
    updateSummary();
  }

  function renderSeat() {
    partyBtns.forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.n) === state.party)));
    if (!ctx) return;
    const seat = state.seatId ? ctx.byId.get(state.seatId) : undefined;
    if (!seat) {
      titleEl.textContent = 'Kies een stoel';
      return;
    }
    // Group for the party
    let ids: string[] | null = null;
    if (pendingGroup && pendingGroup.includes(seat.id)) ids = pendingGroup;
    else ids = groupAround(seat, state.party, group);
    pendingGroup = null;
    groupShort = !ids;
    applyGroup(ids ?? [seat.id], seat.id);

    // Facts (for the seat the camera sits in)
    verdictEl.textContent = seatVerdict(seat);
    verdictEl.className = `sp-verdict ${verdictClass(seat.score)}`;
    storyEl.classList.toggle('is-warn', groupShort && state.party > 1);
    storyEl.textContent = groupShort && state.party > 1 ? `Hier zijn geen ${state.party} stoelen naast elkaar vrij. Kies een andere rij of minder personen.` : seatStory(seat);
    fH.b.textContent = `${Math.round(seat.hAngle)}°`;
    fD.b.textContent = `${dec1(seat.distance)} m`;
    const v = Math.round(seat.vAngle);
    fV.b.textContent = `${Math.abs(v)}°`;
    fV.span.textContent = v >= 0 ? 'omhoog kijken' : 'omlaag kijken';
    fV.li.querySelector('i')!.innerHTML = v >= 0 ? I.up : I.down;
    const off = seat.offAxis;
    fO.b.textContent = off < 3 ? 'Midden' : `${Math.round(off)}°`;
    fO.span.textContent = off < 3 ? 'voor het doek' : 'schuin zicht';
    fO.li.classList.toggle('is-mid', off < 3);
    fS.b.innerHTML = `${seat.score}<small>/100</small>`;
    fS.li.style.setProperty('--h', heatColor(seat.score));
    scoreBar.style.width = `${seat.score}%`;

    // Row buttons
    const n = Math.max(1, state.party);
    btnFront.disabled = !nearestBlock(seat, n, -1);
    btnBack.disabled = !nearestBlock(seat, n, 1);
    const edge = (b: HTMLButtonElement, why: string) => { if (b.disabled) { b.title = why; b.setAttribute('aria-label', `${b.textContent?.trim()} (niet beschikbaar: ${why})`); } else { b.title = ''; b.removeAttribute('aria-label'); } };
    edge(btnFront, n > 1 ? 'Voorste rij bereikt, of geen aaneengesloten vrije stoelen voor je gezelschap' : 'Voorste rij bereikt');
    edge(btnBack, n > 1 ? 'Achterste rij bereikt, of geen aaneengesloten vrije stoelen voor je gezelschap' : 'Achterste rij bereikt');
    scrollSeatIntoView();
    const bb = bestBlock(n);
    btnBest.classList.toggle('is-on', !!bb && bb.some((x) => x.id === seat.id) && group.length === bb.length && bb.every((x) => group.includes(x.id)));

    sendSeat(seat.id);
  }

  function updateSummary() {
    if (!ctx || !primary) return;
    const seats = group.map((id) => ctx!.byId.get(id)!).filter(Boolean).sort((a, b) => a.number - b.number);
    const row = seats[0]?.row ?? '';
    const nums = seats.map((s) => s.number);
    const stoel = nums.length > 1 ? `stoelen ${nums[0]}–${nums[nums.length - 1]}` : `stoel ${nums[0]}`;
    const total = EUR.format(ctx.showing.price * seats.length);
    titleEl.textContent = nums.length > 1 ? `Rij ${row} · Stoelen ${nums[0]}–${nums[nums.length - 1]}` : `Rij ${row} · Stoel ${nums[0]}`;
    // Phones: the 3D view stays in sight without the title, so the chosen seat is written on it.
    tagSeat.textContent = `${titleEl.textContent}${REAL_TIMES ? ' · voorbeeldzaal' : ` · ${seats[0]?.score ?? ''}/100`}`;
    if (REAL_TIMES) {
      const show = ctx.showing, link = q<HTMLAnchorElement>('.sp-demo-link');
      priceB.textContent = `${seats.length} ${seats.length === 1 ? 'stoel' : 'stoelen'}`;
      priceS.textContent = show.soldOut ? 'uitverkocht' : 'prijs: zie bioscoop';
      demoPick.innerHTML = `<b>${esc(cinemaById(show.cinemaId)?.name ?? '')}, ${esc(ctx.hall.name)}</b> · ${dateLabel(show.date, 'short')} ${show.time}${show.spoken ? ` · ${esc(show.spoken)}` : ''}${show.soldOut ? ' · <b>uitverkocht</b>' : ''}`;
      link.hidden = !show.ticketUrl;
      if (show.ticketUrl) link.href = show.ticketUrl;
      return;
    }
    priceB.textContent = total;
    priceS.textContent = `${seats.length} ${seats.length === 1 ? 'stoel' : 'stoelen'} · demoprijs`;
    const cin = cinemaById(ctx.showing.cinemaId)?.name ?? '';
    demoPick.innerHTML = `Je keuze: <b>${cin}, ${ctx.hall.name}</b> · ${dateLabel(ctx.showing.date, 'short')} ${ctx.showing.time} · <b>Rij ${row}, ${stoel}</b> · ${total} (demoprijs)`;
  }

  // --- 3D preview ------------------------------------------------------------------------------------
  function sync3D(remount: boolean) {
    if (!ctx || !state.seatId || state.view === 'full') return;
    const opts = { hall: ctx.hall, filmId: ctx.showing.filmId, occupied: ctx.occ, seatId: state.seatId, mode: 'preview' as const };
    try {
      if (!view || remount) view = getHallView(canvasHost, opts);
      noGl.hidden = true;
      lastSent = null;
      sendSeat(state.seatId);
    } catch (e) {
      console.warn('3D preview unavailable', e);
      noGl.hidden = false;
    }
  }
  function sendSeat(id: string) {
    if (!view || id === lastSent) return;
    lastSent = id;
    view.setSeat(id).catch(() => { /* camera interrupted by a newer seat */ });
  }

  // --- events ------------------------------------------------------------------------------------------
  map.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-seat]');
    if (!b || b.disabled || !ctx) return;
    const seat = ctx.byId.get(b.dataset.seat!);
    if (!seat) return;
    if (state.party > 1 && seat.id === state.seatId) return;
    choose(seat.id);
  });

  map.addEventListener('keydown', (e) => {
    if (!ctx || !state.seatId) return;
    const cur = ctx.byId.get(state.seatId);
    if (!cur) return;
    let target: SeatInfo | null = null, block: SeatInfo[] | null = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const row = ctx.rows[cur.rowIndex];
      const step = e.key === 'ArrowLeft' ? -1 : 1;
      for (let i = row.indexOf(cur) + step; i >= 0 && i < row.length; i += step) if (isFree(row[i])) { target = row[i]; break; }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      block = nearestBlock(cur, Math.max(1, state.party), e.key === 'ArrowUp' ? -1 : 1);
      if (!block && state.party > 1) block = nearestBlock(cur, 1, e.key === 'ArrowUp' ? -1 : 1);
      if (block) target = closestTo(block, cur.x);
    } else return;
    e.preventDefault();
    if (!target) return;
    choose(target.id, block && block.length > 1 ? block : null);
    ctx.btn.get(target.id)?.focus();
  });

  // Hover / focus: show this seat's score
  const showTip = (b: HTMLElement | null) => {
    if (!b || !ctx) { tip.hidden = true; return; }
    const s = ctx.byId.get(b.dataset.seat!);
    if (!s) return;
    const taken = ctx.occ.has(s.id);
    tip.innerHTML = `<b>Rij ${s.row} · Stoel ${s.number}</b>${KIND_NL[s.kind] ? ` <em>${KIND_NL[s.kind]}</em>` : ''}<br>${taken ? 'Bezet' : `Kijkscore <b style="color:${heatColor(s.score)}">${s.score}</b> · ${seatVerdict(s)}`}`;
    const mr = map.getBoundingClientRect(), br = b.getBoundingClientRect();
    tip.style.left = `${br.left - mr.left + map.scrollLeft + br.width / 2}px`;
    tip.style.top = `${br.top - mr.top + map.scrollTop - 6}px`;
    tip.hidden = false;
  };
  map.addEventListener('pointerover', (e) => showTip((e.target as HTMLElement).closest<HTMLElement>('[data-seat]')));
  map.addEventListener('pointerleave', () => showTip(null));
  map.addEventListener('focusin', (e) => showTip((e.target as HTMLElement).closest<HTMLElement>('[data-seat]')));
  map.addEventListener('focusout', () => showTip(null));

  heatBtn.addEventListener('click', () => {
    heat = !heat;
    map.classList.toggle('heat', heat);
    legend.classList.toggle('heat', heat);
    heatBtn.setAttribute('aria-pressed', String(heat));
  });
  legend.classList.add('heat');

  partyBtns.forEach((b) => b.addEventListener('click', () => {
    const n = Number(b.dataset.n);
    if (!ctx || !state.seatId) { set({ party: n }); return; }
    const cur = ctx.byId.get(state.seatId)!;
    let block: SeatInfo[] | null = null;
    if (n > 1 && !groupAround(cur, n, group)) block = nearestBlock(cur, n, 0);
    if (block) { pendingGroup = block.map((s) => s.id); set({ party: n, seatId: closestTo(block, cur.x).id }); }
    else set({ party: n });
  }));

  btnBest.addEventListener('click', () => {
    const bb = bestBlock(Math.max(1, state.party));
    if (!bb) return;
    const top = bb.reduce((a, s) => (s.score > a.score ? s : a));
    choose(top.id, bb.length > 1 ? bb : null);
  });
  const rowStep = (dir: 1 | -1) => {
    if (!ctx || !state.seatId) return;
    const cur = ctx.byId.get(state.seatId)!;
    const block = nearestBlock(cur, Math.max(1, state.party), dir);
    if (block) choose(closestTo(block, cur.x).id, block.length > 1 ? block : null);
  };
  btnFront.addEventListener('click', () => rowStep(-1));
  btnBack.addEventListener('click', () => rowStep(1));

  q('.sp-fs').addEventListener('click', () => set({ view: 'full' }));

  // DEMO notice instead of a checkout
  const openDemo = (open: boolean) => {
    demo.hidden = !open;
    cta.setAttribute('aria-expanded', String(open));
    if (open) q<HTMLButtonElement>('.sp-demo-ok').focus();
  };
  cta.addEventListener('click', (e) => { e.stopPropagation(); openDemo(demo.hidden); });
  q('.sp-demo-ok').addEventListener('click', () => { openDemo(false); cta.focus(); });
  q('.sp-demo-x').addEventListener('click', () => { openDemo(false); cta.focus(); });
  document.addEventListener('click', (e) => { if (!demo.hidden && !demo.contains(e.target as Node)) openDemo(false); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !demo.hidden) { openDemo(false); cta.focus(); } });

  // --- state ---------------------------------------------------------------------------------------------
  subscribe((s, p) => {
    if (s.showingId !== p.showingId) buildShowing();
    else if (s.seatId !== p.seatId || s.party !== p.party) renderSeat();
    if (p.view === 'full' && s.view === 'page') queueMicrotask(() => { scrollSeatIntoView(); sync3D(true); });
  });
  void stage;
  buildShowing();
}
