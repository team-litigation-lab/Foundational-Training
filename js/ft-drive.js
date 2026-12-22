/* ============================================================
   📁 The Daily Task Tracker and the Training Progress Monitoring Sheet live in the trainee's Google Drive
   Loaded after js/ft-tracker.js and js/ft-monitoring.js, whose trainee pages it replaces (their admin tabs stay).
   Trainees keep both files in their main Google Drive, not on the platform: they save the links once (📁 My Drive
   links: the Assessment and Activities Folder, the Task Tracker sheet, the Monitoring Sheet), and each training day they add the
   links to that day's outputs. Saved in drive:<id> = {folder, tracker, monitor, startDate, days: {<date>: {links:
   [{label, url}], submittedAt}}}, the trainee's own.
   Graded automatically: the Worker reads the files (shared "Anyone with the link can view"), checks the tracker
   with the tracker rules (js/ft-tracker-rules.js: fromSheetCsv, checkDay: every open task's Daily Note, and the
   day's output links) and the Monitoring Sheet per discussion (gradeMonitorText: the date, 5 takeaways, questions,
   the rating), and writes a review in the facilitator's voice: automatically at the end of every shift (the cron), and on an admin's ✅ Check now
   (/api/drive/check, at most every 3 minutes for a trainee). Results go to trackerreview:<id> (days[D], monitor).
   Trainer inputs: Admin → 📁 Drive Trackers: each trainee's links and checks, with the trainer's score and comment
   for each tracker day and for the Monitoring Sheet (kept in trackerreview:<id>; the Worker never overwrites them).
   ============================================================ */
(function(){
const TR = window.FTTrackerRules;
const e = v => esc(String(v == null ? "" : v));
const has = v => String(v == null ? "" : v).trim().length > 0;
const isTrainee = () => !!state.traineeId && !state.isAdmin;
// 👁 Trainee view: a trainer previewing the portal has no trainee of their own, so the pages show empty and save nothing
// (the 📁 Link window, opened by a trainer or by someone not signed in as a trainee, shows the same way: D.look)
const preview = () => (!!state.adminPreview || !!D.look) && !state.traineeId;
const PREVIEW_ID = "__preview";
const previewNote = () => preview() ? `<div class="card fdr-preview">👁 <b>Trainee view</b> — this is ${D.look ? "the window" : "the page"} as a trainee sees it. Nothing you type here is saved; a trainee signs in and keeps their own links on their own account.</div>` : "";
const previewOnly = () => { if(!preview()) return false; toast("👁 Trainee view — nothing is saved here. A trainee saves this on their own account."); return true; };
const ready = () => {
  if(preview()){ if(D.id !== PREVIEW_ID){ D.id = PREVIEW_ID; D.drive = {days:{}}; D.review = {days:{}}; } return true; }
  if(D.id !== state.traineeId){ load(); return false; }
  return true;
};
const today = () => TR.ptDate();
const isGoogle = u => /^https:\/\/(drive|docs)\.google\.com\//.test(String(u || "").trim());
// a link the trainee typed, only when it is http(s) ("" else: a javascript: link is never put in an href)
const safeUrl = u => { u = String(u == null ? "" : u).trim(); return /^https?:\/\//i.test(u) ? u : ""; };
// a day key as the page writes it (YYYY-MM-DD): any other key in a trainee's drive:<id>.days is left out
const isDay = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
const tScore = r => r && r.trainerScore != null && r.trainerScore !== "" && isFinite(Number(r.trainerScore)) ? Math.round(Number(r.trainerScore)) : null;
const D = {id:null, drive:null, review:null, loading:null, at:0, day:null};
function load(force){
  if(!isTrainee() || D.loading) return D.loading;
  if(!force && D.id === state.traineeId && Date.now() - D.at < 120000) return null;
  // (a read that just failed is tried again after a few seconds, not on every redraw)
  if(!force && D.id !== state.traineeId && Date.now() - (D.failAt || 0) < 8000) return null;
  const id = state.traineeId; D.at = Date.now();
  D.loading = sharedGetMany(["drive:" + id, "trackerreview:" + id]).then(async v => {
    // (🛡 a failed read isn't "no links yet": nothing back is checked with a strict read, which throws when the server can't
    // answer, so the page keeps waiting instead of showing the links empty, and the day's links submitted next don't write an
    // empty record over the six links and the earlier days)
    if(!v[0]) v[0] = await sharedGetStrict("drive:" + id);
    D.id = id; D.drive = v[0] && typeof v[0] === "object" ? v[0] : {days:{}}; if(!D.drive.days) D.drive.days = {};
    D.review = v[1] && typeof v[1] === "object" ? v[1] : {days:{}}; if(!D.review.days) D.review.days = {};
  }).catch(() => { D.failAt = Date.now(); setTimeout(() => { if(["tracker", "monitoring", "dashboard", "modules"].includes(state.view)) render(); }, 8500); }).then(() => { D.loading = null;
    // 🔁 once a session, quietly: the system's address to share with, and any link not yet checked as it is saved now
    if(isTrainee() && D.drive && !D.autoV){ D.autoV = true; if(!D.share || VERIFIED.some(k => D.drive[k] && !vOf(k))) setTimeout(() => FTDrive.verify("auto"), 0); }
    setTimeout(alertBad, 1500);   // 🔔 a link that isn't right, told on signing in
    if(["tracker", "monitoring", "dashboard", "modules"].includes(state.view)) render(); });
  return D.loading;
}
window.addEventListener("focus", () => { if(isTrainee() && D.id && ["tracker", "monitoring"].includes(state.view)) load(); });
// (drive:<id> is shared: 📦 Day 8's packet links and document links (js/ft-intake.js) and an EOD received by email (worker.js
// receiveEod) are written there by others, so a save reads the record again and keeps what they wrote since this page loaded it)
const OTHERS = ["intakePacket", "intakeFolder", "intakeDocs"];
function keepOthers(next, fresh){
  if(!fresh || typeof fresh !== "object") return next;
  OTHERS.forEach(k => { if(k in fresh) next[k] = fresh[k]; else delete next[k]; });
  Object.entries(fresh.days || {}).forEach(([d, x]) => { const eod = x && x.eod; if(!eod || eod.via !== "email") return;
    next.days = next.days || {}; const mine = (next.days[d] || {}).eod;
    if(!mine || !(Date.parse(mine.at) >= Date.parse(eod.at))) next.days[d] = Object.assign({}, next.days[d] || {}, {eod}); });
  return next;
}
async function save(){
  const fresh = await sharedGet("drive:" + D.id).catch(() => null);
  keepOthers(D.drive, fresh);
  D.drive.updatedAt = new Date().toISOString(); return sharedSet("drive:" + D.id, D.drive);
}
const day = () => D.day || today();
const dayLinks = d => ((D.drive.days[d] || {}).links || []);

/* ---------- the pages ---------- */
// The steps to the automated check (the trainee's Google Drive link comes with onboarding: no templates here), above the links (the 📁 Link window and the Task Tracker page)
function stepsHtml(auto = true){
  return `<ol class="fdr-steps">
      <li>Open the Google Drive link you got during onboarding.</li>
      <li>Open each file there and copy its link from the address bar.</li>
      <li>Paste each link below, then save.</li></ol>
    ${auto ? `<div class="fdr-auto">🤖 Your tracker is checked at the end of every shift, and your Monitoring Sheet on the days the slides ask you to update it. You and your trainer see the results.</div>` : ""}`;
}
// 🔗 a link's state from the last 🔁 check (trackerreview:<id>.verify, worker.js verifyLinks), for the link saved now
const vOf = k => { const v = ((D.review || {}).verify || {})[k], u = String((D.drive || {})[k] || "").trim(); return v && u && String(v.url || "").trim() === u ? v : null; };
// (all six monitored links: js/ft-drive.js MONITORED, worker.js verifyLinks)
const VERIFIED = ["monitor", "tam", "typing", "spelling", "folder", "tracker"];
const linksOk = () => VERIFIED.every(k => (D.drive || {})[k] && (vOf(k) || {}).ok);
function verifyBox(){
  if(preview() || D.look) return "";
  const x = D.drive || {}, bad = VERIFIED.filter(k => x[k] && vOf(k) && !vOf(k).ok), missing = VERIFIED.filter(k => !x[k]);
  const sa = D.share || "";
  const tip = sa ? `<div class="fdr-share">Share each file and the folder with <code id="fdrSa">${e(sa)}</code> <button class="btn btn-ghost btn-sm" type="button" onclick="FTDrive.copySa()">📋 Copy</button> as <b>Editor</b> (Share → paste the address → Editor → Send).</div>` : "";
  if(!VERIFIED.some(k => x[k])) return tip;
  const head = bad.length ? `<div class="fdr-vbad">✗ ${bad.length} link${bad.length === 1 ? " isn’t" : "s aren’t"} right yet: fix ${bad.length === 1 ? "it" : "them"} below (each says why), then 🔁 Check again.</div>`
    : missing.length ? `<div class="fdr-vmid">Paste the ${missing.length === 1 ? "missing link" : missing.length + " missing links"} below.</div>`
    : linksOk() ? `<div class="fdr-vok">✓ All six links open and are yours. They’re checked automatically from now on.</div>` : "";
  return `${head}${tip}<div class="fp-actions"><button class="btn btn-ghost btn-sm" type="button" ${D.verifying ? "disabled" : ""} onclick="FTDrive.verify()">${D.verifying ? "Checking…" : "🔁 Check again"}</button></div>`;
}
function linksCard(auto = true){
  const x = D.drive, row = (k, label, ph, hint) => { const v = VERIFIED.includes(k) && x[k] ? vOf(k) : null;
    return `<label class="fdr-l"><span>${label} ${linkBadge(k)}</span>
      <div class="fdr-row"><input id="fdr-${k}" type="url" placeholder="${ph}" value="${e(x[k] || "")}">${safeUrl(x[k]) ? `<a class="btn btn-ghost btn-sm" href="${e(safeUrl(x[k]))}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ""}</div>
      ${v ? (v.ok ? `<small class="fdr-v ok">✓ ${v.mine ? "Yours, and it opens" : "Opens"}${v.name ? ": " + e(v.name) : ""}</small>` : `<small class="fdr-v bad">✗ ${e(v.error || "The system can’t open it.")}</small>`) : ""}
      ${hint ? `<small>${hint}</small>` : ""}</label>`; };
  return `<div class="card fdr-card"><h2>📁 My Drive links</h2>
    ${stepsHtml(auto)}
    ${verifyBox()}
    ${MONITORED.map(([k, label, ph, hint]) => row(k, label, ph, hint)).join("")}
    <label class="fdr-l"><span>📧 The email address you send your EOD from</span><div class="fdr-row"><input id="fdr-eodFrom" type="email" placeholder="you@gmail.com" value="${e(x.eodFrom || "")}"></div>
      <small>So the EOD you CC to the platform is matched to you.</small></label>
    <div class="fp-actions"><button class="btn btn-navy btn-sm" onclick="FTDrive.saveLinks()">💾 Save my links</button></div></div>`;
}
const TAM_WHERE = "Google Drive → Shared with me → your batch folder (e.g. B073126) → LSH Trainee folder → LSH Task Assessment Manual (TAM) | [Batch]_ [Your Full Name].";
// 🔗 the six monitored links, in the course's order (worker.js verifyLinks checks each: ✓ Mark as opening once the system
// opens it and it is the right file or folder, locked for that link; a new link is ⏳ Pending verification until checked)
const MONITORED = [
  ["monitor", "1. 📒 LSH VA Training Monitoring Sheet__VA Name", "https://docs.google.com/document/d/…", ""],
  ["tam", "2. 📘 LSH Task Assessment Manual (TAM) | BatchID VA Name", "https://docs.google.com/document/d/…", TAM_WHERE],
  ["typing", "3. ⌨️ LSH Trainee folder – BatchID VA Name/Typing Tests", "https://drive.google.com/drive/folders/…", "The Typing Tests folder itself."],
  ["spelling", "4. 🔤 BatchID VA Name/Spelling Tests", "https://drive.google.com/drive/folders/…", "The Spelling Tests folder itself."],
  ["folder", "5. 📁 LSH Trainee folder – BatchID VA Name Assessments/Activities", "https://drive.google.com/drive/folders/…", "Your daily outputs go here."],
  ["tracker", "6. 📋 LSH Daily Task Tracker | BatchID VA Name (Google Sheet)", "https://docs.google.com/spreadsheets/d/…", "Link the Daily Task Tracker tab."]];
const MKEYS = MONITORED.map(x => x[0]);
// a link's status: the system's last check of this very link (trackerreview:<id>.links[k])
function linkBadge(k){
  const u = String((D.drive || {})[k] || "").trim(); if(!u) return "";
  const v = vOf(k);
  if(!v || v.retry) return `<em class="fdr-st fdr-st-wait">⏳ Pending verification</em>`;
  return v.ok ? `<em class="fdr-st fdr-st-ok">✓ Mark as opening</em>` : `<em class="fdr-st fdr-st-bad">❌ Inaccessible</em>`;
}
function rulesHtml(res){
  if(!res) return `<p class="fdr-muted">Not checked yet.</p>`;
  return `<div class="fdr-res"><div class="fdr-res-h"><span class="fdr-pct ${res.pct >= 100 ? "ok" : res.pct >= 60 ? "mid" : "bad"}">${res.pct}%</span>
      <span class="fdr-muted">Checked ${res.checkedAt ? e(new Date(res.checkedAt).toLocaleString()) : ""}</span>${tScore(res) != null ? `<span class="fdr-pill">🧑‍🏫 Trainer’s score ${tScore(res)}%</span>` : ""}</div>
    <ul>${(res.rules || []).map(r => `<li class="${r.pass ? "ok" : "miss"}">${r.pass ? "✓" : "✗"} <b>${e(r.label)}</b> <span>${e(r.detail || "")}</span></li>`).join("")}</ul>
    ${has(res.review) ? `<div class="fdr-review"><b>Notes review</b><p>${e(res.review).replace(/\n/g, "<br>")}</p></div>` : ""}
    ${has(res.comment) ? `<div class="fdr-review fdr-trainer"><b>🧑‍🏫 Your trainer</b><p>${e(res.comment).replace(/\n/g, "<br>")}</p></div>` : ""}</div>`;
}
function renderTrackerPage(){
  if(!ready()) return `<div class="card fdr-card">Loading your tracker links…</div>`;
  const d = day(), links = dayLinks(d), res = D.review.days[d];
  const days = [...new Set([today()].concat(Object.keys(D.drive.days), Object.keys(D.review.days)))].filter(isDay).sort().reverse().slice(0, 15);
  return `${previewNote()}<div class="fdr-hero"><p class="lp-eyebrow">📚 Dashboard · Task Tracker</p><h1>📋 Daily Task Tracker</h1>
      <p>Keep your LSH Daily Task Tracker in your main Google Drive and update it before the end of every shift. Each day, add the links to that day’s outputs. The system checks your tracker automatically at the end of every shift: every open task needs its Daily Note for the day, and the day needs its output links. Your trainer adds their score and comments.</p></div>
    ${linksCard()}
    <div class="card fdr-card"><div class="fdr-day"><h2>🗓 ${e(TR.fmtDate(d))}</h2>
        <select onchange="FTDrive.day(this.value)">${days.map(x => `<option value="${e(x)}" ${x === d ? "selected" : ""}>${e(TR.fmtDate(x))}${x === today() ? " (today)" : ""}</option>`).join("")}</select></div>
      <h3>🔗 The day’s output links</h3>
      <p class="fdr-muted">The files you made or updated today, from your Assessment and Activities Folder (typing and spelling test screenshots, documents, recordings …).</p>
      <div id="fdrLinks">${(links.length ? links : [{label:"", url:""}]).map((l, i) => linkRow(l, i)).join("")}</div>
      <div class="fp-actions"><button class="btn btn-ghost btn-sm" onclick="FTDrive.addLink()">＋ Another link</button>
        <button class="btn btn-navy btn-sm" onclick="FTDrive.saveDay()">📤 Submit the day’s links</button></div>
      ${(D.drive.days[d] || {}).submittedAt ? `<p class="fdr-muted">Submitted ${e(new Date(D.drive.days[d].submittedAt).toLocaleString())}.</p>` : ""}
      ${eodHtml(d)}
      <h3>📊 The day’s check</h3>${rulesHtml(res)}</div>`;
}
// 📧 the day's EOD email, as sent (pasted here so the end-of-shift check can count it: the email itself can't be read):
// drive:<id>.days[<date>].eod = {text, at}
function eodHtml(d){
  const x = (D.drive.days[d] || {}).eod || {}, inbox = window.FT_EOD_INBOX || "";
  // 📧 the template's check (TR.checkEod): the subject and its date, the three parts, 3 learnings of 2 sentences or more, on time
  const ck = x.text && TR.checkEod ? TR.checkEod(x.text, x.subject || "", d, x.at) : null;
  return `<h3>📧 Your EOD email</h3>
      <p class="fdr-muted">Before your shift ends, send your EOD email (the template is in Setting of Training Expectations)${inbox ? `, with <b>${e(inbox)}</b> in CC: it shows here by itself and is checked against the template` : ""}. Or paste what you sent here: the subject and the message.</p>
      ${x.via === "email" ? `<p class="fdr-muted">📧 Received by email ${e(new Date(x.at).toLocaleString())}${x.subject ? ` · “${e(x.subject)}”` : ""}.</p>` : ""}
      ${ck ? `<div class="fdr-res"><div class="fdr-res-h"><span class="fdr-pct ${ck.pct >= 100 ? "ok" : ck.pct >= 60 ? "mid" : "bad"}">${ck.pct}%</span><span class="fdr-muted">checked against the EOD template</span></div>
        <ul>${ck.rules.map(r => `<li class="${r.pass ? "ok" : "miss"}">${r.pass ? "✓" : "✗"} <b>${e(r.label)}</b> <span>${e(r.detail || "")}</span></li>`).join("")}</ul></div>` : ""}
      <textarea id="fdrEod" class="fdr-eod" rows="5" placeholder="Subject: Daily Report mm/dd/yy&#10;&#10;Accomplishments/Completed Tasks:&#10;- …">${e(x.text || "")}</textarea>
      <div class="fp-actions"><button class="btn btn-navy btn-sm" onclick="FTDrive.saveEod()">📤 Submit today’s EOD</button></div>
      ${x.at ? `<p class="fdr-muted">EOD submitted ${e(new Date(x.at).toLocaleString())}.</p>` : ""}`;
}
function linkRow(l, i){
  return `<div class="fdr-row fdr-link" data-i="${i}"><input class="fdr-label" placeholder="What it is (e.g. Typing Test AM)" value="${e(l.label || "")}"><input class="fdr-url" type="url" placeholder="https://drive.google.com/file/d/…" value="${e(l.url || "")}">
    ${safeUrl(l.url) ? `<a class="btn btn-ghost btn-sm" href="${e(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">↗</a>` : ""}</div>`;
}
function renderMonitorPage(){
  if(!ready()) return `<div class="card fdr-card">Loading your Monitoring Sheet link…</div>`;
  const m = D.review.monitor;
  return `${previewNote()}<div class="fdr-hero"><p class="lp-eyebrow">📚 Dashboard · Monitoring Sheet</p><h1>📒 Training Progress Monitoring Sheet</h1>
      <p>Fill in your Training Progress Monitoring Sheet in your main Google Drive when a slide tells you to update it, once its discussion or activity is done, following its specific instructions (it is for your training only): the date, 5 major takeaways in complete, specific sentences, 3 questions you still have, and your rating. It isn’t checked daily: only on the last day of each module (Days 2, 5, 6, 9, 12 and 16), at the end of the shift; your trainer adds their score and comments.</p></div>
    ${linksCard()}
    <div class="card fdr-card"><div class="fdr-day"><h2>📊 The check</h2></div>
      ${!m ? `<p class="fdr-muted">Not checked yet.</p>` : m.error ? `<p class="fdr-err">⚠ ${e(m.error)}</p>` : `
      <div class="fdr-res-h"><span class="fdr-pct ${m.pct >= 100 ? "ok" : m.pct >= 60 ? "mid" : "bad"}">${m.pct}%</span><span class="fdr-muted">${m.found} of ${m.total} discussions found · checked ${e(new Date(m.checkedAt).toLocaleString())}</span>${tScore(m) != null ? `<span class="fdr-pill">🧑‍🏫 Trainer’s score ${tScore(m)}%</span>` : ""}</div>
      <table class="fdr-tbl"><thead><tr><th>Discussion</th>${["Date", "5 takeaways", "Questions", "Understanding rated"].map(h => `<th>${h}</th>`).join("")}<th>%</th></tr></thead><tbody>
        ${(m.entries || []).map(x => `<tr><td>${e(x.topic)}</td>${x.checks.map(c => `<td class="${c.ok ? "ok" : "miss"}">${c.ok ? "✓" : "✗"}${c.label === "5 takeaways" ? ` ${x.takeaways}` : ""}</td>`).join("")}<td><b>${x.pct}%</b></td></tr>`).join("")}
        ${(m.optional || []).map(t => `<tr class="fdr-opt" title="Days 17–18 run when the training hours permit; not counted until you write it"><td>${e(t)} <small>(Days 17–18 · when training hours permit)</small></td><td colspan="5">not counted</td></tr>`).join("")}</tbody></table>`}
      ${m && has(m.review) ? `<div class="fdr-review"><b>Review</b><p>${e(m.review).replace(/\n/g, "<br>")}</p></div>` : ""}
      ${m && has(m.comment) ? `<div class="fdr-review fdr-trainer"><b>🧑‍🏫 Your trainer</b><p>${e(m.comment).replace(/\n/g, "<br>")}</p></div>` : ""}</div>`;
}

/* 📁 Link my Drive, from anywhere (the orientation's Task Tracker and Monitoring Sheet slides): the same My Drive links
   form in a window over the page, so a trainee pastes the links where they read about them. Saved in drive:<id> like the
   page's; from then on the Worker checks the tracker automatically at the end of every shift, and the Monitoring Sheet on the days it is due (FTTrackerRules.MONITOR_SCHEDULE). */
function closeLinkModal(){ const o = document.getElementById("fdrLinkModal"); if(o) o.remove(); document.removeEventListener("keydown", linkModalKey, true); D.look = false; }
function linkModalKey(ev){ if(ev.key === "Escape"){ ev.stopPropagation(); closeLinkModal(); } }
function paintLinkModal(){
  const o = document.getElementById("fdrLinkModal"); if(!o) return;
  // (the links form only: no status box under it; each link shows its own ✓ / ⏳ / ❌)
  o.querySelector(".fdr-modal-body").innerHTML = linksCard(false);
}

// 📁 on the trainee's 📚 Dashboard until their six links are saved and open for the system: what's missing, and the way in
(window.LSH_HOME_NOTICES = window.LSH_HOME_NOTICES || []).push(function(){
  if(!isTrainee()) return "";
  if(D.id !== state.traineeId || !D.drive){ load(); return ""; }
  if(linksOk()) return "";
  const x = D.drive, missing = VERIFIED.filter(k => !x[k]).length, bad = VERIFIED.filter(k => x[k] && vOf(k) && !vOf(k).ok).length;
  if(!missing && !bad) return "";
  return `<div class="card fdr-notice"><b>📁 ${missing ? `Link your Drive files (${missing} of ${VERIFIED.length} missing)` : `${bad} Drive link${bad === 1 ? " isn’t" : "s aren’t"} right`}</b>
    <span>${missing ? "Each link is checked automatically: that it opens, and that it is your own copy, named by its rule." : "The system checked them: each says why under it. Link your own copies, named by their rules."}</span>
    <button class="btn btn-navy btn-sm" type="button" onclick="FTDrive.linkMine()">📁 Fix my links</button></div>`;
});
/* 🔔 THE TRAINEE IS TOLD: a link that isn't right (it doesn't open, or isn't their own copy named by its rule: worker.js
   verifyLinks) pops up over the page, each with why, and 📁 Fix my links: on signing in, after a check (theirs, or the one
   at the end of every shift) and every few minutes while they use the platform. Shown once for the same links and reasons
   (✓ Later), until something changes; the 📚 Dashboard notice stays until the links are right. */
const LABEL = k => ((MONITORED.find(x => x[0] === k) || [])[1] || k).replace(/^\d+\.\s*/, "");
function alertBad(){
  if(!isTrainee() || preview() || !D.drive || document.getElementById("fdrAlert") || document.getElementById("fdrLinkModal")) return;
  const bad = VERIFIED.filter(k => D.drive[k] && vOf(k) && vOf(k).ok === false && !vOf(k).retry);
  const sig = bad.map(k => `${k}|${vOf(k).url}|${vOf(k).error}`).join("§"), key = "ft-drive-alert:" + state.traineeId;
  let seen = D.alertSeen || ""; try{ seen = localStorage.getItem(key) || seen; }catch(err){}   // (no storage: this visit's Later)
  if(!sig || sig === seen) return;
  const m = document.createElement("div"); m.id = "fdrAlert"; m.className = "tfb-pop fdr-alert"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Your Drive links need fixing");
  m.innerHTML = `<div class="tfb-pop-box"><div class="tfb-pop-h">🔔 ${bad.length === 1 ? "One of your Drive links isn’t right" : `${bad.length} of your Drive links aren’t right`}</div>
    <div class="tfb-pop-b"><p class="fdr-alert-why">The system checked your links: each must open, and be <b>your own copy</b>, named by its rule.</p>
      <ul class="fdr-alert-list">${bad.map(k => `<li><b>${e(LABEL(k))}</b><span>✗ ${e(vOf(k).error)}</span></li>`).join("")}</ul></div>
    <div class="tfb-pop-f"><button type="button" class="btn btn-ghost btn-sm" onclick="FTDrive.alertClose()">Later</button><button type="button" class="btn btn-navy btn-sm" onclick="FTDrive.alertClose(); FTDrive.linkMine()">📁 Fix my links</button></div></div>`;
  m.dataset.sig = sig;
  document.body.appendChild(m);
}
// (the pop-up is the trainee's own: a page drawn for anyone else — a trainer, 👁 Switch View, someone signed out — takes it
// away, so it never sits over a trainer's screen in a tab a trainee used before)
if(typeof window.render === "function"){ const __rd = window.render; window.render = function(){ const r = __rd.apply(this, arguments);
  if(!isTrainee() || preview()){ const m = document.getElementById("fdrAlert"); if(m) m.remove(); } return r; }; }
// (every few minutes, only the checks are read again — never the links being typed — and nothing is redrawn while the
// trainee is typing or has the links window open)
const typingNow = () => { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!(a && a.isContentEditable); };
setInterval(async () => {
  if(!isTrainee() || document.hidden || D.loading || D.id !== state.traineeId || !D.review || document.getElementById("fdrLinkModal")) return;
  const rv = await sharedGet("trackerreview:" + state.traineeId).catch(() => null);
  if(!rv || typeof rv !== "object" || D.id !== state.traineeId) return;
  const was = JSON.stringify(D.review.verify || {});
  D.review.verify = rv.verify || {}; D.review.verifyAt = rv.verifyAt;
  if(JSON.stringify(D.review.verify) !== was && !typingNow() && ["dashboard", "modules"].includes(state.view)) render();
  alertBad();
}, 5 * 60000);
// 📧 the platform's EOD address trainees CC (worker.js EOD_INBOX): read once a session
window.FT_EOD_INBOX = window.FT_EOD_INBOX || "";
setTimeout(() => { if(typeof authFetch === "function" && (state.traineeId || state.isAdmin)) authFetch("/api/eod/inbox", {}).then(r => r.json()).then(j => { if(j && j.address){ window.FT_EOD_INBOX = j.address; } }).catch(() => {}); }, 1500);
window.FTDrive = {
  alertClose(){ const m = document.getElementById("fdrAlert"); if(!m) return; D.alertSeen = m.dataset.sig || ""; try{ localStorage.setItem("ft-drive-alert:" + state.traineeId, D.alertSeen); }catch(err){} m.remove(); },
  async linkMine(){
    // a trainer, or someone not signed in as a trainee, sees the window as a trainee does (the steps), but saves nothing
    if(!(isTrainee() || preview())) D.look = true;
    if(!ready()){ await (D.loading || load(true)); if(!ready()){ toast("Couldn’t load your links. Check your connection and try again."); return; } }
    const look = D.look; closeLinkModal(); D.look = look;
    const o = document.createElement("div"); o.id = "fdrLinkModal"; o.className = "fdr-modal"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Link my Task Tracker and Monitoring Sheet");
    o.innerHTML = `<div class="fdr-modal-box"><button type="button" class="fdr-modal-x" onclick="FTDrive.closeLinks()" aria-label="Close">✕</button><div class="fdr-modal-body"></div></div>`;
    o.addEventListener("click", ev => { if(ev.target === o) closeLinkModal(); });
    document.body.appendChild(o); document.addEventListener("keydown", linkModalKey, true);
    paintLinkModal();
  },
  closeLinks: closeLinkModal,
  // 📒 the trainee's own Monitoring Sheet, in their Google Drive, from a slide that says to update it (Day 3's CRM/CMS
  // videos): a new tab on the link they saved; no link saved yet, the 📁 My Drive links window to paste it in. A trainer
  // (no sheet of their own) gets the sheet's template
  async openMonitor(){
    if(!isTrainee()){ const t = window.FT_MONITOR_DOC; if(t) window.open(t.open, "_blank", "noopener"); return; }
    // (the links are loaded with 📚 Dashboard, so the tab opens on the click itself)
    if(!ready()) await (D.loading || load(true));
    const u = ready() && D.drive.monitor;
    if(u){ window.open(u, "_blank", "noopener"); return; }
    toast("📒 Paste your Monitoring Sheet’s link first: it opens from here after that.");
    FTDrive.linkMine();
  },
  // 📘 the trainee's own TAM, from a slide that says to update it (Day 7's shadowing): a new tab on the link they saved; no
  // link yet, the 📁 My Drive links window to paste it in once (it says where the TAM is)
  async openTAM(){
    if(!isTrainee()){ toast("📘 Each trainee opens their own TAM from here, once they have linked it in 📁 My Drive links."); return; }
    if(!ready()) await (D.loading || load(true));
    const u = ready() && D.drive.tam;
    if(u){ window.open(u, "_blank", "noopener"); return; }
    toast("📘 Paste your TAM’s link first: it opens from here after that.");
    FTDrive.linkMine();
  },
  day(d){ D.day = d; render(); },
  async saveLinks(){
    if(previewOnly()) return;
    const v = k => String((document.getElementById("fdr-" + k) || {}).value || "").trim();
    const bad = MKEYS.filter(k => v(k) && !isGoogle(v(k)));
    if(bad.length){ toast("Paste Google Drive links (they start with https://drive.google.com/ or https://docs.google.com/)."); return; }
    if(v("tracker") && TR.googleFile(v("tracker")).kind !== "sheet"){ toast("The Task Tracker link must be a Google Sheets link."); return; }
    if(["typing", "spelling", "folder"].some(k => v(k) && !/\/folders\//.test(v(k)))){ toast("Links 3–5 are folders: open the folder in Drive and copy its address (…/drive/folders/…)."); return; }
    MKEYS.forEach(k => { D.drive[k] = v(k); });
    { const em = v("eodFrom"); if(em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ toast("The EOD email address doesn’t look right."); return; } D.drive.eodFrom = em.toLowerCase(); }
    if(!D.drive.startDate) D.drive.startDate = today();
    if(await save() === false){ toast("Couldn’t save. Check your connection."); return; }
    toast("✓ Links saved. Checking that the system can open them…"); render(); paintLinkModal();
    await FTDrive.verify(true);
  },
  // 🔁 the six links, opened now by the system (worker.js /api/drive/verify): ✓ or why not, under each one
  async verify(quiet){
    if(D.verifying || (quiet === "auto" ? !isTrainee() : previewOnly())) return;
    D.verifying = true; render(); paintLinkModal();
    let j = {};
    try{ const r = await authFetch("/api/drive/verify", {}); j = await r.json().catch(() => ({})); if(!r.ok && !j.error) j.error = "send"; }catch(err){ j = {error: "offline"}; }
    D.verifying = false;
    if(j.ok){ D.review = D.review || {days:{}}; D.review.verify = j.verify || {}; D.share = j.share || D.share;
      if(quiet !== "auto") toast(linksOk() ? "✓ All six links open and are yours. They’re checked automatically from now on." : "Some links aren’t right yet: see the ✗ under each one.", 7000);
      alertBad(); }
    else if(quiet !== "auto" && (!quiet || j.code !== "wait")) toast(j.error === "no-sa" ? "Link checking isn’t set up on this program yet: tell your trainer." : j.error && j.code === "wait" ? j.error : "Couldn’t check the links. Try again in a minute.");
    render(); paintLinkModal();
  },
  copySa(){ const sa = D.share || ""; if(!sa) return; (navigator.clipboard ? navigator.clipboard.writeText(sa) : Promise.reject()).then(() => toast("📋 Copied: " + sa), () => toast("Couldn’t copy. Select the address instead.")); },
  addLink(){ const box = document.getElementById("fdrLinks"); box.insertAdjacentHTML("beforeend", linkRow({}, box.children.length)); },
  async saveDay(){
    if(previewOnly()) return;
    const links = [...document.querySelectorAll("#fdrLinks .fdr-link")].map(r => ({label:r.querySelector(".fdr-label").value.trim(), url:r.querySelector(".fdr-url").value.trim()})).filter(l => l.url);
    if(links.some(l => !isGoogle(l.url))){ toast("Each output link must be a Google Drive link from your Assessment and Activities Folder."); return; }
    if(!links.length){ toast("Add at least one link to the day’s outputs."); return; }
    // (the day's EOD, submitted on its own, stays)
    const d = day(); D.drive.days[d] = Object.assign({}, D.drive.days[d] || {}, {links, submittedAt:new Date().toISOString()});
    toast(await save() === false ? "Couldn’t save. Check your connection." : "✓ The day’s links are submitted."); render();
  },
  async saveEod(){
    if(previewOnly()) return;
    const t = String((document.getElementById("fdrEod") || {}).value || "").trim();
    if(t.length < 40){ toast("Paste the EOD email you sent: its subject and the message."); return; }
    const d = day(); D.drive.days[d] = Object.assign({}, D.drive.days[d] || {}, {eod: {text: t.slice(0, 8000), at: new Date().toISOString()}});
    toast(await save() === false ? "Couldn’t save. Check your connection." : "✓ Today’s EOD is submitted."); render();
  }
};
(function(){ const st = document.createElement("style"); st.textContent = `
.fdr-modal{position:fixed;inset:0;z-index:1000;background:rgba(15,20,40,.55);display:flex;align-items:center;justify-content:center;padding:16px;}
.fdr-modal-box{position:relative;width:min(760px,100%);max-height:90vh;overflow:auto;background:#F6F7FB;border-radius:18px;padding:16px;box-shadow:0 24px 60px -20px rgba(15,20,40,.6);}
.fdr-modal-box .fdr-card{margin:0 0 12px;}
.fdr-modal-box .fdr-card:last-child{margin-bottom:0;}
.fdr-modal-x{position:absolute;top:10px;right:10px;border:1px solid var(--line);background:#fff;border-radius:10px;width:34px;height:34px;cursor:pointer;z-index:2;}
`; document.head.appendChild(st); })();

const __render = window.render;
window.render = function(){
  if(!["tracker", "monitoring"].includes(state.view) || !(isTrainee() || preview())) return __render.apply(this, arguments);
  const app = document.getElementById("app");
  app.innerHTML = renderTopbar() + `<main class="main-fdr">${state.view === "tracker" ? renderTrackerPage() : renderMonitorPage()}</main>` + renderFooter();
  try{ afterRender(); }catch(err){}
};
// 📚 Dashboard, the landing page: today's Task Tracker check and the Monitoring Sheet's, from Drive.
(window.LSH_HOME_STATS = window.LSH_HOME_STATS || []).push(function(){
  if(!isTrainee()) return "";
  load();
  if(D.id !== state.traineeId) return "";
  const t = D.review.days[today()], m = D.review.monitor;
  const card = (cls, view, num, tone, lbl) => `<div class="card stat ${cls}" onclick="goto('${view}')" style="cursor:pointer;"><div class="num ${tone}">${num}</div><div class="lbl">${lbl}</div></div>`;
  const tone = p => p == null ? "" : p >= 100 ? "ok" : p >= 60 ? "mid" : "bad";
  return card("fdr-dash", "tracker", t ? t.pct + "%" : "—", tone(t && t.pct), D.drive.tracker ? "📋 Task Tracker today" : "📋 Task Tracker · add your link")
    + card("fdr-dash", "monitoring", m && !m.error ? `${m.found} / ${m.total}` : "—", "", D.drive.monitor ? "📒 Monitoring Sheet entries" : "📒 Monitoring Sheet · add your link");
});

/* ---------- Admin → 📁 Drive Trackers: links, checks and the trainer's score and comment ---------- */
const DA = {rows:null, loading:false, batch:"", open:{}, busy:{}, edit:false, saving:false};
window.addEventListener("ft-roster-changed", () => { DA.rows = null; });
async function loadAdmin(){
  DA.loading = true;
  try{
    const people = await ftActiveRoster();
    const keys = people.flatMap(r => ["drive:" + r.id, "trackerreview:" + r.id]), vals = [];
    vals.push(...await sharedGetMany(keys));
    DA.rows = people.map((r, i) => ({id:r.id, name:r.name || r.id, batch:r.batch || "", drive:vals[i * 2] || null, rv:vals[i * 2 + 1] || {days:{}}}))
      .sort((a, b) => a.batch.localeCompare(b.batch) || a.name.localeCompare(b.name));
    if(!DA.batch){ const bs = [...new Set(DA.rows.map(r => r.batch).filter(Boolean))].sort(); DA.batch = bs[bs.length - 1] || ""; }
  }catch(err){ DA.rows = []; }
  DA.loading = false;
  if(state.view === "admin" && state.adminTab === "drivetrackers") render();
}
function scoreForm(id, which, res){
  return `<div class="fss-rvform" data-which="${e(which)}"><label>Score <input type="number" min="0" max="100" data-score value="${tScore(res) != null ? tScore(res) : ""}" placeholder="${res && res.pct != null ? res.pct : ""}"> %</label>
    <label class="fss-wide">Your comment<textarea rows="2" data-comment placeholder="The trainee sees it under the check">${e((res && res.comment) || "")}</textarea></label>
    <button class="btn btn-navy btn-sm" onclick="FTDriveAdmin.save('${e(id)}', '${e(which)}', this)">Save</button></div>`;
}
/* 🔗 the trainer sets a batch's Drive links for its trainees (the shared folders and files the batch was given), in one place:
   a row per trainee with their six links, typed or pasted from a sheet (a row per trainee: their name, then the folder, the
   tracker, the Monitoring Sheet and the TAM, tab- or comma-separated, as copied from Google Sheets). 💾 Save writes each
   trainee's drive:<id> (their days and start date kept): their 📁 My Drive links show them filled in, and the nightly check
   reads them from then on. */
const LINK_KEYS = [["monitor", "📒 Monitoring Sheet"], ["tam", "📘 TAM"], ["typing", "⌨️ Typing Tests"], ["spelling", "🔤 Spelling Tests"], ["folder", "📁 Assessments/Activities"], ["tracker", "📋 Daily Task Tracker"]];
function linksEditor(rows){
  if(!DA.batch) return `<p class="fdr-err">Pick a batch first.</p>`;
  return `<div class="fdr-bulk"><h4>🔗 ${e(DA.batch)}’s Drive links</h4>
    <p class="fdr-muted">Each trainee’s six links: the folder and files shared with them. Type or paste them below, or paste a block copied from a sheet (a row per trainee: <b>name, Monitoring Sheet, TAM, Typing Tests, Spelling Tests, Assessments/Activities folder, Task Tracker</b>), then 💾 Save. A trainee’s links show filled in on their 📁 My Drive links, and the end-of-shift check reads them.</p>
    <textarea id="fdrBulkPaste" rows="3" placeholder="Jamie Cruz	https://drive.google.com/drive/folders/…	https://docs.google.com/spreadsheets/d/…	https://docs.google.com/document/d/…	https://docs.google.com/document/d/…"></textarea>
    <div class="fp-actions"><button class="btn btn-ghost btn-sm" onclick="FTDriveAdmin.paste()">⤓ Fill from the pasted rows</button></div>
    <div class="fdr-bulk-wrap"><table class="fdr-bulk-t"><thead><tr><th>Trainee</th>${LINK_KEYS.map(([, t]) => `<th>${t}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(r => `<tr data-id="${e(r.id)}"><td><b>${e(r.name)}</b></td>${LINK_KEYS.map(([k]) => `<td><input type="url" data-k="${k}" value="${e((r.drive || {})[k] || "")}" placeholder="https://…"></td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="fp-actions"><button class="btn btn-navy btn-sm" ${DA.saving ? "disabled" : ""} onclick="FTDriveAdmin.saveAll()">${DA.saving ? "Saving…" : "💾 Save the batch’s links"}</button>
      <button class="btn btn-ghost btn-sm" onclick="FTDriveAdmin.edit()">Close</button></div></div>`;
}
function renderAdminDrive(){
  if(!DA.rows){ if(!DA.loading) loadAdmin(); return `<div class="card" style="padding:24px;">Loading the trainees’ Drive links…</div>`; }
  const batches = [...new Set(DA.rows.map(r => r.batch).filter(Boolean))].sort(), rows = DA.rows.filter(r => !DA.batch || r.batch === DA.batch);
  const lk = (u, t) => safeUrl(u) ? `<a href="${e(safeUrl(u))}" target="_blank" rel="noopener noreferrer">${t} ↗</a>` : `<span class="fdr-muted">${t}: —</span>`;
  return `<div class="card fss-admin"><div class="ff-bar"><div><h3>📁 Drive Trackers</h3><p class="fdr-muted">Each trainee’s Task Tracker and Monitoring Sheet, kept in their main Google Drive: the links, the automated checks (automatically at the end of every shift, or ✅ Check now) and your score and comment for each day and for the Monitoring Sheet.</p></div>
      <span><select onchange="FTDriveAdmin.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option ${b === DA.batch ? "selected" : ""}>${e(b)}</option>`).join("")}</select><button class="btn btn-ghost btn-sm" onclick="FTDriveAdmin.refresh()">↻</button></span></div>
    <div class="fp-actions"><button class="btn ${DA.edit ? "btn-ghost" : "btn-navy"} btn-sm" onclick="FTDriveAdmin.edit()">🔗 ${DA.edit ? "Close the links editor" : "Set the batch’s links"}</button>
      <span class="fdr-muted">${rows.filter(r => (r.drive || {}).folder).length} of ${rows.length} with a folder linked</span></div>
    ${DA.edit ? linksEditor(rows) : ""}
    ${rows.length ? rows.map(r => { const dv = r.drive || {}, t = (r.rv.days || {})[today()], m = r.rv.monitor, open = !!DA.open[r.id];
      const days = [...new Set(Object.keys(dv.days || {}).concat(Object.keys(r.rv.days || {})))].filter(isDay).sort().reverse().slice(0, 10);
      return `<div class="fss-arow"><div class="fss-arow-h" onclick="FTDriveAdmin.open('${e(r.id)}')">${open ? "▾" : "▸"} <b>${e(r.name)}</b> <span class="fdr-muted">${e(r.batch)}</span>
          ${t ? `<span class="fss-pill ${t.pct >= 100 ? "ok" : "mid"}">📋 today ${t.pct}%</span>` : `<span class="fss-pill">📋 today —</span>`}
          ${m && !m.error ? `<span class="fss-pill">📒 ${m.found}/${m.total} · ${m.pct}%</span>` : m && m.error ? `<span class="fss-pill mid">📒 can’t read</span>` : ""}
          ${!dv.tracker && !dv.monitor ? `<span class="fss-pill mid">no links yet</span>` : ""}</div>
        ${open ? `<div class="fss-abody"><p class="fdr-links">${lk(dv.folder, "📁 Assessment and Activities Folder")} · ${lk(dv.tracker, "📋 Task Tracker")} · ${lk(dv.monitor, "📒 Monitoring Sheet")}
            <button class="btn btn-ghost btn-sm" ${DA.busy[r.id] ? "disabled" : ""} onclick="FTDriveAdmin.check('${e(r.id)}')">${DA.busy[r.id] ? "Checking…" : "✅ Check now"}</button></p>
          <h4>📋 Task Tracker, by day</h4>${days.length ? days.map(d => { const res = (r.rv.days || {})[d], ls = ((dv.days || {})[d] || {}).links || [];
            return `<div class="fdr-aday"><b>${e(TR.fmtDate(d))}</b> ${ls.map(l => safeUrl(l.url) ? `<a href="${e(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${e(l.label || "output")} ↗</a>` : `<span>${e(l.label || "output")}</span>`).join(" · ") || `<span class="fdr-muted">no output links</span>`}
              ${rulesHtml(res)}${res ? scoreForm(r.id, "day:" + d, res) : ""}</div>`; }).join("") : `<p class="fdr-muted">No days yet.</p>`}
          <h4>📒 Monitoring Sheet</h4>${m ? (m.error ? `<p class="fdr-err">⚠ ${e(m.error)}</p>` : `<p class="fdr-muted">${m.found} of ${m.total} discussions found · ${m.pct}% · checked ${e(new Date(m.checkedAt).toLocaleString())}</p>
              ${(m.entries || []).map(x => `<span class="fss-pill ${x.pct >= 100 ? "ok" : "mid"}" title="${e(x.checks.filter(c => !c.ok).map(c => c.label).join(", "))}">${e(x.topic)} ${x.pct}%</span>`).join(" ")}
              ${has(m.review) ? `<div class="fdr-review"><b>Review</b><p>${e(m.review).replace(/\n/g, "<br>")}</p></div>` : ""}`) + scoreForm(r.id, "monitor", m) : `<p class="fdr-muted">Not checked yet.</p>`}</div>` : ""}</div>`; }).join("")
      : `<p class="fdr-muted">No approved trainees${DA.batch ? " in this batch" : ""}.</p>`}</div>`;
}
window.FTDriveAdmin = {
  batch(b){ DA.batch = b; render(); },
  edit(){ DA.edit = !DA.edit; render(); },
  // a block copied from a sheet: a row per trainee, their name then the six links (tabs or commas between); matched by name
  paste(){
    const t = String((document.getElementById("fdrBulkPaste") || {}).value || "").trim(); if(!t){ toast("Paste the rows first."); return; }
    const norm = x => String(x || "").toLowerCase().replace(/[^a-z]/g, "");
    const trs = [...document.querySelectorAll(".fdr-bulk-t tbody tr")];
    let n = 0; const miss = [];
    t.split(/\r?\n/).map(l => l.split(/\t|,(?=\s*https?:)/).map(x => x.trim())).filter(c => c[0]).forEach(c => {
      const name = c[0], urls = c.slice(1).filter(u => /^https?:/.test(u));
      const row = DA.rows.find(r => r.batch === DA.batch && (norm(r.name) === norm(name) || norm(r.name).startsWith(norm(name)) || norm(name).startsWith(norm(r.name))));
      const tr = row && trs.find(x => x.getAttribute("data-id") === row.id);
      if(!tr){ miss.push(name); return; }
      LINK_KEYS.forEach(([k], i) => { if(urls[i]){ tr.querySelector(`input[data-k="${k}"]`).value = urls[i]; } }); n++;
    });
    toast(`⤓ Filled ${n} trainee${n === 1 ? "" : "s"}${miss.length ? `. Not found in ${DA.batch}: ${miss.slice(0, 5).join(", ")}${miss.length > 5 ? "…" : ""}` : ""}. Check them, then 💾 Save.`);
  },
  async saveAll(){
    const trs = [...document.querySelectorAll(".fdr-bulk-t tbody tr")]; if(!trs.length) return;
    const bad = [];
    trs.forEach(tr => LINK_KEYS.forEach(([k]) => { const v = tr.querySelector(`input[data-k="${k}"]`).value.trim(); if(v && !isGoogle(v)) bad.push(tr.querySelector("b").textContent); }));
    if(bad.length){ toast(`Each link must be a Google Drive / Docs link: check ${[...new Set(bad)].slice(0, 4).join(", ")}.`); return; }
    DA.saving = true; render();
    let n = 0, fail = 0;
    for(const tr of trs){
      const id = tr.getAttribute("data-id"), row = DA.rows.find(r => r.id === id); if(!row) continue;
      const cur = Object.assign({days: {}}, row.drive || {}), next = Object.assign({}, cur);
      LINK_KEYS.forEach(([k]) => { const v = tr.querySelector(`input[data-k="${k}"]`).value.trim(); if(v) next[k] = v; else delete next[k]; });
      if(JSON.stringify(next) === JSON.stringify(cur)) continue;
      if(!next.startDate) next.startDate = today();
      next.updatedAt = new Date().toISOString(); next.linkedBy = "trainer";
      keepOthers(next, await sharedGet("drive:" + id).catch(() => null));
      if(await sharedSet("drive:" + id, next) === false) fail++; else { row.drive = next; n++; }
    }
    DA.saving = false;
    toast(fail ? `Couldn’t save ${fail} trainee(s). Try again.` : n ? `✓ Saved ${n} trainee${n === 1 ? "" : "s"}’ links. They’re checked at the end of every shift from now on.` : "Nothing changed.");
    render();
  },
  open(id){ DA.open[id] = !DA.open[id]; render(); },
  refresh(){ DA.rows = null; render(); },
  async check(id){
    DA.busy[id] = true; render();
    try{ const r = await authFetch("/api/drive/check", {id}), j = await r.json().catch(() => ({}));
      if(!r.ok) toast(j.error || "Couldn’t check."); else { const row = DA.rows.find(x => x.id === id); if(row && j.review) row.rv = j.review; toast("✓ Checked."); } }
    catch(err){ toast("Couldn’t check. Check your connection."); }
    DA.busy[id] = false; render();
  },
  async save(id, which, btn){
    const box = btn.closest(".fss-rvform"), sv = String(box.querySelector("[data-score]").value || "").trim();
    if(sv !== "" && !(Number(sv) >= 0 && Number(sv) <= 100)){ toast("The score is a number from 0 to 100."); return; }
    btn.disabled = true;
    try{
      const cur = await FTDrive.saveTrainerScore(id, which, sv, String(box.querySelector("[data-comment]").value || ""));
      const row = (DA.rows || []).find(x => x.id === id); if(row) row.rv = cur;
      toast("✓ Saved. The trainee sees it under the check.");
    }catch(err){ toast("Couldn’t save. Check your connection."); }
    btn.disabled = false; render();
  }
};
// the trainer's score on the Monitoring Sheet ("monitor") or a tracker day ("day:<date>"), trackerreview:<id> — also the
// 📋 Batch Sheet's edit in place (js/ft-batch-sheet.js); comment: null keeps the one there. Throws when it can't be saved.
FTDrive.saveTrainerScore = async function(id, which, score, comment){
  const sv = String(score == null ? "" : score).trim();
  if(sv !== "" && !(Number(sv) >= 0 && Number(sv) <= 100)) throw new Error("range");
  // (strict: a failed read throws, never taken for an empty record and saved over the trainee's checks and grades)
  const cur = (await sharedGetStrict("trackerreview:" + id)) || {days:{}}; if(!cur.days) cur.days = {};
  const target = which === "monitor" ? (cur.monitor = cur.monitor || {}) : (cur.days[which.slice(4)] = cur.days[which.slice(4)] || {});
  target.trainerScore = sv === "" ? null : Math.round(Number(sv));
  if(comment != null){ target.comment = String(comment).trim().slice(0, 4000); target.commentAt = new Date().toISOString(); }
  if(await sharedSet("trackerreview:" + id, cur) === false) throw new Error("save");
  return cur;
};
ftAdminTab("drivetrackers", "📁 Drive Trackers", renderAdminDrive);

// the Scorecard (js/ft-program.js): the tracker days and the Monitoring Sheet, the trainer's score else the check
// ✏️ the on-platform activities that are practice only: graded for the feedback, never counted on a scorecard
// (Day 11's ✉️ Insurance Email Simulator, js/ft-claims-email.js)
// (and the Breakout Session worksheets, off the training: not in the curriculum, so one submitted before isn't scored)
window.ftPracticeDocs = ["claims-email", "breakout-d1", "breakout-d2", "breakout-d7", "breakout-d10", "breakout-d13"];
window.ftDriveItems = ctx => {
  const rv = ctx.rec["trackerreview:"] || {}, out = [];
  // (ctx.range: a week's dates, from ⤓ Fill in the Weekly Ranking: the tracker's days in it only; at: each item's date)
  const inRange = d => !ctx.range || (String(d).slice(0, 10) >= ctx.range[0] && String(d).slice(0, 10) <= ctx.range[1]);
  // (a day whose sheet the system couldn't read isn't a 0: it isn't counted, as in the day's compliance — a trainer's score still is)
  const unread = x => (x.rules || []).some(r => r.id === "sheet" && !r.pass && /can't open|can.t be read|not shared|sign.?in/i.test(String(r.detail || "")));
  const days = Object.entries(rv.days || {}).filter(([d, x]) => x && x.source === "drive" && inRange(d) && (tScore(x) != null || !unread(x)));
  if(days.length){ const vals = days.map(([d, x]) => tScore(x) != null ? tScore(x) : x.pct).filter(v => typeof v === "number");
    out.push({name:`Daily Task Tracker · ${days.length} day${days.length === 1 ? "" : "s"}`, pct:vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null, note:"The average of the days (the trainer’s score where given)", at:days.map(([d]) => d).sort().pop()}); }
  const m = rv.monitor;
  // (the trainer's score stands even when the last automated check couldn't open the file)
  // (ref: the items a trainer can edit in place, js/ft-batch-sheet.js — the Monitoring Sheet in its own trainerScore, an
  // assessment or a Monitoring Sheet items' review as an override; the Daily Task Tracker, an average of days, has none: its
  // days are scored one by one in 📁 Drive Trackers. why: what the score rests on, for a hover)
  if(m && (tScore(m) != null || !m.error)) out.push({name:"Training Progress Monitoring Sheet", ref:"monitor", pct:tScore(m) != null ? tScore(m) : m.pct, note:tScore(m) != null ? "Trainer’s score" : `${m.found} of ${m.total} discussions found`, at:m.checkedAt || "",
    why:tScore(m) != null ? String(m.comment || "") : m.total ? `${m.found} of ${m.total} discussions found in the sheet at the last check` : ""});
  // 📒 the Monitoring Sheet items a slide's 📤 Submit had graded (Day 2's #5–7: /api/monitor/items, js/ft-buffer.js): the
  // score is here, not on the slide (the slide keeps the feedback)
  // 📄 the on-platform assessments graded by their Submit for Grading (js/ft-assess.js, /api/assess/grade)
  // (an activity answered in the 🎧 Call Listening log — Day 3's Reception Listening Activity — counts there instead, with the
  // listening it belongs to: js/ft-listening.js ftListenItems; here as well, it would count twice in the overall)
  const inListening = doc => !!(window.FTListen && (FTListen.sets || []).some(s => s.activity && s.id === doc));
  // (a practice activity is graded for its feedback but kept off the scorecards: window.ftPracticeDocs)
  Object.entries(rv.assess || {}).forEach(([doc, x]) => { if(!x || x.score == null || inListening(doc) || ftPracticeDocs.includes(doc)) return;
    // (its current title: a grade saved before a rename — the breakout worksheets' session names — reads as named now)
    const t = (window.FTAssess && FTAssess.has && FTAssess.has(doc) && FTAssess.title ? FTAssess.title(doc) : "") || x.title || "Assessment";
    out.push({name:`📄 ${t}`, ref:"assess:" + doc, why:String(x.comment || x.summary || x.feedback || ""), pct:Number(x.pct) || 0, note:`${x.score} of ${x.max} points${x.pending ? " · the essays wait for your trainer" : ""} · graded ${x.when || ""}`.trim(), at:x.at || ""}); });
  Object.entries(rv.items || {}).forEach(([k, x]) => { if(!x || !x.result) return;
    out.push({name:`Monitoring Sheet items #${k.split("-").join(", #")}${x.activity ? " · " + x.activity : ""}`, ref:"items:" + k, why:String(x.result.context || ""), pct:Number(x.result.score) || 0, note:`${x.onTime ? "On time" : "Late"} · submitted ${x.when || ""}`.trim(), at:x.at || ""}); });
  return out;
};

(function(){ const s = document.createElement("style"); s.id = "ft-drive"; s.textContent = `
main.main-fdr{max-width:1000px;margin:0 auto;padding:24px 16px 40px;}
.fdr-hero h1{margin:0 0 6px;color:var(--navy);font-size:28px;} .fdr-hero > p{margin:0 0 12px;color:var(--ink-soft);font-size:15px;} .fdr-hero a.btn{text-decoration:none;}
.fdr-preview{padding:10px 14px;margin:0 0 14px;background:#EEF2FF;border:1px solid #C7D2FE;color:#3730A3;font-size:13.5px;}
.fdr-card{padding:18px 20px;margin-bottom:16px;} .fdr-card h2{margin:0 0 6px;color:var(--navy);font-size:20px;} .fdr-card h3{margin:14px 0 4px;color:var(--navy);font-size:16px;}
.fdr-muted{color:var(--ink-soft);font-size:13.5px;}
.fdr-steps{margin:10px 0 8px;padding-left:22px;font-size:14px;line-height:1.5;color:var(--ink);} .fdr-steps li{margin-bottom:8px;} .fdr-steps li::marker{font-weight:800;color:var(--orange-deep);}
.fdr-v{display:block;margin-top:4px;font-weight:700;} .fdr-v.ok{color:#15703A;} .fdr-v.bad{color:#B42318;}
.fdr-vok,.fdr-vbad,.fdr-vmid{margin:4px 0 8px;padding:9px 12px;border-radius:10px;font-weight:700;font-size:14px;} .fdr-vok{background:#E8F6EE;color:#15703A;} .fdr-vbad{background:#FDECEA;color:#B42318;} .fdr-vmid{background:#FFF4E5;color:#8A4A00;}
.fdr-share{margin:0 0 8px;font-size:14px;line-height:1.6;} .fdr-share code{background:#EEF0F6;padding:2px 6px;border-radius:6px;font-size:13px;word-break:break-all;}
.fdr-alert{position:fixed;inset:0;z-index:10060;background:rgba(15,18,40,.5);display:flex;align-items:center;justify-content:center;padding:14px;}
.fdr-alert-why{margin:4px 0 8px;font-size:14px;} .fdr-alert-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;}
.fdr-alert-list li{border:1px solid #F5C2BC;background:#FFF6F5;border-radius:10px;padding:8px 11px;display:flex;flex-direction:column;gap:2px;font-size:13.5px;}
.fdr-alert-list li span{color:#9B2F1C;}
.fdr-notice{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:12px 16px;margin:0 0 12px;border-left:5px solid var(--orange);} .fdr-notice span{flex:1 1 260px;color:var(--ink);font-size:13.5px;}
.fdr-auto{margin:4px 0 10px;padding:10px 12px;border-radius:10px;background:#EEF1F8;border-left:4px solid var(--orange);font-size:13.5px;line-height:1.5;color:var(--ink);} .fdr-err{color:var(--danger);font-weight:700;}
.fdr-l{display:block;margin:10px 0;} .fdr-l > span{display:block;font-weight:700;color:var(--navy);font-size:14px;margin-bottom:4px;} .fdr-l small{color:var(--ink-soft);font-size:12.5px;}
.fdr-st{font-style:normal;font-weight:700;font-size:12px;margin-left:6px;padding:1px 7px;border-radius:9px;} .fdr-st-ok{background:#E6F4EA;color:#1E7B34;} .fdr-st-wait{background:#FFF4E0;color:#9A5B00;} .fdr-st-bad{background:#FDE8E8;color:#B42318;}
.fdr-row{display:flex;gap:8px;align-items:center;margin:4px 0;} .fdr-row input{flex:1;min-width:0;font:inherit;font-weight:500;font-size:14px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;}
.fdr-row .fdr-label{flex:0 1 240px;} .fdr-row a.btn{text-decoration:none;}
.fdr-bulk{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:#F8F9FC;margin:8px 0 12px;}
.fdr-bulk h4{margin:0 0 4px;} .fdr-bulk textarea{width:100%;box-sizing:border-box;font:12.5px 'IBM Plex Mono',ui-monospace,monospace;padding:8px;border:1px solid var(--line);border-radius:8px;}
.fdr-bulk-wrap{overflow:auto;max-height:55vh;margin-top:8px;border:1px solid var(--line);border-radius:8px;background:#fff;}
.fdr-bulk-t{border-collapse:collapse;width:100%;font-size:13px;} .fdr-bulk-t th{position:sticky;top:0;background:#1E2340;color:#fff;text-align:left;padding:6px 8px;font-weight:700;white-space:nowrap;}
.fdr-bulk-t td{border-bottom:1px solid var(--line);padding:4px 6px;} .fdr-bulk-t td:first-child{white-space:nowrap;}
.fdr-bulk-t input{width:100%;min-width:200px;box-sizing:border-box;font:inherit;padding:5px 7px;border:1px solid #D5DAE5;border-radius:6px;}
.fdr-eod{width:100%;box-sizing:border-box;font:inherit;font-size:14px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;resize:vertical;}
.fdr-day{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;} .fdr-day select{font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px;}
.fdr-res-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0;} .fdr-pct{font-size:22px;font-weight:800;} .fdr-pct.ok{color:var(--success);} .fdr-pct.mid{color:#B7791F;} .fdr-pct.bad{color:var(--danger);}
.fdr-pill{font-size:12.5px;font-weight:800;border-radius:999px;padding:3px 10px;background:#FFF3E6;color:var(--orange-deep);}
.fdr-res ul{list-style:none;margin:6px 0;padding:0;font-size:14px;} .fdr-res li{padding:5px 0;border-top:1px solid #F1F2F6;} .fdr-res li span{color:var(--ink-soft);}
.fdr-res li.ok b{color:var(--success);} .fdr-res li.miss b{color:var(--danger);}
.fdr-review{border-left:4px solid var(--navy);background:#F7F8FB;border-radius:8px;padding:8px 12px;margin:8px 0;font-size:14px;} .fdr-review p{margin:4px 0 0;} .fdr-trainer{border-color:var(--orange);}
.fdr-tbl{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:8px;} .fdr-tbl th, .fdr-tbl td{padding:6px 8px;border-top:1px solid var(--line);text-align:left;}
.fdr-tbl th{font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#6B7088;background:#F7F8FB;} .fdr-tbl td.ok{color:var(--success);} .fdr-tbl td.miss{color:var(--danger);}
.fdr-tbl tr.fdr-opt td{color:#9AA0B4;background:#F7F8FB;font-style:italic;} .fdr-tbl tr.fdr-opt small{font-style:normal;}
.fdr-links a, .fdr-aday a{color:var(--orange-deep);font-weight:700;} .fdr-aday{border-top:1px dashed var(--line);padding:8px 0;}
`; document.head.appendChild(s); })();
})();
