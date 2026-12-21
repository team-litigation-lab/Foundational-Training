/* ============================================================
   📘 DEMO PROCESS GUIDES (🛡 Admin Master Control → 📘 Demo Process Guides) — facilitators only
   ------------------------------------------------------------
   The step-by-step guides a facilitator follows to run a demo in Smart Advocate (the first one: Sending MEDLOR Demo, from the
   training team's "Smart Advocate Demo Process Guide"), shown in full on the page and editable in place: ✏️ Edit, change the
   text, add a step, paste or insert a screenshot, 💾 Save. ➕ New guide adds another; ⬇ Word downloads one as a .doc.
   settings:demoguides = {guides: [{id, title, html, by, at}], by, at} — written and read by admins only (it isn't in the
   Worker's PUBLIC_READ list, so a trainee can't read it). Until a facilitator saves, the built-in guide below is shown.
   ============================================================ */
(function(){
"use strict";
const KEY = "settings:demoguides";
const DEFAULT_HTML = "<h1>Sending MEDLOR Demo</h1>\n<p>This comprehensive step-by-step guide outlines the standard operating procedure for navigating Smart Advocate (SA), identifying medical provider tasks, checking special instructions or lien holders, drafting the Medical Letter of Representation (MedLOR), updating HIPAA authorization forms, merging PDF packages, enforcing strict naming conventions, and performing accurate uploading, linking, and transmission operations.</p>\n<h2>Step 1: Check Tasks in Smart Advocate</h2>\n<ol>\n<li>Navigate to the <strong>Tasks</strong> tab on the left-hand menu within the active case.</li>\n<li>Locate the assigned task (e.g., <strong>BILLS &amp; RECORDS</strong>).</li>\n</ol>\n<p>Review task details, due date, status, and assigned personnel (e.g., <strong>BILLS &amp; RECORDS</strong>).</p>\n<p><img src=\"/img/demo-guide/image4.webp\" alt=\"Smart Advocate screenshot\"></p>\n<h2>Step 2: Verify Contact &amp; Case Information</h2>\n<ol start=\"3\">\n<li>Open the contact summary card to confirm the plaintiff/client details (e.g., John Test Doe).</li>\n</ol>\n<p>Verify primary contact address, phone number, email address, date of birth (DOB), Social Security Number (SSN), and Date of Loss (DOL).</p>\n<p><img src=\"/img/demo-guide/image8.webp\" alt=\"Smart Advocate screenshot\"></p>\n<p><img src=\"/img/demo-guide/image7.webp\" alt=\"Smart Advocate screenshot\"></p>\n<p>Same with Plaintiff</p>\n<h2>Step 3: Copy Task Details &amp; Identify Provider</h2>\n<ol start=\"4\">\n<li>Open the <strong>Edit Task</strong> modal to read the complete description.</li>\n</ol>\n<p>Copy the task instructions into Notepad to avoid revisiting the modal, noting the specific medical provider named (e.g., Nevada Personal Injury Management - Dr. Steven Olenchak).</p>\n<p><img src=\"/img/demo-guide/image1.webp\" alt=\"Smart Advocate screenshot\"></p>\n<h2>Step 4: Search Medical Provider Contact Card &amp; Check Lien Holder Instructions</h2>\n<ol start=\"5\">\n<li>Search for the provider in the Contacts section and open their Organization contact card.</li>\n<li>Review <strong>Contact Comments</strong> for special billing, disbursement, or mailing instructions (e.g., checks to MSO, specific lien handling).</li>\n</ol>\n<p>Verify primary office addresses, phone numbers, and request email/fax details.</p>\n<p><img src=\"/img/demo-guide/image2.webp\" alt=\"Smart Advocate screenshot\"></p>\n<h2>Step 5: Access Medical Providers &amp; Visits Tab</h2>\n<ol start=\"7\">\n<li>Navigate to the <strong>Meds</strong> section from the left menu.</li>\n</ol>\n<p>Locate the provider entry under <strong>Medical Providers</strong> (noting that the MEDS section is under <strong>GENERAL</strong>) and check existing visits and request log comments.</p>\n<p><img src=\"/img/demo-guide/image3.webp\" alt=\"Smart Advocate screenshot\"></p>\n<h2>Step 6: Review Medical Bills &amp; Lien Holder Details</h2>\n<ol start=\"8\">\n<li>Scroll to the <strong>Medical Bills</strong> section to view posted DOS, bill amounts, and balance amounts.</li>\n<li>Open the <strong>Add/Edit Bill</strong> window to inspect lien holder details, reduction request contacts, and doctor-specific fax numbers.</li>\n</ol>\n<p>Save updates once all bill request logs and provider information have been properly documented.</p>\n<p><img src=\"/img/demo-guide/image5.webp\" alt=\"Smart Advocate screenshot\"></p>\n<p><img src=\"/img/demo-guide/image6.webp\" alt=\"Smart Advocate screenshot\"></p>\n<h2>Step 7: Draft MedLOR &amp; Update HIPAA Authorization Form</h2>\n<ol start=\"10\">\n<li>Open the designated MedLOR template and update client demographic information, date of accident, and requested date ranges (e.g., DOL to present).</li>\n<li>Tick appropriate checkboxes for requested items (e.g., medical records, unsworn declaration of custodian of records, initial evaluations) while excluding itemized bills unless specifically requested.</li>\n<li>Fill in HIPAA form fields using standard text font (e.g., Arial MT 10pt), setting <strong>Relationship to Patient</strong> as <strong>Self</strong> and confirming signature authorization dates.</li>\n</ol>\n<h2>Step 8: Document Merging &amp; Naming Conventions</h2>\n<ol start=\"13\">\n<li>Use a PDF editor (e.g., Nitro Pro) to merge documents into a single file with MedLOR positioned on page 1, followed by the Unsworn COR and HIPAA form.</li>\n<li>Apply standard naming convention format: <strong>MED - Lien Holder(Medical Provider) - MedLOR with Unsworn COR and HIPAA mm.dd.yy (va’s first name)</strong>.</li>\n<li>For NPIM doctors, explicitly specify the doctor's name in the lien holder/provider parentheses.</li>\n</ol>\n<h2>Step 9: Smart Advocate Uploading, Linking &amp; Task Reporting</h2>\n<ol start=\"16\">\n<li>Upload the final combined PDF to the <strong>Documents</strong> tab, setting properties: Direction: <strong>Outgoing</strong>, Category/Subcategory: <strong>Medical/meds</strong>, Folder: <strong>Meds</strong>, From: <strong>OUR FIRM</strong>, To: <strong>Medical Provider</strong>.</li>\n<li>Copy internal link from <strong>Email/Share Link</strong>, add a copy of the document to the <strong>Meds</strong> tab, and post a report note in the <strong>Notes</strong> tab hyperlinking the document filename.</li>\n<li>Update the <strong>Tasks</strong> tab entry with standard proforma notes and attach the uploaded document copy.</li>\n</ol>\n<h2>Step 10: Request Transmission via Email/Fax</h2>\n<ol start=\"19\">\n<li>Format email subject line: <strong>[Client Name] - [Lien Holder(Medical Provider)] - Request for Medical Bills and Records</strong>.</li>\n</ol>\n<p>For fax transmission via MetroFax, format recipient as <strong>+1[10-digit number]@metrofax.com</strong> (removing dashes) and manually include VA signature block below closing.</p>\n";
// (📘 one guide per graded demo, js/ft-demo-guides-data.js; the MedLOR one is the training team's own document, with the
// Day 14 deck's reminders added)
const DATA = window.FT_DEMO_GUIDES || {list: [{id: "medlor", title: "Sending MEDLOR Demo", acts: ["medlor-demo", "medlor-recorded-demo"], mins: 105}]};
const DEFAULTS = DATA.list.map(g => Object.assign({}, g, g.id === "medlor" ? {html: DEFAULT_HTML + (DATA.medlorAdd || "")} : {}));
const G = {v: null, loaded: false, busy: false, cur: "", edit: false, side: "", sideAct: "", sideTop: 0};
const e = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const isAdmin = () => typeof state === "object" && !!state.isAdmin && !state.adminPreview;
const here = () => typeof state === "object" && state.view === "admin" && state.adminTab === "demoguides";
const redraw = () => { if(here() && typeof render === "function") render(); };
const say = m => { if(typeof toast === "function") toast(m); };
// the guides: each built-in one (its saved copy if a facilitator edited it, unless deleted), then the facilitators' own
// (guides taken out of the list: a facilitator's saved copy of one doesn't come back as an "Other guide")
const RETIRED = ["bills-records"];
const guides = () => {
  const saved = G.v && Array.isArray(G.v.guides) ? G.v.guides : [], gone = new Set(G.v && Array.isArray(G.v.removed) ? G.v.removed : []);
  // (a saved copy that is only the original MedLOR document, as first saved, isn't an edit: the built-in one has more)
  const base = DEFAULTS.filter(d => !gone.has(d.id)).map(d => { const s = saved.find(x => x.id === d.id && x.html !== DEFAULT_HTML); return s ? Object.assign({}, d, s) : d; });
  const list = base.concat(saved.filter(x => !DEFAULTS.some(d => d.id === x.id) && !RETIRED.includes(x.id)).map(x => Object.assign({group: "Other guides"}, x)));
  return list.length ? list : DEFAULTS;
};
// (the guide for a Graders activity: the one listing it, else one whose title shares its subject)
const guideFor = act => { if(!act) return null; const l = guides(); return l.find(g => (g.acts || []).includes(act)) || null; };
// 📂 the dropdown, grouped by module
function picker(cur, on, attrs){
  const groups = []; guides().forEach(g => { const k = g.group || "Other guides"; let x = groups.find(y => y.k === k); if(!x) groups.push(x = {k, l: []}); x.l.push(g); });
  return `<select class="fdg-pick" aria-label="Demo Process Guide" ${attrs || ""} onchange="${on}(this.value)">${groups.map(x => `<optgroup label="${e(x.k)}">${x.l.map(g => `<option value="${e(g.id)}" ${g.id === cur ? "selected" : ""}>📘 ${e(g.title)}</option>`).join("")}</optgroup>`).join("")}</select>`;
}
// (🎨 the font colors offered in the editor: LSH navy and orange first; ⌫ Format takes a color off again)
const COLORS = [["#1B1E2E", "Black"], ["#1E2340", "LSH navy"], ["#DB8437", "LSH orange"], ["#C62828", "Red"], ["#2E7D32", "Green"], ["#1565C0", "Blue"], ["#6A1B9A", "Purple"], ["#5A6080", "Gray"]];
const curGuide = () => guides().find(g => g.id === G.cur) || guides()[0];

// (🧹 what a guide may hold: the formatting the editor makes — headings, paragraphs, lists, bold, links, tables and
// images — nothing that runs; a pasted page's styles, scripts and handlers are dropped)
const OK_TAGS = new Set(["H1", "H2", "H3", "H4", "P", "BR", "HR", "UL", "OL", "LI", "B", "STRONG", "I", "EM", "U", "S", "A", "IMG", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "BLOCKQUOTE", "CODE", "PRE", "SPAN", "DIV", "SUB", "SUP", "MARK"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "LINK", "META", "FORM", "INPUT", "BUTTON", "TEXTAREA", "SELECT", "SVG", "MATH", "TEMPLATE", "NOSCRIPT"]);
const okUrl = (u, img) => { u = String(u || "").trim(); return /^(https?:|mailto:|\/(?!\/)|#)/i.test(u) || (img && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(u)); };
// (🎨 the one style a guide keeps: a text color on a <span>, a plain hex, rgb() or color name; anything else is dropped)
const okColor = v => { v = String(v || "").trim(); return /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(,\s*[\d.]+\s*)?\)|[a-z]{3,20})$/i.test(v) && !/^(inherit|initial|unset|revert|currentcolor|transparent)$/i.test(v) ? v : ""; };
const colorOnly = el => { const col = okColor(el.style && el.style.color); el.removeAttribute("style"); if(col) el.style.color = col; else if(!el.attributes.length) el.replaceWith(...el.childNodes); };
function clean(html){
  const box = document.createElement("div"); box.innerHTML = String(html || "");
  const walk = n => { [...n.childNodes].forEach(c => {
    if(c.nodeType === 8){ c.remove(); return; }
    if(c.nodeType !== 1) return;
    if(DROP.has(c.tagName)){ c.remove(); return; }
    if(c.tagName === "FONT"){ const sp = document.createElement("span"), col = okColor(c.getAttribute("color") || (c.style && c.style.color)); if(col) sp.style.color = col; sp.append(...c.childNodes); c.replaceWith(sp); walk(sp); colorOnly(sp); return; }
    walk(c);
    if(!OK_TAGS.has(c.tagName)){ c.replaceWith(...c.childNodes); return; }
    [...c.attributes].forEach(a => { const n_ = a.name.toLowerCase();
      const keep = (c.tagName === "A" && n_ === "href" && okUrl(a.value)) || (c.tagName === "IMG" && n_ === "src" && okUrl(a.value, true)) || (c.tagName === "IMG" && n_ === "alt")
        || (c.tagName === "OL" && n_ === "start" && /^\d{1,3}$/.test(a.value)) || ((c.tagName === "TD" || c.tagName === "TH") && /^(colspan|rowspan)$/.test(n_) && /^\d{1,2}$/.test(a.value));
      if(!keep && !(n_ === "style" && c.tagName === "SPAN")) c.removeAttribute(a.name); });
    if(c.tagName === "SPAN") colorOnly(c);
    if(c.tagName === "A"){ c.setAttribute("target", "_blank"); c.setAttribute("rel", "noopener"); }
    if(c.tagName === "IMG" && !c.getAttribute("src")) c.remove(); }); };
  walk(box); return box.innerHTML;
}

async function load(){
  try{ const v = typeof sharedGet === "function" ? await sharedGet(KEY) : null; G.v = v && (Array.isArray(v.guides) || Array.isArray(v.removed)) ? v : null; }catch(err){ G.v = null; }
  G.loaded = true; redraw();
}
async function save(list, msg){
  G.busy = true; redraw();
  const by = (typeof state === "object" && (state.adminName || state.adminEmail)) || "facilitator", at = new Date().toISOString();
  // (kept: only what a facilitator changed or added, so a built-in guide left as it is follows this file; a built-in guide
  // deleted is listed in `removed`)
  const own = list.filter(g => { const d = DEFAULTS.find(x => x.id === g.id); return !d || d.html !== g.html || d.title !== g.title; }).map(g => ({id: g.id, title: g.title, html: g.html}));
  const v = {guides: own, removed: DEFAULTS.filter(d => !list.some(g => g.id === d.id)).map(d => d.id), by, at};
  const ok = typeof sharedSet === "function" ? await sharedSet(KEY, v) : false;
  G.busy = false;
  if(ok === false){ say("Couldn’t save the guide. Check your connection and try again."); redraw(); return false; }
  G.v = v; say(msg || "✓ Saved."); redraw(); return true;
}

function html(){
  if(!isAdmin()) return `<div class="card" style="padding:24px;">📘 The Demo Process Guides are for facilitators only.</div>`;
  if(!G.loaded){ load(); return `<div class="card" style="padding:24px;">Loading the Demo Process Guides…</div>`; }
  const list = guides(), g = curGuide(); if(g && !G.cur) G.cur = g.id;
  const tabs = `<label class="fdg-pick-l">Guide ${picker(g.id, "FTDemoGuides.open", G.edit ? "disabled" : "")}</label>`;
  const tb = [["bold", "<b>B</b>", "Bold"], ["italic", "<i>I</i>", "Italic"], ["underline", "<u>U</u>", "Underline"], ["h2", "H2", "Step heading"], ["h3", "H3", "Sub-heading"], ["p", "¶", "Paragraph"],
    ["insertOrderedList", "1.", "Numbered list"], ["insertUnorderedList", "•", "Bullet list"], ["link", "🔗", "Link"], ["img", "🖼 Image", "Insert a screenshot"], ["removeFormat", "⌫ Format", "Clear formatting (font colors too)"]]
    .map(([c, l, t]) => `<button type="button" class="fdg-tb" title="${e(t)}" onmousedown="event.preventDefault()" onclick="FTDemoGuides.cmd('${c}')">${l}</button>`).join("")
    + `<span class="fdg-colors" role="group" aria-label="Font color"><span class="fdg-colors-l">🎨 Font color</span>${COLORS.map(([c, n]) => `<button type="button" class="fdg-sw" style="background:${c}" title="${e(n)}" aria-label="Font color: ${e(n)}" data-color="${c}" onmousedown="event.preventDefault()" onclick="FTDemoGuides.color('${c}')"></button>`).join("")}
      <label class="fdg-sw fdg-sw-any" title="Any color"><input type="color" value="#1E2340" aria-label="Pick any font color" onmousedown="FTDemoGuides.keepSel()" onchange="FTDemoGuides.color(this.value)">＋</label></span>`;
  const meta = G.v && G.v.at ? `Last saved ${e(new Date(G.v.at).toLocaleString("en-US", {month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"}))}${G.v.by ? " by " + e(G.v.by) : ""}` : "The training team’s Smart Advocate Demo Process Guide";
  return `<div class="card fdg" style="padding:20px 24px;">
    <div class="fdg-head"><div><h3>📘 Demo Process Guides</h3>
      <p class="fdg-lead">For facilitators only: the steps to follow when you run a demo in Smart Advocate. Trainees don’t see this page. <span class="fdg-meta">${meta}</span></p></div>
      <div class="fdg-act">${G.edit ? `<button type="button" class="btn btn-navy" ${G.busy ? "disabled" : ""} onclick="FTDemoGuides.save()">💾 Save</button>
          <button type="button" class="btn btn-ghost" ${G.busy ? "disabled" : ""} onclick="FTDemoGuides.cancel()">Cancel</button>`
        : `<button type="button" class="btn btn-navy" onclick="FTDemoGuides.edit()">✏️ Edit</button>
          <button type="button" class="btn btn-ghost" onclick="FTDemoGuides.add()">➕ New guide</button>
          <button type="button" class="btn btn-ghost" onclick="FTDemoGuides.word()">⬇ Word</button>
          <button type="button" class="btn btn-ghost" onclick="FTDemoGuides.print()">🖨 Print</button>`}</div></div>
    ${tabs}
    ${G.edit ? `<div class="fdg-edit-bar"><label>Title <input type="text" id="fdgTitle" maxlength="120" value="${e(g.title)}"></label>
      <div class="fdg-tbs">${tb}</div>
      <p class="fdg-hint">Type straight into the guide below. Paste a screenshot (Ctrl+V) or use 🖼 Image to add one. ${list.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm fdg-del" onclick="FTDemoGuides.remove()">🗑 Delete this guide</button>` : ""}${DEFAULTS.some(d => d.id === g.id) ? ` <button type="button" class="btn btn-ghost btn-sm" onclick="FTDemoGuides.reset()">↺ Back to the original</button>` : ""}</p></div>` : ""}
    <article class="fdg-doc${G.edit ? " fdg-editing" : ""}" id="fdgDoc"${G.edit ? ` contenteditable="true" spellcheck="true"` : ""}>${clean(g.html)}</article>
    <input type="file" id="fdgImg" accept="image/*" hidden onchange="FTDemoGuides.pickImg(this)">
  </div>`;
}

// (🖼 a screenshot, pasted or picked, shrunk to 1400px wide and kept in the guide itself as a WebP/JPEG)
function shrink(file){
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
    const w = Math.min(1400, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth), cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    cv.getContext("2d").drawImage(im, 0, 0, w, h); let u = cv.toDataURL("image/webp", 0.8); if(!/^data:image\/webp/.test(u)) u = cv.toDataURL("image/jpeg", 0.82); res(u); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
let range = null;
const keep = () => { const s = window.getSelection(), d = document.getElementById("fdgDoc"); if(s && s.rangeCount && d && d.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
const restore = () => { const d = document.getElementById("fdgDoc"); if(!d) return; d.focus(); if(range){ const s = window.getSelection(); s.removeAllRanges(); s.addRange(range); } };
async function insertImg(file){
  if(!file || !/^image\//.test(file.type)) return;
  try{ const u = await shrink(file); restore(); document.execCommand("insertHTML", false, `<p><img src="${u}" alt="Smart Advocate screenshot"></p>`); }
  catch(err){ say("Couldn’t add that image. Try a PNG or JPG."); }
}
document.addEventListener("paste", ev => {
  const d = document.getElementById("fdgDoc"); if(!G.edit || !d || !d.contains(ev.target)) return;
  const f = [...((ev.clipboardData && ev.clipboardData.items) || [])].find(i => i.kind === "file" && /^image\//.test(i.type));
  if(f){ ev.preventDefault(); keep(); insertImg(f.getAsFile()); return; }
  const h = ev.clipboardData && ev.clipboardData.getData("text/html");
  if(h){ ev.preventDefault(); document.execCommand("insertHTML", false, clean(h)); }
});
document.addEventListener("selectionchange", () => { if(G.edit) keep(); });

window.FTDemoGuides = {
  open(id){ G.cur = id; redraw(); },
  edit(){ G.edit = true; redraw(); setTimeout(() => { const d = document.getElementById("fdgDoc"); if(d) d.focus(); }, 0); },
  cancel(){ if(!confirm("Leave without saving your changes?")) return; G.edit = false; redraw(); },
  cmd(c){
    restore();
    if(c === "h2" || c === "h3" || c === "p"){ document.execCommand("formatBlock", false, c.toUpperCase()); return; }
    if(c === "link"){ const u = prompt("Link address (https://…)"); if(u && okUrl(u)) document.execCommand("createLink", false, u.trim()); else if(u) say("Use a link starting with https://"); return; }
    if(c === "img"){ keep(); const f = document.getElementById("fdgImg"); if(f){ f.value = ""; f.click(); } return; }
    document.execCommand(c, false, null);
  },
  // (🎨 colors the selected text; with nothing selected, what is typed next)
  color(c){ const col = okColor(c); if(!col) return; restore(); try{ document.execCommand("styleWithCSS", false, true); }catch(err){} document.execCommand("foreColor", false, col); keep(); },
  keepSel(){ keep(); },
  pickImg(inp){ insertImg(inp.files && inp.files[0]); },
  async save(){
    const d = document.getElementById("fdgDoc"), t = String((document.getElementById("fdgTitle") || {}).value || "").trim().slice(0, 120);
    if(!d) return; const g = curGuide(), body = clean(d.innerHTML);
    const list = guides().map(x => x.id === g.id ? Object.assign({}, x, {title: t || x.title, html: body}) : x);
    if(await save(list, "✓ Guide saved. Every facilitator sees the update.")){ G.edit = false; redraw(); }
  },
  async add(){
    const t = String(prompt("Name of the new guide (e.g. Sending Insurance LOR Demo)") || "").trim().slice(0, 120); if(!t) return;
    const id = "g" + Date.now().toString(36);
    const list = guides().concat([{id, title: t, html: `<h1>${e(t)}</h1><h2>Step 1: </h2><ol><li>…</li></ol>`}]);
    if(await save(list, "✓ Guide added. Write its steps, then 💾 Save.")){ G.cur = id; G.edit = true; redraw(); }
  },
  async remove(){
    const g = curGuide(); if(!confirm(`Delete the guide “${g.title}” for every facilitator? This can’t be undone.`)) return;
    if(await save(guides().filter(x => x.id !== g.id), "✓ Guide deleted.")){ G.cur = ""; G.edit = false; redraw(); }
  },
  async reset(){
    const g = curGuide(), d0 = DEFAULTS.find(d => d.id === g.id); if(!d0 || !confirm(`Put “${g.title}” back to the original guide? Your edits to it are replaced.`)) return;
    if(await save(guides().map(x => x.id === g.id ? Object.assign({}, d0) : x), "✓ Back to the original guide.")){ G.edit = false; redraw(); }
  },
  // (⬇ Word: the guide as a .doc Word opens, its screenshots included)
  async word(){
    const g = curGuide(), box = document.createElement("div"); box.innerHTML = clean(g.html);
    await Promise.all([...box.querySelectorAll("img")].map(async im => { const s = im.getAttribute("src") || ""; if(/^data:/.test(s)) return;
      try{ const b = await (await fetch(s)).blob(), u = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
        const png = await new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext("2d").drawImage(i, 0, 0); r(c.toDataURL("image/png")); }; i.onerror = () => r(u); i.src = u; });
        im.setAttribute("src", png); }catch(err){} }));
    box.querySelectorAll("img").forEach(im => im.setAttribute("width", "600"));
    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${e(g.title)}</title>
      <style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;} h1{font-size:20pt;} h2{font-size:14pt;margin-top:16pt;}</style></head><body>${box.innerHTML}</body></html>`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff", doc], {type: "application/msword"}));
    a.download = `${g.title.replace(/[\\/:*?"<>|]+/g, "").trim() || "Demo Process Guide"}.doc`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },
  print(){
    const g = curGuide(), w = window.open("", "_blank"); if(!w){ say("Allow pop-ups to print the guide."); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${e(g.title)}</title><style>body{font-family:Arial,sans-serif;max-width:900px;margin:24px auto;line-height:1.5;color:#1B1E2E;} img{max-width:100%;border:1px solid #ccd;border-radius:6px;} h2{margin-top:26px;}</style></head><body>${clean(g.html)}</body></html>`);
    w.document.close(); setTimeout(() => { try{ w.focus(); w.print(); }catch(err){} }, 600);
  },
  // 📘 from 🧑‍🏫 Graders: the guide BESIDE the scoresheet (not over it), so the facilitator reads the steps while grading.
  // The dropdown picks the guide; it follows the activity picked in Graders (the guide listing it) until another is chosen.
  // Shown or hidden with the 📘 button, remembered on this device (fdg-side). ✏️ Edit opens 🛡 Admin Master Control → 📘.
  sideOn(){ try{ return localStorage.getItem("fdg-side") !== "off"; }catch(err){ return true; } },
  toggleSide(){ const on = !FTDemoGuides.sideOn(); try{ localStorage.setItem("fdg-side", on ? "on" : "off"); }catch(err){}
    if(typeof render === "function") render(); },
  side(act){
    if(!isAdmin() || !FTDemoGuides.sideOn()) return "";
    if(!G.loaded){ load().then(() => { if(typeof render === "function") render(); }); return `<aside class="fdg-side fdg"><p class="fdg-meta">Loading the Demo Process Guides…</p></aside>`; }
    // (a new activity picked in Graders brings its own guide; the one picked in the dropdown stays while the activity does)
    if(act !== G.sideAct){ G.sideAct = act; const m = guideFor(act); if(m){ G.side = m.id; G.sideTop = 0; } }
    const list = guides(), g = list.find(x => x.id === G.side) || list[0]; G.side = g.id;
    const m = guideFor(act);
    setTimeout(() => { const d = document.getElementById("fdgSideDoc"); if(d){ d.scrollTop = G.sideTop || 0; d.onscroll = () => { G.sideTop = d.scrollTop; }; } }, 0);
    return `<aside class="fdg-side fdg" aria-label="Demo Process Guide">
      <div class="fdg-side-head"><b>📘 Demo Process Guide</b>
        <span class="fdg-act"><button type="button" class="btn btn-ghost btn-sm" onclick="FTDemoGuides.editSide()" title="Edit this guide in Admin Master Control">✏️ Edit</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="FTDemoGuides.printSide()" title="Print this guide">🖨</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="FTDemoGuides.toggleSide()" title="Hide the guide: the scoresheet takes the whole width" aria-label="Hide the guide">✕</button></span></div>
      ${picker(g.id, "FTDemoGuides.pickSide")}
      ${act && !m ? `<p class="fdg-side-note">No guide is made for this activity: pick one above.</p>` : ""}
      <article class="fdg-doc fdg-side-doc" id="fdgSideDoc">${clean(g.html)}</article></aside>`;
  },
  pickSide(id){ G.side = id; G.sideTop = 0; if(typeof render === "function") render(); },
  printSide(){ const keep0 = G.cur; G.cur = G.side; FTDemoGuides.print(); G.cur = keep0; },
  editSide(){ G.cur = G.side; state.adminTab = "demoguides"; G.edit = true; if(typeof goto === "function") goto("admin"); else redraw(); },
  // (the demo's ideal time, for the Graders timer: the guide's mins)
  minsFor(act){ const g = guideFor(act); return g && Number(g.mins) > 0 ? Number(g.mins) : null; },
  guideFor,
  // (the old pop-up: now opens the guide beside the scoresheet)
  popup(id){ if(id) G.side = id; try{ localStorage.setItem("fdg-side", "on"); }catch(err){} if(typeof render === "function") render(); },
  load, clean, DEFAULTS
};
if(typeof window.ftAdminTab === "function") ftAdminTab("demoguides", "📘 Demo Process Guides", html);
(function(){ const s = document.createElement("style"); s.id = "ft-demo-guides"; s.textContent = `
.fdg h3{margin:0 0 4px;color:#1E2340;} .fdg-head{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:flex-start;}
.fdg-lead{margin:0;font-size:15px;color:#2E3450;} .fdg-meta{display:block;font-size:13px;color:#5A6080;margin-top:2px;}
.fdg-act{display:flex;flex-wrap:wrap;gap:8px;}


.fdg-edit-bar{position:sticky;top:0;z-index:5;background:#fff;border:1px solid #E1E5EE;border-radius:10px;padding:10px 12px;margin-bottom:10px;box-shadow:0 2px 8px rgba(20,24,50,.06);}
.fdg-edit-bar label{display:flex;gap:8px;align-items:center;font-weight:700;color:#1E2340;font-size:14px;} .fdg-edit-bar input{flex:1;padding:6px 10px;border:1.5px solid #AEB6C6;border-radius:8px;font-size:15px;}
.fdg-tbs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px;} .fdg-tb{min-width:34px;padding:5px 9px;border:1px solid #C9CFDD;background:#F6F8FC;border-radius:7px;font-size:14px;cursor:pointer;color:#1E2340;}
.fdg-tb:hover{background:#E8ECF6;}
.fdg-colors{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border:1px solid #C9CFDD;border-radius:7px;background:#F6F8FC;} .fdg-colors-l{font-size:13px;font-weight:700;color:#2E3450;margin-right:2px;}
.fdg-sw{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #AEB6C6;cursor:pointer;padding:0;} .fdg-sw:hover{box-shadow:0 0 0 2px #1E2340;}
.fdg-sw-any{position:relative;display:inline-grid;place-items:center;background:conic-gradient(#C62828,#DB8437,#F2C94C,#2E7D32,#1565C0,#6A1B9A,#C62828);color:#fff;font-weight:900;font-size:13px;text-shadow:0 0 2px #000;overflow:hidden;}
.fdg-sw-any input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;border:0;padding:0;} .fdg-hint{margin:4px 0 0;font-size:13px;color:#5A6080;} .fdg-del{margin-left:6px;}
/* full width: the 📘 page uses the whole screen (not the admin pages' 1880px column, not a 960px text column) */
main:has(.card.fdg), main.ft-admin-main:has(.card.fdg){max-width:none;padding-left:10px;padding-right:10px;} .ft-admin-screen:has(.card.fdg){padding-left:10px;padding-right:10px;max-width:none;} .card.fdg{max-width:none;padding-left:14px!important;padding-right:14px!important;} .card.fdg .fdg-doc{max-width:none;}
.fdg-doc{max-width:960px;margin:0 auto;font-size:16px;font-weight:400;line-height:1.6;color:#1B1E2E;background:#fff;border:1px solid #E1E5EE;border-radius:12px;padding:22px 28px;}
.fdg-doc h1{font-size:26px;color:#1E2340;margin:0 0 10px;} .fdg-doc h2{font-size:20px;color:#343A5C;margin:26px 0 8px;padding-top:14px;border-top:1px solid #EEF0F5;}
.fdg-doc h3{font-size:17px;color:#343A5C;margin:18px 0 6px;} .fdg-doc img{display:block;max-width:100%;height:auto;margin:10px 0;border:1px solid #D5DAE6;border-radius:8px;box-shadow:0 2px 10px rgba(20,24,50,.08);}
.fdg-doc ol,.fdg-doc ul{padding-left:26px;} .fdg-doc b,.fdg-doc strong{font-weight:700;} .fdg-doc h1,.fdg-doc h2,.fdg-doc h3{font-weight:700;} .fdg-doc li{margin:4px 0;} .fdg-doc table{border-collapse:collapse;} .fdg-doc td,.fdg-doc th{border:1px solid #D5DAE6;padding:6px 8px;}
.fdg-editing{outline:2px dashed #E8A33D;outline-offset:4px;min-height:300px;} .fdg-editing:focus{outline-color:#343A5C;}
.fdg-pick-l{display:flex;align-items:center;gap:10px;margin:14px 0 10px;font-weight:700;color:#1E2340;font-size:15px;}
.fdg-pick{max-width:100%;padding:7px 10px;border:1.5px solid #AEB6C6;border-radius:8px;font-size:15px;font-weight:600;color:#1E2340;background:#fff;}
.fdg-pick-l .fdg-pick{flex:0 1 560px;}
.fdg-side{position:sticky;top:88px;display:flex;flex-direction:column;gap:8px;background:#F6F8FC;border:1px solid #DCE1EC;border-radius:14px;padding:12px;max-height:calc(100vh - 100px);min-width:0;}
.fdg-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#1E2340;font-size:16px;}
.fdg-side .fdg-pick{width:100%;} .fdg-side-note{margin:0;font-size:13px;color:#8A5A12;}
.fdg-side-doc{flex:1 1 auto;overflow:auto;max-width:none;margin:0;padding:16px 18px;font-size:15px;}
.fdg-side-doc h1{font-size:21px;} .fdg-side-doc h2{font-size:17px;margin:18px 0 6px;padding-top:10px;}
.fms-split{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(340px,1fr);gap:14px;align-items:start;}
.fms-split > .card{margin:0;min-width:0;}
@media (max-width:1100px){ .fms-split{grid-template-columns:1fr;} .fdg-side{position:static;max-height:70vh;} }
.fms-guides{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;} .fms-guides > button:only-child{margin-left:auto;}
@media (max-width:640px){ .fdg-doc{padding:16px;} }`; document.head.appendChild(s); })();
})();
