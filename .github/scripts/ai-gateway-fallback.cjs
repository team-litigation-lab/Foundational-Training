// The Portal's shared AI gateway refusing this site (its share of the day's budget used, 429) or failing: this Worker's own keys
// (the Gemini pool) answer instead, so ✨ Humanize remarks and the gradings keep working; with no key of its own the refusal is passed on.
// Usage: node .github/scripts/ai-gateway-fallback.cjs   (no browser, no network)
const path = require('path'); const { pathToFileURL } = require('url');
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
  const store = new Map(), id = 'gina-gate--b9';
  const kv = { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k),
    list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) };
  const base = { MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off', AI_GATEWAY_SECRET: 'ci-gate', LSH_KV: kv };
  store.set('ft:trainee:' + id, JSON.stringify({ id, name: 'Gina Gate', batch: 'B9', approved: true }));
  let GATE = 429, seen = { gate: 0, gemini: 0 };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith('/api/ai-gateway')) { seen.gate++; return GATE === 200 ? new Response(JSON.stringify({ success: true, text: 'FROM-GATEWAY', model: 'g' }))
      : new Response(JSON.stringify({ success: false, error: 'This call flow has used its share of today’s shared AI budget so the others keep theirs. Try again a little later.', scope: 'module' }), { status: GATE }); }
    if (u.startsWith('https://generativelanguage.googleapis.com/')) { seen.gemini++; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'FROM-OWN-KEYS' }] }, finishReason: 'STOP' }] })); }
    return new Response('', { status: 404 });
  };
  const call = async (env, p, body, token) => {
    const res = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }), env, { waitUntil() {} });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const ask = { model: 'gemini', feature: 'grading', max_tokens: 1400, messages: [{ role: 'user', content: 'Rewrite the remarks.' }] };
  const text = (r) => ((r.body && r.body.content) || []).map(c => c.text).join('');
  try {
    const own = Object.assign({}, base, { GEMINI_API_KEY5: 'ci-gemini' });
    const admin = (await call(own, '/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
    // the gateway answers: its answer, the own keys untouched
    GATE = 200; let r = await call(own, '/api/claude', ask, admin);
    if (text(r) !== 'FROM-GATEWAY' || seen.gemini) fail(`the gateway's answer wasn't used: ${JSON.stringify(r)}`);
    // the gateway refuses (this site's share used): the Worker's own Gemini key answers
    for (const st of [429, 502, 500]) {
      GATE = st; seen.gemini = 0; r = await call(own, '/api/claude', ask, admin);
      if (r.status !== 200 || text(r) !== 'FROM-OWN-KEYS' || !seen.gemini) fail(`the gateway's ${st} wasn't covered by the Worker's own keys: ${JSON.stringify(r).slice(0, 300)}`);
    }
    // no key of its own: the gateway's refusal is passed on, with its reason
    GATE = 429; r = await call(base, '/api/claude', ask, admin);
    if (r.status !== 429 || !/share of today/.test(JSON.stringify(r.body))) fail(`with no key of its own, the refusal isn't passed on: ${JSON.stringify(r)}`);
  } catch (e) { fail('crashed: ' + (e && e.stack || e)); }
  if (failures.length) { console.error('AI gateway fallback test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('AI gateway fallback test passed (the gateway answers first; its refusal or failure is covered by the Worker\'s own keys; with none, its reason is passed on).');
})();
