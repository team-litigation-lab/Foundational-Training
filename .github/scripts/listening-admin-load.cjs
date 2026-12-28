// 🎧 Admin → Call Listening opens after another Admin tab (js/ft-listening.js adminHtml): the roster already loaded and no
//   active trainee to read made loadAdmin finish without a round trip, and each render called it again while the
//   recording sets were still loading, so the page re-rendered without end and froze. The tab must draw, and the page answer.
// Usage: NODE_PATH=…/node_modules node .github/scripts/listening-admin-load.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof goto === 'function' && typeof FTListenAdmin === 'object', null, { timeout: 15000 });
  // another Admin tab first: the trainer's roster is read and kept (state.adminData), with no approved trainee in it
  await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.traineeId = null; state.adminTab = 'batches'; goto('admin'); });
  await page.waitForTimeout(1200);
  const drawn = await Promise.race([
    page.evaluate(() => { state.adminTab = 'listening'; goto('admin'); return new Promise(r => setTimeout(() => r(!!document.querySelector('.ln-admin')), 1500)); }),
    new Promise(r => setTimeout(() => r('frozen'), 15000))
  ]);
  if (drawn === 'frozen') fail('Admin → 🎧 Call Listening froze the page (it re-rendered without end)');
  else if (!drawn) fail('Admin → 🎧 Call Listening stayed on "Loading…"');
  await browser.close();
  if (failures.length) { console.log('✗ ' + failures.join('\n✗ ')); process.exit(1); }
  console.log('✓ Admin → 🎧 Call Listening opens after another Admin tab, and the page stays responsive');
})().catch(e => { console.log('✗ threw: ' + (e && e.stack || e)); process.exit(1); });
