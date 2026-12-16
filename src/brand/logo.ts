// Logo for "movie time". Owned by the Voorstellingen builder.
// Mark: a stopwatch in marquee gold with a play triangle cut into its face (movie + time).
// Wordmark: lowercase "movie time", heavy "movie", lighter "time".

/** The mark on its own (square, 28 units). */
export function logoMark(size = 28): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true" focusable="false">${MARK}</svg>`;
}

const MARK = `
  <rect x="11" y="0.6" width="6" height="3.4" rx="1.3" fill="var(--accent)"/>
  <rect x="13" y="3" width="2" height="2.6" fill="var(--accent)"/>
  <path d="M21.6 5.6l1.9-1.9a1 1 0 0 1 1.4 1.4L23 7z" fill="var(--accent)"/>
  <circle cx="14" cy="16" r="11.4" fill="var(--accent)"/>
  <path d="M11.4 10.9v10.2a.9.9 0 0 0 1.35.78l8.6-5.1a.9.9 0 0 0 0-1.56l-8.6-5.1a.9.9 0 0 0-1.35.78z" fill="var(--bg)"/>
  <path d="M14 6.4v1.9M23.6 16h-1.9M14 25.6v-1.9M4.4 16h1.9" stroke="var(--bg)" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>`;

/** Mark plus wordmark, sized by height (default 28 px). */
export function logoSVG(height = 28): string {
  const w = Math.round((WIDTH * height) / 28);
  return `<svg class="mt-logo" width="${w}" height="${height}" viewBox="0 0 ${WIDTH} 28" role="img" aria-label="movie time">
  ${MARK}
  <text x="35" y="21" fill="var(--ink)" font-family="'Inter Tight', system-ui, sans-serif" font-size="21" letter-spacing="-0.6"><tspan font-weight="800">movie</tspan><tspan font-weight="500" fill="var(--ink-2)" dx="5">time</tspan></text>
</svg>`;
}

const WIDTH = 140;
