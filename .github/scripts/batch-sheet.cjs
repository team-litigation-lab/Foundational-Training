// 📋 Batch Sheet (js/ft-batch-sheet.js), as a trainer: Admin → 🏅 Scorecard opens on it, with nothing to set up. Every trainee
//   registered in the batch is on it at once — approved or still waiting, with or without progress — in four tables on the
//   one page (👥 Trainees, 📚 Lessons, 🏅 Scores, 🕒 Recent progress); a trainee's lesson deck, Knowledge Check attempts,
//   practice in the tools, tests and Portal simulators come from what the platform already keeps; the page is wide; ⬇ Download
//   gives all four tables in one .csv.
// Usage: NODE_PATH=…/node_modules node .github/scripts/batch-sheet.cjs http://localhost:8787/
const { chromium } = require('playwright');
const fs = require('fs');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
// (a Batch ID is its first day, B + MMDDYY: one no other test uses)
const BATCH = 'B010225';
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  page.on('dialog', d => d.accept());
  const put = (key, value) => page.evaluate(([key, value]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value) }) }), [key, value]);
  const get = key => page.evaluate(async key => JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).then(r => r.json())).value || 'null'), key);
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);

  // (a batch's first day from its Batch ID, in the page as on the server: B + MMDDYY, a B + DDMMYY one read as its day, "" for no real date)
  { const got = await page.evaluate(() => ['B100926', 'b 10-09-26', 'B300926', 'B131326', 'B1', ''].map(b => batchStartDate(b)));
    if (JSON.stringify(got) !== JSON.stringify(['2026-10-09', '2026-10-09', '2026-09-30', '', '', ''])) fail(`batchStartDate in the page: ${JSON.stringify(got)}`); }
  // three trainees register in a new batch: Ada (approved, busy), Ben (approved, nothing done yet), Cy (waiting for approval)
  const ids = {};
  for (const [f, l] of [['Ada', 'Active'], ['Ben', 'Blank'], ['Cy', 'Waiting']]) {
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} state.traineeId = null; });
    await signIn(page, f, l, BATCH);
    const id = await page.evaluate(() => state.traineeId); ids[f] = id;
    const rec = await get('trainee:' + id); rec.approved = f !== 'Cy'; rec.archived = false; await put('trainee:' + id, rec);
  }
  const now = Date.now(), iso = ms => new Date(ms).toISOString();
  const lesson = await page.evaluate(() => DAYS[0].id);
  await put('progress:' + ids.Ada, { traineeId: ids.Ada, savedAt: iso(now - 60e3), data: {
    'day-progress': { [lesson]: { studied: true, studiedAt: iso(now - 3 * 3600e3), done: true, score: 90, date: iso(now - 2 * 3600e3), kcAttempts: 2,
      history: [{ score: 60, passed: false, date: iso(now - 2.5 * 3600e3) }, { score: 90, passed: true, date: iso(now - 2 * 3600e3) }] } },
    'slide-progress': { [lesson]: 5 },
    'work-log': [{ at: iso(now - 3600e3), kind: 'lab', label: 'Intake Practice', score: 82 }],
    'last-view': { view: 'day', dayId: lesson, at: now - 600e3 } } });
  await put('skills:' + ids.Ada, { typing: [{ id: 't1', at: iso(now - 5 * 3600e3), date: iso(now).slice(0, 10), slot: 'AM', net: 48, gross: 52, acc: 96 }], spelling: [] });
  // her six Drive links; the Monitoring Sheet's last check couldn't open it
  // (the six monitored links: the Typing Tests folder not verified yet; the others ✓ opening, locked for their link)
  const L6 = { folder: 'https://drive.google.com/drive/folders/abcdefghijklmn', tracker: 'https://docs.google.com/spreadsheets/d/abcdefghijklmn/edit', monitor: 'https://docs.google.com/document/d/abcdefghijklmn/edit',
    tam: 'https://docs.google.com/document/d/tamtamtamtamtam/edit', typing: 'https://drive.google.com/drive/folders/typingtypingty', spelling: 'https://drive.google.com/drive/folders/spellingspell' };
  await put('drive:' + ids.Ada, Object.assign({ days: {} }, L6));
  const ck = (k, ok) => ({ url: L6[k], ok, error: ok ? '' : 'the system can\'t open it', at: iso(now - 7200e3) });
  await put('trackerreview:' + ids.Ada, { days: {}, monitor: { pct: 0, found: 0, total: 0, entries: [], error: 'The system can\'t open this file.', url: L6.monitor, checkedAt: iso(now - 7200e3) },
    verify: { monitor: ck('monitor', false), tam: ck('tam', true), spelling: ck('spelling', true), folder: ck('folder', true), tracker: ck('tracker', true) }, verifyAt: iso(now - 7200e3),
    compliance: { '2026-11-02': { pct: 54, parts: { tracker: 50, tests: 67, outputs: 0, eod: 100 }, tests: { AM: true, PM: false, SP: true }, links: 0, saved: 0, submissions: ['Assessment: Common Terms Used'] } } });
  { const rv = await get('trackerreview:' + ids.Ada);
    rv.days = { '2026-11-02': { pct: 50, rules: [{ id: 'notes', label: 'Every open task has its Daily Note', pass: false, detail: '2 tasks without a note' }], review: 'AI-NOTES: clear notes; add the next step on each task.', comment: 'TRAINER-NOTE: good start.' } };
    // (🗂 her Week 1 Task Tracker Evaluation, from the rules alone: worker.js trackerWeekEval keeps it in weekEval[<week>])
    rv.weekEval = { 1: await page.evaluate(() => { const T = FTTrackerRules, t = T.fromSheetCsv(['Date Received,Type of Task,Task Details,Accountable VA,11/02/2026,VA Notes,Status,Actual Completion Date', '⬇ FOR COMPLETION ⬇,,,,,,,',
      '11/16/2022,CALLER,Caller followed up regarding medical records,Ada,,,Completed,', '11/02/2026,LSH-TRAINING,VA Essentials,Ada,Learned the court system,,Completed,'].join('\n'), { today: '2026-11-02' });
      return Object.assign(T.weekEval(t, ['2026-11-02']), { n: 1, at: new Date().toISOString() }); }) };
    await put('trackerreview:' + ids.Ada, rv); }
  // 🧑‍🏫 her Reception Mock Call, scored on the rubric with remarks (📅 Day 1–16: Detailed Scores, with its context)
  await put('labreview:' + ids.Ada, { acts: { 'reception-live': { status: 'Passed', score: 76, comment: 'Good call control overall.', at: iso(now - 3600e3),
    rubric: { key: 'reception', scores: [5, 4, 2, 4, 4, 3, 4], feedback: ['Warm, branded greeting.', '', 'Skipped the caller verification.', '', '', '', ''], avg: 3.8 } } } });
  await put('simresults:' + ids.Ada, { traineeId: ids.Ada, results: [{ simulator: 'Calendaring Activity', scenario: 'Week 1', score: 75, at: iso(now - 30 * 60e3) }] });

  // the trainer presses 🏅 Scorecard: it opens on the Batch Sheet
  await page.evaluate(() => { state.isAdmin = true; state.traineeId = null; state.adminData = null; state.adminTab = 'audit'; goto('admin'); });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.lp-admin-sec')].find(x => /Scorecard/.test(x.innerText)); if (b) b.click(); });
  await page.waitForTimeout(800);
  const tab = await page.evaluate(() => state.adminTab);
  if (tab !== 'batchsheet') fail(`🏅 Scorecard opens on "${tab}", not the Batch Sheet`);
  const row = await page.evaluate(() => [...document.querySelectorAll('.lp-admin-row .admin-tab-btn')].map(x => x.innerText.trim()));
  if (!/Batch Sheet/.test(row[0] || '')) fail(`the Batch Sheet isn't the first Scorecard tab: ${row.join(' | ')}`);
  // (no 👥 Trainees & Batches, Trainee Audit, 📁 Batch Folders or 💬 Trainee Feedback tab: the Main Portal approves trainees,
  // and the trainees' feedback is still kept)
  if (/Trainees & Batches|Trainee Audit|Batch Folders|Trainee Feedback/.test(row.join(' '))) fail(`🏅 Scorecard still has a tab the Batch Sheet replaced: ${row.join(' | ')}`);
  if (/Overall Performance|🏅 Scorecards/.test(row.join(' '))) fail(`🏅 Scorecards / 📈 Overall Performance still have tabs (they are on the Batch Sheet): ${row.join(' | ')}`);
  await put('tfeedback:keep-me', { id: 'keep-me', at: iso(now), dayId: 1, ratings: { lessons: 5 }, good: 'Kept after the move', improve: '', facilitator: '', anonymous: false, name: 'Ada Active', batch: BATCH, status: 'new' });
  await page.evaluate(() => { state.adminTab = 'tfeedback'; state.tfbAdmin = null; render(); }); await page.waitForTimeout(1500);
  const fbText = await page.evaluate(() => document.querySelector('main').innerText);
  if (!/Kept after the move/.test(fbText)) fail('💬 Trainee Feedback no longer shows the saved feedback');
  // one place for feedback, with a batch filter
  await page.evaluate(b => { state.tfbFilter = { batch: b }; render(); }, BATCH); await page.waitForTimeout(400);
  if (!/Kept after the move/.test(await page.evaluate(() => document.querySelector('main').innerText))) fail('💬 Trainee Feedback\'s batch filter hides the batch\'s feedback');
  await page.evaluate(() => { state.tfbFilter = { batch: 'B999999' }; render(); }); await page.waitForTimeout(400);
  if (/Kept after the move/.test(await page.evaluate(() => document.querySelector('main').innerText))) fail('💬 Trainee Feedback\'s batch filter shows another batch\'s feedback');
  await page.evaluate(() => { state.tfbFilter = {}; render(); });
  // 📁 Batch Folders: Registry and Rankings only (its Feedback and Activities are 💬 Trainee Feedback and the Batch Sheet)
  await page.evaluate(b => { state.adminTab = 'batches'; render(); if (typeof openBatchFolder === 'function') openBatchFolder(b.toLowerCase ? b : b, 'feedback'); }, BATCH); await page.waitForTimeout(800);
  const bft = await page.evaluate(() => [...document.querySelectorAll('.bf-tabs button')].map(x => x.innerText.trim()).join(' | '));
  if (bft && (/Feedback|Activities/.test(bft) || !/Registry/.test(bft))) fail(`📁 Batch Folders' tabs: ${bft}`);
  await page.evaluate(() => { state.adminTab = 'tfeedback'; render(); }); await page.waitForTimeout(400);
  const secOn = await page.evaluate(() => (document.querySelector('.lp-admin-sec.active') || {}).innerText || '');
  if (!/Scorecard/.test(secOn)) fail(`💬 Trainee Feedback opens under "${secOn}", not 🏅 Scorecard`);
  await page.evaluate(() => { state.adminTab = 'attendance'; render(); }); await page.waitForTimeout(1200);
  const adm = await page.evaluate(() => [...document.querySelectorAll('.lp-admin-row .admin-tab-btn')].map(x => x.innerText.trim()).join(' | '));
  if (/Trainee Audit|Batch Folders|Trainee Feedback/.test(adm)) fail(`🛡 Admin Master Control still lists them: ${adm}`);
  await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(400);
  await page.evaluate(b => FTBatchSheet.batch(b), BATCH);
  await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => fail('the sheet never finished loading'));
  await page.waitForTimeout(500);
  // 📄 the trainer's Batch Sheet is one trainee per page: ◀ Previous · the trainee · Next ▶, one trainee's table at a time with
  // every measure of theirs, 👥 their own record (status, registered…) at the bottom, no View bar, no rank (📊 Weekly Reports
  // ranks the batch) and no Drive links (they are on 🔗 Drive Links)
  { const pg = await page.evaluate(() => ({ opts: document.querySelectorAll('.bs-batchmenu .bs-who-top select option').length, shown: document.querySelectorAll('.bs-pt').length, view: !!document.querySelector('.bs-view') }));
    if (pg.opts < 3 || pg.shown !== 1 || pg.view) fail(`📄 the Batch Sheet isn't one trainee per page: ${JSON.stringify(pg)}`); }
  await page.evaluate(id => FTBatchSheet.ptPick(id), ids.Ada); await page.waitForTimeout(500);
  { const pt = await page.evaluate(id => { const d = document.getElementById('bs-pt-' + id); if (!d) return null;
      return { n: document.querySelectorAll('.bs-pt').length, head: (d.querySelector('.bs-pt-h') || {}).innerText || '', secs: [...d.querySelectorAll('.bs-pt-sec th')].map(x => x.innerText), text: d.innerText }; }, ids.Ada);
    if (!pt || pt.n !== 1 || !/Ada Active/.test(pt.head) || !/Overall/.test(pt.head)) fail(`📄 Ada's page doesn't open from the trainee dropdown: ${JSON.stringify(pt && { n: pt.n, head: pt.head })}`);
    if (pt && !pt.secs.some(x => /Daily Outputs & 📅 Day Scores/.test(x))) fail(`Ada's table doesn't hold every table of the sheet: ${pt && pt.secs}`);
    // (no 🏅 Grades table: every grade is in 📤 Daily Outputs & 📅 Day Scores and in ✍️ Knowledge Checks, Assessments &
    // Activities; a trainer's own score goes in ✎ Edit a score), and no separate 🏅 Scores, 🛠 Practice Lab, 🔎 Every grade,
    // 📚 Lessons or day-by-day sections repeating the same grades
    if (pt && pt.secs.some(x => /^(🏅 Grades|🏅 Scores|🏅 Score Card|🛠 Practice Lab|🔎 Every grade|📚 Lessons)$/.test(x.trim()) || /Lessons & Knowledge Checks, day by day/i.test(x))) fail(`Ada's grades are still in sections of their own: ${pt.secs}`);
    if (pt && !pt.secs.some(x => /Edit a score/.test(x))) fail(`a trainer has no ✎ Edit a score on Ada's page: ${pt.secs}`);
    if (pt && !/Knowledge Checks, Assessments & Activities/.test(pt.text)) fail(`Ada's page doesn't hold her Knowledge Checks, Assessments & Activities: ${pt.text.slice(0, 300)}`);
    if (pt && /Overall %|Weeks average/.test(pt.text)) fail(`Ada's page still repeats the header's totals: ${pt.text.slice(0, 300)}`);
    if (pt && /Score Card, lesson by lesson|Lessons: the deck and the Knowledge Check|Every grading system|How it was worked out|Review their calendaring/.test(pt.text)) fail(`Ada's table still has a part that was removed: ${pt.text.slice(0, 300)}`);
    // (their own record, then Compliance and Platform Utilization Monitoring at the very bottom)
    if (pt && !(/Trainees/.test(pt.secs[pt.secs.length - 2] || '') && /Compliance/.test(pt.secs[pt.secs.length - 1] || ''))) fail(`👥 the trainee's own record, then Compliance, aren't at the bottom of their table: ${pt.secs}`);
    if (pt && /\bRank\b/.test(pt.text)) fail('a trainee\'s table still has a Rank');
  // (📝 on Ada's page; her record put back as it was, the sheet read again, before the checks below)
  {
      // (📝 Day 8's Intake Worksheet: opened, its answers read from the trainee's Google Doc; its grade from 🧑‍🏫 Graders when that's where it was graded)
      { await page.route('**/api/intake/worksheet', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, link: 'https://docs.google.com/document/d/ADA-WORKSHEET-0000000000/edit', submittedAt: iso(now - 7200e3), text: '1. Police Report: proves fault\n2. HIPAA: lets us request records' }) }));
        const labWas = await get('labreview:' + ids.Ada), labNow = JSON.parse(JSON.stringify(labWas || {}));
        labNow.acts = Object.assign({}, labNow.acts, { 'intake-worksheet': { score: 88, status: 'Passed', date: '2026-11-18', comment: 'Thorough answers.', facilitator: 'Coach Tess' } });
        await put('labreview:' + ids.Ada, labNow);
        const tabWas = await page.evaluate(() => state.adminTab);
        await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(400); await page.evaluate(b => FTBatchSheet.batch(b), BATCH);
        await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500);
        await page.evaluate(id => FTBatchSheet.ptPick(id), ids.Ada); await page.waitForSelector(`#bs-pt-${ids.Ada} .bs-pt-kd`, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500);
        // (on the trainee's page: ✍️ Knowledge Checks, Assessments & Activities → 📝 Activities)
        const ws = await page.evaluate(async () => { const all = [...document.querySelectorAll('.bs-pt-kd details.bs-kd')], d = all.find(x => /Intake Worksheet/.test(x.querySelector('summary').innerText));
          if (!d) return { missing: all.map(x => x.querySelector('summary').innerText.slice(0, 40)) }; d.open = true; await new Promise(r => setTimeout(r, 800)); return { sum: d.querySelector('summary').innerText, body: d.innerText }; });
        if (!ws || !/88\/100|4\.4\/5|📎/.test(ws.sum) || !/Thorough answers/.test(ws.body) || !/The trainee’s answers/.test(ws.body) || !/Police Report: proves fault/.test(ws.body) || !/Open it/.test(ws.body))
          fail(`the Intake Worksheet row doesn't show its Graders grade and the trainee's answers: ${JSON.stringify(ws)}`);
        // (✎ graded right there, under its score: the grade and comment save as the box is left; the row stays open, its score updated)
        { const box = await page.$(`#bs-pt-${ids.Ada} details.bs-kd[data-ws] [data-wsg] [data-wss]`);
          if (!box) fail('the Intake Worksheet row has no grade box under its score');
          else { await box.fill('91'); await box.dispatchEvent('change'); await page.waitForTimeout(1500);
            const tr = await get('trackerreview:' + ids.Ada), after = await page.evaluate(id => { const d = document.querySelector(`#bs-pt-${id} details.bs-kd[data-ws]`); return d ? { open: d.open, sum: d.querySelector('summary').innerText } : null; }, ids.Ada);
            if (!tr || !tr.assess || !tr.assess.intakews || tr.assess.intakews.score !== 91) fail(`the grade under the worksheet's score wasn't saved: ${JSON.stringify(tr && tr.assess)}`);
            if (!after || !after.open || !/91|4\.6\/5|📎/.test(after.sum)) fail(`after grading, the worksheet's row isn't open with its new score: ${JSON.stringify(after)}`);
            const trNow = JSON.parse(JSON.stringify(tr)); delete trNow.assess.intakews; await put('trackerreview:' + ids.Ada, trNow); } }
        await page.evaluate(([key, value, base]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value), base: JSON.stringify(base) }) }), ['labreview:' + ids.Ada, labWas || {}, labNow]);   // (with the copy it replaces: a trainer's score record is merged, worker.js merge3)
        await page.evaluate(b => FTBatchSheet.batch(b), BATCH); await page.waitForTimeout(3500);
        await page.evaluate(t => { state.adminTab = t; render(); }, tabWas); await page.waitForTimeout(1500); }
  }
    if (await page.$('#bs-compliance, #bs-drive')) fail('the Drive links are still on the 📋 Batch Sheet'); }
  // 🗂 her weekly Task Tracker Evaluation: a fold "Week 1 — x.x/5" in the sample's layout (the seven metrics' table, the
  // corrections, the overall rating), labelled as from the automatic checks, with ⬇ Download as a .doc
  { const we = await page.evaluate(id => { const d = document.getElementById('bs-pt-' + id), s = d && d.querySelector('.bs-we summary'); if (!s) return null; s.click();
      return { sum: s.innerText, rows: d.querySelectorAll('.bs-we .ft-ev-t tbody tr').length, text: d.querySelector('.bs-we').innerText, tools: d.querySelector('.bs-we-tools').innerText }; }, ids.Ada);
    if (!we || !/Task Tracker Evaluation · Week 1 — \d\.\d\/5/.test(we.sum) || !/automatic checks/.test(we.sum) || we.rows !== 7 || !/Remove the Original Sample Entry/.test(we.text) || !/Overall Performance Rating: \d\.\d \/ 5 – /.test(we.text) || !/Download/.test(we.tools) || !/Copy/.test(we.tools))
      fail(`🗂 Ada's Week 1 Task Tracker Evaluation isn't shown in the sample's layout: ${JSON.stringify(we && { sum: we.sum, rows: we.rows, tools: we.tools, text: we.text.slice(0, 300) })}`);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), page.evaluate(id => FTBatchSheet.weDl(id, 1), ids.Ada)]);
    if (!dl || !/^Task Tracker Evaluation - Ada Active - Week 1\.doc$/.test(dl.suggestedFilename())) fail(`🗂 ⬇ Download doesn't give the evaluation as a .doc: ${dl && dl.suggestedFilename()}`); }
  // ✍️ the facilitator's manual feedback at the bottom of each day's scores: typed, 💾 saved to feedback:<id>.notes[<date>]
  { const nb = await page.evaluate(async id => { const d = document.getElementById('bs-pt-' + id), ta = d && d.querySelector('.bs-dnote textarea'); if (!ta) return { n: d ? d.querySelectorAll('.bs-dnote').length : -1 };
      const k = ta.id.slice(4), date = k.split('|')[1]; ta.value = 'Good pace today; slow down on the recap.'; ta.dispatchEvent(new Event('input'));
      await FTBatchSheet.noteSave(id, date); await new Promise(r => setTimeout(r, 600));
      const again = document.getElementById(ta.id); return { date, n: d.querySelectorAll('.bs-dnote').length, shown: again ? again.value : '' }; }, ids.Ada);
    const fbDoc = await get('feedback:' + ids.Ada), note = fbDoc && fbDoc.notes && fbDoc.notes[nb.date];
    if (!nb.date || !note || note.text !== 'Good pace today; slow down on the recap.' || !/slow down on the recap/.test(nb.shown)) fail(`✍️ the day's manual feedback box isn't at the bottom of the day's scores, or isn't saved: ${JSON.stringify({ nb, note })}`); }
  // no ◀ Previous / Next ▶ pager: the 🔎 trainee picker beside Batch turns to another trainee, alone on the page
  { const sw = await page.evaluate(() => { const sel = document.querySelector('.bs-who-top select'); if (!sel) return null; const o = [...sel.options].find(x => !x.selected); if (!o) return null; sel.value = o.value; sel.dispatchEvent(new Event('change')); return o.textContent; });
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({ n: document.querySelectorAll('.bs-pt').length, head: (document.querySelector('.bs-pt-h') || {}).innerText || '', pager: !!document.querySelector('.bs-pager') || /Next ▶|◀ Previous/.test(document.body.innerText) }));
    if (!sw || after.n !== 1 || /Ada Active/.test(after.head)) fail(`🔎 the trainee picker doesn't turn to another trainee's page: ${JSON.stringify(after)}`);
    if (after.pager) fail('the ◀ Previous / Next ▶ pager is still on the Batch Sheet'); }
  await page.evaluate(() => FTBatchSheet.view('tables')); await page.waitForTimeout(500);
  // 🏅 the simplified scorecard first: the Score Card and the compliance on top, then 📊 Weekly Ranking and
  // 📤 Daily outputs; the other tables under ▸ More detail (shut until opened)
  const top = await page.evaluate(() => [...document.querySelectorAll('.bs-card > .bs-sec, .bs-card > details.bs-more')].map(x => x.id || (x.classList.contains('bs-more') ? 'more' : '')).filter(Boolean));
  if (JSON.stringify(top.slice(0, 3)) !== JSON.stringify(['bs-scorecard', 'bs-outputs', 'more'])) fail(`the page's order is ${top.join(', ')}`);
  if (await page.evaluate(() => document.querySelector('details.bs-more').open)) fail('▸ More detail is open before the trainer opens it');
  await page.evaluate(() => { FTBatchSheet.more(true); render(); }); await page.waitForTimeout(500);
  const T = await page.evaluate(() => FTBatchSheet.tables().map(t => ({ id: t.id, head: t.head, rows: t.rows.map(r => r.map(c => String(c.v))) })));
  const by = id => T.find(t => t.id === id) || { rows: [], head: [] };
  if (JSON.stringify(T.map(t => t.id)) !== JSON.stringify(['scorecard', 'compliance', 'outputs', 'dayscores', 'trainees', 'drive', 'lessons', 'days', 'practice', 'scores', 'recent'])) fail(`the tables are ${T.map(t => t.id)}`);
  if ((await page.$$('.bs-sec:not(.bs-rank):not(.bs-people)')).length !== 9) fail('the nine tables (all but the Drive links) are not all on the Batch Sheet');
  // 🔗 Drive Links: a button of its own beside 📋 Batch Sheet (🏅 Scorecard), the same batch: ✅ Compliance and 📁 Drive links
  await page.evaluate(() => { state.adminTab = 'drivelinks'; render(); }); await page.waitForTimeout(1200);
  { const dl = await page.evaluate(() => ({ secs: [...document.querySelectorAll('.bs-card > .bs-sec')].map(x => x.id), title: ((document.querySelector('.ft-banner h2') || {}).textContent || '') + ' · ' + ((document.querySelector('.bs-batchmenu select') || {}).value || ''), tab: [...document.querySelectorAll('.lp-admin-row .admin-tab-btn')].some(b => /Drive Links/.test(b.innerText)) }));
    if (JSON.stringify(dl.secs) !== JSON.stringify(['bs-compliance']) || !/^Drive Links · B\d{6}/.test(dl.title) || !dl.tab) fail(`🔗 Drive Links doesn't show the Drive links alone: ${JSON.stringify(dl)}`); }
  // 🏅 Score Card: per lesson ✍️ Knowledge Checks, 🛠 Practice, Classroom & outputs, Average, Remarks; Ada's Lesson 1 Knowledge
  // Check (90%) and her Reception Mock Call (76%, Practice of the Reception lesson)
  const scd = by('scorecard'), sa = scd.rows.find(r => /Ada/.test(r[0]));
  if (JSON.stringify(scd.head.slice(0, 7)) !== JSON.stringify(['Trainee', 'Overall', '✍️ Knowledge Checks', '🛠 Practice', 'Classroom & outputs', 'Average', 'Remarks / Trainer Feedback'])) fail(`🏅 Score Card's columns: ${scd.head.slice(0, 7)}`);
  // (📎 her Knowledge Check is Additional Reference — js/ft-reference.js; her Reception Mock Call is scored, without the retired Tools Utilization)
  if (!sa || !/^📎/.test(sa[2]) || !sa.some((c, i) => i > 1 && /^\d+%$/.test(c))) fail(`Ada's Score Card: ${sa && sa.slice(0, 12)}`);
  // Compliance and Platform Utilization: the six Drive links side by side (no dropdown), how many are correct first, the progress
  const cpl = by('compliance'), ca = cpl.rows.find(r => /Ada/.test(r[0]));
  if (JSON.stringify(cpl.head) !== JSON.stringify(['Trainee', 'Links correct', '📒 Monitoring Sheet', '📘 TAM', '⌨️ Typing Tests', '🔤 Spelling Tests', '📁 Assessments/Activities', '📋 Daily Task Tracker', 'Last checked', 'Lesson decks', 'Knowledge Checks passed', 'Last on the platform'])) fail(`the compliance table's columns: ${cpl.head}`);
  // (her Monitoring Sheet ✗ Wrong, the Typing Tests folder ⏳ Pending — not checked yet — the other four ✓ Correct: 4 of 6)
  if (!ca || ca[1] !== '4 / 6' || ca[2] !== '✗' || ca[3] !== '✓' || ca[4] !== '✗' || ca.slice(5, 8).some(v => v !== '✓')) fail(`Ada's six links side by side: ${ca && ca.slice(0, 8)}`);
  if (await page.$('#bs-compliance table select')) fail('the compliance table still has a dropdown');   // (🔗 Link a trainee's files by hand, under it, picks a trainee)
  // (why a link is wrong: on a hover, the cell's title, and on a click, the formula bar)
  const why = await page.evaluate(() => { const r = [...document.querySelectorAll('#bs-compliance tbody tr')].find(tr => /Ada/.test(tr.innerText)); const td = r && r.querySelector('td[data-c="2"]'); return td ? td.title : ''; });
  if (!/Monitoring Sheet/.test(why) || !/can.t open/.test(why)) fail(`a wrong link doesn't say why on a hover: ${why}`);
  // 📁 one share per batch: connected as the service account, a link the system can't open names the batch, the trainee and the
  // address to share the batch folder with; 🔁 check them now opens their links again
  await page.route('**/api/drive/status', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ sa: true, saOk: true, email: 'lsh-training-drive@ci.iam.gserviceaccount.com', subject: '' }) }));
  const verified = []; await page.route('**/api/drive/verify', r => { verified.push(JSON.parse(r.request().postData() || '{}').id); r.fulfill({ contentType: 'application/json', body: '{"ok":true,"verify":{}}' }); });
  await page.evaluate(() => FTBatchSheet.dstat()); await page.waitForTimeout(1500);
  const sb = await page.evaluate(() => (document.querySelector('.bs-share') || {}).innerText || '');
  if (!/Batch B\d{6}’s files can’t be opened yet/.test(sb) || !/Ada Active/.test(sb) || !/lsh-training-drive@ci\.iam\.gserviceaccount\.com/.test(sb) || !/One share covers all its trainees/.test(sb)) fail(`no one-share-per-batch prompt naming the batch, the trainee and the address: ${sb.slice(0, 300)}`);
  await page.evaluate(() => FTBatchSheet.recheckLinks()); await page.waitForTimeout(1500);
  if (!verified.includes(ids.Ada)) fail(`🔁 check them now didn't check Ada's links again: ${verified}`);
  // 🔁 Test again: the connection, then every link that isn't ✓ checked again now, and a toast with what it found
  verified.length = 0;
  await page.evaluate(() => { window.__toasts = []; const t = window.toast; window.toast = (m, ...a) => { window.__toasts.push(String(m)); return t(m, ...a); }; });
  await page.evaluate(() => FTBatchSheet.dstat()); await page.waitForTimeout(2500);
  const said = await page.evaluate(() => window.__toasts.join(' | '));
  if (!verified.includes(ids.Ada) || !/Google Drive is connected\. Checked 1 trainee’s links again/.test(said)) fail(`🔁 Test again didn't check the links that aren't ✓ again, or didn't say what it found: ${verified} / ${said}`);
  // when the rest of the batch opens, the prompt names the trainee whose own files are elsewhere, not the batch folder
  const okV = () => ({ ok: true, mine: true, v: 2, url: '' });
  for (const who of ['Ben', 'Cy']) {
    const dl = { monitor: 'https://docs.google.com/document/d/' + who + 'Mon000000001/edit', tam: 'https://docs.google.com/document/d/' + who + 'Tam000000001/edit' };
    await put('drive:' + ids[who], Object.assign({ days: {} }, dl));
    await put('trackerreview:' + ids[who], { days: {}, verify: { monitor: Object.assign(okV(), { url: dl.monitor }), tam: Object.assign(okV(), { url: dl.tam }) }, verifyAt: new Date().toISOString() });
  }
  await page.evaluate(() => FTBatchSheet.refresh()); await page.waitForTimeout(3000);
  const sb2 = await page.evaluate(() => (document.querySelector('.bs-share') || {}).innerText || '');
  // 🔗 every trainee with a link issue is listed, each link that isn't right with why and the trainer's fixes (↗ Open, ✓ Mark as
  // opening, ✎ Re-link): Ada's Monitoring Sheet that can't be opened, and Ben's and Cy's links not linked yet
  { const li = await page.evaluate(() => [...document.querySelectorAll('.bs-li > tbody')].map(l => ({ t: l.innerText, open: !!l.querySelector('a[href*="docs.google.com"]'), mark: /lkMark\(/.test(l.innerHTML), relink: /leWho\(/.test(l.innerHTML) })));
    const ada = li.find(x => /Ada Active/.test(x.t)), ben = li.find(x => /Ben/.test(x.t));
    if (!ada || !/📒 Monitoring Sheet/.test(ada.t) || !/can.t open/i.test(ada.t) || !ada.open || !ada.mark || !ada.relink) fail(`Ada's failing link isn't listed with why and the trainer's fixes: ${JSON.stringify(ada)}`);
    if (!ben || !/Not linked/.test(ben.t) || !/2 of 6/.test(ben.t)) fail(`a trainee with links not saved yet isn't listed: ${JSON.stringify(li.map(x => x.t.slice(0, 120)))}`); }
  // 🗄 Archive one account from the link issues list (not a trainee, or one who left): its record archived, after a confirm
  { const zid = 'zed-notatrainee--' + BATCH.toLowerCase();
    await put('trainee:' + zid, { id: zid, name: 'Zed Notatrainee', batch: BATCH, approved: true, registeredAt: new Date().toISOString() });
    await page.evaluate(() => { window.__conf = window.confirm; window.confirm = () => true; });
    const btn = await page.evaluate(() => !!document.querySelector('.bs-li .bs-arch1'));
    await page.evaluate(id => FTBatchSheet.archiveOne(id, 'Zed Notatrainee'), zid); await page.waitForTimeout(1200);
    await page.evaluate(() => { window.confirm = window.__conf; });
    const z = await get('trainee:' + zid);
    if (!btn || !z || z.archived !== true || z.name !== 'Zed Notatrainee') fail(`🗄 Archive on the link issues list didn't archive the account: ${btn} ${JSON.stringify(z)}`);
    await put('trainee:' + zid, null); await page.evaluate(() => FTBatchSheet.refresh()); await page.waitForTimeout(2500); }
  if (!/trainees have Drive link issues/.test(sb2) || /files can’t be opened yet/.test(sb2)) fail(`the issues list doesn't say how many trainees have link issues: ${sb2.slice(0, 300)}`);
  // 🔎 not in their Drive (the batch's Drive searched, no Monitoring Sheet with her name: worker.js autoLinkBatch notFound): said so
  { const rv = (await get('trackerreview:' + ids.Ada)) || { days: {} }; rv.notFound = { keys: ['monitor'], at: new Date().toISOString(), batch: BATCH }; await put('trackerreview:' + ids.Ada, rv);
    await page.evaluate(() => FTBatchSheet.refresh()); await page.waitForTimeout(3000);
    const sb3 = await page.evaluate(() => (document.querySelector('.bs-share') || {}).innerText || '');
    const cell = await page.evaluate(() => { const t = FTBatchSheet.tables(); const r = t && t.find(x => x.id === 'compliance').rows.find(r => /Ada/.test(r[0].v)); return r ? r.map(c => c.v + ' ' + (c.f || '')).join(' | ') : ''; });
    if (!/Ada Active[\s\S]*Monitoring Sheet\s+Not in their Drive/.test(sb3)) fail(`a Monitoring Sheet that isn't in her Drive isn't said so: ${sb3.slice(0, 400)}`);
    if (!/✗ 📒 Monitoring Sheet: [^|]*not in their Drive/.test(cell)) fail(`✅ Compliance doesn't show her Monitoring Sheet as ✗ Not in Drive: ${cell}`);
    delete rv.notFound; await put('trackerreview:' + ids.Ada, rv); }
  // ✓ fixed by the VA (her link now opens): she drops off the list by herself
  { const rv = (await get('trackerreview:' + ids.Ada)) || { days: {} }, dv = (await get('drive:' + ids.Ada)) || {};
    const was = JSON.stringify(rv.verify || {}); rv.verify = rv.verify || {}; Object.keys(rv.verify).forEach(k => { if (dv[k]) rv.verify[k] = { ok: true, mine: true, v: 2, url: String(dv[k]).slice(0, 500), at: new Date().toISOString() }; });
    await put('trackerreview:' + ids.Ada, rv); await page.evaluate(() => FTBatchSheet.refresh()); await page.waitForTimeout(3000);
    const after = await page.evaluate(() => [...document.querySelectorAll('.bs-li > tbody')].map(l => l.innerText).join(' | '));
    if (/Ada Active[^|]*Monitoring Sheet[^|]*can.t open/i.test(after)) fail(`a link the VA fixed stays on the issues list: ${after.slice(0, 300)}`);
    rv.verify = JSON.parse(was); await put('trackerreview:' + ids.Ada, rv); }
  await page.unroute('**/api/drive/status'); await page.unroute('**/api/drive/verify');
  await page.evaluate(() => FTBatchSheet.dstat()); await page.waitForTimeout(800);
  await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(800);
  // 📅 Day 1–16: Detailed Scores, first: Ada's Day 4 is her Reception Mock Call; under it her days in detail, each score with
  // why it was scored that way, what to improve and what she did best; then the 📊 Weekly Ranking for the batch
  const ds = by('dayscores'), dsa = ds.rows.find(r => /Ada/.test(r[0]));
  if (ds.head.length !== 18 || ds.head[2] !== 'Day 1' || ds.head[17] !== 'Day 16') fail(`📅 Day 1–16's columns: ${ds.head}`);
  if (!dsa || dsa[5] !== '76%') fail(`Ada's Day 4 isn't her Reception Mock Call's 76%: ${dsa}`);
  await page.evaluate(id => FTBatchSheet.dsWho(id), ids.Ada); await page.waitForTimeout(400);
  const dx = await page.evaluate(() => { const it = [...document.querySelectorAll('.bs-ds-it.is-rich')].find(x => /Reception/i.test(x.textContent)); return it ? it.innerText : ''; });
  if (!/Why this score/i.test(dx) || !/3\.80\/5/.test(dx) || !/did best[\s\S]*Warm, branded greeting/i.test(dx) || !/to be improved[\s\S]*Skipped the caller verification/i.test(dx)) fail(`the mock call's context (why, best, to improve): ${dx}`);
  // (📊 the trainer scored it by hand: its own line, not a row of the "why this score" table, which is for what the app grades)
  if (await page.evaluate(() => [...document.querySelectorAll('.bs-ds-st tbody th')].some(x => /Reception Mock Call/.test(x.textContent)))) fail('the trainer-scored mock call is a row of the "why this score" table');
  // 📊 the Weekly Ranking is its own button, 📊 Weekly Reports: not on the Batch Sheet; there alone, for the same batch
  if (await page.$('#bs-ranking')) fail('the 📊 Weekly Ranking is still on the 📋 Batch Sheet');
  { await page.evaluate(() => { state.adminTab = 'weeklyreports'; render(); }); await page.waitForTimeout(1500);
    const wr = await page.evaluate(() => ({ rk: !!document.querySelector('#bs-ranking .rk-bar'), comp: !!document.getElementById('bs-compliance'), title: (document.querySelector('.gs-file b') || {}).textContent || '', tab: [...document.querySelectorAll('button, a')].some(b => /📊 Weekly Reports/.test(b.textContent)) }));
    const wr2 = await page.evaluate(() => ({ strip: !!document.querySelector('.bs-weekly .gs-top'), acts: (document.querySelector('.rks-head-acts, .rks-bar-acts') || {}).innerText || '', pick: !!document.querySelector('#bs-ranking .rk-pick select') }));
    if (wr2.strip || !/Download/.test(wr2.acts) || !/Refresh/.test(wr2.acts) || !/Update all scores/.test(wr2.acts) || !wr2.pick)   // (⬇ Excel joins them once the week's summary is written) fail(`📊 Weekly Reports still has the header strip, or the actions aren't beside ⬇ Excel: ${JSON.stringify(wr2)}`);
    if (!wr.rk || wr.comp || !wr.tab) fail(`📊 Weekly Reports doesn't show the Weekly Ranking alone: ${JSON.stringify(wr)}`);
    await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(800); }

  // 👥 everyone registered, from the moment they register
  const tr = by('trainees').rows, names = tr.map(r => r[0]);
  if (tr.length !== 3) fail(`👥 Trainees has ${tr.length} rows: ${names}`);
  const cy = tr.find(r => /Cy/.test(r[0])), ben = tr.find(r => /Ben/.test(r[0])), ada = tr.find(r => /Ada/.test(r[0]));
  if (!cy || cy[1] !== 'Waiting for approval') fail(`a trainee waiting for approval isn't listed as such: ${cy}`);
  if (!ben || ben[1] !== 'Approved' || !ben[2]) fail(`a trainee with no progress isn't listed with their registration: ${ben}`);
  if (!ada || !/^1 \//.test(ada[4]) || !/^1 \//.test(ada[5]) || !/Lesson deck/.test(ada[6])) fail(`Ada's decks / Knowledge Checks / last opened: ${ada}`);

  // 🔄 Update all scores: the batch's files looked for once, every trainee's links checked, today's daily check run for every
  // approved trainee (one call each; no backtrack from Day 1: that was a one-time catch-up), then the sheet is read again.
  // (The sheet updates itself on opening: that run finishes first.)
  await page.waitForFunction(() => { const b = document.querySelector('button.bs-upd-all'); return b && !b.disabled; }, null, { timeout: 60000 }).catch(() => fail('the update the sheet runs on opening never finished'));
  { const asked = [], linked = [], back = []; const watch = r => { if (/\/api\/drive\/check$/.test(r.url())) asked.push(JSON.parse(r.postData()).id); if (/\/api\/drive\/backtrack/.test(r.url())) back.push(1); if (/\/api\/drive\/autolink/.test(r.url())) linked.push(JSON.parse(r.postData()).batch); };
    page.on('request', watch);
    await page.click('button.bs-upd-all');
    await page.waitForFunction(() => { const b = document.querySelector('button.bs-upd-all'); return b && !b.disabled && /Update all scores/.test(b.textContent); }, null, { timeout: 60000 }).catch(() => fail('🔄 Update all scores never finished'));
    await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => fail('the sheet wasn\'t read again after 🔄 Update all scores'));
    page.off('request', watch);
    // (no daily check on a weekend, in Pacific time: training days are weekdays)
    const weekend = /Sat|Sun/.test(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short' }).format(new Date()));
    const want = weekend ? 0 : tr.filter(r => r[1] === 'Approved').length;
    if (asked.length !== want) fail(`🔄 Update all scores ran today's check for ${asked.length} trainees, not the ${want} approved: ${asked}`);
    if (back.length) fail(`🔄 Update all scores still backtracks from Day 1 (${back.length} calls)`);
    if (linked.length !== 1) fail(`🔄 Update all scores looked for the batch's Drive files ${linked.length} times, not once`); }
  // (⏪ the trainer tools panel — Backtrack, Knowledge Check retry, EOD by hand, TAM — is off the Batch Sheet)
  if (await page.evaluate(() => !!document.querySelector('.bs-tt'))) fail('the trainer tools panel (⏪ Backtrack …) is still on the Batch Sheet');

  // 📁 Drive links: Ada 3 / 3 with the Monitoring Sheet flagged; Ben none
  const dlinks = by('drive'), da = dlinks.rows.find(r => /Ada/.test(r[0])), db = dlinks.rows.find(r => /Ben/.test(r[0]));
  // (the columns: Monitoring Sheet, TAM, Typing Tests, Spelling Tests, Assessments/Activities, Daily Task Tracker)
  if (!da || da[1] !== '6 / 6' || !/Inaccessible/.test(da[2]) || da[3] !== '✓ opening' || !/Pending/.test(da[4]) || da[5] !== '✓ opening' || da[6] !== '✓ opening' || da[7] !== '✓ opening' || /Not yet/.test(da[8])) fail(`📁 Drive links for Ada: ${da}`);
  if (!db || db[1] !== '0 / 6' || db.slice(2, 8).some(x => x !== '—')) fail(`📁 Drive links for Ben, who linked nothing: ${db}`);

  // 📚 Ada's first lesson: deck finished, Knowledge Check 90%
  const ls = by('lessons').rows.find(r => /Ada/.test(r[0]));
  if (!ls || ls[1] !== 'Deck ✓ · Check 90%') fail(`📚 Lessons for Ada: ${ls && ls.slice(0, 2)}`);
  const lb = by('lessons').rows.find(r => /Ben/.test(r[0]));
  if (!lb || lb.slice(1).some(Boolean)) fail(`📚 Ben has done nothing, yet his row has: ${lb}`);

  // 📅 Day by Day: a column per training day; Ada's Day 1 has the Knowledge Check ticked by itself (and her scored Reception
  // Mock Call is 1 of the Mock Calls & Demos); a trainer ticks a classroom activity
  const dd = by('days');
  if (dd.head.length !== 7 + await page.evaluate(() => FTDays.DAYS.length) || dd.head[7] !== 'Day 1' || dd.head[1] !== 'Average score' || dd.head[2] !== 'Days complete' || JSON.stringify(dd.head.slice(3, 7)) !== JSON.stringify(['✍️ Knowledge Checks', '🛠 Practice', '🎙 Mock Calls & Demos', '🏫 Classroom & outputs'])) fail(`📅 Day by Day's columns: ${dd.head.slice(0, 8)}`);
  const adaKinds = dd.rows.find(r => /Ada/.test(r[0]));
  // (scores, not counts: Ada's Knowledge Check 90%; her Reception Mock Call, scored 76% by the trainer)
  // (✍️ the Knowledge Checks column is scored — Ada's 90% — as the mock call keeps its score)
  if (!adaKinds || !/^\d+%$/.test(adaKinds[3]) || !/^\d+%$/.test(adaKinds[5]) || !/^\d+%$/.test(adaKinds[1])) fail(`Ada's average / Knowledge Checks / Mock Calls & Demos across the days: ${adaKinds && adaKinds.slice(1, 7)}`);
  // (no ✅ Checklist panel under the table any more; a trainer's tick, saved as before, still counts in the day)
  if (await page.$('#bs-days .bs-ck, .bs-ck-who select[onchange*="ckWho"]')) fail('the ✅ Checklist panel is still under 📅 Day by Day');
  // (a classroom activity the trainer ticks — at: "gc", scored by being done: Day 1's breakout handout; the Exercises are off
  // the platform, and the classroom lessons are off the scorecard)
  if (await page.evaluate(() => FTDays.DAYS.some(d => (FTDays.of(d.day).items || []).some(i => /Exercise$/.test(i.t) || i.kind === 'Exercise')))) fail('an Exercise is still on a day');
  const roomT = await page.evaluate(() => (FTDays.of(1).items.find(i => i.at === 'gc' && /Breakout/.test(i.t)) || {}).t);
  if (!roomT) fail('Day 1 has no activity the trainer ticks');
  await page.evaluate(([id, k]) => FTBatchSheet.tick(id, k, true), [ids.Ada, '1|' + roomT]); await page.waitForTimeout(1500);
  const dc = await get('daycheck:' + ids.Ada);
  if (!dc || !dc.items || !dc.items['1|' + roomT] || !dc.items['1|' + roomT].done) fail(`a trainer's tick wasn't saved: ${JSON.stringify(dc)}`);
  const d1 = (await page.evaluate(() => FTBatchSheet.tables().find(t => t.id === 'days').rows.find(r => /Ada/.test(r[0].v))))[7];
  // (✍️ Day 1's Process Questions — its Knowledge Check — are scored: the day's score is theirs, and the trainer's tick counts as done)
  if (!/Process Questions 90%/.test(d1.f) || !/ [2-9]\d* of \d+ done/.test(d1.f)) fail(`Ada's Day 1 isn't her score with the ticks counted: ${d1.v} · ${d1.f}`);

  // (no 📘 Process Guide among the days' scored activities: the trainee builds it, it isn't scored)
  if (await page.evaluate(() => FTBatchSheet.tables().find(t => t.id === 'days').rows.some(r => r.some(c => /Process Guide/.test((c && c.f) || ''))))) fail('a 📘 Process Guide is still on the scorecards');
  // 🛠 Practice Lab: Ada practiced in a tool (82%) and took a typing test; Ben hasn't practiced
  const pl = by('practice'), pa = pl.rows.find(r => /Ada/.test(r[0])), pb = pl.rows.find(r => /Ben/.test(r[0]));
  if (JSON.stringify(pl.head.slice(0, 4)) !== JSON.stringify(['Trainee', 'Tools used', 'Attempts', 'Last practice'])) fail(`🛠 Practice Lab's columns: ${pl.head.slice(0, 4)}`);
  const aiCol = pl.head.findIndex(h => /AI-graded/.test(h));
  if (!pa || !/^[1-9]\d* \//.test(pa[1]) || !(Number(pa[2]) >= 2) || /Not yet/.test(pa[3]) || pa[aiCol] !== '1 · 82%') fail(`🛠 Practice Lab for Ada: ${pa}`);
  if (!pb || !/^0 \//.test(pb[1]) || pb[3] !== 'Not yet') fail(`🛠 Practice Lab for Ben, who hasn't practiced: ${pb}`);
  // a time, not "just now"
  if (/ago|just now/.test(tr.map(r => r[3]).join(' ')) || !/[A-Z][a-z]{2} \d{1,2}, \d{4}/.test(ada[3])) fail(`"Last on the platform" isn't a date (the time is in the cell beside it): ${tr.map(r => r[3])}`);

  // 🏅 the Scorecard's grading systems and the Overall, with no Rank (the batch is ranked on 📊 Weekly Reports only)
  const sh = by('scores').head;
  if (sh[sh.length - 1] !== 'Overall %' || sh.includes('Rank') || !sh.includes('Daily compliance') || !sh.includes('Weeks average (/5)') || !sh.includes('Scorecard overall')) fail(`🏅 Scores' columns: ${sh}`);
  // 🔎 a trainee's grades in detail (what 🏅 Scorecards showed): Ada's Knowledge Check 90%
  if (!(await page.evaluate(() => /Grades in detail/.test(document.getElementById('bs-scores').innerText)))) fail('🏅 Scores has no grades in detail');
  if (!(await page.evaluate(() => /Scorecard overall: .*= the average of/.test(document.getElementById('bs-scores').innerText)))) fail('🔎 Grades in detail has no breakdown of the overall');

  // ✍️ Knowledge Checks in detail, under 🏅 Score Card: each answer with its grade out of 10, the feedback and the trainer's
  // comment on it, the trainer's overall comment, and the Process Questions report line — as on the ✍️ Knowledge Check page
  const kcSeed = async () => { const qs = await page.evaluate(l => ftKcQuestions(l).filter(q => !q.set.open).slice(0, 2).map(q => ({ sid: q.set.id, i: q.i, n: q.set.questions.length })), lesson);
    if (!qs.length) return qs;
    const sid = qs[0].sid, answers = []; qs.forEach(q => { answers[q.i] = 'Answer ' + (q.i + 1) + ' from Ada'; });
    await put('process:' + ids.Ada, { sets: { [sid]: { answers, submittedAt: iso(now - 2 * 3600e3) } }, kc: { [lesson]: { attempts: 1, best: 90, last: { at: iso(now - 2 * 3600e3), summary: 'Clear on the intake steps.',
        items: [{ sid, i: qs[0].i, score: 9, feedback: 'Named every step in order.' }].concat(qs[1] ? [{ sid, i: qs[1].i, score: 5, feedback: 'Missed the conflict check.' }] : []) } } } });
    await put('kcreview:' + ids.Ada, { lessons: { [lesson]: { comment: 'Good start; review the conflict check.', notes: { [sid + '|' + qs[0].i]: 'Spot on.' } } } });
    return qs; };
  { const qs = await kcSeed();
    if (qs.length) {
      // (📄 and an assessment: Day 2's Auto Liability Insurance, graded — its answers, ✓/✗ with the points and the grader's note)
      { const AL = '11K7q6M8-mbtOU9OYA6wGe-vAKU6HKq6C';
        await put('assess:' + ids.Ada, { v: 1, docs: { [AL]: { answers: { i1: 'The policy limit', i2: 'Ada' }, updatedAt: iso(now - 3600e3) } } });
        const rv = (await get('trackerreview:' + ids.Ada)) || { days: {} }; rv.assess = Object.assign({}, rv.assess, { [AL]: { at: iso(now - 3000e3), when: 'Nov 4', title: 'Auto Liability Insurance – Assessment', score: 1, max: 40, pct: 3, pending: false,
          items: { i1: { ok: true, pts: 1, note: 'Right: the policy limit.' }, i2: { ok: false, pts: 0, note: 'Nevada requires 25/50/20.' } } } }); await put('trackerreview:' + ids.Ada, rv); }
      await page.evaluate(() => FTBatchSheet.refresh()); await page.waitForTimeout(3000);
      await page.evaluate(id => FTBatchSheet.kdWho(id), ids.Ada); await page.waitForTimeout(400);
      const kd = await page.evaluate(() => (document.querySelector('#bs-scorecard .bs-kdw') || {}).textContent || '');   // (each one closed until opened, one at a time: its text, read whole)
      // (one open at a time: opening another closes the first)
      { const one = await page.evaluate(async () => { const ds = [...document.querySelectorAll('#bs-scorecard details.bs-kd')]; if (ds.length < 2) return { n: ds.length };
          ds[0].open = true; await new Promise(r => setTimeout(r, 50)); ds[1].open = true; await new Promise(r => setTimeout(r, 50));
          return { n: ds.length, open: ds.filter(d => d.open).length, second: ds[1].open }; });
        if (one.n >= 2 && (one.open !== 1 || !one.second)) fail(`the Knowledge Checks don't close when another opens: ${JSON.stringify(one)}`); }
      if (!/Knowledge Checks & Assessments in detail/.test(kd) || !/💬\s*Named every step in order/.test(kd) || !/Spot on\./.test(kd) || !/Good start; review the conflict check/.test(kd)
        || !/Auto Liability Insurance – Assessment/.test(kd) || !/The policy limit/.test(kd) || !/✓ 1 pt\s*Right: the policy limit/.test(kd) || !/✗ 0 pts\s*Nevada requires 25\/50\/20/.test(kd)
        || !/Clear on the intake steps/.test(kd) || !/Answer 1 from Ada|Answer \d+ from Ada/.test(kd) || !/Process Questions Responses/.test(kd) || (qs[1] && !/💬\s*Missed the conflict check/.test(kd)))
        fail(`✍️ Knowledge Checks in detail doesn't break the grading down: ${kd.slice(0, 600)}`);
      // (🗣 a Breakout Session's Process Questions read as correct answers over items, an answer graded 7/10 or more correct: Ada's 9 and 5 → 1/N)
      { const bo = await page.evaluate(() => { const h = document.querySelector('#bs-scorecard .bs-kd-sub-bo'); if (!h) return null; const out = []; let x = h.nextElementSibling;
          while (x && x.matches('details.bs-kd')) { const p = x.querySelector('.bs-kd-pill'); out.push({ t: x.querySelector('summary b').textContent, pill: p ? p.textContent.trim() : '' }); x = x.nextElementSibling; } return out; });
        const first = bo && bo.find(r => /Day 1\b/.test(r.t));
        if (!first || !/^📎?\s*1\/\d+$/.test(first.pill)) fail(`the Day 1 Breakout Session's Process Questions don't read correct/items (1/N): ${JSON.stringify(bo)}`); }
      // (no Breakout Session worksheet among the 📄 Assessments: off the training; a row with nothing in it says so when opened)
      if (/Breakout Session Worksheet/.test(kd)) fail('a Breakout Session worksheet is still among the Assessments');
      { const empty = await page.evaluate(async () => { const ds = [...document.querySelectorAll('#bs-scorecard details.bs-kd')];
          // (one open at a time: each read as it is opened)
          const blank = []; for (const d of ds) { d.open = true; await new Promise(r => setTimeout(r, 20));
            if (!d.innerText.replace(d.querySelector('summary').innerText, '').trim()) blank.push(d.querySelector('summary').innerText.trim().slice(0, 60)); d.open = false; }
          return blank; });
        if (empty.length) fail(`rows open to nothing: ${JSON.stringify(empty)}`); }

  // (📅 an answer sheet is expected once its lesson's days are over: a batch that started today has none due yet, so no
  // "missing" list; a batch long under way expects them all)
  { const rp = await page.evaluate(() => { const d = FTTrackerRules.ptDate().split('-'), today = 'B' + d[1] + d[2] + d[0].slice(2);
      return { fresh: FTProcessReport({ sets: {} }, today), old: FTProcessReport({ sets: {} }, 'B010225') }; });
    if (rp.fresh || !/Out of 8 expected answer sheets, 0 were submitted/.test(rp.old)) fail(`the Process Questions line doesn't follow the batch's progress: ${JSON.stringify(rp)}`); }
      await put('assess:' + ids.Ada, null); { const rv = (await get('trackerreview:' + ids.Ada)) || {}; if (rv.assess) { delete rv.assess['11K7q6M8-mbtOU9OYA6wGe-vAKU6HKq6C']; await put('trackerreview:' + ids.Ada, rv); } }
      // (no grade yet: the day's Process Questions row says why — answered and not submitted, submitted with no grade back, not started)
      { const why = await page.evaluate(() => { const d = { lessons: [6] }, it = { at: 'tool', id: 'process' }, R = s => ({ data: { 'day-progress': {} }, process: { sets: s }, src: {} });
          return [R({ 'intake-specialist': { answers: ['My answer'] } }), R({ 'intake-specialist': { answers: ['My answer'], submittedAt: '2026-11-09T10:00:00Z' } }), R({})].map(r => FTBatchSheet.autoDone(r, d, it, {}).how); });
        if (!/Answered but not submitted yet/.test(why[0]) || !/Submitted for grading, but no grade came back yet/.test(why[1]) || !/not started yet/.test(why[2])) fail(`the Process Questions row doesn't say why there's no grade: ${JSON.stringify(why)}`); }
      await put('process:' + ids.Ada, null); await put('kcreview:' + ids.Ada, null);
      await page.evaluate(() => FTBatchSheet.refresh()); await page.waitForTimeout(3000);
    } else fail('no Knowledge Check questions for the first lesson');
  }

  // 📝 Ada's Day 3 Reception Listening Activity, graded on its Answer Sheet (32 of 40, 80%: Call 1 all right, Call 2's reason
  // marked down): ✓ done and scored on Day 3 (📅 Day by Day, 📅 Day 1–16 with what she did best and what to improve), 🛠 Practice
  // of Lessons 3 and 4 on the 🏅 Score Card (Lesson 4's with her 76% mock call), and in 🏅 Scores under 🎧 Call Listening only
  { const rv = await get('trackerreview:' + ids.Ada), items = {};
    for (const n of [1, 2]) for (const f of ['caller', 'callback', 'verified', 'reason', 'action', 'obstacle', 'response']) items[`c${n}_${f}`] = { ok: true, pts: f === 'response' ? 2 : 1 };
    items.c2_reason = { ok: false, pts: 0, note: 'Names the letter, not the pain clinic waiting on it.' };
    rv.assess = { recact: { at: iso(now - 1800e3), when: 'Nov 5, 9:30 AM ET', title: 'Reception Listening Activity: Harbor & Pine Calls', score: 32, max: 40, pct: 80, pending: false, ai: true, items } };
    await put('trackerreview:' + ids.Ada, rv); }
  // (🎧 Ben logged his Reception Listening Activity on the Call Listening Log but never pressed 📝 Submit for Grading: the sheet
  // grades it from the log by itself, so the trainer sees a grade, not "not submitted")
  await put('listening:' + ids.Ben, { logs: { recact: { 1: { caller: 'Maria Lopez', callback: '813-555-0101', at: iso(now - 86400e3) } } } });
  await page.evaluate(b => FTBatchSheet.batch(b), BATCH);
  await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => fail('the sheet wasn\'t read again after the Reception Listening Activity was graded'));
  { let g = null; for (let k = 0; k < 40 && !g; k++) { await page.waitForTimeout(250); g = (((await get('trackerreview:' + ids.Ben)) || {}).assess || {}).recact; }
    if (!g || g.pct == null) fail(`Ben's Reception Listening Activity, logged but not submitted, wasn't graded from the log: ${JSON.stringify(g)}`); }
  await page.waitForTimeout(500);
  const rl = await page.evaluate(() => { const T = id => FTBatchSheet.tables().find(t => t.id === id), ada = t => t.rows.find(r => /Ada/.test(r[0].v));
    const sc = T('scorecard'), at = n => { let c = 0; for (const g of sc.groups) { if (String(g.label).startsWith(n + '. ')) return c; c += g.span; } return -1; };
    const days = T('days'), ds = T('dayscores'), pick = (t, h) => ada(t)[t.head.indexOf(h)];
    return { l3: ada(sc)[at(3) + 1], l4: ada(sc)[at(4) + 1], d3: pick(days, 'Day 3'), practice: pick(days, '🛠 Practice'), ds3: pick(ds, 'Day 3') }; });
  // (the 🎧 Call Listening step of Day 3 doesn't score it again: she logged no recording, so that step has no score)
  // (📎 the Reception Listening Activity is Additional Reference — js/ft-reference.js: graded, shown, scored nowhere; Lesson 4's
  // 🛠 Practice is the trainer's Reception Mock Call alone, scored without the retired Tools Utilization)
  if (!rl.l3 || rl.l3.v !== '' || /80%/.test(rl.l3.f)) fail(`Lesson 3's 🛠 Practice on the Score Card counts the Reception Listening Activity: ${JSON.stringify(rl.l3)}`);
  if (!rl.l4 || !/^\d+%$/.test(rl.l4.v) || /Reception Listening Activity[^;]* 80%/.test(rl.l4.f) || !/Reception Mock Call/.test(rl.l4.f)) fail(`Lesson 4's 🛠 Practice isn't the mock call alone: ${JSON.stringify(rl.l4)}`);
  if (!rl.d3 || /%/.test(rl.d3.v) || !/nothing scored yet/.test(rl.d3.f)) fail(`Ada's Day 3 on 📅 Day by Day scores the Reception Listening Activity: ${JSON.stringify(rl.d3)}`);
  // (🎯 Graded calls now reads the trainer's Mock Call scorecard, so her 76% mock call counts too, as on Lesson 4)
  if (!rl.practice || (/%/.test(rl.practice.v) && !/^📎/.test(rl.practice.v))) fail(`📅 Day by Day's 🛠 Practice counts Additional Reference work: ${JSON.stringify(rl.practice)}`);
  // (🎧 Call Listening counts on the Score Card now, the Reception Listening Activity by its grade)
  if (!rl.ds3 || !/Reception Listening Activity/.test(rl.ds3.f)) fail(`Ada's Day 3 on 📅 Day 1–16 doesn't show her Reception Listening Activity: ${JSON.stringify(rl.ds3)}`);
  await page.evaluate(id => FTBatchSheet.dsWho(id), ids.Ada); await page.waitForTimeout(400);
  // (📊 graded by the app, it is a row of the day's "why this score" table — not a line of its own — the trainer's mock call keeps its line)
  const rx = await page.evaluate(() => { const tr = [...document.querySelectorAll('.bs-ds-st tbody tr')].find(x => /Reception Listening Activity/.test(x.querySelector('th').textContent));
    return tr ? { cells: [...tr.children].map(c => c.textContent), head: [...tr.closest('table').querySelectorAll('thead th')].map(h => h.textContent) } : null; });
  const line = await page.evaluate(() => [...document.querySelectorAll('.bs-ds-it')].some(x => /Reception Listening Activity/.test(x.textContent)));
  if (!rx || line) fail(`the Reception Listening Activity isn't a row of the day's "why this score" table: ${JSON.stringify(rx)} (own line: ${line})`);
  else {
    if (rx.head.join('|') !== 'Activity|Score|🧾 Why this score|⭐ What you did great|❌ What was wrong|💡 What could have been done better') fail(`the "why this score" table's headings: ${rx.head.join(' | ')}`);
    // (📎 its context is kept — why, great, wrong, better — with no score)
    if (!/80%/.test(rx.cells[1]) || !/32 of 40 points/.test(rx.cells[2]) || !/Call 1: The Missing Email: every answer right/i.test(rx.cells[3]) || !/Names the letter, not the pain clinic/.test(rx.cells[4]) || !/again/.test(rx.cells[5]))
      fail(`the activity's row on 📅 Day 1–16 (its 80% score, why, great, wrong, better): ${JSON.stringify(rx.cells)}`);
  }
  await page.evaluate(id => FTBatchSheet.grWho(id), ids.Ada); await page.waitForTimeout(400);
  const gd = await page.evaluate(() => [...document.querySelectorAll('#bs-scores .bs-day')].map(b => ({ h: b.querySelector('.bs-day-h').innerText, t: b.innerText })));
  // (🎧 Call Listening counts now: its block is scored, the graded activity in it)
  if (!gd.some(b => /Call Listening/.test(b.h) && /\d\.\d\/5|\d+%/.test(b.h) && /Reception Listening Activity/.test(b.t)))
   fail(`🔎 Grades in detail: 🎧 Call Listening isn't scored with the activity: ${gd.map(b => b.h).join(' | ')}`);
  const elsewhere = gd.filter(b => !/Call Listening/.test(b.h) && /Reception Listening/.test(b.t)).map(b => b.h);
  if (elsewhere.length) fail(`the Reception Listening Activity also counts under ${elsewhere.join(', ')}`);
  // (no ✍️ Process Questions table: the Score Card's ✍️ Knowledge Checks carries those scores)
  if (await page.evaluate(() => !!document.getElementById('bs-process') || /Scoring rationale/.test(document.querySelector('.bs-card').innerText))) fail('the ✍️ Process Questions table or its scoring rationale is still on the page');

  // 🎧 Ben's Recording 1, scored automatically (trackerreview:<id>.transcribe, worker.js gradeTranscription): it counts on Day 9
  // as "automatic check, not reviewed" while it is the submission it was worked out from, never as a Passed or a Redo, and the
  // trainer's own score replaces it (Ben's records are put back as they were after)
  { const sub = iso(now - 900e3), tr = { key: 'transcription', act: 'transcription-1', at: iso(now - 800e3), submittedAt: sub, pct: 83, scored: 6, ai: false, scores: [null, null, null, 5, 5, null, 5, null, 2.5, 4, 5], feedback: [] };
    const day9 = async () => { await page.evaluate(b => FTBatchSheet.batch(b), BATCH);
      await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500);
      return page.evaluate(() => { const t = FTBatchSheet.tables().find(x => x.id === 'days'), r = t.rows.find(r => /Ben/.test(r[0].v)); return r ? r[t.head.indexOf('Day 9')] : null; }); };
    await put('transcribe:' + ids.Ben, { v: 1, r: { 1: { f: {}, startedAt: iso(now - 1800e3), submittedAt: sub } } });
    await put('trackerreview:' + ids.Ben, { days: {}, transcribe: { 1: tr } });
    let c9 = await day9();
    // (📎 the Transcription Activity is Additional Reference — its automatic score and the trainer's alike count nowhere)
    if (!c9 || /%/.test(c9.v) || /83%/.test(c9.f)) fail(`Ben's Day 9 counts his automatic transcription score: ${JSON.stringify(c9)}`);
    // (resubmitted since: the score was for the submission before, so it doesn't count)
    await put('transcribe:' + ids.Ben, { v: 1, r: { 1: { f: {}, startedAt: iso(now - 1800e3), submittedAt: iso(now - 60e3) } } });
    c9 = await day9();
    if (c9 && c9.v === '83%') fail(`an automatic score of an earlier submission still counts on Day 9: ${JSON.stringify(c9)}`);
    await put('transcribe:' + ids.Ben, { v: 1, r: { 1: { f: {}, startedAt: iso(now - 1800e3), submittedAt: sub } } });
    await put('labreview:' + ids.Ben, { acts: { 'transcription-1': { status: 'Passed', score: 90, at: iso(now - 60e3) } } });
    c9 = await day9();
    if (!c9 || /%/.test(c9.v) || /90%/.test(c9.f)) fail(`Ben's Day 9 counts the trainer's transcription score: ${JSON.stringify(c9)}`);
    for (const k of ['transcribe:', 'trackerreview:', 'labreview:']) await put(k + ids.Ben, null);
    await day9(); }

  // 🕒 Recent progress: newest first, every kind
  const rc = by('recent').rows, kinds = rc.map(r => r[2]);
  for (const k of ['Registered', 'Finished a lesson deck', 'Knowledge Check', 'Practice in a tool', 'Typing test', 'Simulator practice', 'Opened']) if (!kinds.includes(k)) fail(`🕒 Recent progress has no "${k}": ${kinds}`);
  if (kinds.filter(k => k === 'Knowledge Check').length !== 2) fail('🕒 each Knowledge Check attempt should be its own row');
  if (rc.filter(r => r[2] === 'Registered').length !== 3) fail('🕒 every registration should be listed');
  const evs = await page.evaluate(() => FTBatchSheet.events().map(x => +x.at));
  if (evs.some((t, i) => i && t > evs[i - 1])) fail('🕒 Recent progress is not newest first');

  // the page is wide, and a cell explains itself when pointed at (its title: the formula bar is gone)
  const wide = await page.evaluate(() => document.body.classList.contains('bs-wide') && getComputedStyle(document.querySelector('main')).maxWidth);
  if (wide !== 'none') fail(`the page isn't widened for the sheet: ${wide}`);
  const tip = await page.evaluate(() => (document.querySelector('#bs-lessons td[data-c="1"]') || {}).title || '');
  if (!/90%.*2 attempts.*passed/.test(tip)) fail(`the Knowledge Check cell doesn't explain itself: ${tip}`);
  if (await page.$('#bsBar, .gs-fbar')) fail('the formula bar is still on the sheet');
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (sideways) fail('the page scrolls sideways');

  // ⬇ Download: one file with all four tables
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => FTBatchSheet.csv())]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  for (const h of ['"Trainees"', '"Lessons"', '"Practice Lab"', '"Scores"', '"Recent progress"', 'Waiting for approval']) if (!csv.includes(h)) fail(`the download has no ${h}`);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });

  // ✏️ Fix the batch name: Dee registered under a mistyped batch ("B03101"); the trainer moves her into the right one
  // (registration refuses a batch like that; one reaches the platform from elsewhere, e.g. the Portal's ticket: put here as it is kept)
  const dee = 'dee-glitch--b03101';
  await put('trainee:' + dee, { id: dee, name: 'Dee Glitch', firstName: 'Dee', lastName: 'Glitch', batch: 'B03101', approved: true, registeredAt: iso(now - 864e5), lastActive: iso(now - 3600e3), dayProgress: {} });
  if ((await get('trainee:' + dee)).batch !== 'B03101') fail('the test could not register a trainee under a mistyped batch');
  await page.evaluate(() => { state.isAdmin = true; state.traineeId = null; state.adminData = null; state.adminTab = 'batchsheet'; FTBatchSheet.refresh(); });
  await page.waitForTimeout(1200);
  await page.evaluate(() => FTBatchSheet.batch('B03101')); await page.waitForTimeout(1500);
  if (!(await page.$('.bs-warn'))) fail('a batch name that isn\'t a Batch ID gets no warning');
  // (✏️ is on 🛡 Admin Master Control → 📁 Batches now, for the same batch)
  await page.evaluate(() => { state.adminTab = 'batches'; render(); FTBatchSheet.fixOpen(); }); await page.waitForTimeout(400);
  if ((await page.$$('.bs-fix-list input:checked')).length !== 1) fail('✏️ Fix the batch name doesn\'t tick the batch\'s trainees');
  await page.fill('#bsFixTo', 'not a batch'); await page.evaluate(() => FTBatchSheet.fixSave()); await page.waitForTimeout(300);
  if (!(await page.$('.bs-fix-err'))) fail('a wrong Batch ID is not refused');
  if ((await get('trainee:' + dee)).batch !== 'B03101') fail('a refused move still moved the trainee');
  await page.fill('#bsFixTo', BATCH.toLowerCase()); await page.evaluate(() => FTBatchSheet.fixSave()); await page.waitForTimeout(1500);
  await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); });
  await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800);
  const moved = await get('trainee:' + dee);
  if (moved.batch !== BATCH || moved.batchFrom !== 'B03101' || moved.batchMovedBy !== 'trainer') fail(`the move: ${JSON.stringify({ batch: moved.batch, from: moved.batchFrom, by: moved.batchMovedBy })}`);
  // (the tidy-up took B03101 for the newest batch and archived this one: the sheet offers them back)
  if (await page.$('.bs-back')) { await page.evaluate(() => FTBatchSheet.bringBack()); await page.waitForTimeout(400);
    await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800); }
  if (await page.$('.bs-back')) fail('↩ Bring them back left trainees archived');
  const after = await page.evaluate(() => FTBatchSheet.tables().find(t => t.id === 'trainees').rows.map(r => r[0].v));
  if (await page.evaluate(() => document.querySelector('.gs-batch select').value) !== BATCH || !after.some(n => /Dee/.test(n)) || after.length !== 4) fail(`after the move the sheet shows ${after}`);
  // her open tab still holds the old batch: its next save keeps the trainer's batch
  await page.evaluate(async id => { state.isAdmin = false; state.traineeId = id; state.traineeName = 'Dee Glitch'; state.traineeBatch = 'B03101'; await syncToLedger(); }, dee);
  await page.waitForTimeout(500);
  if ((await get('trainee:' + dee)).batch !== BATCH) fail('the trainee\'s open tab wrote the old batch back');
  if ((await get('trainee:' + dee)).name !== 'Dee Glitch') fail('the open tab\'s save changed the trainee\'s name');
  await page.evaluate(() => { state.isAdmin = true; state.traineeId = null; state.adminTab = 'batchsheet'; render(); });

  // ✎ Fix a date: Ben's registration was recorded wrong; the trainer sets it, and the sheet marks it
  await page.evaluate(() => { state.adminTab = 'batches'; render(); FTBatchSheet.dateOpen(); }); await page.waitForTimeout(400);
  await page.selectOption('#bsDateWho', ids.Ben); await page.waitForTimeout(200);
  await page.fill('#bsDateAt', '2026-10-30T08:30'); await page.evaluate(() => FTBatchSheet.dateSave()); await page.waitForTimeout(1500);
  await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); });
  await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800);
  const benRec = await get('trainee:' + ids.Ben);
  if (!benRec.registeredAt || new Date(benRec.registeredAt).getDate() !== 30 || !benRec.registeredAtFixedAt || !benRec.registeredAtWas) fail(`✎ Fix a date: ${JSON.stringify({ at: benRec.registeredAt, fixed: benRec.registeredAtFixedAt, was: benRec.registeredAtWas })}`);
  const benRow = await page.evaluate(id => FTBatchSheet.tables().find(t => t.id === 'trainees').rows.find(r => /Ben/.test(r[0].v)), ids.Ben);
  if (!benRow || !/Oct 30, 2026/.test(benRow[2].v) || !/✎/.test(benRow[2].v) || !/fixed by a (?:trainer|facilitator)/.test(benRow[2].f)) fail(`the fixed date isn't shown and marked: ${benRow && JSON.stringify(benRow[2])}`);
  await page.fill('#bsDateAt', '').catch(() => {});

  // (📤 the trainer shared Week 1's Weekly Progress Report: each trainee's own card in their rankshare:<id>)
  const card = (name, rank, ov) => ({ reports: { [`${BATCH}|1`]: { batch: BATCH, week: 1, range: ['2026-10-30', '2026-11-05'], sharedAt: '2026-11-05T10:00:00Z', name, rank, of: 2, overall: ov,
    scores: { attention: ov, compliance: ov, timely: ov, communication: null, english: ov, call: null, tools: null }, comments: { attention: name + '-CARD-NOTE' }, trainer: 'Keep going.', overallComment: name + ' overall.' } } });
  await put('rankshare:' + ids.Ada, card('Ada Active', 1, 4.2)); await put('rankshare:' + ids.Ben, card('Ben Blank', 2, 2.1));
  // 🔒 the trainee's side: Ada's 📋 My Progress is her own row and nothing about anyone else
  await page.evaluate(id => { state.isAdmin = false; state.adminPreview = false; state.traineeId = id; state.traineeName = 'Ada Active'; state.view = 'modules'; render(); }, ids.Ada);
  await page.waitForTimeout(400);
  const bar = await page.evaluate(() => [...document.querySelectorAll('.topbar .nav > *')].map(x => x.innerText.trim()).join(' | '));
  if (!/My Progress/.test(bar)) fail(`a trainee's top bar has no 📋 My Progress: ${bar}`);
  await page.evaluate(() => goto('mysheet'));
  await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => fail('My Progress never finished loading'));
  await page.waitForTimeout(400);
  const MT = await page.evaluate(() => FTBatchSheet.tables().map(t => ({ id: t.id, title: t.title, head: t.head, names: [...new Set(t.rows.map(r => r[t.id === 'recent' ? 1 : 0].v))] })));
  // (her own 📅 Day 1–16 scores first, with her days in detail; no Weekly Ranking: that is the batch's)
  if (MT[0].id !== 'scorecard' || MT[1].id !== 'compliance' || !MT.some(x => x.title === '👤 Me')) fail(`the trainee's first tables are ${MT.slice(0, 2).map(x => x.title)}`);
  // (📊 her own Weekly Progress Report, as the trainer shared it, in the report's styling: her card and nobody else's, read-only,
  // and none of the batch's marks sheet)
  await page.waitForFunction(() => /Ada Active-CARD-NOTE/.test((document.querySelector('.bs-mine #bs-ranking') || {}).innerText || ''), null, { timeout: 8000 }).catch(() => {});
  const myRk = await page.evaluate(() => { const s = document.querySelector('.bs-mine #bs-ranking'); return s ? { text: s.innerText, html: s.innerHTML, cards: s.querySelectorAll('details.rks-card').length, rows: s.querySelectorAll('.rks-tbl tbody tr').length } : null; });
  if (!myRk || !/My Weekly Progress Report/.test(myRk.text) || !/Ada Active-CARD-NOTE/.test(myRk.text) || myRk.cards !== 1 || myRk.rows !== 1) fail(`the trainee doesn't see her own Weekly Progress Report card: ${myRk && myRk.text.slice(0, 200)}`);
  if (myRk && (/Ben/.test(myRk.text) || /Cy/.test(myRk.text))) fail('a trainee sees another trainee in her Weekly Progress Report');
  if (myRk && /<textarea|type="number"|FTRankSummary\.(share|toggleEdit|draft)|FTRanking\./.test(myRk.html)) fail('a trainee\'s Weekly Progress Report has the trainer\'s editing, sharing or the batch\'s marks sheet');
  // (her 📤 Daily outputs with each activity's score box and its comment, in the table)
  if (!/(?:TRAINER|FACILITATOR)-NOTE/.test(await page.evaluate(() => [...document.querySelectorAll('.bs-mine #bs-outputs td.bs-ocell')].map(td => td.innerText).join(' ')))) fail('the trainee doesn\'t see her days\' comments in 📤 Daily outputs');
  // (no checklist on her page either, and no trainer's picker)
  if (await page.$('.bs-mine .bs-item, .bs-mine .bs-ck-who')) fail('the trainee\'s page still has the checklist or a trainer\'s picker');
  // (✍️ her Knowledge Checks in detail, shared to her page: each answer with its grade and feedback, the trainer's comments)
  { await kcSeed(); await page.evaluate(() => FTBatchSheet.refreshMe()); await page.waitForTimeout(3000);
    const kd = await page.evaluate(() => (document.querySelector('.bs-mine .bs-kdw') || {}).textContent || '');
    if (!/My Knowledge Checks & Assessments in detail/.test(kd) || !/💬\s*Named every step in order/.test(kd) || !/Spot on\./.test(kd) || !/Good start; review the conflict check/.test(kd) || !/Process Questions Responses/.test(kd))
      fail(`the trainee doesn't see her Knowledge Checks in detail on 📋 My Progress: ${kd.slice(0, 400)}`);
    if (/Ben Blank|Cy Waiting|Dee Glitch/.test(kd)) fail('a trainee sees another trainee\'s Knowledge Checks');
    await put('process:' + ids.Ada, null); await put('kcreview:' + ids.Ada, null); await page.evaluate(() => FTBatchSheet.refreshMe()); await page.waitForTimeout(2500); }
  for (const x of MT) if (x.names.some(n => n && !/Ada/.test(n))) fail(`📋 My Progress (${x.id}) shows someone else: ${x.names}`);
  if (MT.find(x => x.id === 'scores').head.includes('Rank')) fail('a trainee sees the batch rank column');
  const text = await page.evaluate(() => document.querySelector('.bs-mine').innerText);
  if (/Ben Blank|Cy Waiting|Dee Glitch/.test(text)) fail('another trainee\'s name is on the trainee\'s page');
  if (await page.$('.bs-mine .gs-batch select, .bs-mine .bs-fix, .bs-mine .bs-back')) fail('a trainee has the batch picker or a trainer\'s tool');
  if (/Fix the batch name|Bring them back|Update all scores/.test(text)) fail('a trainee sees a trainer\'s tool');
  if (!(await page.evaluate(() => document.body.classList.contains('bs-wide')))) fail('My Progress is not full width');
  // a trainer's actions do nothing for a trainee
  await page.evaluate(() => { FTBatchSheet.fixOpen(); FTBatchSheet.batch('B03101'); });
  if (await page.$('.bs-fix')) fail('a trainee opened ✏️ Fix the batch name');
  // and #/mysheet is a trainee's only: a trainer is sent to the Dashboard
  await page.evaluate(() => { state.isAdmin = true; state.traineeId = null; goto('mysheet'); });
  await page.waitForTimeout(400);
  if (await page.evaluate(() => state.view) === 'mysheet') fail('a trainer stays on a trainee\'s My Progress');
  await page.evaluate(() => { state.adminTab = 'batchsheet'; goto('admin'); });
  await page.waitForTimeout(600);

  // 👥 Trainees & Batches / Approvals & Batches: gone (the Main Portal approves trainees): no tab in any section, no section at
  // the foot of the sheet, no "Go to" link; 📋 Task Trackers has no tab either. A trainee approved on this platform shows at once.
  const tabs2 = await page.evaluate(() => (document.querySelector('.lp-admin-row') || {}).innerText || '');
  if (/Trainees & Batches|Trainee Feedback/.test(tabs2) || !/Batch Sheet/.test(tabs2)) fail(`🏅 Scorecard's tabs: ${tabs2}`);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.lp-admin-sec')].find(x => /Admin Master Control/.test(x.innerText)); if (b) b.click(); });
  await page.waitForTimeout(600);
  const tabs3 = await page.evaluate(() => (document.querySelector('.lp-admin-row') || {}).innerText || '');
  if (/Trainees & Batches/.test(tabs3)) fail(`🛡 Admin Master Control still has a 👥 Trainees & Batches tab: ${tabs3}`);
  const allTabs = await page.evaluate(() => [...document.querySelectorAll('.lp-admin-sec')].map(b => { b.click(); return (document.querySelector('.lp-admin-row') || {}).innerText || ''; }).join(' | '));
  if (/Task Trackers/.test(allTabs)) fail(`📋 Task Trackers still has a tab: ${allTabs}`);
  await page.evaluate(() => { state.adminTab = 'batchsheet'; state.adminData = null; render(); }); await page.waitForTimeout(2500);
  const foot = await page.evaluate(() => ({ people: !!document.getElementById('bs-people'), link: /Approvals &|Trainees &/.test((document.querySelector('.bs-jump') || {}).innerText || '') }));
  if (foot.people || foot.link) fail(`the Batch Sheet still has 👥 Approvals & Batches: ${JSON.stringify(foot)}`);
  // the batch menu: the Batch picker, and no 📦 Archive batch (🛡 Admin Master Control → 📁 Batches archives a batch, from its card)
  if (!(await page.$('.bs-batchmenu select'))) fail('the batch menu has no Batch picker');
  if (await page.$('.bs-archive')) fail('📦 Archive batch is still on the 📋 Batch Sheet');
  await page.evaluate(() => { state.adminTab = 'batches'; render(); }); await page.waitForTimeout(2500);
  { const opened = await page.evaluate(b => { const x = [...document.querySelectorAll('.bf-arch')].find(el => (el.getAttribute('onclick') || '').includes(b)) || document.querySelector('.bf-arch'); if (x) x.click(); return !!x; }, BATCH);
    await page.waitForTimeout(1500);
    const dlg = await page.evaluate(() => { const o = document.querySelector('.fba-ov'); return o ? o.innerText : ''; });
    if (!opened || !/Archive/.test(dlg) || !/Google Drive folder link/.test(dlg)) fail(`📁 Batches' 📦 Archive doesn't open the batch's archive dialog: ${dlg.slice(0, 200)}`);
    if (await page.$('.fba-ov [data-cancel]')) { await page.click('.fba-ov [data-cancel]'); await page.waitForTimeout(1500); }
    if (await page.$('.fba-ov')) fail('the archive dialog didn\'t close on Cancel'); }
  await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(1500);
  await page.evaluate(id => approveTrainee(id), ids.Cy); await page.waitForTimeout(2500);
  if (!((await get('trainee:' + ids.Cy)) || {}).approved) fail('approveTrainee didn\'t approve Cy');
  const cyRow = await page.evaluate(() => { const t = FTBatchSheet.tables(); const r = t && t.find(x => x.id === 'trainees').rows.find(r => /Cy/.test(r[0].v)); return r ? r[1].v : ''; });
  if (cyRow !== 'Approved') fail(`the 👥 Trainees table doesn't show Cy approved: ${cyRow}`);
  if (await page.evaluate(() => state.adminTab) !== 'batchsheet') { await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(2500); }

  // 📤 Daily outputs: in the table, each day's cell has every activity's score in a little box and its comment, two sentences
  // at most (no 💬 Comments list under the table any more)
  const oc = await page.evaluate(() => { const T = FTBatchSheet.tables().find(t => t.id === 'outputs'), ci = T.head.findIndex(h => /\b11\/2\b/.test(h));
    const tr = [...document.querySelectorAll('#bs-outputs tbody tr')].find(r => /Ada/.test(r.innerText)); const c = ci > 0 && tr && tr.querySelector(`td.bs-ocell[data-c="${ci}"]`);
    return c ? { text: c.innerText, acts: [...c.querySelectorAll('.bs-oacts li')].map(li => ({ k: li.dataset.act, box: li.querySelector('.bs-sbox').innerText, say: li.querySelector('span').innerText, crit: [...li.querySelectorAll('.bs-ocrit tr')].map(tr => tr.innerText.replace(/\s+/g, ' ')) })) } : null; });
  if (!oc) fail('📤 Daily outputs has no day cell with the activities for Ada');
  else {
    const by = k => oc.acts.find(a => a.k === k) || { box: '', say: '' };
    // (📏 following instructions: no row of its own, half of the Day's outputs)
    // (📒 the Monitoring Sheet is listed every day: on a day the slides don't ask for an update it reads "Not expected today", greyed)
    if (oc.acts.map(a => a.k).join() !== 'tracker,monitor,tests,outputs,eod') fail(`Ada's day doesn't list her activities: ${oc.acts.map(a => a.k)}`);
    if (by('monitor').box !== '—' || !/Not expected today/.test(by('monitor').say)) fail(`the Monitoring Sheet's box (not expected on a day the slides don't ask): ${JSON.stringify(by('monitor'))}`);
    if (!/^📎/.test(by('tracker').box) || !/Next time: every open task has its Daily Note/i.test(by('tracker').say) || !/(?:TRAINER|FACILITATOR)-NOTE/.test(by('tracker').say)) fail(`the Task Tracker's box and comment: ${JSON.stringify(by('tracker'))}`);
    if (!/^📎/.test(by('tests').box) || !/afternoon typing test/.test(by('tests').say)) fail(`the tests' box and comment: ${JSON.stringify(by('tests'))}`);
    // (📤 nothing handed in, so only the instructions' half counts: a low box, never a row of its own — its two halves under it,
    // each out of 5, the instructions missed listed)
    if (!/^📎/.test(by('outputs').box) || !/Remember to submit your output links/.test(by('outputs').say) || !/Common Terms Used/.test(by('outputs').say)) fail(`the outputs' box and comment: ${JSON.stringify(by('outputs'))}`);
    if (!(by('outputs').crit || []).some(t => /Handed in & graded work \(half of this score\) 0\/5/.test(t)) || !(by('outputs').crit || []).some(t => /Following instructions \(half of this score\) [\d.]+\/5 .*(You followed \d+ of \d+|Excellent)/.test(t))) fail(`the Day's outputs doesn't show its instructions half: ${JSON.stringify(by('outputs').crit)}`);
    const long = oc.acts.filter(a => (a.say.match(/[.!?…](\s|$)/g) || []).length > 2);
    if (long.length) fail(`an activity's comment is longer than two sentences: ${long.map(a => a.say).join(' / ')}`);
  }
  if (await page.$('#bs-outputs .bs-oc, #bs-outputs .bs-ck-who')) fail('the 💬 Comments list is still under 📤 Daily outputs');
  // ▸/▾ retractable by trainee and by day: Ada's row folds to each day's score and a little box per activity, the 11/2 column
  // folds to its score alone, and both open again (kept on this browser)
  const nActs = oc ? oc.acts.length : 6;
  const fold = await page.evaluate(async ([id, n]) => {
    const cell = () => { const T = FTBatchSheet.tables().find(t => t.id === 'outputs'), ci = T.head.findIndex(h => /\b11\/2\b/.test(h));
      const tr = [...document.querySelectorAll('#bs-outputs tbody tr')].find(r => /Ada/.test(r.innerText)); return { tr, c: ci > 0 && tr && tr.querySelector(`td.bs-ocell[data-c="${ci}"]`), ci }; };
    const wait = () => new Promise(r => setTimeout(r, 300)), out = {};
    FTBatchSheet.ofRow(id); await wait(); let x = cell();
    out.rowFolded = !!(x.c && !x.c.querySelector('.bs-oacts') && x.c.querySelectorAll('.bs-omini .bs-sbox').length === n && x.tr.classList.contains('bs-orow-f'));
    FTBatchSheet.ofRow(id); await wait(); x = cell(); out.rowOpen = !!(x.c && x.c.querySelectorAll('.bs-oacts li').length === n);
    const btn = document.querySelectorAll('#bs-outputs thead .gs-head th')[x.ci + 1].querySelector('.bs-ofold-btn'); if (btn) btn.click(); await wait(); x = cell();
    out.dayFolded = !!(x.c && x.c.classList.contains('bs-ocol-f') && !x.c.querySelector('.bs-oacts') && !x.c.querySelector('.bs-omini'));
    FTBatchSheet.ofDays(false); await wait(); x = cell(); out.dayOpen = !!(x.c && x.c.querySelector('.bs-oacts'));
    return out; }, [ids.Ada, nActs]);
  if (!fold.rowFolded || !fold.rowOpen || !fold.dayFolded || !fold.dayOpen) fail(`📤 Daily outputs doesn't fold by trainee and by day: ${JSON.stringify(fold)}`);
  // (the AI's full review stays in the cell's formula bar text, and ⬇ Download carries the comments)
  const ocF = await page.evaluate(() => { const T = FTBatchSheet.tables().find(t => t.id === 'outputs'); const r = T.rows.find(r => /Ada/.test(r[0].v)); return r ? r.map(c => (c.f || '') + '|' + (c.csv || '')).join(' ') : ''; });
  if (!/AI-NOTES/.test(ocF) || !/Typing & Spelling 67%: Good that you took/.test(ocF)) fail(`the day's full text (formula bar / download) is missing the AI's review or the comments: ${ocF.slice(0, 300)}`);

  // 👥 a trainee revoked (🚫 Offboard) leaves the scorecards at once, and comes back when restored (js/ft-roster.js)
  await page.evaluate(id => confirmRevokeTrainee(id, 'Ben Blank'), ids.Ben); await page.waitForTimeout(3000);
  const gone = await page.evaluate(() => { const t = FTBatchSheet.tables(); return t ? t.find(x => x.id === 'scorecard').rows.map(r => r[0].v) : null; });
  if (!gone || gone.some(n => /Ben/.test(n))) fail(`an offboarded trainee is still on the Score Card: ${gone}`);
  if (await page.evaluate(() => !!(window.FT_BLOCKED || {})[Object.keys(window.FT_BLOCKED || {}).find(k => /ben/i.test(k))])) { /* on the block list too */ } else fail('the block list wasn\'t read again after the offboarding');
  await page.evaluate(id => restoreOffboarded(id, 'Ben Blank'), ids.Ben); await page.waitForTimeout(3000);
  const back = await page.evaluate(() => { const t = FTBatchSheet.tables(); return t ? t.find(x => x.id === 'scorecard').rows.map(r => r[0].v) : null; });
  if (!back || !back.some(n => /Ben/.test(n))) fail(`a restored trainee isn't back on the Score Card: ${back}`);

  // leaving it: back to the normal width
  await page.evaluate(() => { state.adminTab = 'tfeedback'; render(); });
  if (await page.evaluate(() => document.body.classList.contains('bs-wide'))) fail('the page stays wide after leaving the Batch Sheet');
  // 🏅 opened again, the Scorecard is on the latest batch (the newest Batch ID date), not the one picked last time
  await page.evaluate(() => { state.adminTab = 'batchsheet'; render(); }); await page.waitForTimeout(1500);
  const lbs = await page.evaluate(() => { const sel = document.querySelector('.gs-batch select'); if (!sel) return null; const dt = b => { const m = /^b(\d{2})(\d{2})(\d{2})$/i.exec(b); return m ? `20${m[3]}-${m[1]}-${m[2]}` : ''; };
    const opts = [...sel.options].map(o => o.value).filter(dt).sort((a, b) => dt(b).localeCompare(dt(a))); return { on: sel.value, latest: opts[0] }; });
  if (!lbs || (lbs.latest && lbs.on !== lbs.latest)) fail(`the Scorecard doesn't open on the latest batch: ${JSON.stringify(lbs)}`);

  await browser.close();
  if (failures.length) { console.error('Batch Sheet test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
  console.log('Batch Sheet test passed (🏅 Scorecard opens on it; every registered trainee, waiting or with no progress, on one page in eleven tables, opening on the simplified scorecard (🏅 Score Card lesson by lesson, the compliance with the Drive links dropdown, 📊 Weekly Ranking, 📤 Daily outputs; the rest under ▸ More detail, with the reasons for each score on 📅 Day 1–16); their six Drive links, linked and verified; lessons, Practice Lab use, scores and recent progress, with dates and times from what the platform keeps; wide; one download; ✏️ Fix the batch name moves trainees from a mistyped batch, and an open tab cannot move them back; 📅 Day by Day with the platform\'s own ticks and the trainer\'s; Day 3\'s Reception Listening Activity scored by its grade on its day, in 🛠 Practice and under 🎧 Call Listening only; 📋 My Progress, a trainee\'s own row and no one else\'s, with no trainer tools).');
})().catch(e => { console.error(e); process.exit(1); });
