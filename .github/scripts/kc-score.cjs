// 🔒 A Knowledge Check's score can't be sent by the page: the Worker works it out (worker.js traineeWrite process:<id>).
//   The grading happens in the trainee's browser (the AI scores each answer 0–10: js/ft-process.js kcResult), so the Worker has
//   no answer key to grade against; what it holds the attempt to is its graded answers, last.items:
//   - last.pct is the Worker's own sum of the items' scores (each clamped to a whole 0–10), whatever pct or best the page sent;
//   - best is the higher of that and the attempt before (a retry the trainer granted), never a figure from the page;
//   - every item names an answer in this same record (sets[sid].answers[i]) that isn't blank, and no answer is counted twice;
//   - an attempt with no items, an item for an answer that isn't there or is blank, or a repeated one isn't kept;
//   - the 📖 Reading Task (kcRead) the same.
// Usage: node .github/scripts/kc-score.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');
const failures = []; const fail = (m) => failures.push(m);

(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map();
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
    LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
      list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  const call = async (p, body, token) => {
    const res = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body || {}) }), env, { waitUntil() { } });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const admin = (await call('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
  const sign = async (name) => (await call('/api/auth/trainee', { name, batch: 'B103026' })).body;
  const sets = { 'va-essentials': { answers: ['The VA confirms the email with the attorney first.', 'Second answer in full sentences.', '', 'Fourth answer here.'] } };
  const it = (i, score) => ({ sid: 'va-essentials', i, score, feedback: 'ok' });
  const att = (n, pct, best, items) => ({ attempts: n, best, last: { pct, at: new Date().toISOString(), summary: 'x', items } });
  const kcOf = async (me, slot) => ((JSON.parse((await call('/api/storage/get', { key: 'process:' + me.id }, admin)).body.value || 'null') || {})[slot || 'kc'] || {});

  // a forged figure: 100% sent for answers graded 6/10 and 4/10 → the Worker keeps 50
  { const me = await sign('Kim Forge');
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kc: { 1: att(1, 100, 100, [it(0, 6), it(1, 4)]) } }) }, me.token);
    const k = (await kcOf(me))[1];
    if (!k || k.best !== 50 || k.last.pct !== 50) fail(`a page's 100% for answers graded 6 and 4 should be kept as 50: ${JSON.stringify(k)}`); }
  // scores out of range are clamped (an item can't be worth more than 10)
  { const me = await sign('Lee Clamp');
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kc: { 1: att(1, 100, 100, [it(0, 500), it(1, -40)]) } }) }, me.token);
    const k = (await kcOf(me))[1];
    if (!k || k.best !== 50 || k.last.items[0].score !== 10 || k.last.items[1].score !== 0) fail(`item scores should be clamped to 0–10: ${JSON.stringify(k)}`); }
  // not tied to the submitted answers: no items, a blank answer, an answer not in the record, one answer counted twice
  for (const [label, items] of [['no items', []], ['no items at all', undefined], ['a blank answer', [it(0, 10), it(2, 10)]], ['an answer that isn\'t there', [it(0, 10), it(9, 10)]],
    ['another sheet\'s answer', [{ sid: 'nope', i: 0, score: 10 }]], ['the same answer twice', [it(0, 10), it(0, 10)]], ['a crafted index', [{ sid: 'va-essentials', i: '0', score: 10 }, it(1, 10)]]]) {
    const me = await sign('Pat ' + label.replace(/[^a-z]/gi, '').slice(0, 12));
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kc: { 1: att(1, 100, 100, items) } }) }, me.token);
    if ((await kcOf(me))[1]) fail(`an attempt with ${label} was kept: ${JSON.stringify((await kcOf(me))[1])}`);
  }
  // a retry the trainer granted: best is the higher of the two, worked out by the Worker
  { const me = await sign('Rae Retry');
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kc: { 1: att(1, 70, 70, [it(0, 7), it(1, 7)]) } }) }, me.token);
    await call('/api/storage/set', { key: 'kcreview:' + me.id, value: JSON.stringify({ lessons: {}, retries: { 1: 1 } }) }, admin);
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kc: { 1: att(2, 40, 99, [it(0, 4), it(1, 4)]) } }) }, me.token);
    const k = (await kcOf(me))[1];
    if (!k || k.attempts !== 2 || k.best !== 70 || k.last.pct !== 40) fail(`a lower retry should keep best 70 (the earlier attempt), not the page's 99: ${JSON.stringify(k)}`); }
  // the Reading Task the same
  { const me = await sign('Sam Reads');
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kcRead: { 1: att(1, 100, 100, [it(0, 3), it(1, 5)]) } }) }, me.token);
    const k = (await kcOf(me, 'kcRead'))[1];
    if (!k || k.best !== 40) fail(`the Reading Task's score should be the Worker's sum (40): ${JSON.stringify(k)}`); }
  // the page's own record, as js/ft-process.js kcResult makes it, is kept as it is
  { const me = await sign('Tia Honest');
    await call('/api/storage/set', { key: 'process:' + me.id, value: JSON.stringify({ sets, kc: { 1: att(1, 85, 85, [it(0, 9), it(1, 8)]) } }) }, me.token);
    const k = (await kcOf(me))[1];
    if (!k || k.best !== 85 || k.last.pct !== 85 || k.last.summary !== 'x' || k.last.items[0].feedback !== 'ok') fail(`an honest attempt should be kept as the page made it: ${JSON.stringify(k)}`); }

  if (failures.length) { console.error('Knowledge Check score test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
  console.log('Knowledge Check score test passed (the score is the Worker\'s sum of the graded answers, best the higher of the attempts, every item tied to a non-blank answer in the record; a forged figure, a bad item or none isn\'t kept).');
})().catch(e => { console.error(e); process.exit(1); });
