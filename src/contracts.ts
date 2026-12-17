// Module contracts between builders. Owned by the lead. Each builder implements its own module
// against these signatures and must not change another builder's files.
import type { Film, Hall } from './data/types';

/** three/hallView.ts — 3D builder */
export interface HallViewOptions {
  hall: Hall;
  filmId: string;           // decides the screen artwork
  occupied: Set<string>;    // seat ids sold (render people/heads there)
  seatId: string;           // camera sits in this seat
  mode: 'preview' | 'full'; // preview = side panel, full = fullscreen
}
export interface HallView {
  /** Move the camera to another seat. Must resolve within 1000 ms, when the camera has settled,
   *  and then dispatch window event 'mt:seat-settled' with detail { seatId } (tools/perf.cjs listens for it). */
  setSeat(seatId: string): Promise<void>;
  /** Swap hall / film / occupancy without recreating the renderer. */
  update(opts: Partial<HallViewOptions>): void;
  /** Re-parent the canvas into another container (preview <-> fullscreen) without a rebuild. */
  mount(container: HTMLElement, mode: 'preview' | 'full'): void;
  resize(): void;
  dispose(): void;
  /** Rolling average fps over the last second. */
  fps(): number;
}

/** posters/posters.ts — poster builder */
export interface PosterApi {
  posterSVG(film: Film): string;     // full SVG markup, viewBox 0 0 400 600 (2:3)
  posterURL(film: Film): string;     // cached data: URI of the same SVG
}

/** three/screenArt.ts — screen-art builder */
export interface ScreenArtApi {
  /** A painted frame for this film, 2.39:1, at least 2048 px wide. Cached. */
  screenArt(filmId: string): HTMLCanvasElement;
}

/* DOM hooks that tools/capture.cjs and tools/perf.cjs rely on. Keep them when you rebuild a view:
 *  - every showing row/card:        data-showing="<showing id>"   (click selects it)
 *  - every seat on the seat map:    data-seat="<seat id>"; taken seats get disabled or aria-disabled="true"
 *  - film page column root (#left): data-piece="voorstellingen"
 *  - all-films modal card:          data-piece="alle-films"
 *  - open zaalbeleving dropdown:    data-piece="filter-menu"   (shown when state.openMenu === 'exp')
 *  - right panel root (#right):     data-piece="stoelenkaart"
 *  - fullscreen 3D root:            data-piece="fullview"
 *  - window.__mt.set(patch) / window.__mt.get() must keep working (src/state.ts).
 */
