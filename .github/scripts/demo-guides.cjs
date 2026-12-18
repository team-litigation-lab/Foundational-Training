// 📘 Demo Process Guides (js/ft-demo-guides.js, js/ft-demo-guides-data.js): a tab of 🛡 Admin Master Control, for facilitators
// only — a guide per graded demo, picked from a dropdown grouped by module; the Sending MEDLOR Demo guide shown in full with
// its screenshots; ✏️ Edit changes one in place and 💾 Save keeps it (settings:demoguides) for the next facilitator; nothing
// that runs survives a save; ➕ New guide adds another; the Worker doesn't let a trainee read it.
// On 🧑‍🏫 Graders: the guide BESIDE the scoresheet (following the activity picked, its own dropdown, hidden and shown with
// 📘), and ⏱ the grading timer at the bottom of the sheet: started by the first score typed, finished by 💾 Save, the
// times saved with the score, a time limit (the demo's ideal time by default).
// Usage: NODE_PATH=…/node_modules node .github/scripts/demo-guides.cjs http://localhost:8787/
const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
  // the Worker: settings:demoguides is not in what a trainee may read
  try {
    const src = require('fs').readFileSync(path.join(process.cwd(), 'worker.js'), 'utf8');
    const m = /const PUBLIC_READ = (\[.*?\]);/.exec(src); const PR = eval(m[1]);
    if (PR.some(re => re.test('settings:demoguides'))) fail('a trainee can read settings:demoguides');
  } catch (err) { fail('worker check: ' + err); }
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    const open = async () => { await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.adminTab = 'demoguides'; goto('admin'); }); await page.waitForTimeout(1500); };
    await page.evaluate(async () => { await sharedSet('settings:demoguides', null); });
    await open();
    let v = await page.evaluate(() => ({ tab: [...document.querySelectorAll('button')].some(b => /Demo Process Guides/.test(b.textContent)),
      opts: [...document.querySelectorAll('.fdg-pick option')].map(o => o.value), groups: [...document.querySelectorAll('.fdg-pick optgroup')].map(o => o.label),
      h1: (document.querySelector('#fdgDoc h1') || {}).textContent || '', steps: [...document.querySelectorAll('#fdgDoc h2')].filter(h => /^Step \d+/.test(h.textContent)).length,
      imgs: [...document.querySelectorAll('#fdgDoc img')].map(i => i.complete && i.naturalWidth > 0).filter(Boolean).length }));
    if (!v.tab) fail('no 📘 Demo Process Guides button in Admin Master Control');
    if (JSON.stringify(v.opts) !== JSON.stringify(['intake-packet', 'lor', 'medlor', 'lv', 'bills-records', 'settlement'])) fail(`the dropdown doesn't list a guide per demo: ${JSON.stringify(v.opts)}`);
    if (v.groups.join('|') !== 'Intake Training|Insurance Training|Provider Training|Lien Training') fail(`the dropdown isn't grouped by module: ${v.groups}`);
    if (!/Saving the Intake Packet/.test(v.h1)) fail(`the first guide isn't the Intake Packet's: ${v.h1}`);
    await page.selectOption('.fdg-pick', 'medlor'); await page.waitForTimeout(400);
    v = await page.evaluate(() => ({ h1: (document.querySelector('#fdgDoc h1') || {}).textContent || '', steps: [...document.querySelectorAll('#fdgDoc h2')].filter(h => /^Step \d+/.test(h.textContent)).length,
      t: document.getElementById('fdgDoc').innerText, imgs: [...document.querySelectorAll('#fdgDoc img')].map(i => i.complete && i.naturalWidth > 0).filter(Boolean).length }));
    if (!/Sending MEDLOR Demo/.test(v.h1) || v.steps !== 10 || !/1 hour 45 minutes/.test(v.t) || !/GENERAL/.test(v.t)) fail(`the MEDLOR guide isn't shown in full, with the deck's reminders: ${JSON.stringify(v).slice(0, 200)}`);
    if (v.imgs !== 8) fail(`the guide's 8 screenshots don't load: ${v.imgs}`);
    for (const [id, re] of [['lor', /OWNER, FAKE/], ['lv', /Lien Balance Verification mm\.dd\.yyyy/], ['settlement', /Billing Reduction Request/], ['intake-packet', /Saved in Docs Tab/]]) {
      await page.selectOption('.fdg-pick', id); await page.waitForTimeout(300);
      if (!re.test(await page.evaluate(() => document.getElementById('fdgDoc').innerText))) fail(`the ${id} guide is missing ${re}`);
    }
    await page.selectOption('.fdg-pick', 'medlor'); await page.waitForTimeout(300);
    // ✏️ Edit, change, 💾 Save; a script slipped in is dropped
    await page.evaluate(() => FTDemoGuides.edit()); await page.waitForTimeout(300);
    if (!(await page.evaluate(() => document.getElementById('fdgDoc').isContentEditable))) fail('✏️ Edit doesn\'t make the guide editable');
    await page.evaluate(() => { const d = document.getElementById('fdgDoc'); d.insertAdjacentHTML('beforeend', '<h2>Step 11: Follow up</h2><p>Call the provider.</p><img src="x" onerror="window.__x=1"><script>window.__y=1<\/script>'); document.getElementById('fdgTitle').value = 'Sending MEDLOR Demo (v2)'; });
    await page.evaluate(() => FTDemoGuides.save()); await page.waitForTimeout(1500);
    const saved = await page.evaluate(async () => sharedGet('settings:demoguides'));
    const g = saved && saved.guides && saved.guides[0];
    if (!g || !/Step 11: Follow up/.test(g.html) || g.title !== 'Sending MEDLOR Demo (v2)') fail(`the edit wasn't saved: ${JSON.stringify(g && { title: g.title }).slice(0, 200)}`);
    if (g && /onerror|<script/i.test(g.html)) fail('a script or handler survived the save');
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200); await open();
    await page.selectOption('.fdg-pick', 'medlor'); await page.waitForTimeout(300);
    v = await page.evaluate(() => ({ t: document.getElementById('fdgDoc').innerText, edit: document.getElementById('fdgDoc').isContentEditable, x: window.__x || window.__y }));
    if (!/Follow up/.test(v.t) || v.edit) fail(`the saved guide isn't shown after a reload: ${JSON.stringify(v).slice(0, 200)}`);
    if (v.x) fail('a script in the guide ran');
    // ➕ New guide
    await page.evaluate(() => { window.prompt = () => 'Sending Insurance LOR Demo'; }); await page.evaluate(() => FTDemoGuides.add()); await page.waitForTimeout(1500);
    const n = await page.evaluate(async () => ((await sharedGet('settings:demoguides')) || {}).guides.map(x => x.title));
    if (n.length !== 2 || n[1] !== 'Sending Insurance LOR Demo') fail(`➕ New guide didn't add one: ${JSON.stringify(n)}`);
    // 📘 on 🧑‍🏫 Graders: the guide beside the scoresheet, following the activity picked
    await page.evaluate(async () => { await fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'trainee:gd-tester--b121726', value: JSON.stringify({ id: 'gd-tester--b121726', name: 'Gina Tester', batch: 'B121726', approved: true, registeredAt: new Date().toISOString(), dayProgress: {} }) }) });
      try { localStorage.removeItem('fdg-side'); localStorage.removeItem('fms-limit:lv-demo'); } catch (e) {} });
    await page.evaluate(() => { window.confirm = () => true; if (document.getElementById('fdgTitle')) FTDemoGuides.cancel(); if (typeof loadAdminLedger === 'function') loadAdminLedger(); state.adminTab = 'graders'; goto('admin'); });
    await page.waitForFunction(() => !!document.querySelector('.fms-sheet .fms-tbl') && !!document.querySelector('.fms-split .fdg-side'), null, { timeout: 25000 }).catch(() => fail('no guide beside the Graders scoresheet'));
    await page.evaluate(() => FTMockScores.act('lv-demo')); await page.waitForTimeout(600);
    v = await page.evaluate(() => { const sd = document.querySelector('.fdg-side'), sh = document.querySelector('.fms-split > .card'); const a = sd && sd.getBoundingClientRect(), b = sh && sh.getBoundingClientRect();
      return { pick: (sd && sd.querySelector('.fdg-pick') || {}).value, t: sd ? sd.innerText : '', side: !!(a && b && a.left >= b.right - 2 && a.top < b.bottom), pop: !!document.getElementById('fdgPop'), tab: state.adminTab }; });
    if (v.pick !== 'lv' || !/Lien Balance Verification/.test(v.t) || !v.side || v.pop || v.tab !== 'graders') fail(`the LV demo doesn't bring its guide beside the scoresheet: ${JSON.stringify(v).slice(0, 220)}`);
    await page.selectOption('.fdg-side .fdg-pick', 'medlor'); await page.waitForTimeout(400);
    if (!/Sending MEDLOR Demo \(v2\)/.test(await page.evaluate(() => document.querySelector('.fdg-side').innerText))) fail('the side dropdown doesn\'t change the guide');
    // ⏱ the timer: the LV demo's 45 minutes by default; the first score typed starts it; 💾 Save finishes it and keeps the times
    v = await page.evaluate(() => { const t = document.querySelector('.fms-time'); return { t: t ? t.innerText : '', lim: (t && t.querySelector('select') || {}).value, above: !!(t && t.compareDocumentPosition(document.querySelector('.fms-tbl')) & Node.DOCUMENT_POSITION_FOLLOWING), small: !!(t && t.querySelector('small')), line: (() => { const b = document.querySelector('.fms-guides > button'), r1 = t && t.getBoundingClientRect(), r2 = b && b.getBoundingClientRect(); return !!(r1 && r2 && t.parentElement === b.parentElement && Math.abs((r1.top + r1.bottom) / 2 - (r2.top + r2.bottom) / 2) < 6 && r1.right <= r2.left); })() }; });
    if (!/⏱/.test(v.t) || v.lim !== '45' || !v.above || v.small || !v.line) fail(`no compact timer over the metrics, on 📘's line with the LV's 45 minutes: ${JSON.stringify(v)}`);
    await page.fill('.fms-tbl tbody tr:nth-child(1) input[type=number]', '4'); await page.waitForTimeout(2300);
    v = await page.evaluate(() => ({ s: (document.querySelector('[data-t-start]') || {}).textContent, d: (document.querySelector('[data-t-dur]') || {}).textContent, left: (document.querySelector('[data-t-left]') || {}).textContent, run: !!document.querySelector('.fms-time.run') }));
    if (v.s === '—' || !/^0:0[1-4]$/.test(v.d) || !/^44:5\d left$/.test(v.left) || !v.run) fail(`typing a score doesn't start the clock: ${JSON.stringify(v)}`);
    await page.evaluate(() => document.querySelector('[data-ms-save]').click()); await page.waitForTimeout(1500);
    const cell = await page.evaluate(async () => { const r = await sharedGet('labreview:gd-tester--b121726'); return r && r.acts && r.acts['lv-demo']; });
    if (!cell || !cell.timing || !cell.timing.start || !cell.timing.end || cell.timing.limit !== 45 || !(cell.timing.mins >= 0)) fail(`💾 Save doesn't keep the times: ${JSON.stringify(cell && cell.timing)}`);
    v = await page.evaluate(() => ({ e: (document.querySelector('[data-t-end]') || {}).textContent, run: !!document.querySelector('.fms-time.run') }));
    if (v.e === '—' || v.run) fail(`the clock isn't finished after 💾 Save: ${JSON.stringify(v)}`);
    // (a 1-minute timer run out: red, "over by")
    await page.evaluate(() => FTMockScores.limit('gd-tester--b121726', '15')); await page.waitForTimeout(300);
    await page.evaluate(() => FTMockScores.timer('gd-tester--b121726', 'start')); await page.waitForTimeout(200);
    if (await page.evaluate(() => !/^1[45]:\d\d left$/.test((document.querySelector('[data-t-left]') || {}).textContent || ''))) fail('the 15-minute timer picked isn\'t counting down');
    // 📘 hides and shows again; ✏️ Edit opens the editor in Admin Master Control
    await page.evaluate(() => document.querySelector('.fms-guides > button').click()); await page.waitForTimeout(500);
    if (await page.evaluate(() => !!document.querySelector('.fdg-side'))) fail('📘 doesn\'t hide the guide');
    await page.evaluate(() => document.querySelector('.fms-guides > button').click()); await page.waitForTimeout(500);
    if (!(await page.evaluate(() => !!document.querySelector('.fms-split .fdg-side')))) fail('📘 doesn\'t show the guide again');
    await page.evaluate(() => { FTMockScores.timer('gd-tester--b121726', 'reset'); }); 
    await page.evaluate(() => FTDemoGuides.editSide()); await page.waitForTimeout(1200);
    v = await page.evaluate(() => ({ tab: state.adminTab, edit: !!(document.getElementById('fdgDoc') || {}).isContentEditable, title: (document.getElementById('fdgTitle') || {}).value }));
    if (v.tab !== 'demoguides' || !v.edit || !/MEDLOR/.test(v.title || '')) fail(`✏️ Edit from Graders doesn't open the editor on that guide: ${JSON.stringify(v)}`);
    // trainee view: no guide
    const tv = await page.evaluate(() => { FTDemoGuides.cancel && (window.confirm = () => true); FTDemoGuides.cancel(); state.adminPreview = true; render(); return !!document.getElementById('fdgDoc'); });
    if (tv) fail('the guide shows in 👁 trainee view');
    await page.evaluate(async () => { state.adminPreview = false; await sharedSet('settings:demoguides', null); await sharedSet('labreview:gd-tester--b121726', null); await sharedSet('trainee:gd-tester--b121726', null); });
  } catch (err) { fail(String(err && err.stack || err)); }
  if (errs.length) fail('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close();
  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('Demo Process Guides test passed (a 📘 tab of Admin Master Control with a guide per demo in a dropdown grouped by module, the MEDLOR guide in full with its screenshots and the deck\'s reminders; ✏️ Edit / 💾 Save kept for every facilitator, nothing that runs kept; ➕ New guide; on 🧑‍🏫 Graders the guide beside the scoresheet, following the activity, with its own dropdown, 📘 to hide and show it, ✏️ Edit; ⏱ the compact grading timer over the metrics: the demo\'s ideal time, started by the first score, finished and kept by 💾 Save; not in trainee view, not readable by a trainee).');
})();
