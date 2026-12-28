// ✓ Debrief Roundtable (js/ft-debrief.js): the section button sits right after 🧑‍🏫 Graders; every mock call and demo has
// a debrief in slides — the roundtable structure, the LEAP steps (Look back · Examine the impact · Acknowledge the
// competencies · Plan the leap forward), the competencies to self-rate, a Q&A whose answers stay hidden until asked —
// ← → move between slides, it opens on the activity open in Graders, and trainees never see it.
// Usage: NODE_PATH=…/node_modules node .github/scripts/debrief.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 950 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1000);
    // the data: every mock call and demo
    const data = await page.evaluate(() => (window.FT_DEBRIEFS || []).map(d => ({ id: d.id, kind: d.kind, acts: d.acts, comps: d.comps.length, qa: d.qa.length, L: d.L.length, E: d.E.length, A: d.A.length, P: d.P.length, why: d.why.length })));
    const acts = data.flatMap(d => d.acts);
    for (const a of ['reception-live', 'calendar-live', 'intake-live', 'intake-packet-demo', 'lor-demo', 'medlor-demo', 'lv-demo', 'settlement-demo'])
      if (!acts.includes(a)) fail(`no debrief for ${a}`);
    for (const d of data) if (d.comps < 4 || d.qa < 4 || !d.L || !d.E || !d.A || !d.P || !d.why || !/^(Mock Call|Demo)$/.test(d.kind)) fail(`debrief ${d.id} is incomplete: ${JSON.stringify(d)}`);
    // the section button, right after Graders
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.adminTab = 'graders'; goto('admin'); });
    await page.waitForSelector('.fms-sheet, .fms-tbl, .fms-guides', { timeout: 25000 }).catch(() => {});
    await page.evaluate(() => FTMockScores.act('lv-demo')); await page.waitForTimeout(600);
    const btns = await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent.trim()).filter(t => /^(🧑‍🏫 Graders|🗣 Debrief Roundtable)/.test(t)));
    if (btns.length < 2 || !/Graders/.test(btns[0]) || !/Debrief Roundtable/.test(btns[1])) fail(`the 🗣 Debrief Roundtable button isn't right after Graders: ${JSON.stringify(btns)}`);
    // opens on the activity open in Graders
    await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => /^🗣 Debrief Roundtable/.test(b.textContent.trim())).click(); });
    await page.waitForSelector('.fdb-slide', { timeout: 15000 });
    const sel = await page.$eval('.fdb-pick select', s => ({ v: s.value, groups: [...s.querySelectorAll('optgroup')].map(g => g.label + ':' + g.children.length) }));
    if (sel.v !== 'lv') fail(`it doesn't open on the activity open in Graders (LV demo): ${sel.v}`);
    if (sel.groups.length !== 2 || !/Mock Calls:3/.test(sel.groups[0]) || !/Demos:5/.test(sel.groups[1])) fail(`activities aren't grouped as mock calls and demos: ${JSON.stringify(sel.groups)}`);
    // full width: the roundtable spans the screen (not the admin pages' 1880px column)
    const wide = await page.evaluate(() => Math.round(document.querySelector('.fdb').getBoundingClientRect().width / window.innerWidth * 100));
    if (wide < 95) fail(`the Debrief Roundtable isn't full width (${wide}% of the window)`);
    // 9 slides: LEAP steps, the competencies, the Q&A
    const all = await page.evaluate(() => FTDebrief.slides(window.FT_DEBRIEFS.find(d => d.id === 'lv')).map(s => s.h || ''));
    if (all.length !== 9) fail(`expected 9 slides, got ${all.length}`);
    for (const re of [/structure/i, /LEAP/, /Look Back/, /Examine the Impact/, /Acknowledge the Competencies/, /Plan the Leap Forward/, /Q&amp;A/, /Close/])
      if (!all.some(h => re.test(h))) fail(`no slide for ${re}: ${JSON.stringify(all)}`);
    // (a slide is measured once it is laid out: no fit waiting on its timer, the fonts loaded (they refit it), and two
    // animation frames with nothing new to fit (the page's own scaling, js/ft-screen-fit.js, measures in a frame and may ask
    // for one more fit). A fixed short wait measured a slide still at its full 16:9 height on a busy CI runner)
    const settled = async () => {
      for (let n = 0; n < 50; n++) {
        await page.waitForFunction(() => !FTDebrief.fitting(), null, { timeout: 10000 });
        if (await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(!FTDebrief.fitting())))))) return;
      }
      fail('a Debrief slide never finished being fitted');
    };
    // one screen: every slide of every debrief, and ‹ Previous / Next › under it, seen without scrolling; type stays ≥ 16px
    for (const id of await page.evaluate(() => FT_DEBRIEFS.map(d => d.id))) {
      await page.evaluate(id => FTDebrief.pick(id), id); await settled();
      for (let i = 0; i < 9; i++) {
        await page.evaluate(i => FTDebrief.to(i), i); await settled();
        const r = await page.evaluate(() => { const sl = document.querySelector('.fdb-slide'), f = sl.querySelector('.fdb-fit'), k = sl.getBoundingClientRect().width / sl.offsetWidth, cs = getComputedStyle(sl);
          const bottom = Math.min(innerHeight, document.querySelector('main').getBoundingClientRect().bottom);
          return { ctl: Math.round(document.querySelector('.fdb-ctl').getBoundingClientRect().bottom), bottom: Math.round(bottom), over: Math.round(f.getBoundingClientRect().height / k - (sl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom))), px: Math.round(27 * parseFloat(f.style.zoom || 1)) }; });
        if (r.ctl > r.bottom || r.over > 3 || r.px < 16) { fail(`${id} slide ${i + 1} doesn't fit one screen: ${JSON.stringify(r)}`); break; }
      }
    }
    await page.evaluate(() => FTDebrief.pick('lv')); await page.waitForTimeout(150);
    // ← → move between slides
    await page.click('.fdb-head h3'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
    if (!/3 \/ 9/.test(await page.textContent('.fdb-n'))) fail('→ doesn\'t move to the next slide');
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(200);
    if (!/2 \/ 9/.test(await page.textContent('.fdb-n'))) fail('← doesn\'t move back');
    // the competencies to self-rate
    await page.evaluate(() => FTDebrief.to(5)); await page.waitForTimeout(200);
    const rows = await page.$$eval('.fdb-slide table tbody tr', r => r.length);
    if (rows < 4) fail(`the Acknowledge slide has no competency table (${rows} rows)`);
    // Q&A: answers hidden until asked
    await page.evaluate(() => FTDebrief.to(7)); await page.waitForTimeout(200);
    const q = await page.evaluate(() => ({ qs: document.querySelectorAll('.fdb-qa-i').length, shown: [...document.querySelectorAll('.fdb-qa-a')].filter(a => a.offsetParent).length }));
    if (q.qs < 4 || q.shown) fail(`Q&A should show its questions with the answers hidden: ${JSON.stringify(q)}`);
    await page.click('[data-qa="0"]'); await page.waitForTimeout(200);
    const after = await page.evaluate(() => [...document.querySelectorAll('.fdb-qa-a')].filter(a => a.offsetParent).length);
    if (after !== 1) fail(`👁 Show the answer doesn't reveal just that answer (${after})`);
    // notes
    await page.evaluate(() => FTDebrief.notes()); await page.waitForTimeout(150);
    if (!await page.$('.fdb-notes')) fail('🗒 Notes doesn\'t show the facilitator notes');
    // another activity
    await page.selectOption('.fdb-pick select', 'reception'); await page.waitForTimeout(200);
    if (!/1 \/ 9/.test(await page.textContent('.fdb-n')) || !/Reception/i.test(await page.textContent('.fdb-slide'))) fail('picking another activity doesn\'t open its debrief');
    // trainees never see it
    await page.evaluate(() => { state.isAdmin = false; goto('home'); }); await page.waitForTimeout(500);
    const seen = await page.evaluate(() => [...document.querySelectorAll('button')].some(b => /Debrief Roundtable/.test(b.textContent)));
    if (seen) fail('a trainee sees the Debrief Roundtable button');
    if (errs.length) fail('page errors: ' + errs.join(' | '));
  } catch (e) { fail('crashed: ' + e.message); }
  await browser.close();
  if (failures.length) { console.log('✗ Debrief Roundtable\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✓ Debrief Roundtable: 8 debriefs in slides, LEAP, competencies, Q&A, opens on the graded activity, admin only, full width, one screen per slide');
})();
