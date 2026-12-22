// 💾 A change made just before the tab closes is saved: the saves that wait for the typing to stop (index.html ftSaveLater)
//   run when the page is hidden or closed, their requests sent with keepalive so they finish after the page is gone.
//   1. ✍️ Process Questions: an answer typed, and the tab closed at once (well inside the save's 1-second wait) — the answer
//      is on the server.
//   2. 📝 a note typed (saved on this device after 0.8 s, then to the trainee's account after 4 s more), and the tab closed
//      at once — the note reaches the account (progress:<id>), the one save starting the next as the page goes.
//   3. Switching to another tab (the page hidden) saves at once too, and a save called off (clearTimeout) isn't run.
// Usage: NODE_PATH=…/node_modules node .github/scripts/save-on-leave.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
const RUN = Date.now().toString(36);   // (this run's own words: a server already used keeps an earlier run's)

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  let page = await ctx.newPage();
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
  await signIn(page, 'Lena', 'Leaving', 'B020325');
  const id = await page.evaluate(() => state.traineeId);
  if (!id) throw new Error('the trainee did not sign in');
  const get = async (key) => { const r = await fetch(new URL('/api/storage/get', BASE), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).then(r => r.json()); return JSON.parse(r.value || 'null'); };
  const put = (key, value) => fetch(new URL('/api/storage/set', BASE), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value) }) });
  const r0 = await get('trainee:' + id); r0.approved = true; await put('trainee:' + id, r0);
  const reopen = async () => { page = await ctx.newPage(); page.on('pageerror', e => fail(`page error: ${e.message}`)); await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(2500); };
  // (the trainee leaves the page at once — another address, as closing the tab does: its timers stop there — then the tab closes)
  const leave = async () => { await page.goto('about:blank'); await page.close(); };
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000);

  // 1. Process Questions: type an answer, close the tab at once
  await page.evaluate(() => { goto('process'); if (window.FTProcess && FTProcess.openLesson) FTProcess.openLesson(1); }); await page.waitForTimeout(1500);
  const box = await page.$('main textarea[oninput*="FTProcess.set"]:not([readonly])');
  if (!box) fail('no Process Questions answer box to type in');
  else {
    await box.fill(`LAST-SECOND-ANSWER-${RUN} typed just before the tab closed`);
    await leave();
    await new Promise(r => setTimeout(r, 1500));
    const proc = JSON.stringify(await get('process:' + id) || {});
    if (!proc.includes(`LAST-SECOND-ANSWER-${RUN}`)) fail('an answer typed just before the tab closed was lost: ' + proc.slice(0, 200));
    await reopen();
  }

  // 2. a note: this device's save, then the account's, both as the tab closes
  await page.evaluate(() => goto('notes')); await page.waitForTimeout(1200);
  const added = await page.evaluate(() => { if (typeof addNote === 'function') { addNote(); return true; } const b = [...document.querySelectorAll('main button')].find(x => /new note|add note|＋/i.test(x.textContent)); if (b) { b.click(); return true; } return false; });
  await page.waitForTimeout(600);
  const note = await page.$('main textarea.note-textarea');
  if (!added || !note) fail('no note to type in');
  else {
    await note.fill(`LAST-SECOND-NOTE-${RUN} written just before the tab closed`);
    await leave();
    await new Promise(r => setTimeout(r, 2000));
    const prog = JSON.stringify(await get('progress:' + id) || {});
    if (!prog.includes(`LAST-SECOND-NOTE-${RUN}`)) fail('a note written just before the tab closed never reached the account: ' + prog.slice(0, 200));
    await reopen();
  }

  // 3. the page hidden (another tab) saves at once; a save called off isn't run
  const r3 = await page.evaluate(async () => {
    let ran = 0, off = 0;
    ftSaveLater(() => { ran++; }, 60000);
    const t = ftSaveLater(() => { off++; }, 60000); clearTimeout(t);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    const leaving = !!window.ftLeaving;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    return { ran, off, leaving, back: !!window.ftLeaving };
  }).catch(e => ({ error: e.message }));
  if (r3.error || r3.ran !== 1) fail(`hiding the page should run the waiting save once: ${JSON.stringify(r3)}`);
  if (r3.off) fail('a save that was called off ran when the page was hidden');
  if (!r3.leaving || r3.back) fail(`the page should be "leaving" while hidden and not after it is shown again: ${JSON.stringify(r3)}`);

  await browser.close();
  if (failures.length) { console.error('Save on leaving test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
  console.log('Save on leaving test passed (an answer and a note typed just before the tab closed reach the server; hiding the page saves at once; a save called off is not run).');
})().catch(e => { console.error(e); process.exit(1); });
