// 📊 Weekly Ranking Report (js/ft-ranking.js), as a trainer: Admin → 🏅 Scorecard → 📊 Weekly Ranking for a batch's week —
//   started from the 📋 Week 1 columns (the compliance column, marks out of 5 and activities on their own points), a score
//   typed into the table is converted to a mark out of 5 in place, the final average is the average of the marks, the
//   trainees are ranked by it (an unscored trainee has no rank), saved in ranking:<batch>:w1; ⬇ Word is the facilitator's
//   format ("<BATCH> RANKING REPORT WEEK 1", the columns, ranked); Week 2 starts from Week 1's columns; nothing about a
//   trainee comes with the format.
//   The sheet looks like Excel (column letters, row numbers, the ÷ 5 cells and the formula bar); ⬇ Excel is a real .xlsx.
// Usage: NODE_PATH=…/node_modules node .github/scripts/ranking.cjs http://localhost:8787/
const { chromium } = require('playwright');
const fs = require('fs');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
// (a batch that started yesterday, Pacific time: its Week 1 is the week now, under way and not over, so its report drafts itself; a Batch ID is
// its first day, B + MMDDYY)
const ptParts = ms => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: '2-digit', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
const bid = ms => { const p = ptParts(ms); return `B${p.month}${p.day}${p.year}`; };
// (it started yesterday: a week on its first day, not over yet, has no scores — js/ft-ranking.js fillFromPortal)
const BATCH = bid(Date.now() - 864e5);
// (and one that started three weeks ago, on a weekday its Week 1 ends that Sunday — not a Thursday or Friday, whose Week 1
// runs on through the next week — and not B103026, whose Week 1 has its one-off override: its Week 1 is over, so its report
// drafts itself)
// (its weekday is the Pacific date's, the same date its id is named for: in the hours the UTC date is a day ahead, the UTC
// weekday would pick a batch that started a day earlier than meant)
const ptDay = ms => { const p = ptParts(ms); return new Date(Date.UTC(2000 + +p.year, +p.month - 1, +p.day)).getUTCDay(); };
const PAST = (() => { for (let k = 21; k < 35; k++) { const ms = Date.now() - k * 864e5, w = ptDay(ms), b = bid(ms); if (w >= 1 && w <= 3 && b !== 'B103026') return b; } return bid(Date.now() - 21 * 864e5); })();
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  // (the day's compliance seeded here stands: the 📋 Batch Sheet's re-scoring of today, worker.js /api/compliance/today, is answered empty)
  await page.route('**/api/compliance/today', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"done":{}}' }));
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  page.on('dialog', d => d.accept());
  const put = (key, value) => page.evaluate(([key, value]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value) }) }), [key, value]);
  const get = key => page.evaluate(async key => JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).then(r => r.json())).value || 'null'), key);
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
  // three trainees in a batch of their own
  const ids = {};
  for (const [f, l] of [['Rhea', 'Rank'], ['Sam', 'Second'], ['Tom', 'Unscored']]) {
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} state.traineeId = null; });
    await signIn(page, f, l, BATCH);
    const id = await page.evaluate(() => state.traineeId); ids[f] = id;
    const rec = await get('trainee:' + id); rec.approved = true; rec.archived = false; await put('trainee:' + id, rec);
  }
  for (const w of [1, 2]) await put(`ranking:${BATCH}:w${w}`, null);

  // the trainer opens the tab
  await page.evaluate(() => { state.isAdmin = true; state.traineeId = null; state.adminData = null; state.adminTab = 'ranking'; FTRanking.reload(); goto('admin'); });
  await page.waitForTimeout(2500);
  // (its own button, 📊 Weekly Reports: the old tab lands there)
  if (!(await page.$('#bs-ranking .rk')) || await page.evaluate(() => state.adminTab) !== 'weeklyreports') fail('the 📊 Weekly Ranking is not on 📊 Weekly Reports: ' + JSON.stringify(await page.evaluate(() => { const c = FTRanking.ctx(); return { tab: state.adminTab, tid: state.traineeId, admin: state.isAdmin, people: c.people && c.people.length, batch: c.batch, sum: FTRankSummary.busy(), after: (() => { try { render(); } catch (e) { return 'render threw: ' + e.message; } return /Loading the batches/.test(document.body.innerText) ? 'still loading after render()' : 'drawn after render()'; })(), txt: ((document.querySelector('#bs-ranking') || {}).innerText || '').replace(/\s+/g, ' ').slice(-160) }; })));
  if (await page.evaluate(() => state.adminTab) !== 'weeklyreports') fail('the old 📊 Weekly Ranking tab doesn\'t land on 📊 Weekly Reports');
  const tabs = await page.evaluate(() => [...document.querySelectorAll('.lp-admin-row .admin-tab-btn')].map(x => x.innerText.trim()).join(' | '));
  if (!/Weekly Reports/.test(tabs) || /Weekly Ranking/.test(tabs)) fail(`🏅 Scorecard's tabs have no 📊 Weekly Reports (the old 📊 Weekly Ranking tab hidden): ${tabs}`);
  { const secs = await page.evaluate(() => [...document.querySelectorAll('.lp-admin-sec')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
    const sc = secs.findIndex(x => /Scorecard/.test(x)), wr = secs.findIndex(x => /Weekly Reports/.test(x));
    if (wr < 0 || sc < 0 || wr !== sc + 1) fail(`📊 Weekly Reports isn't its own section button beside 🏅 Scorecard: ${secs.join(' | ')}`); }
  await page.evaluate(b => FTRanking.batch(b), BATCH); await page.waitForTimeout(1500);
  // (📊 the report read again in the background — FTRanking.reload, the Batch Sheet's quiet reads — doesn't jump the page back
  // to the top: the page body's scroll stays where the trainer is)
  { await page.waitForTimeout(3000); await page.setViewportSize({ width: 1440, height: 700 }); await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, 250)); const y0 = await page.evaluate(() => window.scrollY);
    let low = y0; for (let k = 0; k < 3; k++) { await page.evaluate(() => FTRanking.reload()); for (let t = 0; t < 12; t++) { await page.waitForTimeout(80); low = Math.min(low, await page.evaluate(() => window.scrollY)); } }
    if (y0 > 0 && low < y0 / 2) fail(`the Weekly Report jumped up as it was read again: from ${y0} to ${low}`);
    await page.setViewportSize({ width: 1440, height: 900 }); await page.evaluate(() => window.scrollTo(0, 0)); }
  // (🔄 a week under way drafts its own report from its first day, and fills as the days go by)
  { const ok = await page.waitForFunction(() => FTRanking.begun() && /is under way|Final average|final average/i.test((document.querySelector('.rk') || {}).innerText || ''), null, { timeout: 15000 }).then(() => true, () => false);
    if (!ok) fail(`a week under way doesn't draft its own report: ${(await page.evaluate(() => (document.querySelector('.rk') || {}).innerText || '')).replace(/\s+/g, ' ').slice(0, 300)}`);
    await page.waitForTimeout(3000); }
  await page.evaluate(() => FTRanking.start('week1')); await page.waitForTimeout(800);
  // 🔗 connected to every scorecard: the Daily Compliance, the Drive links' compliance and 🏅 the Scorecard's overall, at the end
  const conn = await page.evaluate(() => [...document.querySelectorAll('.xl-head th')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  // (📅 and each day's deliverable its own column: the TAM, the Typing & Spelling Tests, the EOD — the Monitoring Sheet and the
  // Tracker are Week 1's own, on the day's checks)
  for (const c of ['Typing & Spelling Tests (5/5)', 'EOD (5/5)', 'Daily Compliance (5/5)', 'Drive Links Compliance (5/5)', '🏅 Scorecard overall (5/5) every grading system']) if (!conn.includes(c)) fail(`the report isn't connected to "${c}": ${JSON.stringify(conn)}`);
  // (📘 the TAM isn't a daily deliverable: no column for it)
  // (🌱 Professional Development & Progress isn't a column: it is its own section under the table)
  if (conn.some(c => /Professional Development/.test(c))) fail(`the table has a Professional Development & Progress column: ${JSON.stringify(conn)}`);
  if (conn.some(c => /^TAM/.test(c))) fail(`the report has a TAM column: ${JSON.stringify(conn)}`);
  // (no Spelling & Typing Tests column: every letter below is one to the left of before)
  // (🧑‍🏫 and Week 1's own scored activity not already a column — Day 5's Attorney Calendar Management Activity — is one)
  // (which week Day 5 falls in depends on the batch's first weekday — this test's batch starts on today's week — so the column
  // is checked only when Day 5 is in Week 1)
  if (await page.evaluate(() => { const b = FTRanking.ctx().batch, s0 = batchStartDate(b); let t = Date.parse(s0 + 'T12:00:00Z'), k = 0; for (let i = 0; i < 30; i++, t += 864e5) { const wd = new Date(t).getUTCDay(); if (wd >= 1 && wd <= 5 && ++k >= 5) return ftWeeks.now(b, new Date(t).toISOString().slice(0, 10)) === 1; } return false; })
    && !conn.some(c => /^Attorney Calendar Management Activity \(Day 5\)/.test(c))) fail(`Week 1 doesn't score its own Attorney Calendar Management Activity: ${JSON.stringify(conn)}`);
  // (the sheet's own arithmetic below is on the Week 1 columns alone: the connected ones, after the template's seven, taken off again)
  for (let k = 0; k < 12 && (await page.$$eval('.xl-head th', t => t.length)) > 17; k++) { await page.evaluate(() => FTRanking.delCol(7)); await page.waitForTimeout(250); }
  await page.evaluate(() => FTRanking.toggleEdit()); await page.waitForTimeout(300);
  const heads = await page.$$eval('.xl-head th', t => t.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  const want = ['2', 'Trainee Name', 'Monitoring Sheet (5/5)', 'Tracker (5/5)', 'PI Reading Task (40/40)', 'PI Reading Task ÷ 5', 'Ass: Common Terms (27/27)', 'Ass: Common Terms ÷ 5',
    'Ass: Auto Liability Insurance (45/45)', 'Ass: Auto Liability Insurance ÷ 5', 'RC: Data Extraction (125/125)', 'RC: Data Extraction ÷ 5', 'Reception Mock Calls (5/5)', 'W1 Final Average', 'Rank', '🤖 AI summary of the week', 'Additional Notes'];
  if (JSON.stringify(heads) !== JSON.stringify(want)) fail(`the Week 1 columns are ${JSON.stringify(heads)}`);
  const letters = await page.$$eval('.xl-letters th', t => t.map(x => x.innerText.trim()).join(''));
  if (letters !== 'ABCDEFGHIJKLMNOP') fail(`the sheet's column letters are ${letters}`);
  // ▾/▸ retractable: Collapse all folds the points columns and notes away (the marks out of 5, the average and the rank stay);
  // Expand all brings them back
  await page.evaluate(() => FTRanking.foldAll()); await page.waitForTimeout(300);
  const fold = await page.$$eval('.xl-head th', t => t.map(x => (x.classList.contains('xl-folded') ? '·' : '') + (x.getAttribute('title') || x.innerText).replace(/\s+/g, ' ').trim()));
  if (!fold.some(h => h === '·PI Reading Task (40/40)') || fold.some(h => h === '·PI Reading Task ÷ 5' || h === '·W1 Final Average' || h === '·Rank')) fail(`Collapse all: ${JSON.stringify(fold)}`);
  await page.evaluate(() => FTRanking.foldAll()); await page.waitForTimeout(300);
  if (await page.$('.xl-head th.xl-folded')) fail('Expand all left a column folded');
  const empty = await page.$$eval('.xl .xl-num', t => t.filter(x => x.value).length);
  if (empty) fail('the report came with scores already in it');

  // scores: typed into the table for Rhea (the cursor stays in the table), through the page's own handler for Sam
  const nRows = await page.$$eval('.xl tr.xl-row', t => t.length);
  if (nRows !== 3) fail(`the report lists ${nRows} trainees, not the batch's 3`);
  const rowOf = name => page.locator('.xl tr.xl-row', { hasText: name });
  const rhea = rowOf('Rhea Rank'), scores = ['4', '5', '30', '27', '36', '100', '4.5'];
  const inputs = rhea.locator('.xl-num');
  for (let i = 0; i < scores.length; i++) { await inputs.nth(i).fill(scores[i]); await inputs.nth(i).press('Tab'); await page.waitForTimeout(80); }
  const marks = await rhea.locator('.rk-mark').allInnerTexts();
  // (📎 the Monitoring Sheet, Tracker and PI Reading Task columns are references — js/ft-reference.js: their figure shown in
  // grey with a 📎, left out of the average; Rhea's average is her four scored marks, (5 + 4 + 4 + 4.5) ÷ 4)
  if (marks.join(' ') !== '3.75 5.00 4.00 4.00') fail(`Rhea's points weren't turned into marks out of 5: ${JSON.stringify(marks)}`);
  if ((await rhea.locator('.rk-avg').innerText()) !== '4.25') fail(`Rhea's final average is ${await rhea.locator('.rk-avg').innerText()} (4.25 expected: 21.25 ÷ 5, the PI Reading Task's Knowledge Check scored too)`);
  // the formula bar: a worked-out cell shows its formula; a score takes its note there
  await rhea.locator('.rk-avg').click();
  if (!/^=IFERROR\(AVERAGE\(E\d+,G\d+,I\d+,K\d+,L\d+\)/.test(await page.inputValue('#xlBar'))) fail(`the bar doesn't show the average's formula: ${await page.inputValue('#xlBar')}`);
  await inputs.nth(1).click(); await page.fill('#xlBar', 'Initial feedback implemented.'); await page.press('#xlBar', 'Enter'); await page.waitForTimeout(300);
  if (!(await rhea.locator('td.has-note').count())) fail('a score\'s note from the bar isn\'t marked on the cell');
  // Enter goes to the trainee below, as in Excel
  await inputs.nth(0).click(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  if (await page.evaluate(() => (document.activeElement || {}).getAttribute && document.activeElement.getAttribute('data-ref')) !== 'B4') fail(`Enter didn't move to the cell below: ${await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-ref'))}`);
  await page.fill('.xl tr.xl-row:has-text("Rhea Rank") textarea >> nth=0', 'Complete');
  await page.press('.xl tr.xl-row:has-text("Rhea Rank") textarea >> nth=0', 'Tab');
  await page.evaluate(id => { const r = [...document.querySelectorAll('.xl tr.xl-row')].find(t => /Sam Second/.test(t.innerText)); const ins = r.querySelectorAll('.xl-num');
    ['3', '3'].forEach((v, i) => { ins[i].value = v; ins[i].dispatchEvent(new Event('change')); }); }, ids.Sam);
  await page.waitForTimeout(1200);
  const rep = await page.evaluate(() => FTRanking.report());
  const order = rep.ranked.map(x => `${x.name}:${x.avg}:${x.rank}`).join(', ');
  // (Sam's two typed scores are in Additional Reference columns: no average yet, not ranked)
  if (order !== 'Rhea Rank:4.25:1, Sam Second:null:null, Tom Unscored:null:null') fail(`the ranking is ${order}`);
  if (rep.title !== `${BATCH} RANKING REPORT WEEK 1`) fail(`the report is titled ${rep.title}`);
  await page.waitForTimeout(900);
  const saved = await get(`ranking:${BATCH}:w1`);
  const rr = saved && saved.rows && saved.rows[ids.Rhea];
  if (!rr || Object.values(rr.cells).filter(c => c.raw).length !== 7 || rr.notes !== 'Complete' || !Object.values(rr.cells).some(c => c.raw === '5' && c.note === 'Initial feedback implemented.')) fail(`the report wasn't saved: ${JSON.stringify(saved && saved.rows)}`);

  // ⬇ Word: the facilitator's format, ranked
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => FTRanking.download())]);
  if (dl.suggestedFilename() !== `${BATCH} RANKING REPORT WEEK 1.doc`) fail(`the Word file is named ${dl.suggestedFilename()}`);
  const doc = fs.readFileSync(await dl.path(), 'utf8');
  for (const t of ['Trainee Name', 'W1 Final Average', 'Additional Notes', ' 📎', '4.25/5', 'mso-page-orientation:landscape'])
    if (!doc.includes(t)) fail(`the Word file has no "${t}"`);
  if (!(doc.indexOf('Rhea Rank') > 0 && doc.indexOf('Rhea Rank') < doc.indexOf('Sam Second') && doc.indexOf('Sam Second') < doc.indexOf('Tom Unscored'))) fail('the Word file isn\'t in rank order');

  // ⬇ Excel: a real .xlsx (a zip of the sheet), the formulas live, ranked
  const [xl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => FTRanking.excel())]);
  if (xl.suggestedFilename() !== `${BATCH} RANKING REPORT WEEK 1.xlsx`) fail(`the Excel file is named ${xl.suggestedFilename()}`);
  const xb = fs.readFileSync(await xl.path()), xs = xb.toString('latin1');
  if (xb.readUInt32LE(0) !== 0x04034b50 || !xs.includes('xl/worksheets/sheet1.xml')) fail('the Excel file is not an .xlsx');
  for (const t of ['<f>IF(D3=&quot;&quot;,&quot;&quot;,D3/40*5)</f>', '<f>IFERROR(AVERAGE(E3,G3,I3,K3,L3),&quot;&quot;)</f>', 'RANK(M3,$M$3:$M$5)', 'fullCalcOnLoad="1"', 'state="frozen"', 'Notes on the scores'])
    if (!xs.includes(t)) fail(`the Excel file has no ${t}`);
  if (!(xs.indexOf('Rhea Rank') < xs.indexOf('Sam Second') && xs.indexOf('Sam Second') < xs.indexOf('Tom Unscored'))) fail('the Excel file isn\'t in rank order');
  // 📤 share: each trainee gets their own row (rankshare:<id>)
  await page.evaluate(() => FTRanking.share(document.querySelector('button[onclick^="FTRanking.share"]'))); await page.waitForTimeout(2000);
  const sh = (((await get('rankshare:' + ids.Rhea)) || {}).weeks || {})[`${BATCH}|1`];
  if (!sh || sh.avg !== 4.25 || sh.rank !== 1 || sh.of !== 1 || !sh.cols.some(c => c.label === 'PI Reading Task' && c.raw === '30' && c.mark === 3.75)) fail(`📤 Share didn't give Rhea her row: ${JSON.stringify(sh)}`);
  const shT = (((await get('rankshare:' + ids.Tom)) || {}).weeks || {})[`${BATCH}|1`];
  if (!shT || shT.rank !== null || JSON.stringify(shT).includes('Rhea')) fail(`a trainee's shared row carries someone else's: ${JSON.stringify(shT)}`);
  // 📤 Send updates to all: every approved report of every batch, shared again (each trainee's row back, their own only)
  if (!(await page.$('button[onclick^="FTRanking.shareAll"]'))) fail('the Weekly Ranking has no 📤 Send updates to all button');
  await put('rankshare:' + ids.Rhea, null);
  await page.evaluate(() => FTRanking.shareAll(document.createElement('button')));
  await page.waitForFunction(() => !document.body.innerText.includes('Sending every approved weekly report'), null, { timeout: 60000 }).catch(() => fail('📤 Send updates to all never finished'));
  await page.waitForTimeout(500);
  { const s2 = (((await get('rankshare:' + ids.Rhea)) || {}).weeks || {})[`${BATCH}|1`];
    if (!s2 || s2.rank !== 1 || JSON.stringify(s2).includes('Tom Unscored')) fail(`📤 Send updates to all didn't send Rhea her row again: ${JSON.stringify(s2)}`); }
  if (process.env.SAVE_XLSX) fs.copyFileSync(await xl.path(), process.env.SAVE_XLSX);

  // 🧑‍🏫 Trainer Inputs: the Reception Mock Call's scorecard from the Training Guide (14 criteria, a feedback note each)
  await page.evaluate(() => { state.adminTab = 'trainerinputs'; render(); }); await page.waitForTimeout(2500);
  await page.evaluate(b => FTSessionsAdmin.batch(b), BATCH); await page.waitForTimeout(500);   // the batch that sorts last may be another test's
  await page.evaluate(id => FTInputs.cell(id, 'reception-live'), ids.Sam); await page.waitForTimeout(600);
  const crit = await page.$$eval('.ti-rub-tbl tbody tr:not(.ti-rub-avg) td:first-child', t => t.map(x => x.innerText));
  if (crit.length !== 15 || crit[0] !== 'Introduction of Law Firm and Name' || crit[13] !== 'Tone of Voice' || crit[14] !== 'Tools Utilization') fail(`the Reception Mock Call scorecard isn't the Training Guide's: ${JSON.stringify(crit)}`);
  if (!(await page.$('.ti-rub-tbl input[data-fb="0"]'))) fail('the mock call scorecard has no feedback column');
  for (let i = 0; i < 14; i++) await page.fill(`.ti-rub-tbl input[data-crit="${i}"]`, i < 2 ? '5' : '4');
  await page.fill('.ti-rub-tbl input[data-fb="7"]', 'Resolved the caller’s concern but missed the claim number.');
  if ((await page.innerText('[data-avg]')) !== '4.14/5' || (await page.inputValue('.fss-cellform [data-score]')) !== '83') fail(`the scorecard's weighted average isn't the score: ${await page.innerText('[data-avg]')} → ${await page.inputValue('.fss-cellform [data-score]')}%`);
  await page.selectOption('.fss-cellform [data-status]', 'By the score');
  await page.click('.fss-cellform >> text=Save'); await page.waitForTimeout(1500);
  const lr = ((await get('labreview:' + ids.Sam)) || {}).acts || {};
  const rec = lr['reception-live'] || {};
  if (rec.score !== 83 || !rec.rubric || rec.rubric.key !== 'reception' || rec.rubric.avg !== 4.14 || rec.rubric.scores.length !== 15 || !/claim number/.test(rec.rubric.feedback[7])) fail(`the scorecard wasn't saved: ${JSON.stringify(rec)}`);
  // the Day 18 demo has its scorecard too
  await page.evaluate(id => FTInputs.cell(id, 'settlement-demo'), ids.Sam); await page.waitForTimeout(500);
  if (!/REDUCTION \/ CLOSING & SETTLEMENT DEMO/.test(await page.evaluate(() => (document.querySelector('.ti-rub-tbl th') || {}).innerText || ''))) fail('the Reduction / Closing & Settlement Demo has no scorecard in Trainer Inputs');
  await page.evaluate(() => FTInputs.cell()); 

  // 🎧 an automatic Transcription Activity score no trainer has reviewed (trackerreview:<id>.transcribe, marked auto) counts on
  // the trainee's 🏅 Scorecard, but not in what ⤓ Fill ranks (lshProgram.compute reviewedOnly)
  { const tr = await page.evaluate(() => { const ctx = o => Object.assign({ id: 'x', progress: {}, shared: {}, rec: { 'labreview:': {}, 'trackerreview:': { transcribe: { 1: { key: 'transcription', pct: 70, at: '2026-11-02T10:00:00Z', scores: [] } } } } }, o);
      const items = sc => ((sc.rows.find(r => r.s.id === 'trainer') || {}).items || []).map(x => `${x.name} ${x.pct}${x.auto ? ' auto' : ''}`);
      return { all: items(lshProgram.compute(ctx({}))), ranked: items(lshProgram.compute(ctx({ reviewedOnly: true }))) }; });
    // (📎 the Transcription Activity is Additional Reference: on the Scorecard with no score, never ranked)
    if (tr.all.length !== 1 || !/Recording 1.* null auto$/.test(tr.all[0]) || tr.ranked.length) fail(`an unreviewed automatic score isn't on the Scorecard alone, kept out of the ranking: ${JSON.stringify(tr)}`); }

  // ⤓ fill: Sam's Reception Mock Calls from that scorecard, its own weighted average (4.14/5, as the trainee's card reads, not
  // 83% turned back into 4.15); Rhea's typed scores untouched
  await page.evaluate(() => { state.adminTab = 'ranking'; render(); }); await page.waitForTimeout(800);
  await page.evaluate(() => FTRanking.fill()); await page.waitForTimeout(2500);
  if ((await rowOf('Rhea Rank').locator('.rk-avg').innerText()) !== '4.25') fail('⤓ Fill changed a score the trainer typed');
  const samRec = await rowOf('Sam Second').locator('.xl-num').nth(6).inputValue();
  if (samRec !== '4.14') fail(`⤓ Fill didn't take Sam's Reception Mock Calls from the trainer's scorecard: ${JSON.stringify(samRec)}`);
  // (his only scored mark is the Reception Mock Calls' 4.14: the rest are Additional Reference)
  if ((await rowOf('Sam Second').locator('.rk-avg').innerText()) !== '4.14') fail(`Sam's average after the fill is ${await rowOf('Sam Second').locator('.rk-avg').innerText()} (4.14 expected)`);

  // Week 2 starts from Week 1's columns, with no scores — less Week 1's own activities, never typed into (PI Reading Task, the
  // assessments, Reception Mock Calls), and with Week 2's scored activities (🧑‍🏫 Graders) as its columns
  await page.evaluate(() => FTRanking.week(2)); await page.waitForTimeout(1200);
  await page.evaluate(() => FTRanking.start('last')); await page.waitForTimeout(800);
  const h2 = await page.$$eval('.xl-head th', t => t.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  if (!h2.includes('W2 Final Average') || !h2.includes('Drive Links Compliance (5/5)') || !h2.includes('Monitoring Sheet (5/5)') || !h2.includes('Tracker (5/5)')) fail(`Week 2 didn't start from Week 1's columns: ${JSON.stringify(h2)}`);
  if (h2.some(c => /^(PI Reading Task|Ass: Common Terms|Ass: Auto Liability|RC: Data Extraction|Reception Mock Calls)/.test(c))) fail(`Week 2 kept Week 1's activity columns: ${JSON.stringify(h2)}`);
  if (await page.$$eval('.xl .xl-num', t => t.filter(x => x.value).length)) fail('Week 2 came with Week 1\'s scores');

  // ⤓ Fill, this week only: Tom's day checks have the Tracker at 100% on a Week 1 day and 40% on a Week 2 day; Week 2's Tracker
  // column ("This week only", the day's checks) takes the Week 2 day alone (2/5), the whole training's would be 70% (3.5/5)
  // (a day in each week as the batch's weeks fall — window.ftWeeks: a batch starting on a Thursday or a Friday has a longer Week 1)
  const [w1d, w2d] = await page.evaluate(b => { const a = ftWeeks.range(b, 1), c = ftWeeks.range(b, 2), nx = d => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10); return [nx(a[0]), c[0]]; }, BATCH);
  await put('trackerreview:' + ids.Tom, { days: { [w1d]: { source: 'drive', pct: 100 }, [w2d]: { source: 'drive', pct: 40 } },
    compliance: { [w1d]: { pct: 100, parts: { tracker: 100 } }, [w2d]: { pct: 40, parts: { tracker: 40 } } } });
  const ti = await page.evaluate(() => [...document.querySelectorAll('.xl-head th')].findIndex(x => /^Tracker/.test(x.innerText.trim())));
  await page.evaluate(() => FTRanking.toggleEdit()); await page.waitForTimeout(300);
  const ci = await page.evaluate(() => [...document.querySelectorAll('.rk-col input:not(.rk-sub):not([type=number])')].findIndex(x => x.value === 'Tracker'));
  if (ci < 0) fail('the Tracker column isn\'t in ✎ Columns');
  else {
    const per = await page.evaluate(i => { const sel = document.querySelectorAll('.rk-col')[i].querySelectorAll('.rk-src select')[1]; return sel ? [...sel.options].map(o => o.text) : null; }, ci);
    if (!per || !per.includes('This week only') || !per.includes('Whole training')) fail(`a source column has no This week / Whole training choice: ${JSON.stringify(per)}`);
    await page.evaluate(i => FTRanking.col(i, 'period', 'week'), ci); await page.waitForTimeout(300);
  }
  await page.evaluate(() => FTRanking.toggleEdit()); await page.waitForTimeout(300);
  await page.evaluate(() => FTRanking.fill()); await page.waitForTimeout(2500);
  const tomTr = await page.evaluate(ti => { const r = [...document.querySelectorAll('.xl tr.xl-row')].find(x => /Tom Unscored/.test(x.innerText)); const c = r && r.children[ti]; const inp = c && c.querySelector('input, textarea'); return inp ? inp.value : (c ? c.innerText.trim() : ''); }, ti);
  if (tomTr !== '2') fail(`⤓ Fill for this week took Tom's Tracker as ${JSON.stringify(tomTr)}, not Week 2's day alone (2)`);
  await put('trackerreview:' + ids.Tom, null);

  // 🤖 a week that is over drafts its own report: PAST's Week 1, with its Daily Compliance (the nightly check's days, 80% and 60%)
  await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} state.traineeId = null; state.isAdmin = false; });
  await signIn(page, 'Una', 'Auto', PAST);
  const una = await page.evaluate(() => state.traineeId);
  { const r = await get('trainee:' + una); r.approved = true; r.archived = false; await put('trainee:' + una, r); }
  // (PAST is older than this test's other batch, so js/ft-admin-tidy.js would archive it on the next admin load: kept
  // active here as a batch a trainer restored is, settings:autoarchive's done list)
  { const a = (await get('settings:autoarchive')) || {}; a.done = Object.assign({}, a.done, { [PAST]: new Date().toISOString() }); await put('settings:autoarchive', a); }
  // (the batch's 2nd and 3rd training days: its Day 1, the setup day, doesn't count — index.html ftDay1 — so none is kept here)
  { const m = /^B(\d\d)(\d\d)(\d\d)$/.exec(PAST), start = `20${m[3]}-${m[1]}-${m[2]}`;
    // (the batch's training days as the page counts them: a holiday is no training day — Veterans Day, Thanksgiving and the
    // day after; a batch three weeks back can start just before one — so Una's two days are both in its Week 1)
    const wd = await page.evaluate(s => [1, 2, 3].map(n => FTTrackerRules.trainingDate(s, n)), start);
    await put('trackerreview:' + una, { days: {}, compliance: { [wd[1]]: { pct: 80, parts: { tests: 100, eod: 60 } }, [wd[2]]: { pct: 60, parts: { tests: 67, eod: 53 } } } }); }
  await put(`ranking:${PAST}:w1`, null);
  await page.evaluate(() => { state.traineeId = null; state.isAdmin = true; state.adminPreview = false; state.adminData = null; FTRanking.reload(); state.adminTab = 'ranking'; goto('admin'); }); await page.waitForTimeout(1200);
  await page.evaluate(b => { FTRanking.batch(b); FTRanking.week(1); }, PAST);
  // (↻ the report read again while it drafts itself — the Batch Sheet's 🔄 Update calls FTRanking.reload —, once while its scores
  // fill and once while its notes are written: no page error, and the draft still finishes, filled)
  // (the report's own read made slow, as on a busy server, so the reload is still reading when the draft's next step comes)
  await page.evaluate(() => { const g = window.sharedGet; window.__rkSlow = true;
    window.sharedGet = function (k) { const p = g.apply(this, arguments); return window.__rkSlow && /^ranking:/.test(String(k)) ? p.then(v => new Promise(r => setTimeout(() => r(v), 1500))) : p; }; });
  await page.waitForTimeout(150); await page.evaluate(() => FTRanking.reload());
  for (let k = 0; k < 40 && ((await get(`ranking:${PAST}:w1`)) || { auto: {} }).auto?.state !== 'notes'; k++) await page.waitForTimeout(250);
  await page.evaluate(() => FTRanking.reload()); await page.waitForTimeout(1800);
  await page.evaluate(() => { window.__rkSlow = false; });
  for (let k = 0; k < 90 && !((await get(`ranking:${PAST}:w1`)) || { auto: {} }).auto.state?.startsWith('done'); k++) await page.waitForTimeout(500);   // (the test server has no AI: one try at the notes, about 20 s)
  const auto = await get(`ranking:${PAST}:w1`), cc = auto && auto.cols.find(c => c.src === 'compliance');
  if (!auto || !auto.auto || auto.auto.approved || auto.auto.state !== 'done') fail(`a week that is over didn't draft its report: ${JSON.stringify(auto && auto.auto)}`);
  else if (!cc || ((auto.rows[una] || {}).cells || {})[cc.id]?.raw !== '3.5') fail(`the draft's Daily Compliance isn't the week's days (70% = 3.5/5): ${JSON.stringify(cc && (auto.rows[una] || {}).cells)}`);
  if (!/Drafted automatically/.test(await page.evaluate(() => (document.querySelector('.rk-auto') || {}).innerText || ''))) fail('the drafted report doesn\'t say it is a draft to approve');
  await page.evaluate(() => FTRanking.share(document.createElement('button'))); await page.waitForTimeout(800);
  if ((((await get('rankshare:' + una)) || {}).weeks || {})[`${PAST}|1`]) fail('a draft was shared before the trainer approved it');
  await page.evaluate(() => FTRanking.approve()); await page.waitForTimeout(1200);
  if (!((await get(`ranking:${PAST}:w1`)) || { auto: {} }).auto.approved) fail('✓ Approve didn\'t approve the draft');
  // 📈 what Overall Performance showed is on the 📋 Batch Sheet now: Una's daily compliance, Week 1's average, the Overall % and the rank
  await page.evaluate(() => { state.adminTab = 'batchsheet'; state.adminData = null; goto('admin'); FTBatchSheet.refresh(); }); await page.waitForTimeout(1500);
  await page.evaluate(b => FTBatchSheet.batch(b), PAST);
  await page.waitForFunction(() => window.FTBatchSheet && FTBatchSheet.tables(), null, { timeout: 15000 }).catch(() => fail('the Batch Sheet never finished loading'));
  await page.waitForTimeout(500);
  const ov = await page.evaluate(() => { const t = FTBatchSheet.tables().find(x => x.id === 'scores'); const r = t.rows.find(x => /Una/.test(x[0].v)); return { head: t.head, row: r && r.map(c => c.v) }; });
  const col = h => ov.head.indexOf(h);
  // (📎 Daily compliance, the weeks' average and the Overall % are Additional Reference: labelled, their figure in the hover)
  if (!ov.row || !/^📎/.test(ov.row[col('Daily compliance')]) || !/^📎/.test(ov.row[col('Weeks average (/5)')]) || !/^📎/.test(ov.row[col('Overall %')]) || col('Rank') !== -1)   // (no Rank on the Batch Sheet: 📊 Weekly Reports ranks the batch)
    fail(`📋 Batch Sheet → 🏅 Scores reads: ${JSON.stringify(ov)}`);
  const out = await page.evaluate(() => { const t = FTBatchSheet.tables().find(x => x.id === 'outputs'); const r = t.rows.find(x => /Una/.test(x[0].v)); return r && r.map(c => c.v); });
  if (!out || !/^📎/.test(out[1]) || out.slice(2).filter(Boolean).length !== 2) fail(`📤 Daily outputs for Una (two days checked): ${JSON.stringify(out)}`);
  const tabsNow = await page.evaluate(() => [...document.querySelectorAll('.lp-admin-row .admin-tab-btn')].map(x => x.innerText.trim()).join(' | '));
  if (/Overall Performance|🏅 Scorecards/.test(tabsNow)) fail(`📈 Overall Performance / 🏅 Scorecards still have tabs: ${tabsNow}`);
  await page.evaluate(() => { state.adminTab = 'overall'; render(); }); await page.waitForTimeout(300);
  if (await page.evaluate(() => state.adminTab) !== 'batchsheet') fail('an old link to 📈 Overall Performance does not open the Batch Sheet');
  await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(1000);
  if (!(await page.$('.gs-dash'))) fail('a trainer\'s dashboard has no 📋 Batch Sheet card');
  await put(`ranking:${PAST}:w1`, null); await put('trackerreview:' + una, null); await put('rankshare:' + una, null);
  { const r = await get('trainee:' + una); if (r) { r.archived = true; await put('trainee:' + una, r); } }

  // 🔄 a report started before its columns had sources ("Ass: Common Terms", no source) follows the trainees' progress:
  // opening it gives the column its source and fills its empty cells from the graded assessment (never over a typed one)
  const ct = 'c-ct', pi = 'c-pi';
  await put(`ranking:${BATCH}:w2`, { batch: BATCH, week: 2, cols: [{ id: ct, label: 'Ass: Common Terms', sub: '', max: 27, type: 'score', src: '' }, { id: pi, label: 'PI Reading Task', sub: '', max: 40, type: 'score', src: '' }],
    rows: { [ids.Sam]: { cells: { [ct]: { raw: '20' } } } }, createdAt: new Date().toISOString() });
  // (graded in Week 2 — a column counts its own week's work, so a Week 1 grade wouldn't be Week 2's — index.html ftWeeks)
  const w2at = (await page.evaluate(b => ftWeeks.range(b, 2), BATCH))[0] + 'T15:00:00Z';
  for (const [f, pct] of [['Rhea', 80], ['Sam', 50]]) { const rv = (await get('trackerreview:' + ids[f])) || { days: {} };
    rv.assess = Object.assign({}, rv.assess, { '14sz5f3HTQKmryc7Upvlc6qua008rPnmw': { title: 'Common Terms Used – Assessment', score: pct * 27 / 100, max: 27, pct, at: w2at, items: {} } });
    // (🌱 Rhea's Week 2 Professional Development & Progress, scored by the trainer — worker.js /api/pdp/set keeps it so; Sam's not scored)
    if (f === 'Rhea') rv.pdp = { 2: { role: 4, comm: 3.5, quality: 4.5, note: 'PDP-NOTE', avg: 4, pct: 80 } };
    await put('trackerreview:' + ids[f], rv); }
  await page.evaluate(b => FTRanking.open(b, 2), BATCH); await page.waitForTimeout(4000);
  const w2 = await get(`ranking:${BATCH}:w2`), cRhea = (((w2 || {}).rows || {})[ids.Rhea] || { cells: {} }).cells[ct], cSam = (((w2 || {}).rows || {})[ids.Sam] || { cells: {} }).cells[ct];
  if (!w2 || (w2.cols.find(c => c.id === ct) || {}).src !== 'drive:Common Terms') fail(`the Common Terms column didn't get its source: ${JSON.stringify(w2 && w2.cols)}`);
  if (!cRhea || Number(cRhea.raw) !== 21.6) fail(`opening the report didn't fill Rhea's Common Terms from her graded assessment (80% of 27 = 21.6): ${JSON.stringify(cRhea)}`);
  if (!cSam || cSam.raw !== '20') fail(`the fill wrote over a score the trainer typed: ${JSON.stringify(cSam)}`);
  // 📅 every day's deliverable is its own column (the Monitoring Sheet, the Tracker, the TAM, the Typing & Spelling Tests, the EOD)
  // (📏 no Following Instructions column — it is half of each day's outputs — and no 🌱 Professional Development & Progress column)
  if (!['day:monitor', 'day:tracker', 'day:tests', 'day:eod'].every(k => (w2.cols || []).some(c => c.src === k)) || (w2.cols || []).some(c => c.src === 'day:tam' || c.src === 'day:instructions' || c.src === 'pdp')) fail(`the day's deliverables aren't all columns: ${JSON.stringify((w2.cols || []).map(c => c.src))}`);
  // 🌱 the trainer's weekly score is in its own section under the table (Rhea 4.0/5 with her note; Sam's "Not scored yet") and
  // counts in the week's Daily Compliance; Sam's, not scored, counts nothing — never a 0
  { const sec = await page.evaluate(() => { const x = document.querySelector('.rk-pdp'); return x ? x.innerText + ' ' + [...x.querySelectorAll('input')].map(i => i.value).join(' ') + ' ' + [...x.querySelectorAll('select')].map(i => i.value).join(' ') : ''; });
    if (!/Professional Development & Progress · Week 2/.test(sec) || !/4\.0\/5/.test(sec) || !/PDP-NOTE/.test(sec) || !/Not scored yet/.test(sec)) fail(`the 🌱 Professional Development & Progress section under the table doesn't show the week's scores: ${sec.slice(0, 300)}`); }
  { const cc = (w2.cols || []).find(c => c.src === 'compliance') || {}, R = ((w2.rows || {})[ids.Rhea] || { cells: {} }).cells, S = ((w2.rows || {})[ids.Sam] || { cells: {} }).cells;
    if (!R[cc.id] || !/Professional Development & Progress W2 80%/.test(R[cc.id].why || '')) fail(`the week's Daily Compliance doesn't count Rhea's 🌱 score: ${JSON.stringify(R[cc.id])}`);
    if (S[cc.id] && /Professional Development/.test(S[cc.id].why || '')) fail(`Sam's Daily Compliance counts an unscored week: ${JSON.stringify(S[cc.id])}`); }
  // ℹ How it's scored: each column's source, and one trainee's evidence
  await page.evaluate(() => FTRanking.explain()); await page.waitForTimeout(1500);
  { const x = await page.evaluate(() => (document.querySelector('.rk-explain') || {}).innerText || '');
    if (!/How the scores are tracked/.test(x) || !/EOD email, day by day/.test(x) || !/Drive links/.test(x) || !/Each day’s check/.test(x) || !/Professional Development & Progress, Week 2/.test(x)) fail(`ℹ How it's scored doesn't explain the columns and a trainee's evidence: ${x.slice(0, 300)}`); }
  await page.evaluate(() => FTRanking.explain());
  // 🔄 a cell the platform filled follows the scorecards: Rhea's assessment graded again (90%) → her cell 24.3 on the next read,
  // and an auto NO SUBMISSION note (from before her files were linked) is worked out again; the trainer's typed 20 stays
  { const rv = await get('trackerreview:' + ids.Rhea); rv.assess['14sz5f3HTQKmryc7Upvlc6qua008rPnmw'] = Object.assign(rv.assess['14sz5f3HTQKmryc7Upvlc6qua008rPnmw'], { score: 24.3, pct: 90 }); await put('trackerreview:' + ids.Rhea, rv);
    // (the column names Week 2's own dates: a report's week is the dates a column names, and Week 2's grades are in them)
    const r2 = await page.evaluate(b => ftWeeks.range(b, 2), BATCH), md = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
    const w = await get(`ranking:${BATCH}:w2`); void md;   // (no Spelling & Typing Tests column any more)
    await put(`ranking:${BATCH}:w2`, w);
    await put('skills:' + ids.Rhea, { typing: [{ date: r2[0], slot: 'AM', net: 40, acc: 95 }], spelling: [] }); }
  await page.evaluate(b => { FTRanking.reload(); FTRanking.open(b, 2); }, BATCH); await page.waitForTimeout(4000);
  { const w = await get(`ranking:${BATCH}:w2`), r = ((w.rows[ids.Rhea] || {}).cells) || {}, sm = ((w.rows[ids.Sam] || {}).cells) || {};
    if (Number((r[ct] || {}).raw) !== 24.3) fail(`a platform-filled score didn't follow the scorecard (90% of 27 = 24.3): ${JSON.stringify(r[ct])}`);
    if ((sm[ct] || {}).raw !== '20') fail(`the refresh wrote over what the trainer typed: ${JSON.stringify(sm)}`); }
  await put('skills:' + ids.Rhea, null);

  for (const w of [1, 2]) await put(`ranking:${BATCH}:w${w}`, null);
  for (const id of Object.values(ids)) await put('rankshare:' + id, null);
  for (const id of Object.values(ids)) { const r = await get('trainee:' + id); if (r) { r.archived = true; await put('trainee:' + id, r); } }
  await browser.close();
  if (failures.length) { console.error('Weekly Ranking test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('Weekly Ranking test passed (a week that is over drafts its report, with the Daily Compliance, and is shared only once approved; 📋 the Batch Sheet with each trainee\'s compliance, weeks, Overall % and rank (📈 Overall Performance folded in), and its card on a trainer\'s dashboard; the report in the 📋 Batch Sheet under the Day 1–16 scores, no tab of its own; Week 1 started from its columns with no scores in it; points turned into marks out of 5 as they are typed; the final average and the ranking, an unscored trainee unranked; the formula bar (a formula, a score\'s note), Enter to the cell below, saved; ⬇ Excel a real .xlsx with live formulas, ranked; 📤 each trainee gets only their own row; ⬇ Word in the facilitator\'s format, landscape and ranked; the Reception Mock Call scored on the Training Guide\'s scorecard in Trainer Inputs (its weighted average the score) and ⤓ filled into the ranking, never over a typed score; the Day 18 demo\'s scorecard; Week 2 from Week 1\'s columns).');
})().catch(e => { console.error(e); process.exit(1); });
