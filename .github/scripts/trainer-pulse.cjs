// 💓 TrainerPulse (js/lsh-program.js): a button on a trainer's top bar, before 🎓 LSH Academy Index, that opens
// https://trainerpulse.legalsupporthelp.workers.dev/#/home in a new tab; never on a trainee's bar nor in 👁 Switch View.
// Usage: NODE_PATH=…/node_modules node .github/scripts/trainer-pulse.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1000);
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; goto('modules'); }); await page.waitForTimeout(1000);
    const v = await page.evaluate(() => { const b = document.querySelector('.lp-pulse'), n = b && b.nextElementSibling; return b ? { href: b.dataset.href, next: n && n.classList.contains('lp-portal'), txt: b.textContent } : null; });
    if (!v || v.href !== 'https://trainerpulse.legalsupporthelp.workers.dev/#/home' || !v.next || !/TrainerPulse/.test(v.txt)) fail(`no 💓 TrainerPulse button before 🎓 LSH Academy Index on a trainer's bar: ${JSON.stringify(v)}`);
    const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null), page.click('.lp-pulse')]);
    if (!tab) fail('💓 TrainerPulse doesn\'t open a new tab');
    else { const u = tab.url(); await tab.close(); if (!/trainerpulse\.legalsupporthelp\.workers\.dev/.test(u) && u !== 'about:blank') fail(`the new tab isn't TrainerPulse: ${u}`); }
    if (await page.evaluate(() => { state.adminPreview = true; render(); return !!document.querySelector('.lp-pulse'); })) fail('💓 TrainerPulse shows in 👁 Switch View');
    if (await page.evaluate(() => { state.adminPreview = false; state.isAdmin = false; state.traineeId = 'a-trainee--b121826'; render(); return !!document.querySelector('.lp-pulse'); })) fail('💓 TrainerPulse shows on a trainee\'s bar');
  } catch (err) { fail(String(err && err.stack || err)); }
  if (errs.length) fail('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close();
  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('TrainerPulse button test passed (💓 TrainerPulse on a trainer\'s top bar before 🎓 LSH Academy Index, opening TrainerPulse in a new tab; not in 👁 Switch View, not on a trainee\'s bar).');
})();
