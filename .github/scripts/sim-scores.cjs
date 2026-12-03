// 🔁 Scores given on the simulators and 🧑‍🏫 Graders (worker.js syncSimScores, /api/sim-scores/sync and the nightly check):
//   - the mock calls' simulator grades (the Google Calendar Simulator's scorecard, Ring Channel's graded calls) are NOT recorded
//     on the standard mock call scorecards: an empty sheet on Graders shows who hasn't done the call with the facilitator yet;
//   - one recorded from a simulator before is taken off; a score typed here is kept;
//   - 📝 Day 5's Attorney Calendar Management Activity still fills from the Portal's Calendaring Activity (a score typed here wins);
//   - trainers only.
// Usage: node .github/scripts/sim-scores.cjs   (no browser, no network)
const path = require('path'); const { pathToFileURL } = require('url');
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map(), id = 'sia-sim--b110226', ben = 'ben-sim--b110226';
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off', AI_GATEWAY_SECRET: 'gw',
    LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
      list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  const RB = globalThis.FT_RUBRICS.list;
  store.set('ft:trainee:' + id, JSON.stringify({ id, name: 'Sia Sim', batch: 'B110226', approved: true }));
  store.set('ft:trainee:' + ben, JSON.stringify({ id: ben, name: 'Ben Sim', batch: 'B110226', approved: true }));
  // the Portal's calendar scorecard: every metric 4/5, the newest one last
  let cards = [{ at: '2026-11-05T15:00:00Z', by: 'Trainer Mara', rows: RB.calendar.criteria.map(k => ({ metric: k.n, score: 4, feedback: 'Good' })) }];
  let asked = '', activity = null;   // (📝 the Portal's Standard Training - Calendaring Activity, ?activity=1)
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/api/calsim-scorecard') && u.includes('activity=1')) return new Response(JSON.stringify({ success: true, username: 'sia', activity }));
    if (u.includes('/api/calsim-scorecard')) { asked = (init.headers || {})['X-Gateway-Key'] || ''; return new Response(JSON.stringify({ success: true, username: 'sia', cards })); }
    return new Response('not found', { status: 404 });
  };
  // Ring Channel: a Reception graded call with its metrics (each out of 5), and an older one
  store.set('ft:callsim:' + id, JSON.stringify({ calls: [
    { lesson: 4, score: 40, at: '2026-11-03T15:00:00Z', metrics: { 'Customer Service': 2 } },
    { lesson: 4, score: 90, at: '2026-11-04T15:00:00Z', gradedBy: 'Trainer Mara', metrics: RB.reception.criteria.map(k => ({ metric: k.n, score: 5, note: 'Clear' })) }] }));
  // Ben's Reception mock call was scored here by a trainer: it wins
  store.set('ft:labreview:' + ben, JSON.stringify({ acts: { 'reception-live': { score: 72, status: 'Passed', date: '2026-11-04' } } }));
  store.set('ft:callsim:' + ben, JSON.stringify({ calls: [{ lesson: 4, score: 20, at: '2026-11-05T15:00:00Z', metrics: { 'Customer Service': 1 } }] }));

  const call = async (p, body, token) => {
    const res = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }), env, { waitUntil() {} });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const admin = (await call('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
  const trainee = (await call('/api/auth/trainee', { first: 'Sia', last: 'Sim', batch: 'B110226' })).body;
  if (trainee && trainee.token && (await call('/api/sim-scores/sync', { ids: [id] }, trainee.token)).status !== 403) fail('a trainee ran the sync');
  const acts = (who) => (JSON.parse(store.get('ft:labreview:' + who) || 'null') || {}).acts || {};

  // 1. 🧑‍🏫 the mock calls' simulator grades aren't recorded on Graders (an empty sheet there shows who hasn't done the call
  //    with the facilitator yet): no Calendar card, no Ring Channel call fills a mock call; a score typed here is kept
  const r1 = (await call('/api/sim-scores/sync', { ids: [id, ben] }, admin)).body || {};
  { const A = acts(id);
    if (A['calendar-live'] || A['reception-live'] || A['intake-live']) fail(`a simulator grade was recorded on Graders: ${JSON.stringify(A)}`);
    if (acts(ben)['reception-live'].score !== 72 || acts(ben)['reception-live'].source) fail(`a score typed here was changed: ${JSON.stringify(acts(ben)['reception-live'])}`);
    if (!r1.ok) fail(`the sync didn't answer: ${JSON.stringify(r1)}`); }
  // 2. one recorded from a simulator before is taken off; a trainer's score beside it stays
  { const L = JSON.parse(store.get('ft:labreview:' + id) || '{}'); L.acts = Object.assign({}, L.acts, { 'reception-live': { source: 'simulator', score: 53, status: 'Failed' }, 'calendar-live': { score: 95, status: 'Passed' } });
    store.set('ft:labreview:' + id, JSON.stringify(L)); }
  await call('/api/sim-scores/sync', { ids: [id] }, admin);
  if (acts(id)['reception-live']) fail(`a simulator grade recorded before is still on Graders: ${JSON.stringify(acts(id)['reception-live'])}`);
  if ((acts(id)['calendar-live'] || {}).score !== 95) fail(`a trainer's score was taken off with the simulator's: ${JSON.stringify(acts(id)['calendar-live'])}`);

  // 5. 📝 Day 5's Attorney Calendar Management Activity, from the Portal's Standard Training - Calendaring Activity: the automatic
  //    check until the trainer finalizes it there, then the trainer's score; a score typed here wins
  await call('/api/sim-scores/sync', { ids: [id] }, admin);
  if (acts(id)['atty-calendar-activity']) fail('the Calendaring Activity was filled with nothing submitted');
  activity = { submittedAt: '2026-11-06T10:00:00Z', checkScore: 84, status: 'submitted', trainerScore: null };
  await call('/api/sim-scores/sync', { ids: [id] }, admin);
  { const a = acts(id)['atty-calendar-activity'] || {};
    if (a.score !== 84 || a.source !== 'simulator' || a.status !== 'Passed' || !/automatic check/.test(a.comment || '')) fail(`the Calendaring Activity's automatic check didn't fill its scoresheet: ${JSON.stringify(a)}`); }
  activity = Object.assign({}, activity, { status: 'final', trainerScore: 90, finalizedBy: 'Coach Tess' });
  await call('/api/sim-scores/sync', { ids: [id] }, admin);
  { const a = acts(id)['atty-calendar-activity'] || {};
    if (a.score !== 90 || a.simBy !== 'Coach Tess' || !/(?:trainer|facilitator)'s final score/.test(a.comment || '')) fail(`the trainer's finalized score on the Portal wasn't followed: ${JSON.stringify(a)}`); }
  { const L = JSON.parse(store.get('ft:labreview:' + id)); L.acts['atty-calendar-activity'] = Object.assign({}, L.acts['atty-calendar-activity'], { source: undefined, score: 77 }); store.set('ft:labreview:' + id, JSON.stringify(L)); }
  activity = Object.assign({}, activity, { submittedAt: '2026-11-08T10:00:00Z', trainerScore: 50 });
  await call('/api/sim-scores/sync', { ids: [id] }, admin);
  if ((acts(id)['atty-calendar-activity'] || {}).score !== 77) fail('a Calendaring Activity score typed here was written over by the Portal');

  if (failures.length) { console.error('Simulator scores test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('Simulator scores test passed (the mock calls\' simulator grades are not recorded on Graders and old ones are taken off, a trainer\'s score kept; a card saved here isn\'t read back; trainers only).');
})().catch((e) => { console.error('Simulator scores test FAILED:', e && e.stack || e); process.exit(1); });
