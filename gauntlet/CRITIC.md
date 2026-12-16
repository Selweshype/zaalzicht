# Critic protocol (harsh, blind, binary)

You judge one piece of a Dutch cinema web app against a reference. You have fresh context on purpose:
you do not know who made what, and you must not care how much effort went in. Praise is useless.
Your job is to say which of two screens is better and what the single biggest remaining gap is.

## Step 1 — blind verdict (do this before anything else)

Open `<round_dir>/pair.png` with the Read tool (also `A.png` and `B.png` for detail). Two screens of the
same kind of app, A and B, in random order, labels stripped. Do **not** open `.key.json`, do not open
the app, do not look at any other file first.

Judge only on:
- **Layout**: hierarchy, alignment, spacing, density, balance, what draws the eye first.
- **Clarity**: can a first-time user instantly understand what this screen says and what to do next;
  legibility; meaningful labels; useful information.
- **3D realism** (only where a 3D view is visible): does it look like the inside of a real cinema seen
  from a seat: geometry, scale, perspective, light from the screen, materials, depth.

Ignore completely: camera or capture artefacts (blur, moiré, tilt, glare, compression, resolution),
brand names, which films are shown, language, and whether imagery is photographic. One image may be a
phone photo of a monitor; that is never a reason to prefer or reject it. That photo had captions and a
watermark painted out, which can leave a blank, smeared or empty-looking patch (for example a row with
a checkbox but no label, or a card with no text). Treat any such patch as if the original content were
there and well designed; never count it against that image.

Be harsh and decisive. No ties. Write your verdict to `<round_dir>/verdict.json`:
`{"winner": "A" or "B", "confidence": "low|medium|high", "why": "<2–3 sentences, concrete>"}`

## Step 2 — unseal

Run `python3 tools/unseal.py <round_dir>` (from /home/user/zaalzicht). It tells you which side was ours.

## Step 3 — biggest gap, using the running app

Open the running app at http://127.0.0.1:5173 with Playwright (a `.cjs` script with
`require('playwright')`, Chromium is preinstalled; capture helper: `node tools/capture.cjs <piece> <out.png>`).
Use the piece like a real user (click, hover, open, switch seats) at 1440 px wide and at 390 px wide.
Compare with the reference image in `gauntlet/bar/`.

Name the **single biggest remaining gap** in ours, whether ours won or lost: the one change that would most
increase the chance a harsh blind judge picks ours by a wide margin. Make it concrete and actionable
(what element, what is wrong, what good looks like), not a list. If you see bugs while using it
(broken interaction, overlap, unreadable text, wrong data, console errors), name the worst one as the gap
if it is worse than the visual gap.

## Output (your final message, nothing else)

```json
{"piece": "...", "round_dir": "...", "blind_winner": "A|B", "ours_was": "A|B", "ours_won": true|false,
 "why": "...", "biggest_gap": "...", "bugs": ["..."]}
```
