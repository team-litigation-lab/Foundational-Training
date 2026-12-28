// 👥 Process Questions as a group (worker.js /api/pqgroup/*, js/ft-pq-groups.js), on the Worker with real tokens: a facilitator
//   sets a lesson's breakout questions, per batch, as Group with its groups; a member reads and writes only their own group's
//   one shared sheet (a trainee outside it, or in another group, can't); the sheet is graded once, and the grade and the
//   answers land in every member's own process:<id> (a member already graded on their own keeps theirs); Individual again
//   means no group sheet for anyone; only a facilitator sets the groups.
// Usage: node .github/scripts/pq-groups.cjs   (no server, no browser needed)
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
  const sign = async (name) => { const r = (await call('/api/auth/trainee', { name, batch: 'B103026' })).body; if (!r || !r.token) throw new Error('sign-in failed: ' + name);
    await call('/api/storage/set', { key: 'trainee:' + r.id, value: JSON.stringify({ name, batch: 'B103026' }) }, r.token); return r; };
  const [a, b, c, d] = [await sign('Ana Group'), await sign('Ben Group'), await sign('Cy Other'), await sign('Dee Solo')];
  const admin = (await call('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
  const proc = async (id) => JSON.parse((await call('/api/storage/get', { key: 'process:' + id }, admin)).body.value || 'null');

  // only a facilitator sets the groups
  if ((await call('/api/pqgroup/config', { batch: 'B103026', lesson: 7, mode: 'group', groups: [{ name: 'X', ids: [a.id] }] }, a.token)).status !== 403) fail('a trainee set the groups');
  const cfg = await call('/api/pqgroup/config', { batch: 'B103026', lesson: 7, mode: 'group', groups: [{ name: 'Team Rideshare', ids: [a.id, b.id] }, { name: 'Team LOR', ids: [c.id, a.id] }] }, admin);
  if (cfg.status !== 200 || cfg.body.config.lessons[7].mode !== 'group') fail(`the facilitator couldn't set the groups: ${JSON.stringify(cfg.body)}`);
  if ((cfg.body.config.lessons[7].groups[1].ids || []).includes(a.id)) fail('a trainee was put in two groups');

  // each member sees their own group; a trainee in no group is told so
  const mineA = (await call('/api/pqgroup/mine', {}, a.token)).body;
  if (!mineA.lessons[7] || mineA.lessons[7].name !== 'Team Rideshare' || mineA.lessons[7].members.length !== 2) fail(`Ana's group: ${JSON.stringify(mineA)}`);
  const mineD = (await call('/api/pqgroup/mine', {}, d.token)).body;
  if (!mineD.lessons[7] || mineD.lessons[7].n !== null) fail(`a trainee in no group wasn't told so: ${JSON.stringify(mineD)}`);

  // members write the one shared sheet; each sees the other's answer
  await call('/api/pqgroup/edit', { lesson: 7, edits: [{ sid: 'claims-specialist', i: 0, v: 'Ana writes the first answer here.' }] }, a.token);
  const eb = await call('/api/pqgroup/edit', { lesson: 7, edits: [{ sid: 'claims-specialist', i: 1, v: 'Ben writes the second answer here.' }] }, b.token);
  const ans = ((eb.body.sheet || {}).answers || {})['claims-specialist'] || [];
  if (ans[0] !== 'Ana writes the first answer here.' || ans[1] !== 'Ben writes the second answer here.') fail(`the group's answers didn't combine: ${JSON.stringify(ans)}`);
  // another group's member, or a trainee in no group, can't write it (Cy's writes go to Team LOR's sheet)
  await call('/api/pqgroup/edit', { lesson: 7, edits: [{ sid: 'claims-specialist', i: 0, v: 'Cy overwrites' }] }, c.token);
  if ((await call('/api/pqgroup/edit', { lesson: 7, edits: [{ sid: 'claims-specialist', i: 0, v: 'Dee overwrites' }] }, d.token)).status !== 403) fail('a trainee in no group wrote a group sheet');
  const sA = (await call('/api/pqgroup/mine', {}, a.token)).body.lessons[7].sheet;
  if (sA.answers['claims-specialist'][0] !== 'Ana writes the first answer here.') fail('another group wrote over this group\'s sheet');
  // a trainee can't read a group sheet through storage
  if ((await call('/api/storage/get', { key: 'pqgroup:b103026:7:0' }, d.token)).status !== 403) fail('a trainee read a group sheet through storage');

  // Dee was graded on their own before joining: they keep their own
  await call('/api/storage/set', { key: 'process:' + d.id, value: JSON.stringify({ sets: { 'claims-specialist': { answers: ['Dee answers on their own.'] } }, kc: { 7: { attempts: 1, best: 40, last: { pct: 40, items: [{ sid: 'claims-specialist', i: 0, score: 4 }] } } } }) }, d.token);
  await call('/api/pqgroup/config', { batch: 'B103026', lesson: 7, mode: 'group', groups: [{ name: 'Team Rideshare', ids: [a.id, b.id, d.id] }, { name: 'Team LOR', ids: [c.id] }] }, admin);

  // graded once: the score is worked out from the items, and lands in every member's own record
  const result = { items: [{ n: 1, score: 8, feedback: 'Good.' }, { n: 2, score: 6, feedback: 'Satisfactory.' }], summary: 'ok', pct: 100 };
  const g = await call('/api/pqgroup/graded', { lesson: 7, result }, b.token);
  if (g.status !== 200 || g.body.sheet.kc.best !== 70) fail(`the group's grade: ${JSON.stringify(g.body)}`);
  if ((await call('/api/pqgroup/graded', { lesson: 7, result: { items: [{ n: 1, score: 10 }] } }, a.token)).status !== 409) fail('the group was graded twice');
  if ((await call('/api/pqgroup/edit', { lesson: 7, edits: [{ sid: 'claims-specialist', i: 0, v: 'late change' }] }, a.token)).status !== 409) fail('a graded sheet was changed');
  for (const t of [a, b]) {
    const p = await proc(t.id);
    if (!p || !p.kc || !p.kc[7] || p.kc[7].best !== 70 || p.kc[7].attempts !== 1) fail(`${t.id} didn't get the group's grade: ${JSON.stringify(p && p.kc)}`);
    if (!p || p.sets['claims-specialist'].answers[1] !== 'Ben writes the second answer here.' || !p.sets['claims-specialist'].submittedAt) fail(`${t.id} didn't get the group's answers`);
  }
  if ((await proc(d.id)).kc[7].best !== 40) fail('a member graded on their own lost their own grade');
  if (((await proc(c.id)) || {}).kc) fail('another group\'s member got this group\'s grade');
  // the facilitator sees the sheets and can clear one for a fresh start
  const cv = (await call('/api/pqgroup/config', { batch: 'B103026' }, admin)).body;
  if (!cv.sheets[7][0] || cv.sheets[7][0].kc.best !== 70) fail(`the facilitator doesn't see the group's sheet: ${JSON.stringify(cv.sheets)}`);
  await call('/api/pqgroup/config', { batch: 'B103026', lesson: 7, reset: 0 }, admin);
  if ((await call('/api/pqgroup/config', { batch: 'B103026' }, admin)).body.sheets[7][0]) fail('the sheet wasn\'t cleared');

  // Individual again: no group sheet for anyone
  await call('/api/pqgroup/config', { batch: 'B103026', lesson: 7, mode: 'individual', groups: [] }, admin);
  if ((await call('/api/pqgroup/mine', {}, a.token)).body.lessons[7]) fail('Individual still showed a group');
  if ((await call('/api/pqgroup/edit', { lesson: 7, edits: [{ sid: 'claims-specialist', i: 0, v: 'x' }] }, a.token)).status !== 403) fail('a group sheet was written in Individual mode');

  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('pq-groups: OK');
})().catch((e) => { console.error(e); process.exit(1); });
