// ✓ Graders (js/ft-batch-admin.js): a saved scoresheet stays SAVED after an accidental edit put back — a score changed and
// typed back, a remark typed and erased, Redo clicked twice, a stray keystroke that starts the timer. A real change still
// shows "● edited, not saved" beside the saved result in the trainee picker, ↩ Undo changes puts the sheet back to what is
// saved, and a copy kept on the device that matches the saved sheet comes back as saved.
// Usage: NODE_PATH=…/node_modules node .github/scripts/graders-saved.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 950 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  const put = (k, v) => page.evaluate(([k, v]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k, value: JSON.stringify(v) }) }), [k, v]);
  const ID = 'sv-tester--b121826', ACT = 'lv-demo';
  const st = () => page.evaluate(() => ({ dirty: !!(window.FTMockScores && document.querySelector('[data-ms-save]') && !document.querySelector('[data-ms-save]').disabled),
    btn: (document.querySelector('[data-ms-save]') || {}).textContent || '', opt: (document.querySelector('.fms-va option:checked') || {}).textContent || '',
    undo: !!document.querySelector('[data-ms-undo]:not([hidden])') }));
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1000);
    await page.evaluate(() => { try { localStorage.removeItem('ft_graders_unsaved_v1'); localStorage.setItem('fdg-side', 'off'); } catch (e) {} });
    await put('trainee:' + ID, { id: ID, name: 'Sol Saved', batch: 'B121826', approved: true, registeredAt: new Date().toISOString(), dayProgress: {} });
    // a sheet saved before: 4, 3, 5 …, remarks on the first, Passed, 80%
    await put('labreview:' + ID, { acts: { [ACT]: { status: 'Passed', redo: false, score: 80, date: '2026-12-17', comment: 'Good pace', facilitator: 'Matt', at: '2026-12-17T10:00:00Z',
      rubric: { key: 'lv', scores: [4, 4, 4, 4, 4, 4, 4, null], feedback: ['Ready', '', '', '', '', '', '', ''], avg: 4 } } } });
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.adminTab = 'graders'; goto('admin'); });
    await page.waitForSelector('.fms-sheet .fms-tbl', { timeout: 25000 });
    await page.evaluate(a => FTMockScores.act(a), ACT); await page.waitForTimeout(800);
    let v = await st();
    if (v.dirty || !/✓ Saved/.test(v.btn) || !/Sol Saved · Passed 80%$/.test(v.opt)) fail(`a saved sheet doesn't open as saved: ${JSON.stringify(v)}`);
    const first = '.fms-tbl tbody tr:nth-child(1) input[type=number]', rem = '.fms-tbl tbody tr:nth-child(2) textarea';
    // a score changed, then typed back
    await page.fill(first, '2'); await page.waitForTimeout(200);
    v = await st();
    if (!v.dirty || !/Passed 80% · ● edited, not saved/.test(v.opt) || !v.undo) fail(`a real change doesn't show as edited, not saved, beside the saved result: ${JSON.stringify(v)}`);
    await page.fill(first, '4'); await page.waitForTimeout(200);
    v = await st();
    if (v.dirty || !/✓ Saved/.test(v.btn) || /not saved/.test(v.opt) || v.undo) fail(`a score typed back to the saved one isn't saved again: ${JSON.stringify(v)}`);
    // a remark typed and erased; Redo clicked twice
    await page.fill(rem, 'oops'); await page.fill(rem, ''); await page.waitForTimeout(200);
    if ((await st()).dirty) fail('a remark typed and erased leaves the sheet unsaved');
    await page.evaluate(id => { FTMockScores.redo(id); FTMockScores.redo(id); }, ID); await page.waitForTimeout(400);
    if ((await st()).dirty) fail('Redo clicked twice leaves the sheet unsaved');
    // ↩ Undo changes
    await page.fill(first, '1'); await page.waitForTimeout(200);
    await page.evaluate(() => { window.confirm = () => true; document.querySelector('[data-ms-undo]').click(); }); await page.waitForTimeout(500);
    v = await st(); const val = await page.inputValue(first);
    if (v.dirty || val !== '4') fail(`↩ Undo changes doesn't put the sheet back to what is saved: ${JSON.stringify(v)} ${val}`);
    // a kept copy that matches the saved sheet: saved after a reload
    await page.fill(first, '3'); await page.waitForTimeout(200); await page.fill(first, '4'); await page.fill(first, '2'); await page.waitForTimeout(2600);
    // (put back to the saved values in the kept copy, after the reload: the page keeps its own copy up to the moment it unloads)
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.evaluate(() => { const k = 'ft_graders_unsaved_v1', x = JSON.parse(localStorage.getItem(k)); Object.values(x.drafts).forEach(d => { d.scores[0] = 4; d.score = '80'; d.status = 'Passed'; }); localStorage.setItem(k, JSON.stringify(x)); });
    await page.evaluate(() => { window.onbeforeunload = null; state.isAdmin = true; state.adminPreview = false; state.adminTab = 'graders'; goto('admin'); });
    await page.waitForSelector('.fms-sheet .fms-tbl', { timeout: 25000 }); await page.evaluate(a => FTMockScores.act(a), ACT); await page.waitForTimeout(800);
    v = await st();
    if (v.dirty || /not saved/.test(v.opt)) fail(`a kept copy matching the saved sheet comes back as not saved: ${JSON.stringify(v)}`);
    // a real change still saves
    await page.fill(first, '5'); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('[data-ms-save]').click()); await page.waitForTimeout(1500);
    const saved = await page.evaluate(async id => (await sharedGet('labreview:' + id)).acts['lv-demo'].rubric.scores[0], ID);
    v = await st();
    if (saved !== 5 || v.dirty || !/✓ Saved/.test(v.btn)) fail(`a real change isn't saved: ${saved} ${JSON.stringify(v)}`);
    await page.evaluate(async id => { await sharedSet('labreview:' + id, null); await sharedSet('trainee:' + id, null); }, ID);
  } catch (err) { fail(String(err && err.stack || err)); }
  if (errs.length) fail('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close();
  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('Graders saved-status test passed (a saved scoresheet stays saved when an accidental edit is put back: a score typed back, a remark erased, Redo twice; a real change shows "● edited, not saved" beside the saved result; ↩ Undo changes; a kept copy matching the saved sheet comes back saved; a real change saves).');
})();
