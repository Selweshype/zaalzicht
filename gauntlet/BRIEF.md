# movie time — builder brief (read fully before you touch code)

**What we build.** *movie time*: a Dutch web app. You pick a film, compare showings in Amsterdam,
click a seat and see the screen in 3D from that seat. All data is demo data and the UI says so
clearly (a visible **DEMO** label; never pretend times, prices or seats are real).

**The bar.** A real app shown in six phone-photographed screenshots, cropped in `gauntlet/bar/bar-1.png` …
`bar-6.png`. Open the bar image for your piece with the Read tool and study it directly, not from memory.
A separate harsh critic puts our screenshot next to the bar **blind** (random A/B, labels stripped) and
picks the better one. Photo quality of the bar does not count. **Layout, clarity and 3D realism do.**
We keep looping until the critic picks ours. Beating the bar means being clearly better on those three
things, not copying it: do not copy its branding, name ("Zaalzicht"), logo, colours one-to-one, its
screen artwork (red eclipse + cloaked figure) or its posters. Use the bar as the standard to beat.

| piece | bar | what it shows |
|---|---|---|
| voorstellingen | bar-1 | header (logo, location, search), big film title + meta + actions, filter chips, "Voorstellingen 95" list of showing cards (hall thumbnail, cinema, hall + format badges, seats free, start/end time), selected card highlighted |
| alle-films | bar-2 | "Alle films" modal: search field, dense poster grid (5–6 across), title + "N voorstellingen", bookmark icon on posters |
| filter | bar-3 | "Zaalbeleving" dropdown open: title, "Wis keuze", rows with checkbox + name + one-line hint + count, big CTA "Toon 95 voorstellingen" |
| stoelenkaart | bar-4 | right panel: 3D seat-view preview on top ("3D-stoelzicht", "Sleep om rond te kijken", fullscreen icon), seat title "Rij 8 · Stoel 13" + "Schuin zicht · 7° omhoog", seat map with DOEK (screen) arc, row numbers both sides, legend, "Beste plek", "Rij naar voren / Naar achteren", "48° beeldhoek", "18,2 m tot doek", disclaimer, CTA "Naar tickets" |
| achterin | bar-5 | fullscreen 3D from a back row: screen with art, rows of seats in front, ceiling with downlights, side walls with light strips, "Terug naar het doek" control |
| vooraan | bar-6 | fullscreen 3D from the front row: screen fills the view, looking up, ceiling visible |
| snelheid | — | measured: seat switch settles < 1000 ms, 60 fps (tools/perf.cjs) |

**Look (shared, do not drift).** Dark cinema UI. Tokens live in `src/styles/tokens.css` (use the CSS
variables, never hard-code colours that exist as tokens). Ground near-black ink `--bg`, panels `--panel`,
text `--ink`. Accent is **marquee gold** `--accent` (our own colour; the bar uses orange-red, we do not).
Display type **Anton** (`--font-display`) for big titles, **Inter Tight** (`--font`) for everything else.
Rounded 9–14 px, generous spacing, crisp hierarchy, one accent per view. Desktop first (1440 px wide),
must still work at 390 px wide. All UI text in Dutch.

**Stack.** Vite + TypeScript + Three.js 0.170 (no other runtime libraries). No external images or
fonts other than the Google Fonts already linked; every picture (logo, posters, hall thumbnails, screen
art) is our own SVG, canvas or 3D render. No network calls.

**Code you may read but must not edit** (owned by the lead; if you need a change, say so in your report):
`src/main.ts`, `src/state.ts`, `src/contracts.ts`, `src/data/*`, `src/hall/layout.ts`, `src/styles/app.css`,
`tools/*`, `gauntlet/*` (except writing your own scratch screenshots). Edit **only the files your task lists**.
Other builders are editing other files at the same time. Do not run `git` commands that change anything.

**Contracts.** Read `src/contracts.ts` (module APIs + DOM hooks the measuring tools need) and
`src/state.ts` (state store: `state`, `set(patch)`, `subscribe(fn)`, `filteredShowings()`).
Demo data API: `src/data/demo.ts` (films, cinemas with halls, showings, `getOccupied`, `seatsFree`,
`endTime`, `dateLabel`, `EXPERIENCES`). Seat geometry and view metrics: `src/hall/layout.ts`
(`seatsOf`, `seatById`, `bestSeat`, `seatVerdict`; each seat has x/z metres, distance, hAngle,
offAxis, vAngle, score 0–100). The 2D seat map and the 3D view must agree because both use this.

**See your work.** A Vite dev server is already running at http://127.0.0.1:5173 with hot reload. Do
not start a second one on that port; if it is down, start it with `npx vite --port 5173` in the
background. Capture your piece exactly the way the critic will:
`node tools/capture.cjs <piece> /tmp/claude-0/s/181542929246/scratchpad/<piece>-<you>.png`
(also writes `…-context.png` with the whole viewport). Look at it with the Read tool, next to the bar
image. Iterate until you believe a harsh blind judge picks ours. Use Playwright (`require('playwright')`
in a `.cjs` file, Chromium preinstalled, no install needed) for anything else. Typecheck with `npx tsc`;
fix errors in your files only.

**Report back** (short): what you changed, the capture path, and anything you need from the lead.
