// 🔒 The Intake Packet check's document-by-document points ("Every document in the packet extracted", "Each document
// correctly identified") stay hidden from the trainee until the Intake Training is over (Day 10's lesson open for them,
// or Day 9 finished); the % they see counts only the points shown. A facilitator always sees every point.
// Usage: node .github/scripts/intake-check-hidden.cjs http://localhost:8787/
const { chromium } = require('playwright');
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  page.on('pageerror', (e) => fail('page error: ' + e.message));
  await page.goto(process.argv[2] || 'http://localhost:8787/'); await page.waitForTimeout(1500);
  const ck = { at: '2026-12-20T10:00:00Z', pct: 75, docsRead: false, rules: [
    { id: 'link', label: 'Your corrected packet is linked and opens', pass: true },
    { id: 'folder', label: 'Saved in a subfolder named after your client', pass: true },
    { id: 'complete', label: 'Every document in the packet extracted', pass: false, detail: '2 documents missing' },
    { id: 'identified', label: 'Each document correctly identified', pass: null, detail: 'Pending' },
    { id: 'naming', label: 'Each document named INTAKE - Document (Your Name)', pass: true }] };
  const view = (who) => page.evaluate(({ ck, who }) => {
    Object.assign(state, who); const h = FTIntake.checkView(ck);
    return { docs: /Every document in the packet extracted|Each document correctly identified/.test(h), pct: (/ftis-ck-pct[^>]*>(\d+)%/.exec(h) || [])[1], count: /couldn.t be read|found in the packet/.test(h), naming: /named INTAKE - Document/.test(h) };
  }, { ck, who });
  const l10 = await page.evaluate(() => FTDayDecks.lessonOfDay(10));
  let v = await view({ traineeId: 'ina-take--b9', isAdmin: false, adminPreview: false, adminUnlockedDays: [], progress: {} });
  if (v.docs || v.count) fail(`a trainee still in the Intake Training sees the document check: ${JSON.stringify(v)}`);
  if (v.pct !== '100' || !v.naming) fail(`the trainee's % should count only the points shown (100), and keep the others: ${JSON.stringify(v)}`);
  v = await view({ traineeId: 'ina-take--b9', isAdmin: false, adminPreview: false, adminUnlockedDays: [l10], progress: {} });
  if (!v.docs || v.pct !== '75') fail(`once Day 10's lesson is open the trainee should see every point: ${JSON.stringify(v)}`);
  v = await view({ traineeId: '', isAdmin: true, adminPreview: false, adminUnlockedDays: [] });
  if (!v.docs || v.pct !== '75') fail(`the facilitator should always see every point: ${JSON.stringify(v)}`);
  // ✍️ the facilitator's manual override: points set by hand (✓/✗ over the automatic), a % by hand, a note — seen by the trainee too
  const ovView = (who, ov) => page.evaluate(({ ck, who, ov }) => { Object.assign(state, who); const h = FTIntake.checkView(ck, ov);
    return { pct: (/ftis-ck-pct[^>]*>(\d+)%/.exec(h) || [])[1], manual: /set by the facilitator/.test(h), note: /Recheck the DMV/.test(h), tag: /ftis-ov-tag/.test(h) }; }, { ck, who, ov });
  const admin = { traineeId: '', isAdmin: true, adminPreview: false, adminUnlockedDays: [] }, early = { traineeId: 'ina-take--b9', isAdmin: false, adminPreview: false, adminUnlockedDays: [], progress: {} };
  v = await ovView(admin, { rules: { complete: true, identified: true }, note: 'Recheck the DMV form.' });
  if (v.pct !== '100' || !v.manual || !v.note || !v.tag) fail(`points set by hand don't replace the automatic ones (100%, marked, with the note): ${JSON.stringify(v)}`);
  v = await ovView(admin, { rules: { naming: false } });
  if (v.pct !== '50') fail(`a point set to ✗ by hand isn't counted (2 of 4 met = 50%): ${JSON.stringify(v)}`);
  v = await ovView(admin, { pct: 88 });
  if (v.pct !== '88' || !v.tag) fail(`a % set by hand isn't the score: ${JSON.stringify(v)}`);
  v = await ovView(early, { pct: 88, note: 'Recheck the DMV form.' });
  if (v.pct !== '88' || !v.note) fail(`the trainee doesn't see the facilitator's score and note: ${JSON.stringify(v)}`);
  v = await ovView(admin, null);
  if (v.pct !== '75' || v.tag) fail(`no override should leave the automatic check as it is: ${JSON.stringify(v)}`);
  await b.close();
  if (failures.length) { console.error('✗ Intake check hidden test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('✓ Intake Packet check: the document-by-document points hidden from the trainee until the Intake Training is over; the facilitator sees them, and can override any point or the score');
})().catch((e) => { console.error('✗ Intake check hidden test FAILED:', e && e.stack || e); process.exit(1); });
