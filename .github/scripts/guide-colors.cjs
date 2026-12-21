// ✓ Demo Process Guide page (js/ft-demo-guides.js) is full width, and its editor: 🎨 Font color — swatches (LSH navy, orange, red, green, blue…) and
// a picker for any color color the selected text; 💾 Save keeps the color and it shows after a reload, and
// nothing but a plain color survives (a pasted style, a url() or a script in a style is dropped).
// Usage: NODE_PATH=…/node_modules node .github/scripts/guide-colors.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 950 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1000);
    await page.evaluate(async () => { await sharedSet('settings:demoguides', null); });
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.adminTab = 'demoguides'; goto('admin'); }); await page.waitForTimeout(1500);
    // (the 📘 page is full width: the guide spans the screen, not a 960px column)
    const wide = await page.evaluate(() => Math.round(document.querySelector('.card.fdg .fdg-doc').getBoundingClientRect().width / window.innerWidth * 100));
    if (wide < 90) fail(`the Demo Process Guide page isn't full width (${wide}% of the window)`);
    await page.selectOption('.fdg .fdg-pick', 'lv'); await page.waitForTimeout(300);
    await page.evaluate(() => FTDemoGuides.edit()); await page.waitForTimeout(300);
    const sw = await page.$$eval('.fdg-colors .fdg-sw[data-color]', b => b.map(x => x.title));
    if (sw.length < 6 || !sw.includes('LSH orange') || !sw.includes('Red')) fail(`the 🎨 Font color swatches are missing: ${JSON.stringify(sw)}`);
    if (!await page.$('.fdg-colors input[type=color]')) fail('no picker for any font color');
    // select the first step heading's text and color it red
    const sel = () => page.evaluate(() => { const h = document.querySelector('#fdgDoc h2'); const r = document.createRange(); r.selectNodeContents(h); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return h.textContent; });
    const head = await sel();
    await page.click('.fdg-colors .fdg-sw[title="Red"]'); await page.waitForTimeout(200);
    const red = await page.evaluate(() => { const sp = document.querySelector('#fdgDoc h2 span[style*="color"], #fdgDoc h2 font'); return sp ? getComputedStyle(sp).color : ''; });
    if (red !== 'rgb(198, 40, 40)') fail(`the Red swatch doesn't color the selected text (${red})`);
    // any color, from the picker
    await page.evaluate(() => { const p = document.querySelectorAll('#fdgDoc p')[0]; const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); FTDemoGuides.keepSel(); });
    await page.evaluate(() => FTDemoGuides.color('#00897b')); await page.waitForTimeout(200);
    // a pasted style that isn't a plain color doesn't survive
    await page.evaluate(() => { const d = document.getElementById('fdgDoc'); d.insertAdjacentHTML('beforeend', '<p><span style="color:red;background:url(https://x.test/a.png);position:fixed">kept red</span> <span style="color:expression(alert(1))">no color</span> <font color="#1565c0">font blue</font></p>'); });
    await page.evaluate(() => FTDemoGuides.save()); await page.waitForTimeout(1500);
    const saved = await page.evaluate(async () => { const v = await sharedGet('settings:demoguides'); return ((v && v.guides) || []).find(g => g.id === 'lv'); });
    const html = saved ? saved.html : '';
    if (!/<h2><span style="color: rgb\(198, 40, 40\);">/.test(html) && !/<h2><span style="color: (#c62828|rgb\(198, 40, 40\));?">/i.test(html)) fail(`💾 Save doesn't keep the red heading: ${html.slice(0, 200)}`);
    if (!/color: rgb\(0, 137, 123\)|color: #00897b/i.test(html)) fail('💾 Save doesn\'t keep a picked color');
    if (/url\(|position|expression|background/i.test(html)) fail('a pasted style other than a plain color survived');
    if (!/<span style="color: (red|rgb\(255, 0, 0\));?">kept red<\/span>/.test(html)) fail(`a pasted plain color isn't kept: ${(html.match(/.{40}kept red.{10}/) || [''])[0]}`);
    if (!/<span style="color: (rgb\(21, 101, 192\)|#1565c0);?">font blue<\/span>/i.test(html)) fail('a <font color> isn\'t turned into a colored span');
    if (/<font/i.test(html)) fail('a <font> tag is kept');
    // the color shows in view mode, after a reload
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1000);
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.adminTab = 'demoguides'; goto('admin'); }); await page.waitForTimeout(1500);
    await page.selectOption('.fdg .fdg-pick', 'lv'); await page.waitForTimeout(300);
    const shown = await page.evaluate(h => { const x = [...document.querySelectorAll('.fdg-doc h2 span')].find(s => s.textContent === h); return x ? getComputedStyle(x).color : ''; }, head);
    if (shown !== 'rgb(198, 40, 40)') fail(`the saved color doesn't show (${shown})`);
    if (errs.length) fail('page errors: ' + errs.join(' | '));
    await page.evaluate(async () => { await sharedSet('settings:demoguides', null); });
  } catch (e) { fail('crashed: ' + e.message); }
  await browser.close();
  if (failures.length) { console.log('✗ Guide font colors\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✓ Guide font colors: 🎨 swatches and any color, kept by 💾 Save and shown after a reload; only a plain color survives');
})();
