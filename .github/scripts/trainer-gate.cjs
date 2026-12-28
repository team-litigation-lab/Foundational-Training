// 🔒 The facilitator's notes (any /trainer/ folder) are sent only to a signed-in trainer, whatever form the path takes:
//   percent-encoded letters or slashes (once or twice), doubled slashes, a backslash, another case, a trailing dot or space
//   on the folder name, a "." or ".." segment — signed out, every one is a 401; a trainer (token or the /trainer cookie)
//   gets the file; the trainee's own files (/ft/, /js/ft-trainer-feedback.js, /glossary.html) are not held back.
// Usage: node .github/scripts/trainer-gate.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');
const failures = []; const fail = (m) => failures.push(m);

(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map();
  // the asset server as Cloudflare's finds a file: the path decoded, slashes collapsed, dot segments resolved
  const ASSETS = { fetch: async (req) => {
    let p = new URL(req.url).pathname; try { p = decodeURIComponent(p); } catch (e) { }
    return new Response('asset ' + p, { status: 200, headers: { 'Content-Type': 'text/plain' } }); } };
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off', ASSETS,
    LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
      list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  const get = async (p, headers) => { const r = await worker.fetch(new Request('http://x' + p, { headers: headers || {} }), env, { waitUntil() { } }); return r.status; };
  const admin = await worker.fetch(new Request('http://x/api/auth/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: 'ci-pass' }) }), env, { waitUntil() { } }).then(r => r.json());
  if (!admin.token) throw new Error('admin sign-in failed');

  const held = ['/trainer/notes.json', '/trainer', '/trainer/', '/%74rainer/notes.json', '/%74%72%61%69%6e%65%72/notes.json', '/Trainer/notes.json',
    '/TRAINER/notes.json', '//trainer/notes.json', '///trainer//notes.json', '/trainer%2Fnotes.json', '/trainer%2fnotes.json', '/%2Ftrainer/notes.json',
    '/%252Ftrainer%252Fnotes.json', '/trainer./notes.json', '/trainer../notes.json', '/trainer%20/notes.json', '/trainer%2E/notes.json',
    '/./trainer/notes.json', '/ft/../trainer/notes.json', '/ft/%2E%2E/trainer/notes.json', '/x%5Ctrainer%5Cnotes.json', '/ft/trainer/img/a.png',
    '/trainer/img/day1-image66.png', '/%E0%A4%A/trainer/notes.json'];
  for (const p of held) {
    const s = await get(p);
    if (s !== 401) fail(`signed out, ${p} should be refused (401), got ${s}`);
  }
  // a trainer gets them, with the token or with the /trainer cookie (images)
  for (const p of ['/trainer/notes.json', '/%74rainer/notes.json', '/Trainer/notes.json']) {
    const s1 = await get(p, { Authorization: 'Bearer ' + admin.token });
    const s2 = await get(p, { Cookie: 'ft_admin=' + encodeURIComponent(admin.token) });
    if (s1 !== 200 || s2 !== 200) fail(`a trainer should get ${p} (token ${s1}, cookie ${s2})`);
  }
  // a trainee's own files are not held back
  for (const p of ['/', '/index.html', '/glossary.html', '/js/ft-trainer-feedback.js', '/ft/Day%201%20guide.pdf', '/img/trainers.png', '/ft/100%25%20done.pdf']) {
    const s = await get(p);
    if (s !== 200) fail(`signed out, ${p} should be served (200), got ${s}`);
  }
  if (failures.length) { console.error('Trainer files gate test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
  console.log(`Trainer files gate test passed (${held.length} forms of a /trainer/ path refused signed out; a trainer gets them by token or cookie; the trainee's own files served).`);
})().catch(e => { console.error(e); process.exit(1); });
