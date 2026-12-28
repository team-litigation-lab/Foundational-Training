// 🛡 A failed read is never taken for "no record yet": when the server can't answer (a 503, a dropped connection) as a trainee
//   opens their 📋 Task Tracker page (js/ft-drive.js), the page doesn't show their Drive links as empty, and the day's links
//   they submit next don't write an empty record over the six links and the earlier days they saved before. The page reads
//   the record again once the server answers, and the save keeps everything. The same for ✍️ Process Questions
//   (js/ft-process.js): with their answer sheets' read failed, the page says it couldn't load them, rather than showing
//   empty sheets whose first answer typed would be saved over every other sheet. And for the 🎧 Transcription Activity
//   (js/ft-transcribe.js): its minutes aren't shown blank, to be saved over the ones already written; and for the 🎧 Call
//   Listening log (js/ft-listening.js): a recording's log saved after a failed read doesn't drop every other log; and for the
//   📄 assessments answered on the platform (js/ft-assess.js): the form waits for the answers, so one typed can't be saved over
//   the other assessments' answers; and for the 🟢 Practice Sessions (js/ft-sessions.js): a session started after a failed read
//   doesn't write over the runs already saved. Day 8's 📦 Intake Packet link and document links (js/ft-intake.js), saved into
//   the same drive:<id> record, aren't saved over it after a failed read either.
// Usage: NODE_PATH=…/node_modules node .github/scripts/failed-read-keeps.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const BATCH = 'B020325';
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  const put = (key, value) => page.evaluate(([key, value]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value) }) }), [key, value]);
  const get = key => page.evaluate(async key => JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).then(r => r.json())).value || 'null'), key);
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
  await signIn(page, 'Rhea', 'Keeper', BATCH);
  const id = await page.evaluate(() => state.traineeId);
  if (!id) fail('the trainee did not sign in');
  const r0 = await get('trainee:' + id); r0.approved = true; await put('trainee:' + id, r0);
  // the trainee's Drive links, saved before: the tracker, the Monitoring Sheet, and an earlier day's outputs
  await put('drive:' + id, { tracker: 'https://docs.google.com/spreadsheets/d/KEEPTRACKER123456/edit', monitor: 'https://docs.google.com/document/d/KEEPMONITOR123456/edit',
    days: { '2025-02-03': { links: [{ label: 'Typing Test', url: 'https://drive.google.com/file/d/KEEPDAY1/view' }], submittedAt: '2025-02-03T20:00:00Z' } } });

  // the server can't answer the Drive record's read just now, from the moment the page opens
  const hit = route => (route.request().postData() || '').includes('drive:' + id);
  const down = route => hit(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', down); await page.route('**/api/storage/get', down);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(() => goto('tracker')); await page.waitForTimeout(2500);
  const fill = (url) => page.evaluate(url => { const r = document.querySelector('#fdrLinks .fdr-link'); if (!r) return false; r.querySelector('.fdr-label').value = 'Spelling Test'; r.querySelector('.fdr-url').value = url; return true; }, url);
  // (the trainee submits the day's links on what the page shows)
  if (await fill('https://drive.google.com/file/d/FIRSTTRY/view')) { await page.evaluate(() => FTDrive.saveDay()); await page.waitForTimeout(1200); }
  // the server answers again: the page reads the record again, and the day's links the trainee submits keep the rest
  await page.unroute('**/api/storage/get-many', down); await page.unroute('**/api/storage/get', down);
  await page.waitForFunction(() => !!document.querySelector('#fdrLinks .fdr-url'), null, { timeout: 30000 }).catch(() => fail('the page didn\'t read the links again once the server answered'));
  await fill('https://drive.google.com/file/d/NEWDAYLINK/view');
  await page.evaluate(() => FTDrive.saveDay()); await page.waitForTimeout(1200);
  const after = JSON.stringify(await get('drive:' + id) || {});
  for (const k of ['KEEPTRACKER123456', 'KEEPMONITOR123456', 'KEEPDAY1']) if (!after.includes(k)) fail(`submitting the day's links after a failed read lost ${k}: ${after.slice(0, 200)}`);

  // ✍️ Process Questions: answers on another lesson's sheet, and the server can't answer the read as the trainee opens them
  const sets = await page.evaluate(() => { const a = ftKcQuestions(1).map(x => x.set.id), b = ftKcQuestions(2).map(x => x.set.id); return { one: a[0], two: b[0] }; });
  await put('process:' + id, { v: 1, sets: { [sets.two]: { answers: ['KEEP-ANSWER: my answer to the first question'], submittedAt: '', updatedAt: '2025-02-04T10:00:00Z' } } });
  const hitP = route => (route.request().postData() || '').includes('process:' + id);
  const downP = route => hitP(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', downP); await page.route('**/api/storage/get', downP);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(() => { goto('process'); if (window.FTProcess && FTProcess.openLesson) FTProcess.openLesson(1); }); await page.waitForTimeout(2000);
  const box = await page.$('main textarea[oninput*="FTProcess.set"]:not([readonly])');
  if (box) { await box.fill('A new answer typed while the read had failed'); await page.waitForTimeout(1800); fail('with the read of the answer sheets failed, the page showed empty sheets to type in'); }
  else if (!/couldn.t load your answers/i.test(await page.evaluate(() => (document.querySelector('main') || {}).innerText || ''))) fail('with the read of the answer sheets failed, the page didn\'t say it couldn\'t load them');
  await page.unroute('**/api/storage/get-many', downP); await page.unroute('**/api/storage/get', downP);
  const proc = JSON.stringify(await get('process:' + id) || {});
  if (!proc.includes('KEEP-ANSWER')) fail('an answer typed after a failed read wrote over the trainee\'s other answer sheets: ' + proc.slice(0, 200));

  // 🎧 the Transcription Activity: the minutes of the second recording written, and the read fails as the trainee opens it
  await put('transcribe:' + id, { v: 1, r: { 2: { f: {}, file: '', link: '', report: 'KEEP-MINUTES: Hi Atty. Magdalena, the second call', startedAt: '2025-02-04T10:00:00Z', updatedAt: '2025-02-04T10:30:00Z' } } });
  const hitT = route => (route.request().postData() || '').includes('transcribe:' + id);
  const downT = route => hitT(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', downT); await page.route('**/api/storage/get', downT);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(() => goto('transcribe')); await page.waitForTimeout(2000);
  const field = await page.$('main textarea[oninput*="FTTranscribe"]:not([disabled]), main input[oninput*="FTTranscribe"]:not([disabled])');
  if (field) { await field.fill('typed while the read had failed'); await page.waitForTimeout(1800); fail('with the read of the transcription failed, the page showed it blank to type in'); }
  await page.unroute('**/api/storage/get-many', downT); await page.unroute('**/api/storage/get', downT);
  const tr = JSON.stringify(await get('transcribe:' + id) || {});
  if (!tr.includes('KEEP-MINUTES')) fail('typing after a failed read wrote over the trainee\'s transcription: ' + tr.slice(0, 200));
  await page.waitForFunction(() => !!document.querySelector('main [oninput*="FTTranscribe"]'), null, { timeout: 30000 }).catch(() => fail('the Transcription Activity didn\'t load once the server answered'));

  // 🎧 Call Listening: a recording already logged, and the read fails as the trainee opens the log
  await put('listening:' + id, { logs: { intake: { 2: { who: 'Potential client', purpose: 'KEEP-LOG: a new dog bite case', handled: 'x'.repeat(70), phrase: 'Thank you for calling', better: 'y'.repeat(30), at: '2025-02-04T10:00:00Z' } } } });
  const hitL = route => (route.request().postData() || '').includes('listening:' + id);
  const downL = route => hitL(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', downL); await page.route('**/api/storage/get', downL);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(() => goto('listening')); await page.waitForTimeout(2000);
  const lnSave = await page.$('main button[onclick*="FTListen.save("]');
  if (lnSave) { await page.evaluate(() => { const i = document.querySelector('main [id^="ln_"]'); if (i && i.tagName !== 'SELECT') i.value = 'typed while the read had failed'; }); await lnSave.click(); await page.waitForTimeout(1500);
    fail('with the read of the listening log failed, the page showed it empty to save'); }
  // (a save started some other way, the Day 3 deck's pop-up, finds no record to write either)
  await page.evaluate(() => FTListen.save('intake', 1).catch(() => {})); await page.waitForTimeout(1200);
  await page.unroute('**/api/storage/get-many', downL); await page.unroute('**/api/storage/get', downL);
  const ln = JSON.stringify(await get('listening:' + id) || {});
  if (!ln.includes('KEEP-LOG')) fail('a log saved after a failed read wrote over the trainee\'s other logs: ' + ln.slice(0, 200));
  await page.waitForFunction(() => !!document.querySelector('main button[onclick*="FTListen.save("]'), null, { timeout: 30000 }).catch(() => fail('the Call Listening log didn\'t load once the server answered'));

  // 📄 the assessments: one answered and graded, and the read fails as the trainee opens another
  const AUTO = '11K7q6M8-mbtOU9OYA6wGe-vAKU6HKq6C', TERMS = '14sz5f3HTQKmryc7Upvlc6qua008rPnmw';
  await put('assess:' + id, { v: 1, docs: { [AUTO]: { answers: { s1: 'KEEP-ASSESS: bodily injury liability' }, updatedAt: '2025-02-04T10:00:00Z' } } });
  const hitA = route => (route.request().postData() || '').includes('assess:' + id);
  const downA = route => hitA(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', downA); await page.route('**/api/storage/get', downA);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  const drawA = () => page.evaluate(doc => { const m = document.querySelector('main'); if (m) m.innerHTML = FTAssess.html(doc); }, TERMS);
  await drawA(); await page.waitForTimeout(1500); await drawA();
  const aSel = 'main input[oninput*="FTAssess.set"], main textarea[oninput*="FTAssess.set"]';
  const aBox = await page.$(aSel);
  if (aBox) { await aBox.fill('typed while the read had failed'); await page.waitForTimeout(1500); fail('with the read of the assessments failed, the form was shown blank to answer'); }
  await page.evaluate(doc => FTAssess.set(doc, 'm1', 'set while the read had failed'), TERMS); await page.waitForTimeout(1500);
  await page.unroute('**/api/storage/get-many', downA); await page.unroute('**/api/storage/get', downA);
  const as = JSON.stringify(await get('assess:' + id) || {});
  if (!as.includes('KEEP-ASSESS')) fail('an answer typed after a failed read wrote over the trainee\'s other assessments: ' + as.slice(0, 200));
  await page.waitForTimeout(9000); await drawA(); await page.waitForTimeout(2000); await drawA();
  if (!(await page.$(aSel))) fail('the assessment didn\'t load once the server answered');

  // 🟢 Practice Sessions: a run already handed in, and the read fails as the trainee opens a session
  await put('sessions:' + id, { v: 1, runs: { 'calendaring|-': { answers: { notes: 'KEEP-RUN: booked for Tuesday' }, attempts: 1, startedAt: '2025-02-04T10:00:00Z', submittedAt: '2025-02-04T10:40:00Z' } } });
  const hitS = route => (route.request().postData() || '').includes('sessions:' + id);
  const downS = route => hitS(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', downS); await page.route('**/api/storage/get', downS);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(() => FTSessions.open('intake')); await page.waitForTimeout(2000);
  await page.evaluate(() => FTSessions.start('intake')); await page.waitForTimeout(1500);
  await page.unroute('**/api/storage/get-many', downS); await page.unroute('**/api/storage/get', downS);
  const ses = JSON.stringify(await get('sessions:' + id) || {});
  if (!ses.includes('KEEP-RUN')) fail('a Practice Session started after a failed read wrote over the runs already saved: ' + ses.slice(0, 200));

  // 📦 Day 8's Intake Packet link, saved into drive:<id> while its read fails
  const hitI = route => (route.request().postData() || '').includes('drive:' + id);
  const downI = route => hitI(route) ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' }) : route.fallback();
  await page.route('**/api/storage/get-many', downI); await page.route('**/api/storage/get', downI);
  await page.evaluate(async () => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-9999px';
    box.innerHTML = '<input id="ftisPkLink" value="https://docs.google.com/document/d/PACKETLINK123/edit"><input id="ftisPkFolder" value=""><button id="ftisPkBtn"></button>';
    document.body.appendChild(box); try { await FTIntake.savePacketLink(document.getElementById('ftisPkBtn')); } catch (e) {} box.remove(); });
  await page.evaluate(async () => { const box = document.createElement('div'); box.className = 'ftis-dedit'; box.style.cssText = 'position:fixed;left:-9999px';
    box.innerHTML = '<input data-doc="0" value="https://docs.google.com/document/d/DOCLINK123/edit"><button id="ftisDocBtn"></button>';
    document.body.appendChild(box); try { await FTIntake.docsSave(document.getElementById('ftisDocBtn')); } catch (e) {} box.remove(); });
  await page.waitForTimeout(800);
  await page.unroute('**/api/storage/get-many', downI); await page.unroute('**/api/storage/get', downI);
  const dv = JSON.stringify(await get('drive:' + id) || {});
  if (!dv.includes('KEEPTRACKER123456')) fail('a Day 8 packet or document link saved after a failed read wrote over the trainee\'s Drive links: ' + dv.slice(0, 200));

  await browser.close();
  if (failures.length) { console.log('✗ Failed read test\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✓ A failed read of the trainee\'s Drive links shows no empty form, is read again, and the next save keeps every link; a failed read of the answer sheets, the transcription, the listening log, the assessments or the Practice Sessions writes nothing over them');
})().catch(e => { console.log('✗ threw: ' + (e && e.stack || e)); process.exit(1); });
