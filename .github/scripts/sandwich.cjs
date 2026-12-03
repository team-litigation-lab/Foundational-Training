// ✨ Humanize remarks (Sandwich) on 🧑‍🏫 Graders (js/ft-sessions.js ftSandwich, js/ft-batch-admin.js FTMockScores.sandwich):
// the AI is given each criterion with its score and the trainer's remark (a miss kept as the trainer wrote it), and what it
// returns fills the Remarks and the Comment of the trainee's draft, unsaved until 💾 Save. (The AI is stubbed here.)
// Usage: NODE_PATH=…/node_modules node .github/scripts/sandwich.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  const put = (k, v) => page.evaluate(([k, v]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k, value: JSON.stringify(v) }) }), [k, v]);
  try {
    await page.goto(BASE); await page.waitForFunction(() => typeof FTMockScores === 'object', null, { timeout: 20000 });
    await put('trainee:sam-sand--b103026', { id: 'sam-sand--b103026', name: 'Sam Sand', batch: 'B103026', approved: true, registeredAt: new Date(Date.now() - 5 * 864e5).toISOString() });
    await page.evaluate(() => { state.isAdmin = true; state.adminTab = 'graders'; goto('admin'); });
    await page.waitForFunction(() => !!document.querySelector('.fms-sheet .fms-tbl textarea'), null, { timeout: 20000 });
    await page.evaluate(() => { window.__prompt = ''; window.callAIJson = async p => { window.__prompt = p;
      return { remarks: { 0: 'You opened warmly, but you missed stating the firm name; lead with it next time. You are getting there!', 1: 'Did great here: every detail checked.' }, comment: 'Nice work overall. Next time, state the firm name first. Keep going!' }; }; });
    const tas = await page.$$('.fms-tbl textarea'), nums = await page.$$('.fms-tbl input[type=number]');
    await tas[0].fill('Missed this'); await nums[0].fill('2'); await nums[1].fill('5');
    if (!(await page.$('.fms-savebar .ft-sandwich'))) fail('🧑‍🏫 Graders has no ✨ Humanize remarks (Sandwich) button');
    else {
      await page.click('.fms-savebar .ft-sandwich'); await page.waitForTimeout(800);
      const v = await page.evaluate(() => ({ r: [...document.querySelectorAll('.fms-tbl textarea')].slice(0, 3).map(t => t.value), c: (document.querySelector('.fms-cmt textarea') || {}).value || '',
        p: window.__prompt, save: !(document.querySelector('[data-ms-save]') || { disabled: true }).disabled }));
      if (!/Missed this/.test(v.p) || !/2\/5/.test(v.p) || !/Sandwich/i.test(v.p)) fail(`the AI isn't given the trainer's miss and the scores: ${v.p.slice(0, 200)}`);
      if (!/missed stating the firm name/.test(v.r[0]) || !/Did great/.test(v.r[1]) || v.r[2] !== '') fail(`the Remarks aren't the rewritten ones (an empty one left empty when the AI gave none): ${JSON.stringify(v.r)}`);
      if (!/Keep going/.test(v.c)) fail(`the Comment isn't the rewritten one: ${v.c}`);
      if (!v.save) fail('the rewritten sheet isn\'t ready to 💾 Save');
    }
  } catch (e) { fail(String(e && e.stack || e)); }
  await browser.close();
  if (failures.length) { console.error('Sandwich remarks test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('Sandwich remarks test passed (✨ Humanize remarks on 🧑‍🏫 Graders: the scores and the trainer\'s miss go to the AI, the rewritten Remarks and Comment fill the draft, ready to Save).');
})();
