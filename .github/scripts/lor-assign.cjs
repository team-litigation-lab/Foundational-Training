// 📄 Assign LORs: a trainee is given a case (the 1P and 3P LORs) and a 🏥 medical facility (the MedLOR and the Lien Balance
// Verification), kept together in lorassign:<id>; the Portal's drafting tool is opened on them (?case=N&prov=<id>) and shows the
// trainee only what is assigned — no other document to choose (Training Portal simulators/drafting.js).
// Usage: node .github/scripts/lor-assign.cjs http://localhost:8787/
const { chromium } = require('playwright');
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  page.on('pageerror', (e) => fail('page error: ' + e.message));
  await page.goto(process.argv[2] || 'http://localhost:8787/'); await page.waitForTimeout(1500);
  // the facilitator: a case and a facility for one trainee, each kept when the other changes
  const r = await page.evaluate(async () => {
    const store = {}; window.sharedSet = async (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); return true; };
    window.sharedGetMany = async ks => ks.map(k => store[k] || null);
    window.ftActiveRoster = async () => [{ id: 'lea-ross--b9', name: 'Lea Ross', batch: 'B9' }];
    Object.assign(state, { isAdmin: true, traineeId: '', adminPreview: false });
    FTLorAdmin.html(); await new Promise(r => setTimeout(r, 300));
    const h = FTLorAdmin.html();
    await FTLorAdmin.set('lea-ross--b9', '3'); await FTLorAdmin.prov('lea-ross--b9', 'lyons-physical-therapy');
    const both = store['lorassign:lea-ross--b9'];
    await FTLorAdmin.set('lea-ross--b9', '5');
    const kept = store['lorassign:lea-ross--b9'];
    return { sel: /Medical facility for Lea Ross/.test(h) && /Lyons Physical Therapy/.test(h), both, kept, store };
  });
  if (!r.sel) fail('📄 Assign LORs has no facility list beside each trainee\'s case');
  if (!r.both || r.both.case !== 3 || r.both.prov !== 'lyons-physical-therapy') fail(`the case and the facility aren't kept together: ${JSON.stringify(r.both)}`);
  if (!r.kept || r.kept.case !== 5 || r.kept.prov !== 'lyons-physical-therapy') fail(`changing the case lost the facility: ${JSON.stringify(r.kept)}`);
  // the trainee: the tool opens on their case and their facility, whichever letter opens it
  const urls = await page.evaluate(async (rec) => {
    window.sharedGet = async k => k === 'lorassign:lea-ross--b9' ? rec : null;
    Object.assign(state, { isAdmin: false, adminPreview: false, traineeId: 'lea-ross--b9' });
    const got = []; window.LSHToolLinks = { ticketed: u => { got.push(u); return new Promise(() => {}); } };
    await lshOpenPortalDrafting(); await lshOpenPortalDrafting('medlor'); await lshOpenPortalDrafting('lienbv');
    return got;
  }, r.kept);
  if (urls.length !== 3 || !urls.every(u => /[?&]case=5\b/.test(u) && /[?&]prov=lyons-physical-therapy\b/.test(u)) || !/kind=medlor/.test(urls[1]) || !/kind=lienbv/.test(urls[2]))
    fail(`the drafting tool isn't opened on the trainee's case and facility: ${JSON.stringify(urls)}`);
  await b.close();
  if (failures.length) { console.error('✗ Assign LORs test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('✓ Assign LORs: a case and a medical facility per trainee, kept together; the Portal\'s drafting tool opens on them (only the assigned documents)');
})().catch((e) => { console.error('✗ Assign LORs test FAILED:', e && e.stack || e); process.exit(1); });
