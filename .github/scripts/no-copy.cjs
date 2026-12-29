// 🛡 A trainee can't reproduce the course (js/lsh-no-copy.js, told who is signed in by js/lsh-no-copy-wire.js): signed in,
// the page carries a watermark with the trainee's name, and copying or right-clicking lesson text is refused, while typing
// and pasting into an answer box still work; a sample document opened in its own tab (ft/day10/docs/) is watermarked and
// can't be copied either. A trainer, and a trainer in 👁 Trainee view, have no watermark and can copy; signing out lifts it.
// Usage: NODE_PATH=…/node_modules node .github/scripts/no-copy.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';

(async () => {
    const failures = [];
    const fail = (m) => failures.push(m);
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    // what the page does with a copy / right-click on an element (true: the page refused it)
    const refused = (page, sel, type) => page.evaluate(([sel, type]) => {
        const el = document.querySelector(sel); if (!el) return null;
        const e = type === 'copy' ? new ClipboardEvent('copy', { bubbles: true, cancelable: true }) : new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        el.dispatchEvent(e); return e.defaultPrevented;
    }, [sel, type]);
    const mark = (page) => page.evaluate(() => {
        const m = document.getElementById('lsh-no-copy-mark');
        if (!m || !m.isConnected || getComputedStyle(m).display === 'none') return null;
        const bg = getComputedStyle(m).backgroundImage;
        return { text: decodeURIComponent(bg), clicks: getComputedStyle(m).pointerEvents };
    });
    try {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
        await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
        const page = await ctx.newPage();
        page.on('pageerror', (e) => fail(`page error: ${e.message}`));
        // 📄 a sample document opened in its own tab (no course state: the session kept in this browser says who it is)
        const docPage = async (p, asTrainee) => {
            await p.goto(BASE + 'ft/day10/docs/?doc=sample-lor', { waitUntil: 'load' });
            await p.waitForTimeout(400);
            const dm = await mark(p);
            if (asTrainee) {
                if (!dm || !/Marisol/.test(dm.text)) fail("a trainee's sample document (ft/day10/docs/) has no watermark with their name");
                if (await refused(p, 'h1', 'copy') !== true) fail("copying a sample document's text isn't refused for a trainee");
            } else {
                if (dm) fail('a trainer has the trainee watermark on a sample document');
                if (await refused(p, 'h1', 'copy') !== false) fail("a trainer can't copy a sample document's text");
            }
        };
        // signed out: the sign-in screen is not restricted
        await page.goto(BASE, { waitUntil: 'load' });
        await page.waitForTimeout(1500);
        if (await mark(page)) fail('the sign-in screen (nobody signed in) carries the trainee watermark');

        // 🎓 a trainee
        await signIn(page, 'Marisol', 'Quintero', 'B100926');
        // (approved by the trainer: the test server's store, then the page read afresh)
        await page.evaluate(async () => {
            const key = 'trainee:' + state.traineeId;
            const r = await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
            const j = await r.json().catch(() => ({}));
            let had = {}; try { had = JSON.parse((j && j.value) || 'null') || {}; } catch (e) {}
            const rec = Object.assign({}, had, { approved: true });
            await fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value: JSON.stringify(rec) }) });
        });
        await page.reload({ waitUntil: 'load' });
        await page.waitForFunction(() => typeof state !== 'undefined' && !!state.traineeId && !['login', 'pendingApproval'].includes(state.view), null, { timeout: 15000 });
        await page.waitForTimeout(800);
        let m = await mark(page);
        if (!m) fail('a signed-in trainee has no watermark on the page');
        else {
            if (!/Marisol/.test(m.text) || !/Quintero/.test(m.text)) fail(`the trainee's watermark doesn't carry their name (it reads: ${m.text.slice(0, 200)})`);
            if (m.clicks !== 'none') fail('the watermark takes the clicks meant for the page under it');
        }
        // a lesson: its text can't be copied or right-clicked
        await page.evaluate(() => goto('day', 1));
        await page.waitForTimeout(800);
        const lesson = '#app h1, #app h2, #app h3, #app p';
        if (await refused(page, lesson, 'copy') !== true) fail("copying a lesson's text isn't refused for a trainee");
        if (await refused(page, lesson, 'contextmenu') !== true) fail("right-clicking a lesson's text isn't refused for a trainee");
        if (!(await mark(page))) fail('the watermark is gone after the trainee opens a lesson');
        // a printed page shows none of the course; their own 🏅 My Performance prints (its 🖨 Print calls lshNoCopy.printOwn),
        // watermark and all, and printing is blank again once that print is over
        await page.emulateMedia({ media: 'print' });
        if (await page.evaluate(() => getComputedStyle(document.getElementById('app')).display) !== 'none') fail('a trainee printing the course gets it on paper');
        await page.emulateMedia({ media: 'screen' });
        await page.evaluate(() => goto('scorecard'));
        await page.waitForSelector('.sc-hero-acts button', { timeout: 10000 }).catch(() => {});
        await page.emulateMedia({ media: 'print' });
        const own = await page.evaluate(() => {
            const host = document.getElementById('app'), btn = document.querySelector('.sc-hero-acts button');
            const out = { btn: !!btn }, print0 = window.print;
            window.print = () => { const m = document.getElementById('lsh-no-copy-mark'); out.shown = getComputedStyle(host).display; out.mark = m ? getComputedStyle(m).display : 'none'; };
            if (btn) btn.click();
            window.print = print0; window.dispatchEvent(new Event('afterprint'));
            out.after = getComputedStyle(host).display;
            return out;
        });
        await page.emulateMedia({ media: 'screen' });
        if (!own.btn) fail("a trainee's 🏅 My Performance has no 🖨 Print button");
        else {
            if (!own.shown || own.shown === 'none') fail('a trainee printing their own My Performance page gets a blank page');
            if (own.mark === 'none') fail("a trainee's printed My Performance page has no watermark");
            if (own.after !== 'none') fail('after printing their My Performance page, printing the course is no longer blank for a trainee');
        }
        // the README says what the 🖨 Print above does (a trainee's own record prints; it doesn't print blank)
        if (/(scorecard|My Performance)[^.;]{0,40}prints (a )?blank/i.test(require('fs').readFileSync(require('path').join(__dirname, '../../README.md'), 'utf8'))) fail("README.md still says a trainee's own record prints blank");
        // the course's own drag-and-drop (draggable="true": the calendar's events, the inbox's mail rows) still drags; text doesn't
        const drags = await page.evaluate(() => {
            const d = document.createElement('div'); d.setAttribute('draggable', 'true'); d.innerHTML = '<span>event</span>'; document.getElementById('app').appendChild(d);
            const e = new DragEvent('dragstart', { bubbles: true, cancelable: true }); d.firstChild.dispatchEvent(e); d.remove(); return !e.defaultPrevented;
        });
        if (!drags) fail('the course\'s own drag-and-drop (draggable="true") is blocked for a trainee');
        const textDrag = await page.evaluate((sel) => { const e = new DragEvent('dragstart', { bubbles: true, cancelable: true }); document.querySelector(sel).dispatchEvent(e); return e.defaultPrevented; }, lesson);
        if (!textDrag) fail("dragging a lesson's text out isn't refused for a trainee");
        // an answer box: typing, selecting, copying and pasting inside it still work
        await page.evaluate(() => goto('notes'));
        await page.waitForTimeout(800);
        const BOX = '#app textarea:not([disabled]):not([readonly]), #app [contenteditable="true"]';
        const box = await page.$(BOX);
        if (!box) fail('no answer box (a textarea or the note editor) to type in on the trainee\'s My Notes page');
        else {
            await box.click();
            await box.fill('');
            await page.keyboard.type('Called the adjuster at 10');
            await page.keyboard.press('Control+A');
            await page.keyboard.press('Control+C');
            await page.keyboard.press('End');
            await page.keyboard.press('Control+V');
            const v = (await box.evaluate((el) => 'value' in el ? el.value : el.innerText)).trim();
            if (!/^Called the adjuster at 10/.test(v)) fail(`typing into an answer box doesn't work for a trainee (it holds "${v}")`);
            else if (v !== 'Called the adjuster at 10Called the adjuster at 10') fail(`copy and paste inside an answer box doesn't work for a trainee (it holds "${v}")`);
            if (await refused(page, BOX, 'copy') !== false) fail('copying inside an answer box is refused for a trainee');
        }
        // the Process Guide's page (its lesson opened for the test)
        await page.evaluate(() => { window.dayUnlocked = () => true; goto('guide'); });
        await page.waitForSelector('#pgPage', { timeout: 5000 }).catch(() => {});
        await page.click('#pgPage'); await page.keyboard.type('Save the intake packet');
        // clicking in the middle of text already in an editable box puts the cursor there (the click starts on the text, not on the box around it)
        const caretAfterClick = async (page, sel) => {
            await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) { el.blur(); getSelection().removeAllRanges(); el.style.scrollMarginTop = '300px'; el.scrollIntoView({ block: 'start', behavior: 'instant' }); } }, sel);
            await page.waitForTimeout(400);   // (below the page's own top bar, and settled before the place to click is measured)
            const at = await page.evaluate((sel) => {
                const el = document.querySelector(sel); if (!el) return null;
                const n = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode(); if (!n || n.length < 6) return null;
                const r = document.createRange(); r.setStart(n, 4); r.setEnd(n, 5); const b = r.getBoundingClientRect(); return { x: b.left + 1, y: b.top + b.height / 2 };
            }, sel);
            if (!at) return null;
            await page.mouse.click(at.x, at.y);
            return page.evaluate((sel) => { const s = getSelection(), el = document.querySelector(sel); return s.anchorNode && el.contains(s.anchorNode) && s.anchorNode.nodeType === 3 ? s.anchorOffset : -1; }, sel);
        };
        const caret = await caretAfterClick(page, '#pgPage');
        if (caret !== 4) fail(`clicking inside the Process Guide's text doesn't put the cursor there for a trainee (${caret})`);
        const doc1 = await ctx.newPage(); await docPage(doc1, true); await doc1.close();
        // signing out lifts it
        await page.evaluate(async () => { await logout(); });
        await page.waitForTimeout(800);
        if (await mark(page)) fail('the watermark stays after the trainee signs out');
        if (await refused(page, 'body', 'copy') !== false) fail('copying is still refused after the trainee signs out');

        // 🛡 a trainer: no watermark, copying works
        const page2 = await ctx.newPage();
        page2.on('pageerror', (e) => fail(`page error (trainer): ${e.message}`));
        await page2.goto(BASE, { waitUntil: 'load' });
        await page2.waitForFunction(() => typeof goto === 'function', null, { timeout: 15000 });
        await page2.evaluate(() => { state.isAdmin = true; goto('modules'); });   // (the test server has no admin password: open mode)
        await page2.waitForTimeout(800);
        await page2.evaluate(() => goto('day', 1));
        await page2.waitForTimeout(800);
        if (await mark(page2)) fail('a trainer has the trainee watermark');
        if (await refused(page2, lesson, 'copy') !== false) fail("a trainer can't copy a lesson's text");
        if (await refused(page2, lesson, 'contextmenu') !== false) fail("a trainer can't right-click a lesson's text");
        const doc2 = await ctx.newPage(); await docPage(doc2, false); await doc2.close();
        // ... and in 👁 Trainee view they stay unrestricted
        if (await page2.evaluate(() => typeof setAdminViewMode === 'function')) {
            await page2.evaluate(() => setAdminViewMode('trainee'));
            await page2.waitForTimeout(800);
            if (!(await page2.evaluate(() => !!state.adminPreview))) fail('👁 Trainee view did not open for the trainer');
            if (await mark(page2)) fail('a trainer in 👁 Trainee view has the trainee watermark');
            if (await refused(page2, lesson, 'copy') !== false) fail("a trainer in 👁 Trainee view can't copy a lesson's text");
        }
    } finally { await browser.close(); }
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('No-copy test passed (a trainee has their watermark and can\'t copy or right-click the lesson or a sample document, but types and pastes in an answer box; signed out, a trainer and 👁 Trainee view are unrestricted).');
})().catch((e) => { console.error(e); process.exit(1); });
