// ❓ Trainee Questions (worker.js logQuestions / scanQuestions / /api/questions/*, js/ft-questions.js):
//   - the worker: each question in a trainee's Monitoring Sheet entries ("questions you still have") is copied into the trainers'
//     log once (read again: no duplicate), "N/A" or "None" isn't a question; the */30 cron reads the sheets of the trainees
//     active in the last 2 days for their questions only; a status (⏳ / ✅ / ↪) and notes are kept; a trainee can't call it, nor
//     read the log;
//   - the page: ❓ Trainee Questions lists them, a new one pops up for a facilitator, the Status dropdown and 📝 Notes save.
// Usage: NODE_PATH=…/node_modules node .github/scripts/trainee-questions.cjs http://localhost:8787/
const path = require('path'); const { pathToFileURL } = require('url');
const BASE = process.argv[2] || '';
const failures = []; const fail = (m) => failures.push(m);
const SHEET = ['Virtual Assistant Essentials - Day 1', 'Date: 12/01/2026', 'Major takeaways', '1. Always confirm the client name before anything else',
  'Questions you still have', '1. How do we handle a client who calls from a blocked number?', '2. Should the EOD include tasks still pending?', '3. N/A',
  'Rate your understanding', '[x] I can do this on my own but need help sometimes',
  'Reception Training Day 1', 'Date: 12/02/2026', 'Questions', 'Q1: What is the hold time limit before we call back?', 'None', 'Rate your understanding'].join('\n');
(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const TR = globalThis.FTTrackerRules;
  const store = new Map();
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
    LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
      list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  let reads = 0;
  globalThis.fetch = async (u) => { if (/docs\.google\.com\/document\/d\/DOC1/.test(String(u))) { reads++; return new Response(SHEET, { status: 200 }); } return new Response('not found', { status: 404 }); };
  const call = async (p, body, token) => { const res = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body || {}) }), env, { waitUntil() {} }); return { status: res.status, body: await res.json().catch(() => null) }; };
  const admin = (await call('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
  const now = new Date().toISOString(), id = 'ana-q--b120126', idle = 'old-q--b100126';
  for (const [i, n, last] of [[id, 'Ana Q', now], [idle, 'Old Q', '2026-01-01T00:00:00Z']]) {
    store.set('ft:trainee:' + i, JSON.stringify({ id: i, name: n, batch: 'B120126', approved: true, lastActive: last }));
    store.set('ft:drive:' + i, JSON.stringify({ monitor: 'https://docs.google.com/document/d/DOC1' + 'x'.repeat(30) + '/edit', days: {} }));
  }
  // the rules: the question lines themselves, numbering off, N/A and None left out
  { const g = TR.gradeMonitorText(SHEET, TR.MONITOR_TOPICS.map((t) => ({ title: t })));
    const qs = g.entries.flatMap((x) => x.qlist || []);
    if (qs.join('|') !== 'How do we handle a client who calls from a blocked number?|Should the EOD include tasks still pending?|What is the hold time limit before we call back?') fail(`the questions read: ${JSON.stringify(qs)}`); }
  // a trainee can't call it
  { const t = (await call('/api/auth/trainee', { name: 'Ana Q', batch: 'B120126' })).body; const tk = t && t.token;
    if (tk) { const r = await call('/api/questions/list', {}, tk); if (r.status !== 403) fail(`a trainee can read the questions log (${r.status})`); } }
  if ((await call('/api/questions/list', {})).status < 400) fail('the questions log answers without a sign-in');
  // the */30 cron: the active trainee's sheet only
  await new Promise((res) => worker.scheduled({ cron: '*/30 * * * 1-5' }, env, { waitUntil: (p) => p.then(res, res) }));
  let L = (await call('/api/questions/list', {}, admin)).body;
  if (!L || !L.items || L.items.length !== 3) fail(`the cron didn't log the 3 questions: ${JSON.stringify(L && L.items && L.items.map((x) => x.q))}`);
  if (reads !== 1) fail(`the cron read ${reads} sheets (the trainee not active for 2 days should be skipped)`);
  const x = (L.items || []).find((y) => /blocked number/.test(y.q)) || {};
  if (x.name !== 'Ana Q' || x.batch !== 'B120126' || x.topic !== 'Virtual Assistant Essentials - Day 1' || x.status !== 'open' || x.date !== '2026-12-01') fail(`a logged question lacks its trainee, batch, topic, status or date: ${JSON.stringify(x)}`);
  // read again: no duplicate
  await call('/api/questions/scan', { id }, admin);
  L = (await call('/api/questions/list', {}, admin)).body;
  if (L.items.length !== 3) fail(`reading the sheet again duplicated the questions: ${L.items.length}`);
  // status and notes
  let u = (await call('/api/questions/update', { key: x.key, status: 'addressed', notes: 'Answer: let it ring twice, then the callback script.', by: 'Coach Mel' }, admin)).body;
  if (!u || !u.ok || u.item.status !== 'addressed' || !/callback script/.test(u.item.notes) || u.item.by !== 'Coach Mel') fail(`the status and notes weren't saved: ${JSON.stringify(u)}`);
  if ((await call('/api/questions/update', { key: x.key, status: 'bogus' }, admin)).status !== 400) fail('an unknown status was accepted');
  await call('/api/questions/scan', { id }, admin);
  L = (await call('/api/questions/list', {}, admin)).body;
  if ((L.items.find((y) => y.key === x.key) || {}).status !== 'addressed') fail('reading the sheet again reset an addressed question');
  if (!/questions:/.test(JSON.stringify(require('fs').readFileSync(path.join(process.cwd(), 'worker.js'), 'utf8').match(/const PUBLIC_READ = \[.*?\];/)[0])) === false) {}
  if (/questions/.test(require('fs').readFileSync(path.join(process.cwd(), 'worker.js'), 'utf8').match(/const PUBLIC_READ = \[.*?\];/)[0])) fail('the questions log is readable by trainees (PUBLIC_READ)');

  // the page
  if (BASE) {
    const { chromium } = require('playwright');
    const browser = await chromium.launch(); const page = await (await browser.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
    const errs = []; page.on('pageerror', (er) => errs.push(String(er)));
    try {
      await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1200);
      await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; try { localStorage.removeItem('ft-q-seen'); } catch (e) {} });
      // (the local server's own store: a question logged there through the trainee's sheet would need Drive; the log is written directly)
      await page.evaluate(async () => { await sharedSet('questions:log', { items: { qa1: { key: 'qa1', id: 'a', name: 'Ana Q', batch: 'B120126', topic: 'Reception Training Day 1', date: '2026-12-02', q: 'What is the hold time limit?', found: new Date().toISOString(), status: 'open', notes: '' } } }); });
      await page.evaluate(() => FTQuestions.load(true)); await page.waitForTimeout(800);
      if (await page.evaluate(() => !!document.getElementById('ftqPop'))) fail('the questions already there popped up the first time');
      await page.evaluate(async () => { const L = await sharedGet('questions:log'); L.items.qa2 = { key: 'qa2', id: 'b', name: 'Ben R', batch: 'B120126', topic: 'Intake Training Day 1', date: '', q: 'Do we log a hang-up as a call?', found: new Date().toISOString(), status: 'open', notes: '' }; await sharedSet('questions:log', L); });
      await page.evaluate(() => FTQuestions.load(true)); await page.waitForTimeout(800);
      const p = await page.evaluate(() => (document.getElementById('ftqPop') || {}).innerText || '');
      if (!/Ben R/.test(p) || /Ana Q/.test(p)) fail(`a new question doesn't pop up (alone): ${p}`);
      await page.evaluate(() => FTQuestions.go()); await page.waitForTimeout(1200);
      const v = await page.evaluate(() => ({ rows: document.querySelectorAll('.ftq-t tbody tr').length, btn: [...document.querySelectorAll('button')].some((b) => /❓ Trainee Questions/.test(b.textContent) && b.querySelector('.ftq-badge')), pop: !!document.getElementById('ftqPop') }));
      if (v.rows !== 2 || !v.btn || v.pop) fail(`the ❓ Trainee Questions page: ${JSON.stringify(v)}`);
      await page.evaluate(() => { const s = document.querySelector('tr[data-key="qa2"] .ftq-st'); s.value = 'followup'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(800);
      await page.evaluate(() => FTQuestions.notes('qa2')); await page.waitForTimeout(300);
      await page.evaluate(() => { document.getElementById('ftqN-qa2').value = 'Yes: log it as a missed call.'; FTQuestions.saveNotes('qa2'); }); await page.waitForTimeout(800);
      const s = await page.evaluate(async () => (await sharedGet('questions:log')).items.qa2);
      if (s.status !== 'followup' || s.notes !== 'Yes: log it as a missed call.') fail(`the Status dropdown or 📝 Notes didn't save: ${JSON.stringify(s)}`);
      await page.evaluate(async () => { await sharedSet('questions:log', null); });
    } catch (er) { fail(String(er && er.stack || er)); }
    if (errs.length) fail('page errors: ' + errs.slice(0, 3).join(' | '));
    await browser.close();
  }
  if (failures.length) { console.error('FAIL\n' + failures.map((f) => ' - ' + f).join('\n')); process.exit(1); }
  console.log('Trainee Questions test passed (each Monitoring Sheet question logged once for the trainers, N/A and None left out; the 30-minute scan of active trainees; status and notes kept; trainees kept out; the page pops up a new question, lists them, and saves the Status dropdown and 📝 Notes).');
})().catch((e) => { console.error(e); process.exit(1); });
