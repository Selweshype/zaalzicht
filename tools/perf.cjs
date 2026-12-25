// Snelheid gate: seat switch must settle within 1000 ms and rendering must hold 60 fps.
// Runs against the RUNNING app in headless Chromium (software WebGL = SwiftShader, so a pass here is conservative).
// Usage: node tools/perf.cjs [--url=http://127.0.0.1:5173/] [--out=perf.json]
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const url = (process.argv.find((a) => a.startsWith('--url=')) || '--url=http://127.0.0.1:5173/').slice(6);
  const outArg = process.argv.find((a) => a.startsWith('--out='));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + '#film-neonregen', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__mt.set({ date: '2026-12-19' }));
  await page.waitForTimeout(400);
  const big = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[data-showing]')].map((b) => b.getAttribute('data-showing'));
    return ids.find((i) => i.includes('lumen-1')) || ids[0];
  });
  await page.evaluate((id) => window.__mt.set({ showingId: id }), big);
  await page.waitForTimeout(2000);

  // Frame recorder in the page.
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const f = (t) => { window.__frames.push(t - last); last = t; requestAnimationFrame(f); };
    requestAnimationFrame(f);
    window.__settled = [];
    window.addEventListener('mt:seat-settled', (e) => window.__settled.push({ id: e.detail.seatId, t: performance.now() }));
  });
  const frameStats = async (ms) => {
    await page.evaluate(() => { window.__frames = []; });
    await page.waitForTimeout(ms);
    const fr = await page.evaluate(() => window.__frames.slice(2));
    const sorted = [...fr].sort((a, b) => a - b);
    const avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length);
    return {
      fps: +(1000 / avg).toFixed(1),
      p95ms: +sorted[Math.floor(sorted.length * 0.95)]?.toFixed(1),
      longFrames: fr.filter((x) => x > 25).length,
      frames: fr.length,
    };
  };

  // 1) Seat switches: click far-apart free seats on the seat map.
  const seats = await page.evaluate(() => [...document.querySelectorAll('[data-seat]:not([disabled]):not([aria-disabled="true"])')].map((b) => b.getAttribute('data-seat')));
  const picks = [];
  for (let i = 0; i < 12 && seats.length; i++) picks.push(seats[Math.floor(((i * 7919) % seats.length))]);
  const switches = [];
  await page.evaluate(() => { window.__frames = []; });
  for (const id of picks) {
    const t0 = await page.evaluate((sid) => {
      window.__settled = [];
      const b = document.querySelector(`[data-seat="${sid}"]`);
      const t = performance.now();
      b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return t;
    }, id);
    let settled = null;
    for (let k = 0; k < 40 && !settled; k++) {
      await page.waitForTimeout(50);
      settled = await page.evaluate((sid) => window.__settled.find((x) => x.id === sid) || null, id);
    }
    switches.push({ seat: id, ms: settled ? Math.round(settled.t - t0) : null });
    await page.waitForTimeout(250);
  }
  const duringSwitches = await page.evaluate(() => {
    const fr = window.__frames.slice(2); const avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length);
    const s = [...fr].sort((a, b) => a - b);
    return { fps: +(1000 / avg).toFixed(1), p95ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(1), longFrames: fr.filter((x) => x > 25).length, worstMs: +(s[s.length - 1] || 0).toFixed(1), frames: fr.length };
  });

  // 2) Steady state: side panel preview, then fullscreen.
  const preview = await frameStats(4000);
  await page.evaluate(() => window.__mt.set({ view: 'full' }));
  await page.waitForTimeout(1500);
  const full = await frameStats(4000);

  // 2b) Seat switches in the full 3D view: far-apart seats, front, back and corners.
  const fullSeats = await page.evaluate(() => {
    const all = [...document.querySelectorAll('[data-seat]')].map((b) => b.getAttribute('data-seat'));
    const rows = [...new Set(all.map((x) => x.replace(/\d+$/, '')))];
    const at = (r, k) => { const s = all.filter((x) => x.replace(/\d+$/, '') === rows[Math.min(rows.length - 1, Math.max(0, r))]); return s[Math.floor((s.length - 1) * k)]; };
    const n = rows.length;
    return [at(n - 2, 0.8), at(0, 0.3), at(n - 1, 0), at(Math.floor(n / 2), 0.5), at(n - 1, 1), at(1, 0.9), at(n - 2, 0.2), at(Math.floor(n / 2), 1),
      at(n - 1, 0.5), at(n - 2, 0.1), at(n - 1, 0.9)]; // back row to back row: every seat in view, the heaviest case
  });
  await page.evaluate(() => { window.__frames = []; });
  const fullSwitches = [];
  for (const id of fullSeats) {
    const t0 = await page.evaluate((sid) => { window.__settled = []; const t = performance.now(); window.__mt.set({ seatId: sid }); return t; }, id);
    await page.waitForTimeout(900);
    const settled = await page.evaluate((sid) => window.__settled.find((x) => x.id === sid) || null, id);
    fullSwitches.push({ seat: id, ms: settled ? Math.round(settled.t - t0) : null });
  }
  const duringFullSwitches = await page.evaluate(() => {
    const fr = window.__frames.slice(2); const avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length);
    const s = [...fr].sort((a, b) => a - b);
    return { fps: +(1000 / avg).toFixed(1), p95ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(1), longFrames: fr.filter((x) => x > 25).length, worstMs: +s[s.length - 1].toFixed(1), frames: fr.length };
  });

  // 3) Look around: drag across the fullscreen canvas for ~3 s (forces continuous rendering).
  await page.evaluate(() => { window.__frames = []; });
  const cx = 720, cy = 450;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 0; i < 90; i++) { await page.mouse.move(cx + Math.sin(i / 14) * 260, cy + Math.cos(i / 20) * 80); await page.waitForTimeout(33); }
  await page.mouse.up();
  const drag = await page.evaluate(() => {
    const fr = window.__frames.slice(2); const avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length);
    const s = [...fr].sort((a, b) => a - b);
    return { fps: +(1000 / avg).toFixed(1), p95ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(1), longFrames: fr.filter((x) => x > 25).length, worstMs: +(s[s.length - 1] || 0).toFixed(1), frames: fr.length };
  });

  const worst = Math.max(...[...switches, ...fullSwitches].map((s) => (s.ms == null ? 99999 : s.ms)));
  const pass = worst <= 1000 && !errors.length && [duringSwitches, preview, full, duringFullSwitches, drag].every((x) => x.fps >= 58 && x.p95ms <= 20);
  const res = { pass, worstSwitchMs: worst, switches, duringSwitches, preview, full, fullSwitches, duringFullSwitches, drag, errors, renderer: 'headless Chromium, SwiftShader (software WebGL), 1440x900 @1x' };
  console.log(JSON.stringify(res, null, 1));
  if (outArg) fs.writeFileSync(outArg.slice(6), JSON.stringify(res, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
