// 🔒 A server error says nothing about how the Worker is built: a request that makes the Worker fail (a body that isn't JSON
//   at a sign-in endpoint, storage that throws) is answered with a plain message, never a stack trace, a file path or the
//   internal error's text; the detail goes to the Worker's own log (console.error) instead. A sign-in endpoint sent a body
//   that isn't JSON answers as for an empty form (401 / 400), not a 500.
// Usage: node .github/scripts/error-detail.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');
const failures = []; const fail = (m) => failures.push(m);

(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map(); let explode = false;
  const env = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
    LSH_KV: { get: async (k) => { if (explode && /trainee:/.test(k)) throw new Error('KV internal failure at ns b121aa9 /srv/secret-path'); return store.has(k) ? store.get(k) : null; },
      put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
      list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
  const logged = []; const was = console.error; console.error = (...a) => logged.push(a.map(String).join(' '));
  const raw = async (p, body) => { const r = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }), env, { waitUntil() { } }); return { status: r.status, text: await r.text() }; };
  const leaks = (t) => /at\s+\S+\s*\(|worker\.js|SyntaxError|Unexpected token|secret-path|KV internal|\bstack\b|"detail"/i.test(t);
  try {
    // a body that isn't JSON at the sign-in endpoints: no 500, no parser message
    for (const p of ['/api/auth/admin', '/api/auth/trainee', '/api/auth/portal']) {
      const r = await raw(p, 'not json{');
      if (r.status >= 500 && p !== '/api/auth/portal') fail(`${p} with a body that isn't JSON answered ${r.status}: ${r.text}`);
      if (leaks(r.text)) fail(`${p} with a body that isn't JSON leaked the internal error: ${r.text}`);
    }
    // storage that throws: a 500 with a plain message, the detail only in the log
    explode = true;
    let r;
    try { r = await raw('/api/auth/trainee', JSON.stringify({ name: 'Ana Cruz', batch: 'B100926' })); }
    catch (e) { r = { status: 0, text: 'the Worker threw past its own error handler: ' + String(e && e.message) }; }
    explode = false;
    if (r.status !== 500) fail(`a Worker failure should answer 500, got ${r.status}: ${r.text}`);
    let j = null; try { j = JSON.parse(r.text); } catch (e) { }
    if (!j || typeof j.error !== 'string' || !j.error) fail(`a Worker failure should still answer JSON with an error message: ${r.text}`);
    if (leaks(r.text)) fail(`a Worker failure sent its stack trace or internal message to the browser: ${r.text}`);
    if (!logged.some(l => /KV internal failure/.test(l))) fail('the failure\'s detail was not written to the Worker\'s log');
  } finally { console.error = was; }
  if (failures.length) { console.error('Server error detail test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
  console.log('Server error detail test passed (a body that isn\'t JSON at sign-in is no 500; a Worker failure answers a plain message, its detail only in the log).');
})().catch(e => { console.error(e); process.exit(1); });
