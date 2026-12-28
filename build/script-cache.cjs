// ⚡ Scripts a returning trainee's browser keeps, instead of asking about each one on every visit. Workers serves every file
// with "Cache-Control: max-age=0, must-revalidate", so each visit the browser asked the server about all ~90 scripts in
// index.html before the page could start (about 1.5–3 seconds on a typical connection, even with nothing changed).
//   - Each <script src="/js/<name>.js?v=<fingerprint>"> that build/script-versions.cjs stamped is copied to
//     v/<fingerprint>/js/<name>.js, and index.html loads it from there (still with its ?v=, which js/ft-day-decks.js and
//     js/ft-intake.js read to pass on).
//   - _headers lets browsers keep anything under /v/ for a year without asking: the address holds the file's fingerprint,
//     so a changed file has a new address and is fetched at once. Everything else (/js/... loaded by name, images, the
//     page itself) is served exactly as before.
//   - Run at every deploy, after build/script-versions.cjs (wrangler.json build.command). v/ is not committed (.gitignore).
//   - index.html as the build leaves it is never committed: a deploy's fresh copy has no v/, so its scripts would not exist.
//     --check (CI) fails if index.html already loads scripts from /v/, and so does the build if their copies aren't in v/,
//     which stops the deploy. A second build in the same folder (wrangler dev restarting) finds them and goes on.
// Usage: node build/script-cache.cjs           (copies the scripts into v/ and points index.html at them)
//        node build/script-cache.cjs --check   (changes nothing: lists what it would do)
//        node build/script-cache.cjs --undo    (points index.html back at /js/, as it is committed)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PAGE = path.join(ROOT, 'index.html'), check = process.argv.includes('--check');
const html = fs.readFileSync(PAGE, 'utf8');
const BUILT = /(<script\b[^>]*?\ssrc=")\/v\/([A-Za-z0-9]+)\/(js\/[^"?]+\.js)(\?v=[A-Za-z0-9]+")/g;
if (process.argv.includes('--undo')) {
  let k = 0; fs.writeFileSync(PAGE, html.replace(BUILT, (all, a, v, rel, z) => { k++; return `${a}/${rel}${z}`; }));
  console.log(`script-cache: ${k} scripts in index.html load from /js/ again`); process.exit(0);
}
const built = [...html.matchAll(BUILT)];
const lost = check ? built : built.filter((m) => !fs.existsSync(path.join(ROOT, 'v', m[2], m[3])));
if (lost.length) {
  console.error(`script-cache: index.html already loads ${built.length} scripts from /v/ (${lost[0][3]}${lost.length > 1 ? ' and others' : ''}), ` +
    (check ? 'which only the deploy\'s build writes' : 'and their copies are not in v/') +
    ': it was saved after a build. Run "node build/script-cache.cjs --undo", then commit index.html.');
  process.exit(1);
}
const missing = []; let n = 0;
const out = html.replace(/(<script\b[^>]*?\ssrc=")\/(js\/[^"?]+\.js)\?v=([A-Za-z0-9]+)(")/g, (all, a, rel, v, z) => {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) { missing.push(rel); return all; }
  if (!check) {
    const dest = path.join(ROOT, 'v', v, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  n++; return `${a}/v/${v}/${rel}?v=${v}${z}`;
});
if (missing.length) { console.error(`script-cache: no such file for ${missing.join(', ')}`); process.exit(1); }
if (check) { console.log(`script-cache: ${n} scripts in index.html would load from /v/<fingerprint>/`); process.exit(0); }
fs.writeFileSync(PAGE, out);
console.log(`script-cache: ${n} scripts in index.html now load from /v/<fingerprint>/${built.length ? `, and ${built.length} already did` : ''} (kept by browsers for a year)`);
