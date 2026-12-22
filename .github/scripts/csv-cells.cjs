// 🔒 No CSV the course writes can carry a formula: in every .csv download (Batch Sheet, Knowledge Check breakdown, Attendance,
//   Typing & Spelling, Trainee Questions, trainee feedback, Batch Folders records, the handouts, the batch archive), a cell that
//   starts with = + - @, a tab or a CR is written with a ' in front, so a trainee's name or answer like =HYPERLINK(…) opens in
//   Excel or Google Sheets as the text it is.
//   1. Every CSV cell quoter on the site (a function that doubles the " in a cell) also defuses a formula's first character.
//   2. Each one, run on a hostile cell, gives the ' in front, and leaves an ordinary cell as it was.
// Usage: node .github/scripts/csv-cells.cjs   (no server, no browser needed)
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const failures = []; const fail = (m) => failures.push(m);

const files = ['index.html', ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f),
  ...fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && f !== 'index.html')];
// a CSV cell quoter: `… = (v) => … .replace(/"/g, '""') …` on one line (each one on the site is written so)
const QUOTER = /(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*=\s*\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>\s*(\{[^\n]*?replace\(\/"\/g,\s*['"]""['"]\)[^\n]*?\};|`[^`\n]*replace\(\/"\/g,\s*['"]""['"]\)[^`\n]*`)/g;
let found = 0;
for (const f of files) {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of src.matchAll(QUOTER)) {
    found++;
    const line = src.slice(0, m.index).split('\n').length, where = `${f}:${line} (${m[1]})`;
    let fn; try { fn = new Function(m[2], m[3].startsWith('{') ? m[3].slice(1, -2) : 'return ' + m[3] + ';'); } catch (e) { fail(`${where}: couldn't read the quoter (${e.message})`); continue; }
    for (const bad of ['=HYPERLINK("http://x","click")', '+1+2', '-2+3', '@SUM(A1)', '\t=1', '\r=1']) {
      const out = String(fn(bad));
      if (!/^"'/.test(out)) fail(`${where} writes ${JSON.stringify(bad)} as ${JSON.stringify(out)}: a formula's first character must get a ' in front`);
    }
    const ok = String(fn('Ana "AJ" Cruz'));
    if (ok !== '"Ana ""AJ"" Cruz"') fail(`${where} changed an ordinary cell: ${JSON.stringify(ok)}`);
  }
}
if (found < 8) fail(`only ${found} CSV quoters found: the pattern no longer matches how the site writes them (expected 8 or more)`);
if (failures.length) { console.error('CSV cells test FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
console.log(`CSV cells test passed (${found} CSV cell quoters, every one writes a cell starting with = + - @ tab or CR as text).`);
