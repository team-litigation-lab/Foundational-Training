// 📘 Demo Process Guides (js/ft-demo-guides.js): a tab of 🛡 Admin Master Control, for facilitators only — the Sending MEDLOR
// Demo guide shown in full with its screenshots; ✏️ Edit changes it in place and 💾 Save keeps it (settings:demoguides) for
// the next facilitator; nothing that runs survives a save; ➕ New guide adds another; the Worker doesn't let a trainee read it.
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
      h1: (document.querySelector('#fdgDoc h1') || {}).textContent || '', steps: document.querySelectorAll('#fdgDoc h2').length,
      imgs: [...document.querySelectorAll('#fdgDoc img')].map(i => i.complete && i.naturalWidth > 0).filter(Boolean).length }));
    if (!v.tab) fail('no 📘 Demo Process Guides button in Admin Master Control');
    if (!/Sending MEDLOR Demo/.test(v.h1) || v.steps !== 10) fail(`the MEDLOR guide isn't shown in full: ${JSON.stringify(v)}`);
    if (v.imgs !== 8) fail(`the guide's 8 screenshots don't load: ${v.imgs}`);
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
    v = await page.evaluate(() => ({ t: document.getElementById('fdgDoc').innerText, edit: document.getElementById('fdgDoc').isContentEditable, x: window.__x || window.__y }));
    if (!/Follow up/.test(v.t) || v.edit) fail(`the saved guide isn't shown after a reload: ${JSON.stringify(v).slice(0, 200)}`);
    if (v.x) fail('a script in the guide ran');
    // ➕ New guide
    await page.evaluate(() => { window.prompt = () => 'Sending Insurance LOR Demo'; }); await page.evaluate(() => FTDemoGuides.add()); await page.waitForTimeout(1500);
    const n = await page.evaluate(async () => ((await sharedGet('settings:demoguides')) || {}).guides.map(x => x.title));
    if (n.length !== 2 || n[1] !== 'Sending Insurance LOR Demo') fail(`➕ New guide didn't add one: ${JSON.stringify(n)}`);
    // 📘 on 🧑‍🏫 Graders: the button opens the guide over the page; ✏️ Edit opens it in Admin Master Control, editable
    await page.evaluate(() => { window.confirm = () => true; if (document.getElementById('fdgTitle')) FTDemoGuides.cancel(); state.adminTab = 'graders'; goto('admin'); });
    await page.waitForFunction(() => [...document.querySelectorAll('.fms-guides button')].some(b => /Demo Process Guides/.test(b.textContent)), null, { timeout: 20000 }).catch(() => fail('no 📘 Demo Process Guides button on 🧑‍🏫 Graders'));
    await page.evaluate(() => document.querySelector('.fms-guides button').click()); await page.waitForTimeout(800);
    v = await page.evaluate(() => { const m = document.getElementById('fdgPop'); return { open: !!m && !m.hidden, t: m ? m.innerText : '', tabs: m ? m.querySelectorAll('.fdg-tab').length : 0, still: state.adminTab }; });
    if (!v.open || !/Sending MEDLOR Demo \(v2\)/.test(v.t) || !/Step 1/.test(v.t) || v.tabs !== 2 || v.still !== 'graders') fail(`the Graders button doesn't show the guides over the page: ${JSON.stringify(v).slice(0, 200)}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    if (await page.evaluate(() => { const m = document.getElementById('fdgPop'); return !!m && !m.hidden; })) fail('Escape doesn\'t close the guide');
    await page.evaluate(() => document.querySelector('.fms-guides button').click()); await page.waitForTimeout(800);
    await page.evaluate(() => FTDemoGuides.editFromPop()); await page.waitForTimeout(1200);
    v = await page.evaluate(() => ({ tab: state.adminTab, edit: !!(document.getElementById('fdgDoc') || {}).isContentEditable, pop: !!document.querySelector('#fdgPop:not([hidden])') }));
    if (v.tab !== 'demoguides' || !v.edit || v.pop) fail(`✏️ Edit from Graders doesn't open the editor: ${JSON.stringify(v)}`);
    // trainee view: no guide
    const tv = await page.evaluate(() => { FTDemoGuides.cancel && (window.confirm = () => true); FTDemoGuides.cancel(); state.adminPreview = true; render(); return !!document.getElementById('fdgDoc'); });
    if (tv) fail('the guide shows in 👁 trainee view');
    await page.evaluate(async () => { state.adminPreview = false; await sharedSet('settings:demoguides', null); });
  } catch (err) { fail(String(err && err.stack || err)); }
  if (errs.length) fail('page errors: ' + errs.slice(0, 3).join(' | '));
  await browser.close();
  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('Demo Process Guides test passed (a 📘 tab of Admin Master Control showing the MEDLOR guide in full with its screenshots; ✏️ Edit / 💾 Save kept for every facilitator, nothing that runs kept; ➕ New guide; not in trainee view, not readable by a trainee).');
})();
