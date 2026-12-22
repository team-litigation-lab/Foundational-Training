// 📋 My Progress & Performance (#/mysheet, js/ft-batch-sheet.js) at laptop and desktop sizes: the page is drawn in the
//   Dashboard's <main class="main-dash">, which js/eapa-updates.js makes a one-screen flex column from 1001px up. The
//   "My Progress" card (overflow:hidden) once shrank there to a 12px strip, so its ⬇ Download, ↻ Refresh, 📜 My Log, its
//   report links and its lesson sections could be neither seen nor clicked. Every part of the page keeps its full height
//   (the page scrolls), and ↻ Refresh takes a real click.
// Usage: NODE_PATH=…/node_modules node .github/scripts/mysheet-layout.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const BATCH = 'B010425';   // (a Batch ID no other test uses)
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const [w, h, last] of [[1366, 768, 'Laptop'], [1920, 1080, 'Desktop'], [390, 844, 'Phone']]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', e => fail(`${w}x${h}: page error: ${e.message}`));
    await page.route(u => !/^http:\/\/localhost/.test(u.toString()), r => r.abort());
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Lay', last, BATCH);
    // (approved, as the Main Portal leaves a trainee who opens the course)
    await page.evaluate(async () => {
      const call = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
      const key = 'trainee:' + state.traineeId, rec = JSON.parse((await call('/api/storage/get', { key })).value);
      rec.approved = true; await call('/api/storage/set', { key, value: JSON.stringify(rec) });
      state.isAdmin = false; state.view = 'modules'; render();
    });
    await page.waitForTimeout(400);
    await page.evaluate(() => goto('mysheet'));
    await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables() && document.querySelector('.bs-mine .bs-sec, .bs-mine #bs-scorecard'), null, { timeout: 15000 })
      .catch(() => fail(`${w}x${h}: My Progress never finished loading`));
    await page.waitForTimeout(300);
    // every part of the page is as tall as what's in it (none squeezed by the Dashboard's flex column)
    const parts = await page.evaluate(() => [...document.querySelector('main').children].map(c => ({ cls: c.className, h: Math.round(c.getBoundingClientRect().height), sh: c.scrollHeight })));
    const card = parts.find(p => /\bbs-mine\b/.test(p.cls));
    if (!card) fail(`${w}x${h}: no My Progress card`);
    else if (card.h < 400 || card.h < card.sh - 2) fail(`${w}x${h}: the My Progress card is squashed to ${card.h}px of its ${card.sh}px`);
    for (const p of parts) if (p !== card && p.h < p.sh - 2) fail(`${w}x${h}: ${p.cls || 'a part of the page'} is squashed to ${p.h}px of its ${p.sh}px`);
    // ⬇ Download and 📜 My Log are seen
    for (const label of ['Download', 'My Log']) {
      const b = await page.$(`.bs-mine button:has-text("${label}")`);
      if (b && !(await b.isVisible())) fail(`${w}x${h}: ${label} can't be seen`);
    }
    // ↻ Refresh is seen and takes a real click (Playwright refuses a click another element would catch): it reads the page again
    await page.evaluate(() => { window.__refreshed = 0; const f = FTBatchSheet.refreshMe; FTBatchSheet.refreshMe = function () { window.__refreshed++; return f.apply(this, arguments); }; });
    try { await page.click('.bs-mine button:has-text("Refresh")', { timeout: 5000 }); } catch (e) { fail(`${w}x${h}: ↻ Refresh can't be clicked: ${e.message.split('\n')[0]}`); }
    if (!(await page.evaluate(() => window.__refreshed))) fail(`${w}x${h}: ↻ Refresh did nothing`);
    await page.close();
  }
  await browser.close();
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: 📋 My Progress & Performance keeps every part at full height at 1366x768, 1920x1080 and on a phone; ↻ Refresh clicks');
})().catch(e => { console.error(e); process.exit(1); });
