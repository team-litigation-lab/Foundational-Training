// 🔔 The updated Intake Packet not linked (js/ft-intake.js pkMissing): a trainee assigned a packet who hasn't linked their corrected
//   packet gets a notice on their 📚 Dashboard and a pop-up on signing in, each with 📦 Link my packet (#/intakepacket); from Day 8; Later keeps
//   the pop-up away for the day, the notice stays; once linked, neither shows; nor for a trainee with no packet assigned.
// Usage: NODE_PATH=…/node_modules node .github/scripts/intake-pk-notice.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  const put = (key, value) => page.evaluate(([key, value]) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(value) }) }), [key, value]);
  const get = (key) => page.evaluate(async (key) => JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).then(r => r.json())).value || 'null'), key);
  const seen = () => page.evaluate(() => ({ pop: (document.getElementById('ftisPkPop') || {}).innerText || '', notice: (document.querySelector('.ftis-pk-notice') || {}).innerText || '' }));
  const home = async (day) => { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500); await page.evaluate(d => { const p = FTNextStep.place; FTNextStep.place = () => ({ day: { day: d } }); goto('dashboard'); }, day || 9); await page.waitForTimeout(3500); };
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Elsa', 'Nolink', 'B100926');
    const id = await page.evaluate(() => state.traineeId);
    const rec = await get('trainee:' + id); rec.approved = true; await put('trainee:' + id, rec);
    await page.evaluate(() => { try { localStorage.removeItem('ft-pk-notice:' + state.traineeId); } catch (e) { } });
    // no packet assigned: nothing
    await home();
    let s0 = await seen();
    if (s0.pop || s0.notice) fail(`a trainee with no packet assigned was told to link one: ${JSON.stringify(s0)}`);
    // a packet assigned before Day 8: nothing yet
    await put('intakeassign:' + id, { packet: 3 });
    await home(5);
    let s = await seen();
    if (s.pop || s.notice) fail(`a trainee before Day 8 was told to link their packet: ${JSON.stringify(s)}`);
    // from Day 8, a packet assigned, no link: the notice and the pop-up, each with 📦 Link my packet
    await home();
    s = await seen();
    if (!/Packet 3/.test(s.notice) || !/Link my packet/.test(s.notice)) fail(`no 📚 Dashboard notice for the packet not linked: ${JSON.stringify(s)}`);
    if (!/Intake Packet/.test(s.pop) || !/Link my packet/.test(s.pop)) fail(`no pop-up for the packet not linked: ${JSON.stringify(s)}`);
    // 📦 Link my packet opens the activity where it is linked
    await page.evaluate(() => document.querySelector('#ftisPkPop .btn-navy').click()); await page.waitForTimeout(1500);
    if (await page.evaluate(() => state.view) !== 'intakepacket' || !(await page.evaluate(() => !!document.getElementById('ftisPkLink')))) fail('📦 Link my packet didn\'t open the packet\'s link box');
    // the pop-up once a day (Later), the notice until linked
    await home();
    s = await seen();
    if (s.pop) fail('the pop-up came back the same day after Later');
    if (!s.notice) fail('the 📚 Dashboard notice went away before the packet was linked');
    // linked: neither
    const dv = (await get('drive:' + id)) || { days: {} }; dv.intakePacket = 'https://drive.google.com/file/d/PKT/view'; dv.intakeFolder = 'https://drive.google.com/drive/folders/FLD'; await put('drive:' + id, dv);
    await page.evaluate(() => { try { localStorage.removeItem('ft-pk-notice:' + state.traineeId); } catch (e) { } });
    await home();
    s = await seen();
    if (s.pop || s.notice) fail(`still told to link a packet that is linked: ${JSON.stringify(s)}`);
    // 👁 facilitator view (admin or 👁 trainee view): the same page with the trainee's 🔗 / 📁 link boxes, shown inactive
    for (const k of ['adminPreview', 'isAdmin']) {
      const v = await page.evaluate(async (k) => { state[k] = true; goto('intakepacket'); await new Promise(r => setTimeout(r, 1500));
        const l = document.getElementById('ftisPkLink'), f = document.getElementById('ftisPkFolder');
        const out = { link: !!l, linkOff: !!(l && l.disabled), folder: !!f, look: !!document.querySelector('.ftis-pk-look') }; state[k] = false; return out; }, k);
      if (!v.link || !v.linkOff || !v.folder || !v.look) fail(`${k}: the facilitator doesn't see the trainee's packet link boxes: ${JSON.stringify(v)}`);
    }
  } catch (err) { fail(String(err && err.stack || err)); }
  await browser.close();
  if (failures.length) { console.error('FAIL\n' + failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
  console.log('Intake packet notice test passed (a trainee with a packet assigned and none linked is told on the 📚 Dashboard and in a pop-up, 📦 Link my packet opens where it is linked; Later keeps the pop-up away for the day; linked, or no packet, nothing).');
})();
