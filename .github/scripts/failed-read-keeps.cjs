// 🛡 A failed read is never taken for "no record yet": when the server can't answer (a 503, a dropped connection) as a trainee
//   opens their 📋 Task Tracker page (js/ft-drive.js), the page doesn't show their Drive links as empty, and the day's links
//   they submit next don't write an empty record over the six links and the earlier days they saved before. The page reads
//   the record again once the server answers, and the save keeps everything.
// Usage: NODE_PATH=…/node_modules node .github/scripts/failed-read-keeps.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const BATCH = 'B020325';
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  const put = (key, value) => page.evaluate(([key, value]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value) }) }), [key, value]);
  const get = key => page.evaluate(async key => JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).then(r => r.json())).value || 'null'), key);
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
  await signIn(page, 'Rhea', 'Keeper', BATCH);
  const id = await page.evaluate(() => state.traineeId);
  if (!id) fail('the trainee did not sign in');
  const r0 = await get('trainee:' + id); r0.approved = true; await put('trainee:' + id, r0);
  // the trainee's Drive links, saved before: the tracker, the Monitoring Sheet, and an earlier day's outputs
  await put('drive:' + id, { tracker: 'https://docs.google.com/spreadsheets/d/KEEPTRACKER123456/edit', monitor: 'https://docs.google.com/document/d/KEEPMONITOR123456/edit',
    days: { '2025-02-03': { links: [{ label: 'Typing Test', url: 'https://drive.google.com/file/d/KEEPDAY1/view' }], submittedAt: '2025-02-03T20:00:00Z' } } });

  // the server can't answer the Drive record's read just now, from the moment the page opens
  const hit = route => (route.request().postData() || '').includes('drive:' + id);
  const down = route => hit(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', down); await page.route('**/api/storage/get', down);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(() => goto('tracker')); await page.waitForTimeout(2500);
  const fill = (url) => page.evaluate(url => { const r = document.querySelector('#fdrLinks .fdr-link'); if (!r) return false; r.querySelector('.fdr-label').value = 'Spelling Test'; r.querySelector('.fdr-url').value = url; return true; }, url);
  // (the trainee submits the day's links on what the page shows)
  if (await fill('https://drive.google.com/file/d/FIRSTTRY/view')) { await page.evaluate(() => FTDrive.saveDay()); await page.waitForTimeout(1200); }
  // the server answers again: the page reads the record again, and the day's links the trainee submits keep the rest
  await page.unroute('**/api/storage/get-many', down); await page.unroute('**/api/storage/get', down);
  await page.waitForFunction(() => !!document.querySelector('#fdrLinks .fdr-url'), null, { timeout: 30000 }).catch(() => fail('the page didn\'t read the links again once the server answered'));
  await fill('https://drive.google.com/file/d/NEWDAYLINK/view');
  await page.evaluate(() => FTDrive.saveDay()); await page.waitForTimeout(1200);
  const after = JSON.stringify(await get('drive:' + id) || {});
  for (const k of ['KEEPTRACKER123456', 'KEEPMONITOR123456', 'KEEPDAY1']) if (!after.includes(k)) fail(`submitting the day's links after a failed read lost ${k}: ${after.slice(0, 200)}`);

  await browser.close();
  if (failures.length) { console.log('✗ Failed read test\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✓ A failed read of the trainee\'s Drive links shows no empty form, is read again, and the next save keeps every link');
})().catch(e => { console.log('✗ threw: ' + (e && e.stack || e)); process.exit(1); });
