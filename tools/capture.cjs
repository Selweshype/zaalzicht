// Captures our screen for one gauntlet piece from the RUNNING app, framed like the bar crop.
// Usage: node tools/capture.cjs <piece> <out.png> [--url http://127.0.0.1:5173/]
// Pieces: voorstellingen | alle-films | filter | stoelenkaart | achterin | vooraan
const { chromium } = require('playwright');
const path = require('path');

const PIECES = {
  // aspect = width / height of the matching bar crop in gauntlet/bar/
  voorstellingen: { aspect: 554 / 985, viewport: { width: 1440, height: 1000 } },
  'alle-films':   { aspect: 534 / 749, viewport: { width: 1440, height: 1000 } },
  filter:         { aspect: 576 / 1004, viewport: { width: 1440, height: 1000 } },
  // 1236 px wide: the right column is then 640 px, so the whole panel fits the bar's aspect at 1000 px tall.
  stoelenkaart:   { aspect: 484 / 728, viewport: { width: 1236, height: 1000 } },
  achterin:       { aspect: 576 / 628, viewport: { width: 1280, height: 900 } },
  vooraan:        { aspect: 576 / 740, viewport: { width: 1280, height: 900 } },
};

// Grow the rect around its centre until it has the aspect, then keep it inside the viewport.
function toAspect(r, aspect, vw, vh) {
  let { x, y, width: w, height: h } = r;
  const cx = x + w / 2, cy = y + h / 2;
  if (w / h > aspect) h = w / aspect; else w = h * aspect;
  if (w > vw) { w = vw; h = w / aspect; }
  if (h > vh) { h = vh; w = h * aspect; }
  x = Math.min(Math.max(0, cx - w / 2), vw - w);
  y = Math.min(Math.max(0, cy - h / 2), vh - h);
  return { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
}

(async () => {
  const [piece, out] = process.argv.slice(2);
  const url = (process.argv.find((a) => a.startsWith('--url=')) || '--url=http://127.0.0.1:5173/').slice(6);
  const cfg = PIECES[piece];
  if (!cfg || !out) { console.error('usage: capture.cjs <piece> <out.png>'); process.exit(2); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: cfg.viewport, deviceScaleFactor: 1 }); // bar crops are ~550 px wide; 1x is plenty and keeps software WebGL fast
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + '#film-neonregen', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const st = (patch) => page.evaluate((p) => window.__mt.set(p), patch);
  const { vw, vh } = { vw: cfg.viewport.width, vh: cfg.viewport.height };
  let clip;

  // A fixed, representative state: featured film, a Saturday evening, the biggest hall.
  const show = await page.evaluate(() => {
    const s = window.__mt.get();
    return s;
  });
  void show;
  await st({ date: '2026-12-19' });
  await page.waitForTimeout(300);
  const ids = await page.evaluate(() => {
    // pick an IMAX/big hall showing if there is one
    const btns = [...document.querySelectorAll('[data-showing]')].map((b) => b.getAttribute('data-showing'));
    return btns;
  });
  // The 3D pieces use a large standard premium hall (screen with wall space around it), like the bar's hall;
  // the other pieces keep the IMAX hall.
  const pref = piece === 'achterin' || piece === 'vooraan' ? ['westerdok-1', 'oost-1', 'lumen-2'] : ['lumen-1'];
  const bigShow = pref.map((h) => ids.find((i) => i.includes('--' + h + '--'))).find(Boolean) || ids.find((i) => i.includes('-1--')) || ids[0];
  console.error('capture showing:', bigShow);
  if (bigShow) await st({ showingId: bigShow, seatId: undefined });
  await page.waitForTimeout(800);

  if (piece === 'voorstellingen') {
    const r = await page.locator('#left').boundingBox();
    const w = r.x + r.width + 24;
    clip = { x: 0, y: 0, width: Math.round(w), height: Math.round(Math.min(vh, w / cfg.aspect)) };
    clip.width = Math.round(clip.height * cfg.aspect);
  } else if (piece === 'alle-films') {
    await st({ overlay: 'films' });
    await page.waitForTimeout(900);
    const r = await page.locator('[data-piece="alle-films"]').first().boundingBox();
    const h = Math.min(vh - r.y + 10, r.height + 20);
    clip = { x: Math.max(0, r.x - 10), y: Math.max(0, r.y - 10), width: Math.round(h * cfg.aspect), height: Math.round(h) };
  } else if (piece === 'filter') {
    await st({ openMenu: 'exp' });
    await page.waitForTimeout(600);
    const m = await page.locator('[data-piece="filter-menu"]').first().boundingBox();
    const box = { x: m.x - 40, y: m.y - 110, width: m.width + 80, height: m.height + 150 };
    clip = toAspect(box, cfg.aspect, vw, vh);
  } else if (piece === 'stoelenkaart') {
    const r = await page.locator('[data-piece="stoelenkaart"]').first().boundingBox();
    clip = toAspect({ x: r.x - 8, y: r.y - 8, width: r.width + 16, height: Math.min(r.height + 16, vh - r.y) }, cfg.aspect, vw, vh);
  } else if (piece === 'achterin' || piece === 'vooraan') {
    // Seat: back row or front row, left of centre, in the selected showing's hall.
    const seat = await page.evaluate((which) => {
      const s = window.__mt.get();
      const seats = [...document.querySelectorAll('[data-seat]')].map((b) => b.getAttribute('data-seat'));
      const rows = [...new Set(seats.map((x) => x.replace(/\d+$/, '')))];
      const row = which === 'achterin' ? rows[rows.length - 2] : rows[0];
      const inRow = seats.filter((x) => x.replace(/\d+$/, '') === row);
      const pick = which === 'achterin' ? inRow[Math.floor(inRow.length * 0.32)] : inRow[Math.floor(inRow.length * 0.3)]; // both off-centre, like the bar's seats
      return pick || s.seatId;
    }, piece);
    await st({ seatId: seat });
    await page.waitForTimeout(400);
    await st({ view: 'full' });
    await page.waitForTimeout(2500);
    clip = toAspect({ x: 0, y: 0, width: vw, height: vh }, cfg.aspect, vw, vh);
  }
  await page.waitForTimeout(500);
  await page.screenshot({ path: out, clip, timeout: 120000 });
  await page.screenshot({ path: out.replace(/\.png$/, '-context.png'), timeout: 120000 });
  console.log(JSON.stringify({ piece, out, clip, errors }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
