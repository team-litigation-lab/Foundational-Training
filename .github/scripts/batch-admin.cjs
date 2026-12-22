// 🗂 The batch's VAs (js/ft-batch-admin.js, worker.js /api/batch/*):
//   - the worker: 🚫 an offboarded VA can't sign in again (name + batch, as a Portal ticket would) and their open session reads
//     nothing but their own record, shown not approved; ↩ restore gives the access back; a trainee can't call /api/batch/*;
//     📦 the batch's Drive folder, every record of a VA saved as one JSON file, then the clear: the working records gone, the
//     trainee record kept (slim, archived, with the scorecard snapshot) with the trainer's reviews, and the access closed;
//   - the page: 📋 Mock Call Scorecards opens on the current batch (the one that started last) with a column per registered
//     VA, the Reception scorecard's criteria down the side, the weighted average and the % following the scores, and Save
//     writing labreview:<id> as Trainer Inputs does; 🚫 Offboard removes a VA from the sheet and the batch folders and lists
//     them under 🚫 Offboarded VAs, ↩ Restore access brings them back; 📦 Archive asks for the Drive folder, saves the
//     summaries (Scorecard Summary, Mock Call & Demo Scorecards, Progress Matrix, the batch summary) and each VA's records,
//     then clears the batch: it leaves Batch Folders and shows under ☁ Saved to Google Drive.
// Usage: NODE_PATH=…/node_modules node .github/scripts/batch-admin.cjs http://localhost:8787/
const { chromium } = require('playwright');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);

async function workerChecks() {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map();
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
    GDRIVE_SA_EMAIL: 'ci@sa.example', GDRIVE_SA_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k), list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  // Google Drive, answered here: folders made, files uploaded (resumable)
  const drive = { folders: [], files: {} }; let n = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    const reply = (o, h) => new Response(JSON.stringify(o), { status: 200, headers: Object.assign({ 'Content-Type': 'application/json' }, h || {}) });
    if (u.startsWith('https://oauth2.googleapis.com/token')) return reply({ access_token: 'ci-token' });
    if (u.startsWith('https://www.googleapis.com/drive/v3/files?q=')) return reply({ files: [] });
    if (u.startsWith('https://www.googleapis.com/drive/v3/files?supportsAllDrives')) { const m = JSON.parse(init.body); const id = 'fold' + (++n) + 'xxxxxxxx'; drive.folders.push(Object.assign({ id }, m)); return reply({ id, webViewLink: 'https://drive.google.com/drive/folders/' + id }); }
    if (u.startsWith('https://www.googleapis.com/upload/drive/v3/files')) { const m = JSON.parse(init.body); return new Response('{}', { status: 200, headers: { Location: 'https://upload.example/' + encodeURIComponent(JSON.stringify(m)) } }); }
    if (u.startsWith('https://upload.example/')) { const m = JSON.parse(decodeURIComponent(u.slice(23))); const id = 'file' + (++n); drive.files[m.name] = { parent: m.parents[0], body: Buffer.from(await new Response(init.body).arrayBuffer()).toString('utf8') }; return reply({ id, name: m.name, webViewLink: 'https://drive.google.com/file/d/' + id + '/view' }); }
    return realFetch(url, init);
  };
  try {
    const call = async (p, body, token) => { const res = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }), env, { waitUntil() {} }); return { status: res.status, body: await res.json().catch(() => null) }; };
    const signin = async () => call('/api/auth/trainee', { name: 'Ana Cruz', batch: 'B103026' });
    const s = await signin(), t = s.body.token, id = s.body.id;
    const at = (await call('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
    const set = (k, v, tok) => call('/api/storage/set', { key: k, value: JSON.stringify(v) }, tok);
    const get = async (k, tok) => { const r = await call('/api/storage/get', { key: k }, tok); return r.status === 200 ? JSON.parse((r.body || {}).value || 'null') : { status: r.status }; };
    await set('trainee:' + id, { id, name: 'Ana Cruz', batch: 'B103026', approved: true, dayProgress: { 1: { done: true, score: 90, extra: 'x'.repeat(50) } } }, at);
    await set('progress:' + id, { data: { notes: 'mine' } }, t);
    await set('labreview:' + id, { acts: { 'reception-live': { status: 'Passed', score: 80 } } }, at);
    await set('feedback:' + id, { days: { 1: { status: 'sent', summary: 'Good' } } }, at);
    await set('guide:' + id + ':lor', { html: '<p>guide</p>' }, t);
    if ((await call('/api/batch/offboard', { id }, t)).status !== 403) fail('a trainee could offboard (an admin\'s action)');
    // 🚫 offboard
    if ((await call('/api/batch/offboard', { id, reason: 'Resigned' }, at)).status !== 200) fail('the admin couldn\'t offboard a VA');
    let r = await get('trainee:' + id, at);
    if (!r.offboarded || r.offboarded.reason !== 'Resigned' || r.approved !== false) fail(`the offboarded record isn't marked: ${JSON.stringify(r)}`);
    if ((await signin()).status !== 403 || (await signin()).body.code !== 'access-offboarded') fail('an offboarded VA could sign in again');
    r = await get('trainee:' + id, t);
    if (!r || r.approved !== false) fail('an offboarded VA\'s open session doesn\'t read their record as not approved (the page signs them out on it)');
    if ((await get('progress:' + id, t)).status !== 403) fail('an offboarded VA\'s open session still reads their records');
    if ((await set('progress:' + id, { data: {} }, t)).status !== 403) fail('an offboarded VA\'s open session still writes');
    if ((await call('/api/batch/offboard', { id, restore: true }, at)).status !== 200) fail('the admin couldn\'t restore an offboarded VA');
    if ((await signin()).status !== 200) fail('a restored VA can\'t sign in');
    r = await get('trainee:' + id, at);
    if (r.offboarded || r.approved !== true || r.rejected) fail(`the restored record isn't back: ${JSON.stringify(r)}`);
    if (!(await get('progress:' + id, t)).data) fail('a restored VA can\'t read their records');
    // 📦 the batch to Drive
    let f = await call('/api/batch/drive-folder', { folder: 'not a link', batch: 'B103026' }, at);
    if (f.status !== 400 || f.body.code !== 'no-folder') fail('a link that isn\'t a Drive folder is taken');
    f = await call('/api/batch/drive-folder', { folder: 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp', batch: 'B103026' }, at);
    if (f.status !== 200 || !f.body.folder || !f.body.records) fail(`the batch's folder wasn't made: ${JSON.stringify(f.body)}`);
    else {
      if (!/^Batch B103026 — Archive \d{4}-\d\d-\d\d$/.test(drive.folders[0].name) || drive.folders[0].parents[0] !== '1AbCdEfGhIjKlMnOp' || drive.folders[1].name !== 'Full records') fail(`the folders aren't named and placed: ${JSON.stringify(drive.folders)}`);
      const fl = await call('/api/batch/backup-files', { parent: f.body.folder.id, files: [{ name: 'B103026 - Scorecard Summary.csv', text: 'Trainee\r\nAna' }] }, at);
      if (fl.status !== 200 || !(drive.files['B103026 - Scorecard Summary.csv'] || {}).body.includes('Ana')) fail('a summary file wasn\'t saved');
      const bt = await call('/api/batch/backup-trainee', { id, parent: f.body.records.id }, at);
      const file = Object.entries(drive.files).find(([k]) => k.endsWith('.json'));
      if (bt.status !== 200 || !file) fail(`the VA's records weren't saved: ${JSON.stringify(bt.body)}`);
      else { const j = JSON.parse(file[1].body); for (const k of ['trainee:', 'progress:', 'labreview:', 'feedback:', 'guide:']) if (!Object.keys(j.records).some(x => x.startsWith(k))) fail(`the VA's full records lack ${k}`); }
      if ((await call('/api/batch/purge', { id }, t)).status !== 403) fail('a trainee could clear records');
      const pu = await call('/api/batch/purge', { id, scorecard: { overall: 84, systems: [{ id: 'trainer', avg: 80 }] }, backup: { folder: f.body.folder.link } }, at);
      if (pu.status !== 200) fail('the clear failed');
      for (const k of ['progress:', 'guide:']) if ([...store.keys()].some(x => x.startsWith('ft:' + k + id))) fail(`the clear left ${k}`);
      for (const k of ['labreview:', 'feedback:']) if (!store.has('ft:' + k + id)) fail(`the clear removed ${k} (the Main Portal reads it)`);
      r = await get('trainee:' + id, at);
      if (!r.archived || !r.purgedAt || !r.scorecard || r.scorecard.overall !== 84 || !r.backup || r.dayProgress[1].score !== 90 || r.dayProgress[1].extra) fail(`the kept record isn't slim, archived, with its scorecard: ${JSON.stringify(r)}`);
      if ((await signin()).body.code !== 'access-archived') fail('a VA of a cleared batch can sign in again');
    }
  } finally { globalThis.fetch = realFetch; }
}

(async () => {
  await workerChecks();
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ viewport: { width: 1500, height: 950 } })).newPage();
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  const put = (k, v) => page.evaluate(([k, v]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k, value: JSON.stringify(v) }) }), [k, v]);
  const get = k => page.evaluate(async k => JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k }) }).then(r => r.json())).value || 'null'), k);
  const text = sel => page.evaluate(s => (document.querySelector(s) || {}).innerText || '', sel);
  try {
    await page.goto(BASE); await page.waitForFunction(() => typeof FTMockScores === 'object', null, { timeout: 20000 });
    const VAS = [['ana-cruz--b103026', 'Ana Cruz', 'B103026'], ['ben-diaz--b103026', 'Ben Diaz', 'B103026'], ['cara-lim--b103026', 'Cara Lim', 'B103026'], ['old-one--b090126', 'Old One', 'B090126']];
    for (const [id, name, batch] of VAS) {
      await put('trainee:' + id, { id, name, batch, approved: true, registeredAt: new Date(Date.now() - 5 * 864e5).toISOString(), dayProgress: { 1: { done: true, score: 88 } } });
      await put('progress:' + id, { data: { notes: name } });
    }
    // (opened where a trainer finds it: 🧑‍🏫 Graders: Mock Calls & Demos, which draws the scorecards under its graders; the
    // sheet must leave "Loading …’s scorecards…" there once the scores are read)
    await page.evaluate(() => { state.isAdmin = true; state.adminTab = 'graders'; goto('admin'); });
    await page.waitForFunction(() => !!document.querySelector('.fms-sheet .fms-tbl'), null, { timeout: 20000 });
    // (no 🧑‍🏫 Trainer Inputs on the Graders tab, and no separate list of grader buttons: one sheet scores every mock call and demo)
    if (await page.evaluate(() => [...document.querySelectorAll('main h3')].some(h => /(?:Trainer|Facilitator) Inputs/.test(h.textContent)))) fail('🧑‍🏫 Trainer Inputs is still on 🧑‍🏫 Graders');
    if (await page.$('.ftgr')) fail('the old list of grader buttons is still on 🧑‍🏫 Graders');
    // the current batch (started last); the Activity list holds every mock call and demo, in two groups
    const sel = await page.evaluate(() => { const s = document.querySelector('.fms-pick select[aria-label=Batch]'); return s.options[s.selectedIndex].text; });
    if (!/B103026.*current/.test(sel)) fail(`the sheet didn't open on the current batch: ${sel}`);
    const groups = await page.evaluate(() => [...document.querySelectorAll('.fms-act optgroup')].map(g => g.label));
    if (groups.join() !== '📞 Mock calls,🖥 Demos,📝 Assessments') fail(`the Activity list isn't grouped into mock calls, demos and assessments: ${groups}`);
    // 📝 the Assessments: Day 5's Attorney Calendar Management Activity, Day 8's Intake Worksheet and Day 11's LOR Drafting
    // Activity (the letters handed in on Drive), graded here too
    const assess = await page.evaluate(() => [...document.querySelectorAll('.fms-act optgroup[label="📝 Assessments"] option')].map(o => o.value));
    if (assess.join() !== 'atty-calendar-activity,intake-worksheet,lor-drafting') fail(`the Assessments aren't the three handed-in activities: ${assess}`);
    // 🔎 finding a sheet (FTMockScores.find): part of an activity's or a trainee's name opens it; the Intake Worksheet shows the link the trainee submitted
    await put('actsub:cara-lim--b103026', { items: { intakews: { answer: 'https://docs.google.com/document/d/CARA-WS/edit', submittedAt: '2026-11-05T10:00:00Z' } } });
    // (no 🔎 search box: the Activity and Trainee lists already pick both — FTMockScores.find stays, for the links that open a sheet)
    if (await page.$('.fms-search')) fail('the 🔎 search box is still on 🧑‍🏫 Graders, beside the Activity and Trainee lists it repeats');
    await page.evaluate(q => FTMockScores.find(q), 'intake work'); await page.waitForTimeout(400);
    await page.evaluate(q => FTMockScores.find(q), 'cara');
    await page.waitForFunction(() => /Open it/.test((document.querySelector('[data-ms-ref]') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
    const found = await page.evaluate(() => ({ act: document.querySelector('.fms-act').value, va: (document.querySelector('.fms-sheet') || {}).getAttribute('data-va'),
      ref: (document.querySelector('[data-ms-ref] a') || {}).href || '' }));
    if (found.act !== 'intake-worksheet' || found.va !== 'cara-lim--b103026' || !/CARA-WS/.test(found.ref)) fail(`the search didn't open Cara's Intake Worksheet with her link: ${JSON.stringify(found)}`);
    // an Assessment is scored in %, with no criteria, and saved like any scoresheet; it reaches the trainee's Score Card
    if (await page.$('.fms-tbl tbody tr td input[type=number]')) fail('an Assessment shows criteria it has none of');
    await page.fill('.fms-foot input[data-score]', '85'); await page.click('[data-ms-save]'); await page.waitForTimeout(1500);
    const benWs = (((await get('labreview:cara-lim--b103026')) || {}).acts || {})['intake-worksheet'] || {};
    if (benWs.score !== 85 || benWs.status !== 'Passed') fail(`Cara's Intake Worksheet score wasn't saved: ${JSON.stringify(benWs)}`);
    const onCard = await page.evaluate(async () => window.ftTrainerItems({ rec: { 'labreview:': await sharedGet('labreview:cara-lim--b103026') }, shared: {} }).find(x => x.ref === 'act:intake-worksheet'));
    if (!onCard || onCard.pct !== 85) fail(`the graded Intake Worksheet isn't on Cara's Score Card: ${JSON.stringify(onCard)}`);
    // 📅 the Attorney Calendar Management Activity is scored all or nothing per item: the items fully right out of 19, read on the
    // 5-point scale (4/19 = 1.05/5), kept as their share (21%) — not a % typed in, nor the calendar mock call's scorecard
    await page.evaluate(q => FTMockScores.find(q), 'attorney calendar'); await page.waitForTimeout(400);
    await page.evaluate(q => FTMockScores.find(q), 'cara'); await page.waitForTimeout(600);
    { const f = await page.evaluate(() => ({ act: document.querySelector('.fms-act').value, cal: !!document.querySelector('.fms-foot input[data-cal19]'), lab: ((document.querySelector('.fms-cal19') || {}).textContent || '').replace(/\s+/g, ' ') }));
      if (f.act !== 'atty-calendar-activity' || !f.cal || !/Items fully right/.test(f.lab) || !/\/ 19/.test(f.lab)) fail(`the Attorney Calendar Management Activity isn't scored as items right out of 19: ${JSON.stringify(f)}`); }
    await page.fill('.fms-foot input[data-cal19]', '4');
    { const t = await page.evaluate(() => (document.querySelector('[data-cal19-of5]') || {}).textContent || '');
      if (!/= 1\.05\/5 \(21%\)/.test(t)) fail(`4 items right doesn't read 1.05/5 (21%): ${t}`); }
    await page.click('[data-ms-save]'); await page.waitForTimeout(1500);
    { const c = (((await get('labreview:cara-lim--b103026')) || {}).acts || {})['atty-calendar-activity'] || {};
      const it = await page.evaluate(async () => window.ftTrainerItems({ rec: { 'labreview:': await sharedGet('labreview:cara-lim--b103026') }, shared: {} }).find(x => x.ref === 'act:atty-calendar-activity'));
      if (c.score !== 21 || !it || it.of19 !== 4 || it.mark5 !== 1.05) fail(`4/19 wasn't saved as 21% and read back as 4/19 = 1.05/5: ${JSON.stringify(c)} ${JSON.stringify(it)}`); }
    // 📊 every trainee's score for the activity, at once: an activity searched for opens the table; a name opens that trainee
    await page.evaluate(q => FTMockScores.find(q), 'intake worksheet'); await page.waitForTimeout(500);
    const tbl = await page.evaluate(() => ({ open: !!(document.querySelector('.fms-all') || {}).open, rows: [...document.querySelectorAll('.fms-all-tbl tbody tr')].map(r => [...r.cells].map(c => c.innerText.trim())) }));
    const caraRow = tbl.rows.find(r => /^Cara Lim/.test(r[0]));
    if (!tbl.open || tbl.rows.length !== 3 || !caraRow || caraRow[1] !== 'Passed' || !/^85%/.test(caraRow[2]) || !tbl.rows.some(r => /^Ana Cruz/.test(r[0]) && r[2] === '—')) fail(`the all-trainees table for the Intake Worksheet isn't right: ${JSON.stringify(tbl)}`);
    await page.click('.fms-all-tbl a:has-text("Ana Cruz")'); await page.waitForTimeout(400);
    { const w = await page.evaluate(() => (document.querySelector('.fms-sheet') || {}).getAttribute('data-va'));
      if (w !== 'ana-cruz--b103026') fail(`a name in the all-trainees table didn't open their scoresheet: ${w}`); }
    // (and a search with no match says so, leaving the sheet as it is)
    await page.evaluate(q => FTMockScores.find(q), 'zzz nobody'); await page.waitForTimeout(300);
    if ((await page.evaluate(() => document.querySelector('.fms-act').value)) !== 'intake-worksheet') fail('a search with no match changed the sheet');
    // 📤 Day 11's LOR Drafting Activity: the scoresheet shows the two Drive links the trainee handed in, and its score is on the Score Card
    await put('actsub:cara-lim--b103026', { items: { intakews: { answer: 'https://docs.google.com/document/d/CARA-WS/edit', submittedAt: '2026-11-05T10:00:00Z' },
      lor: { answers: ['https://docs.google.com/document/d/CARA-1P/edit', 'https://docs.google.com/document/d/CARA-3P/edit'], answer: 'https://docs.google.com/document/d/CARA-1P/edit', submittedAt: '2026-11-12T10:00:00Z' } } });
    await page.evaluate(() => { FTMockScores.find('LOR Drafting Activity'); FTMockScores.find('Cara Lim'); });
    await page.waitForFunction(() => /Their LORs/.test((document.querySelector('[data-ms-ref]') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
    { const l = await page.evaluate(() => ({ act: document.querySelector('.fms-act').value, links: [...document.querySelectorAll('[data-ms-ref] a')].map(a => a.href) }));
      if (l.act !== 'lor-drafting' || !l.links.some(u => /CARA-1P/.test(u)) || !l.links.some(u => /CARA-3P/.test(u))) fail(`the LOR Drafting Activity's scoresheet doesn't show Cara's two LOR links: ${JSON.stringify(l)}`); }
    await page.fill('.fms-foot input[data-score]', '90'); await page.click('[data-ms-save]'); await page.waitForTimeout(1500);
    { const lr = (((await get('labreview:cara-lim--b103026')) || {}).acts || {})['lor-drafting'] || {};
      const card = await page.evaluate(async () => window.ftTrainerItems({ rec: { 'labreview:': await sharedGet('labreview:cara-lim--b103026') }, shared: {} }).find(x => x.ref === 'act:lor-drafting'));
      if (lr.score !== 90 || !card || card.pct !== 90) fail(`Cara's LOR Drafting score isn't saved or isn't on her Score Card: ${JSON.stringify({ lr, card })}`); }
    // (back to the Reception Mock Call and Ana, where the rest of this test grades)
    await page.evaluate(() => { FTMockScores.find('Reception Mock Call'); FTMockScores.find('Ana Cruz'); });
    await page.waitForFunction(() => !!document.querySelector('.fms-sheet .fms-tbl tbody tr input[type=number]'), null, { timeout: 10000 });
    // one trainee's scorecard at a time: the dropdown lists the batch's trainees, the sheet shows the one picked (the first by name)
    const vas = await page.evaluate(() => [...document.querySelectorAll('.fms-va option')].map(o => o.textContent.split(' · ')[0]));
    if (vas.join() !== 'Ana Cruz,Ben Diaz,Cara Lim') fail(`the trainee dropdown isn't the batch's trainees: ${vas}`);
    const who = () => page.evaluate(() => (document.querySelector('.fms-sheet') || {}).getAttribute('data-va'));
    if ((await who()) !== 'ana-cruz--b103026') fail(`the sheet doesn't show the first trainee: ${await who()}`);
    // the Training Guide's format: criterion | Score | Remarks, then the WEIGHTED AVERAGE
    const hd = await page.evaluate(() => [...document.querySelectorAll('.fms-tbl thead th')].map(t => t.textContent));
    if (hd.length !== 3 || hd[1] !== 'Score' || hd[2] !== 'Remarks') fail(`the scorecard's columns aren't criterion | Score | Remarks: ${hd}`);
    const rows = await page.evaluate(() => [...document.querySelectorAll('.fms-tbl tbody tr td:first-child')].map(t => t.textContent));
    if (!rows[0].startsWith('Introduction of Law Firm') || rows[rows.length - 1] !== 'WEIGHTED AVERAGE') fail(`the scorecard rows aren't there: ${rows.slice(0, 3)}`);
    const nCrit = await page.evaluate(() => FT_RUBRICS.list.reception.criteria.filter(c => !c.retired).length);   // (Tools Utilization, last, is retired: hidden)
    // Ana: 4 on every criterion → 4.00/5 → 80%
    for (let i = 0; i < nCrit; i++) await page.fill(`.fms-tbl tbody tr:nth-child(${i + 1}) input[type=number]`, '4');
    await page.fill('.fms-tbl tbody tr:nth-child(1) textarea', 'Clear intro');
    await page.fill('.fms-cmt textarea', 'Good, with improvements needed.');
    // (🧑‍🏫 Facilitated by is a dropdown of the names used; ➕ Another name… adds one)
    if (await page.evaluate(() => document.querySelector('.fms-fac').tagName) !== 'SELECT') fail('Facilitated by isn\'t a dropdown');
    page.once('dialog', d => d.accept('Coach Ana Reyes'));
    await page.selectOption('.fms-fac', '__new'); await page.waitForTimeout(300);
    if (await page.evaluate(() => document.querySelector('.fms-fac').value) !== 'Coach Ana Reyes') fail('➕ Another name… didn\'t add and pick the name');
    // (the Result follows the score: 4/5 is over the passing 3/5)
    // (💾 Save under the scoresheet, after the weighted average; not in the banner)
    if (!(await page.$('.fms-tbl + .fms-savebar [data-ms-save]')) || await page.$('.fms-banner [data-ms-save]')) fail('💾 Save should be under the weighted average, not in the banner');
    if (await page.$('[data-ms-status]')) fail('the Graders still has a Result picker');
    if (await page.evaluate(() => FTMockScores.status()) !== 'Passed') fail(`4/5 didn't set the Result to Passed: ${await page.evaluate(() => FTMockScores.status())}`);
    await page.fill('.fms-tbl tbody tr:nth-child(1) input[type=number]', '1');
    for (let i = 1; i < nCrit; i++) await page.fill(`.fms-tbl tbody tr:nth-child(${i + 1}) input[type=number]`, '2');
    // (under 3/5 is Failed — it still counts; Redo is only the trainer's own choice)
    if (await page.evaluate(() => FTMockScores.status()) !== 'Failed') fail(`under 3/5 didn't set the Result to Failed: ${await page.evaluate(() => FTMockScores.status())}`);
    for (let i = 0; i < nCrit; i++) await page.fill(`.fms-tbl tbody tr:nth-child(${i + 1}) input[type=number]`, '4');
    const avg = await text('.fms-tbl [data-avg]'), sc = await page.inputValue('.fms-sheet [data-score]');
    if (avg !== '4.00/5' || sc !== '80') fail(`the average and the score don't follow the scores: ${avg} ${sc}`);
    if (!/Save 1 trainee/.test(await text('[data-ms-save]'))) fail(`Save doesn't count the trainee changed: ${await text('[data-ms-save]')}`);
    // › Next: Ben's scorecard; Ana's unsaved scores stay (● not saved in the dropdown) and Save still counts her
    await page.evaluate(() => FTMockScores.step(1)); await page.waitForTimeout(300);
    if ((await who()) !== 'ben-diaz--b103026') fail(`› didn't show the next trainee: ${await who()}`);
    if (!/Ana Cruz · ● not saved/.test(await page.evaluate(() => [...document.querySelectorAll('.fms-va option')].map(o => o.textContent).join('|')))) fail('the dropdown doesn\'t mark Ana\'s unsaved scorecard');
    if (!/Save 1 trainee/.test(await text('[data-ms-save]'))) fail('switching trainee lost the unsaved scorecard');
    await page.evaluate(() => FTMockScores.va('ana-cruz--b103026')); await page.waitForTimeout(300);
    if ((await page.inputValue('.fms-sheet [data-score]')) !== '80') fail('Ana\'s typed scores are gone after switching back');
    await page.click('[data-ms-save]'); await page.waitForTimeout(1500);
    const lr = await get('labreview:ana-cruz--b103026'), c = ((lr || {}).acts || {})['reception-live'] || {};
    if (c.status !== 'Passed' || c.score !== 80 || !c.rubric || c.rubric.avg !== 4 || c.rubric.feedback[0] !== 'Clear intro' || !/improvements/.test(c.comment) || c.facilitator !== 'Coach Ana Reyes') fail(`the scorecard wasn't saved as Trainer Inputs saves it: ${JSON.stringify(c)}`);
    if (await get('labreview:ben-diaz--b103026')) fail('a VA who wasn\'t scored got a record');
    // ✅ a graded mock call counts on the scorecards at once (Passed, and Failed too); ↻ Ask for a Redo keeps it off them
    const counted = r => page.evaluate(r => (window.ftTrainerItems({ rec: { 'labreview:': r }, shared: {} }) || []).filter(x => /Reception Mock Call/i.test(x.name)).map(x => x.pct + '|' + x.note), r);
    if (!/^80\|Passed/.test((await counted(lr)).join())) fail(`a Passed mock call doesn't count on the scorecards: ${await counted(lr)}`);
    if (!/^40\|Failed/.test((await counted({ acts: { 'reception-live': { status: 'Redo', score: 40 } } })).join())) fail('a Failed mock call (or one saved as an automatic Redo before) doesn\'t count on the scorecards');
    await page.evaluate(() => FTMockScores.redo('ana-cruz--b103026')); await page.waitForTimeout(300);
    if (await page.evaluate(() => FTMockScores.status()) !== 'Redo' || !/Redo asked/.test(await text('.fms-redo'))) fail('↻ Ask for a Redo didn\'t set the Result to Redo');
    await page.click('[data-ms-save]'); await page.waitForTimeout(1500);
    const lr2 = await get('labreview:ana-cruz--b103026'), c2 = ((lr2 || {}).acts || {})['reception-live'] || {};
    if (c2.status !== 'Redo' || c2.redo !== true || c2.score !== 80) fail(`the Redo wasn't saved with the score kept: ${JSON.stringify(c2)}`);
    if ((await counted(lr2)).length) fail(`a mock call sent back for a Redo still counts on the scorecards: ${await counted(lr2)}`);
    // 🎧 the Transcription Activity's automatic score (trackerreview:<id>.transcribe, worker.js gradeTranscription): Ben's
    // scoresheet starts from it, not saved and still "Not yet" until the trainer reviews it; ✓ Accept and Save make it the
    // trainer's (source auto-reviewed); Ana's own saved score (no scorecard) is never replaced by hers
    const autoG = { at: '2026-11-02T15:00:00Z', submittedAt: '2026-11-02T14:58:00Z', key: 'transcription', act: 'transcription-1', pct: 83, scored: 7, ai: true,
      scores: [null, null, null, 5, 3.5, null, 5, 4, 2.5, 4, 5], feedback: ['', '', '', '8 of 8 parts', '2 timestamps', '', '2 lines', 'Mostly clean.', 'No link', '3 of 4 parts', '15 min'],
      writing: { score: 4, grammar: ['"was went" → "went"'], spelling: [], format: [], summary: 'Mostly clean.' } };
    await put('trackerreview:ben-diaz--b103026', { days: {}, transcribe: { 1: autoG } });
    await put('trackerreview:ana-cruz--b103026', { days: {}, transcribe: { 1: autoG } });
    { const lr0 = await get('labreview:ana-cruz--b103026'); lr0.acts['transcription-1'] = { status: 'Redo', score: 40, date: '2026-11-03', at: '2026-11-03T10:00:00Z' }; await put('labreview:ana-cruz--b103026', lr0); }
    const autoView = () => page.evaluate(() => ({ bar: (document.querySelector('.fms-auto') || {}).innerText || '', c3: (document.querySelector('.fms-tbl tbody tr:nth-child(4) input') || {}).value,
      c0: (document.querySelector('.fms-tbl tbody tr:nth-child(1) input') || {}).value, score: (document.querySelector('.fms-sheet [data-score]') || {}).value, status: FTMockScores.status(),
      save: (document.querySelector('[data-ms-save]') || {}).textContent || '', opts: [...document.querySelectorAll('.fms-va option')].map(o => o.textContent).join('|'),
      wr: (document.querySelector('.fms-assist .wr-assist') || {}).innerText || '' }));
    await page.evaluate(() => { FTMockScores.refresh(); }); await page.waitForTimeout(1500);
    await page.evaluate(() => { FTMockScores.act('transcription-1'); FTMockScores.va('ben-diaz--b103026'); }); await page.waitForTimeout(800);
    let av = await autoView();
    if (!/Auto-scored/.test(av.bar) || !/83%/.test(av.bar) || av.c3 !== '5' || av.c0 !== '' || av.score !== '83') fail(`Ben's scoresheet doesn't start from the automatic score: ${JSON.stringify(av)}`);
    if (av.status !== 'Not yet') fail(`the automatic score set the Result before the trainer reviewed it: ${av.status}`);
    if (/Save 1 trainee/.test(av.save) || /not saved/.test(av.opts)) fail(`an automatic score the trainer hasn't touched is flagged not saved: ${av.save} | ${av.opts}`);
    if (!/auto-scored, to review/.test(av.opts)) fail(`the trainee dropdown doesn't mark Ben's automatic score: ${av.opts}`);
    if (!/Checked automatically/.test(av.wr) || !/was went/.test(av.wr)) fail(`the stored writing check isn't shown on Graders without a paste: ${av.wr.slice(0, 300)}`);
    // (read again: still filled in from the automatic score)
    await page.evaluate(() => FTMockScores.refresh()); await page.waitForTimeout(1500);
    await page.evaluate(() => { FTMockScores.act('transcription-1'); FTMockScores.va('ben-diaz--b103026'); }); await page.waitForTimeout(800);
    av = await autoView();
    if (av.c3 !== '5' || !/Auto-scored/.test(av.bar)) fail(`a reload didn't fill Ben's scoresheet from the automatic score again: ${JSON.stringify(av)}`);
    await page.click('[data-ms-accept]'); await page.waitForTimeout(300);
    if (await page.evaluate(() => FTMockScores.status()) !== 'Passed') fail(`✓ Accept didn't set the Result from the score: ${await page.evaluate(() => FTMockScores.status())}`);
    await page.fill('.fms-tbl tbody tr:nth-child(1) input[type=number]', '3');
    if (!/Save 1 trainee/.test(await text('[data-ms-save]'))) fail('Ben\'s reviewed scoresheet can\'t be saved');
    await page.click('[data-ms-save]'); await page.waitForTimeout(1500);
    const bt = (((await get('labreview:ben-diaz--b103026')) || {}).acts || {})['transcription-1'] || {};
    if (bt.source !== 'auto-reviewed' || bt.autoAt !== autoG.at || !bt.rubric || bt.rubric.scores[3] !== 5 || bt.rubric.scores[0] !== 3 || bt.status !== 'Passed') fail(`Ben's reviewed automatic score wasn't saved as the trainer's: ${JSON.stringify(bt)}`);
    await page.evaluate(() => FTMockScores.va('ana-cruz--b103026')); await page.waitForTimeout(500);
    av = await autoView();
    if (av.score !== '40' || av.c3 !== '' || /Accept/.test(av.bar)) fail(`Ana's own saved score was replaced by the automatic one: ${JSON.stringify(av)}`);
    const anaT = (((await get('labreview:ana-cruz--b103026')) || {}).acts || {})['transcription-1'] || {};
    if (anaT.score !== 40 || anaT.status !== 'Redo') fail(`Ana's saved transcription score changed: ${JSON.stringify(anaT)}`);
    // 🚫 offboard Cara
    page.once('dialog', d => d.accept('Offboarded: resigned'));
    await page.evaluate(() => confirmRevokeTrainee('cara-lim--b103026', 'Cara Lim')); await page.waitForTimeout(1500);
    const cara = await get('trainee:cara-lim--b103026');
    if (!cara || !cara.offboarded || cara.approved !== false) fail(`Cara wasn't offboarded: ${JSON.stringify(cara)}`);
    await page.evaluate(() => { state.adminTab = 'graders'; render(); }); await page.waitForTimeout(1200);
    if ((await page.evaluate(() => [...document.querySelectorAll('.fms-va option')].map(o => o.textContent).join('|'))).includes('Cara Lim')) fail('an offboarded VA is still on the sheet');
    // (a trainee on the platform's block list — access revoked, or their batch cleared — is off Graders too, as on every list)
    await page.evaluate(() => { window.FT_BLOCKED['ben-diaz--b103026'] = true; render(); }); await page.waitForTimeout(400);
    if ((await page.evaluate(() => [...document.querySelectorAll('.fms-va option')].map(o => o.textContent).join('|'))).includes('Ben Diaz')) fail('a blocked VA is still on Graders');
    await page.evaluate(() => { delete window.FT_BLOCKED['ben-diaz--b103026']; render(); }); await page.waitForTimeout(400);
    // 📁 the batches have their own tab in 🛡 Admin Master Control (js/ft-batch-admin.js batchesTab): the batch's card, the
    // 🚫 Offboarded VAs shelf with Cara and its ↩ Restore access; not at the foot of the 📋 Batch Sheet
    await page.evaluate(() => { state.adminTab = 'batches'; state.batchFolder = null; render(); }); await page.waitForTimeout(2000);
    let shelf = await page.evaluate(() => document.querySelector('main') ? document.querySelector('main').innerText : document.body.innerText);
    const row = await page.evaluate(() => ({ sec: (document.querySelector('.lp-admin-sec.active') || {}).innerText || '', tab: [...document.querySelectorAll('.admin-tab-btn.active')].map(b => b.innerText.trim()).join('|') }));
    if (!/Admin Master Control/.test(row.sec) || !/Batches/.test(row.tab)) fail(`📁 Batches isn't a tab of 🛡 Admin Master Control: ${JSON.stringify(row)}`);
    if (!/Offboarded VAs \(1\)[\s\S]*Cara Lim/.test(shelf) || !(await page.$('.batch-folder'))) fail(`📁 Batches doesn't show the batch's card and Cara under 🚫 Offboarded VAs: ${shelf.slice(0, 400)}`);
    if (await page.$('#bs-people')) fail('the batches are still at the foot of the 📋 Batch Sheet');
    page.once('dialog', d => d.accept());
    await page.click('button[data-id="cara-lim--b103026"]'); await page.waitForTimeout(1500);
    if ((await get('trainee:cara-lim--b103026')).approved !== true) fail('↩ Restore access didn\'t restore Cara');
    // a batch card: a batch the 📋 Batch Sheet lists opens there (not an empty sheet), as B103026 does here
    await page.evaluate(() => openBatchFolder('B103026')); await page.waitForTimeout(2500);
    const toSheet = await page.evaluate(() => ({ tab: state.adminTab, head: ((document.querySelector('.ft-banner h2') || {}).textContent || '') + ' · ' + ((document.querySelector('.bs-batchmenu select') || {}).value || '') }));
    if (toSheet.tab !== 'batchsheet' || !/B103026/.test(toSheet.head)) fail(`B103026's card didn't open it on the Batch Sheet: ${JSON.stringify(toSheet)}`);
    // 📦 archive B103026: Drive answered by the test (the test server has no service account)
    const sent = { files: null, trainees: [] };
    await page.route('**/api/batch/drive-folder', r => r.fulfill({ json: { ok: true, folder: { id: 'F1', link: 'https://drive.google.com/drive/folders/F1' }, records: { id: 'F2', link: 'x' } } }));
    await page.route('**/api/batch/backup-files', r => { sent.files = JSON.parse(r.request().postData()).files; r.fulfill({ json: { ok: true, files: sent.files.map(f => ({ name: f.name, link: 'l' })) } }); });
    await page.route('**/api/batch/backup-trainee', r => { sent.trainees.push(JSON.parse(r.request().postData()).id); r.fulfill({ json: { ok: true, file: { name: 'x.json', link: 'https://drive.google.com/file/d/X/view' }, keys: 3 } }); });
    await page.evaluate(() => confirmArchiveBatch('B103026')); await page.waitForTimeout(400);
    if (!(await page.$('.fba-ov #fbaFolder'))) fail('📦 Archive doesn\'t ask for the Drive folder');
    await page.fill('#fbaFolder', 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp');
    await page.click('.fba-ov [data-go]');
    await page.waitForFunction(() => !document.querySelector('.fba-ov'), null, { timeout: 30000 }).catch(() => {});
    if (await page.$('.fba-ov')) fail(`the archive didn't finish: ${await text('#fbaLog')}`);
    const names = (sent.files || []).map(f => f.name);
    for (const n of ['B103026 - Scorecard Summary.csv', 'B103026 - Mock Call & Demo Scorecards.csv', 'B103026 - Progress Matrix.csv', 'B103026 - Batch Summary.json']) if (!names.includes(n)) fail(`${n} wasn't saved`);
    const f = n => ((sent.files || []).find(x => x.name === n) || {}).text || '';
    if (!/"Ana Cruz"[^\n]*"80"/.test(f('B103026 - Scorecard Summary.csv'))) fail(`the Scorecard Summary lacks Ana's 80: ${f('B103026 - Scorecard Summary.csv').slice(0, 400)}`);
    if (!/"Ana Cruz","B103026","Reception Mock Call[^\n]*"Introduction of Law Firm and Name","4","Clear intro"/.test(f('B103026 - Mock Call & Demo Scorecards.csv'))) fail('the Mock Call & Demo Scorecards lack Ana\'s criteria');
    if (!/"Ben Diaz","B103026",[^\n]*"✓ 88%"/.test(f('B103026 - Progress Matrix.csv'))) fail('the Progress Matrix lacks a lesson\'s cell');
    if (sent.trainees.sort().join() !== 'ana-cruz--b103026,ben-diaz--b103026,cara-lim--b103026') fail(`each VA's records weren't saved: ${sent.trainees}`);
    const ana = await get('trainee:ana-cruz--b103026');
    if (!ana || !ana.purgedAt || !ana.archived || !ana.scorecard || !ana.scorecard.trainerActs['reception-live'] || ana.scorecard.trainerActs['reception-live'].score !== 80) fail(`Ana's record wasn't kept with the scorecard: ${JSON.stringify(ana)}`);
    if (await get('progress:ana-cruz--b103026')) fail('Ana\'s working records weren\'t cleared');
    if (!(await get('labreview:ana-cruz--b103026'))) fail('Ana\'s mock call scorecard was cleared (the Main Portal reads it)');
    if (!(await get('progress:old-one--b090126'))) fail('another batch was cleared');
    const bb = await get('batchbackup:B103026');
    if (!bb || bb.folder !== 'https://drive.google.com/drive/folders/F1' || bb.count !== 3 || !bb.cleared) fail(`the batch's backup isn't recorded: ${JSON.stringify(bb)}`);
    // (the cleared batch's trainees: archived and cleared; the other batch untouched, as the records above show)
    const kept = await get('trainee:old-one--b090126');
    if (!kept || kept.archived || kept.purgedAt) fail(`the other batch was touched by B103026's archive: ${JSON.stringify(kept)}`);
    // …and a batch whose trainees are all archived (B103026, cleared) opens its own folder page inside 📁 Batches — its records
    // and ⬇ Full backup — never an empty Batch Sheet; ← All batch folders comes back to the cards
    await page.evaluate(async () => { state.adminTab = 'batches'; await loadAdminLedger(); openBatchFolder('B103026'); }); await page.waitForTimeout(1500);
    const folder = await page.evaluate(() => ({ tab: state.adminTab, f: state.batchFolder, text: (document.querySelector('main') || document.body).innerText }));
    if (folder.tab !== 'batches' || folder.f !== 'B103026' || !/Batch B103026/.test(folder.text) || !/Full backup/.test(folder.text)) fail(`an all-archived batch's card didn't open its folder page in 📁 Batches: ${JSON.stringify({ tab: folder.tab, f: folder.f, text: folder.text.slice(0, 300) })}`);
    await page.evaluate(() => closeBatchFolder()); await page.waitForTimeout(800);
    if (await page.evaluate(() => state.adminTab !== 'batches' || state.batchFolder)) fail('← All batch folders didn\'t come back to the 📁 Batches cards');
    // 🗑 Delete the batch (in the 📦 Archive dialog): a wrong Batch ID typed back deletes nothing; the right one removes every
    // VA's records and their trainee record, with no Drive backup
    await page.evaluate(() => confirmArchiveBatch('B090126')); await page.waitForTimeout(400);
    if (!(await page.$('.fba-ov [data-del]'))) fail('📦 Archive has no 🗑 Delete the batch');
    page.once('dialog', d => d.accept('B000000'));
    await page.click('.fba-ov [data-del]'); await page.waitForTimeout(800);
    if (!(await get('trainee:old-one--b090126'))) fail('a wrong Batch ID deleted the batch');
    page.once('dialog', d => d.accept('B090126'));
    await page.click('.fba-ov [data-del]');
    await page.waitForFunction(() => !document.querySelector('.fba-ov'), null, { timeout: 20000 }).catch(() => {});
    if (await get('trainee:old-one--b090126')) fail('🗑 Delete the batch left the VA\'s trainee record');
    if (await get('progress:old-one--b090126')) fail('🗑 Delete the batch left the VA\'s records');
  } catch (err) { fail(`threw: ${err.stack || err}`); }
  await browser.close();
  if (failures.length) { console.log('✗ ' + failures.join('\n✗ ')); process.exit(1); }
  console.log('✓ the batch admin: mock call scorecards, offboarding, archive to Drive and the clear');
})();
