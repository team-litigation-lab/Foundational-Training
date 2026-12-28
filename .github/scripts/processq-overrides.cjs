// ✏️ A trainer's rewording of a Process Question (js/ft-process.js, "processq:overrides") reaches the trainees: a trainee's
//   read of it through /api/storage/get answers with the trainer's wording (it is in worker.js PUBLIC_READ), and only a
//   trainer writes it (traineeWrite refuses it).
// Usage: node .github/scripts/processq-overrides.cjs   (no browser, no network)
const path = require('path'); const { pathToFileURL } = require('url');
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map();
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
    LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
      list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  const call = async (p, body, token) => { const res = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body || {}) }), env, { waitUntil() {} }); return { status: res.status, body: await res.json().catch(() => null) }; };
  const admin = (await call('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
  const t = (await call('/api/auth/trainee', { name: 'Pia Quinn', batch: 'B120326' })).body || {};
  if (!admin || !t.token) { console.error('Process Question rewording test FAILED: no sessions', JSON.stringify(t)); process.exit(1); }
  const KEY = 'processq:overrides', wording = { 'set-1': { 0: 'TRAINER-REWORDED: who opens the intake call?' } };
  // the trainer rewords a question
  let r = await call('/api/storage/set', { key: KEY, value: JSON.stringify(wording) }, admin);
  if (r.status !== 200) fail(`a trainer couldn't save a reworded question (${r.status} ${JSON.stringify(r.body)})`);
  // the trainee reads the trainer's wording
  r = await call('/api/storage/get', { key: KEY }, t.token);
  const got = r.body && r.body.value ? JSON.parse(r.body.value) : null;
  if (r.status !== 200 || !got || got['set-1'][0] !== wording['set-1'][0]) fail(`a trainee doesn't get the trainer's wording (${r.status} ${JSON.stringify(r.body)})`);
  // a trainee can't reword one (or wipe the trainer's)
  r = await call('/api/storage/set', { key: KEY, value: JSON.stringify({ 'set-1': { 0: 'TRAINEE-FORGED' } }) }, t.token);
  if (r.status === 200 || /TRAINEE-FORGED/.test(store.get('ft:' + KEY) || '')) fail(`a trainee rewrote a Process Question (${r.status})`);
  r = await call('/api/storage/delete', { key: KEY }, t.token);
  if (!store.has('ft:' + KEY)) fail(`a trainee deleted the trainer's rewording (${r.status})`);
  // nobody signed in reads nothing
  r = await call('/api/storage/get', { key: KEY });
  if (r.status < 400) fail(`the rewording is read without a sign-in (${r.status})`);
  if (failures.length) { console.error('Process Question rewording test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
  console.log('Process Question rewording test passed (a trainer\'s wording saved, read by a trainee; a trainee can\'t write or delete it; nothing without a sign-in).');
})().catch((e) => { console.error(e); process.exit(1); });
