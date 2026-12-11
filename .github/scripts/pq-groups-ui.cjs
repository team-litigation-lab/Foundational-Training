// 👥 Process Questions as a group, on the page (js/ft-process.js groupCard, FTPqGroup, FTPqGroupAdmin): the facilitator's
//   panel on the breakout slide sets the batch's lesson 7 questions as 👥 Group (🎲 split, 💾 Save); a member's ✍️ Knowledge
//   Check page then shows the group's one shared sheet with the group's members, and what another member typed shows up in
//   it; 📝 Submit for Grading (whole group) grades it once and the score is the member's own (process:<id>.kc[7], day
//   progress); back to 👤 Individual, the member's own sheet again.
// Usage: NODE_PATH=…/node_modules node .github/scripts/pq-groups-ui.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  page.on('dialog', d => d.accept());
  const api = (p, body) => page.evaluate(([p, body]) => fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()), [p, body]);
  const put = (key, value) => api('/api/storage/set', { key, value: JSON.stringify(value) });
  const get = async (key) => JSON.parse((await api('/api/storage/get', { key })).value || 'null');
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    const batch = 'B100926';
    await signIn(page, 'Gia', 'Group', batch);
    const id = await page.evaluate(() => state.traineeId);
    const rec = await get('trainee:' + id); rec.approved = true; await put('trainee:' + id, rec);
    const mate = 'ben-mate--b100926';
    await put('trainee:' + mate, { id: mate, name: 'Ben Mate', batch, approved: true });
    await put('settings:opendays', { all: await page.evaluate(() => DAYS.map(d => d.id)), batches: {} });

    // 🛡 the facilitator: ✍️ Knowledge Check → 👥 Individual or group → Day 10's breakout: 👥 Group, the two trainees in
    // one group, 💾 Save
    const panel = () => page.evaluate(() => (document.querySelector('.fp-pqg-admin') || {}).innerText || '');
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; try { sessionStorage.removeItem('ftKCBack'); } catch (e) { } goto('process'); }); await page.waitForTimeout(2500);
    await page.evaluate(() => FTProcessAdmin.toggleGroups()); await page.waitForTimeout(2000);
    await page.evaluate(() => FTPqGroupAdmin.batch('B100926')); await page.waitForTimeout(1500);
    let txt = await panel();
    if (!/How the batch answers/.test(txt) || !/Individual/.test(txt) || !/Group/.test(txt)) fail(`no 👥 Individual / Group panel on ✍️ Knowledge Check: ${txt.slice(-400)}`);
    const sel = await page.evaluate(() => (document.querySelector('.fp-qedit select[aria-label="Breakout"]') || {}).value);
    if (sel !== '7') fail(`the panel doesn't open on Day 10's breakout (lesson 7): ${sel}`);
    await page.evaluate(() => FTPqGroupAdmin.mode(7, 'group')); await page.waitForTimeout(300);
    await page.evaluate(([a, b]) => { FTPqGroupAdmin.put(7, a, 0); FTPqGroupAdmin.put(7, b, 0); }, [id, mate]);
    await page.evaluate(() => FTPqGroupAdmin.rename(7, 0, 'Team Claims'));
    await page.evaluate(() => FTPqGroupAdmin.save(7)); await page.waitForTimeout(1200);
    const cfg = await api('/api/pqgroup/config', { batch });
    const g7 = ((cfg.config || {}).lessons || {})[7];
    if (!g7 || g7.mode !== 'group' || !g7.groups[0] || g7.groups[0].name !== 'Team Claims' || !g7.groups[0].ids.includes(id) || !g7.groups[0].ids.includes(mate)) fail(`the facilitator's groups weren't saved: ${JSON.stringify(cfg)}`);
    txt = await panel();
    if (!/Now: Group/.test(txt)) fail(`the panel doesn't say the batch answers as groups now: ${txt.slice(-300)}`);
    // the same panel on the lesson's page opened from the Day 10 deck
    await page.evaluate(() => { sessionStorage.setItem('ftKCBack', JSON.stringify({ day: 10, id: 's1', l: 7, sheet: 'pq' })); FTProcess.openLesson(7); }); await page.waitForTimeout(1500);
    if (!/Now: Group/.test(await panel())) fail('the lesson page opened from the deck has no 👥 panel for the facilitator');
    await page.evaluate(() => { state.isAdmin = false; sessionStorage.removeItem('ftKCBack'); });

    // the member: ✍️ Knowledge Check shows the group's shared sheet and its members
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000);
    await page.evaluate(() => FTKc.open(7)); await page.waitForTimeout(2500);
    const s0 = await page.evaluate(() => ({ t: (document.querySelector('.fp-pqg') || {}).innerText || '', n: document.querySelectorAll('.fp-pqg textarea').length }));
    if (!/Team Claims/.test(s0.t) || !/Ben M\./.test(s0.t) || s0.n !== 10) fail(`the member's page isn't the group's sheet with its members and 10 questions: ${JSON.stringify(s0).slice(0, 400)}`);
    // the other member's answer shows up in it
    await api('/api/pqgroup/edit', { as: mate, lesson: 7, edits: [{ sid: 'claims-specialist', i: 9, v: 'Ben wrote this answer about dropped case notification duties.' }] });
    await page.evaluate(() => FTPqGroup.refresh()); await page.waitForTimeout(1500);
    const v9 = await page.evaluate(() => (document.querySelector('.fp-pqg textarea[data-i="9"]') || {}).value);
    if (!/Ben wrote this answer/.test(v9 || '')) fail(`the other member's answer didn't show up: ${v9}`);
    // the member types the rest (the page saves them to the group's sheet)
    await page.evaluate(() => { document.querySelectorAll('.fp-pqg textarea').forEach((t, k) => { if (k < 9) { t.value = `Our group's answer to question ${k + 1}, written in full sentences.`; t.dispatchEvent(new Event('input')); } }); });
    await page.waitForTimeout(2000);
    const sh = (await api('/api/pqgroup/mine', { as: mate })).lessons[7].sheet;
    if (((sh.answers || {})['claims-specialist'] || []).filter(Boolean).length !== 10) fail(`the member's answers didn't reach the group's sheet: ${JSON.stringify(sh).slice(0, 300)}`);

    // 📝 Submit for Grading (whole group): graded once, the score the member's own
    await page.evaluate(() => { window.callAIJson = async () => ({ items: Array.from({ length: 10 }, (_, k) => ({ n: k + 1, score: 8, feedback: 'Good.' })), summary: 'Good.' }); });
    await page.evaluate(() => FTPqGroup.submit(7)); await page.waitForTimeout(2500);
    const mine = await get('process:' + id), his = await get('process:' + mate);
    if (!mine || !mine.kc || !mine.kc[7] || mine.kc[7].best !== 80) fail(`the member didn't get the group's score: ${JSON.stringify(mine && mine.kc)}`);
    if (!his || !his.kc || !his.kc[7] || his.kc[7].best !== 80) fail(`the other member didn't get the group's score: ${JSON.stringify(his && his.kc)}`);
    const pr = await page.evaluate(() => (state.progress[7] || {}).score);
    if (pr !== 80) fail(`the member's lesson 7 score isn't the group's: ${pr}`);
    await page.evaluate(() => FTKc.open(7)); await page.waitForTimeout(1500);
    const s1 = await page.evaluate(() => ({ ro: [...document.querySelectorAll('.kc-card textarea')].every(t => t.readOnly), n: document.querySelectorAll('.kc-card textarea').length, fb: document.querySelectorAll('.kc-card .kc-fb').length }));
    if (!s1.n || !s1.ro || s1.fb < 10) fail(`after grading the member doesn't see the graded answers and feedback: ${JSON.stringify(s1)}`);

    // 👤 Individual again: the member's own sheet
    await api('/api/pqgroup/config', { batch, lesson: 7, mode: 'individual', groups: [] });
    await page.evaluate(() => FTPqGroup.refresh()); await page.waitForTimeout(1500);
    await page.evaluate(() => FTKc.open(8)); await page.waitForTimeout(1500);
    if (await page.evaluate(() => !!document.querySelector('.fp-pqg'))) fail('Individual still shows a group sheet');
  } catch (err) { fail(String(err && err.stack || err)); }
  await browser.close();
  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('pq-groups-ui: OK');
})();
