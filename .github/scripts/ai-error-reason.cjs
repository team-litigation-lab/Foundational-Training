// An AI review the server refuses with its own reason (the trainee's access revoked, the batch archived, the account merged)
// shows that reason, not "your account type"; the Portal's shared AI gateway refusing this site is named as the site's setup.
// Usage: node .github/scripts/ai-error-reason.cjs
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync('index.html', 'utf8'), i = html.indexOf('function friendlyAiError(e){');
if (i < 0) { console.error('AI error reason check FAILED: no friendlyAiError in index.html'); process.exit(1); }
let depth = 0, j = html.indexOf('{', i);
for (; j < html.length; j++) { if (html[j] === '{') depth++; else if (html[j] === '}' && --depth === 0) break; }
const ctx = { state: {} }; vm.createContext(ctx); vm.runInContext(html.slice(i, j + 1), ctx);
const f = (m) => ctx.friendlyAiError(new Error(m)), fails = [];
for (const why of ['Your access to this program has been revoked. Contact your trainer if you believe this is a mistake.',
  "Your batch's training has ended and its records were archived. Contact your trainer if you need anything from it.",
  'This account was merged into your current one. Open the program again from the LSH Training Portal.'])
  if (f('AI service error 403: ' + why) !== why) fails.push(`"${why.slice(0, 40)}…" isn't shown: ${f('AI service error 403: ' + why)}`);
if (!/account type/.test(f('AI service error 403: Forbidden'))) fails.push('a 403 with no reason no longer gets the sign-out advice');
if (!/AI_GATEWAY_SECRET/.test(f('AI service error 502: Not allowed.'))) fails.push('the Portal gateway refusing the site is put on the trainee');
// the setup messages name this Worker (wrangler.json's name) and the keys its Worker reads (worker.js: ANTHROPIC_API_KEY, then
// the Gemini pool GEMINI_API_KEY5 … 9), not another program's
{ const name = JSON.parse(fs.readFileSync('wrangler.json', 'utf8')).name, w = fs.readFileSync('worker.js', 'utf8');
  for (const [m, keys] of [['No AI key is configured on this Worker.', ['ANTHROPIC_API_KEY', 'GEMINI_API_KEY5']], ['API key not valid (gemini)', ['GEMINI_API_KEY5']]]) {
    const said = f(m);
    if (!said.includes('Workers & Pages → ' + name + ' →')) fails.push(`"${m}" doesn't name this Worker (${name}): ${said}`);
    for (const k of keys) if (!said.includes(k) || !w.includes(k)) fails.push(`"${m}" doesn't name ${k}, a key worker.js reads: ${said}`);
    for (const k of said.match(/\b[A-Z][A-Z0-9_]*_API_KEY\d*\b/g) || []) if (!new RegExp('\\b' + k + '\\b').test(w)) fails.push(`"${m}" names ${k}, which worker.js never reads`);
  } }
// a review that fails (refused, the AI down) gives back the repeat attempt it spent (runRubricEvaluation)
const rr = html.slice(html.indexOf('async function runRubricEvaluation('), html.indexOf('async function runRubricEvaluation(') + 9000);
if (!/const spent = state\.lastLabAttempt;/.test(rr) || !/catch\(err\)\{ if\(spent\)\{ state\.lastLabAttempt = Object\.assign\(\{\}, spent, \{at: Date\.now\(\)\}\); refundLastLabAttempt\(\); \} throw err; \}/.test(rr))
  fails.push('a failed AI review no longer gives back the repeat attempt it spent');
if (fails.length) { console.error('AI error reason check FAILED:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('AI error reason check passed (a refusal with the server\'s reason shows it; a bare 403 keeps the sign-out advice; the gateway\'s refusal is named as the site\'s setup; a failed review gives back its attempt; the setup messages name this Worker and its keys).');
