/* ============================================================
   🗂 THE BATCH'S VAs: their mock call scorecards, offboarding, and archiving a batch to Google Drive
   ------------------------------------------------------------
   🧑‍🏫 Graders: Mock Calls & Demos (Admin → 🏅 Scorecard → 🧑‍🏫 Graders): every mock call and demo graded on one sheet,
      for the VAs registered in a batch (the current batch first: the active batch that started last). The activity's
      scorecard (js/ft-rubrics.js) in the Training Guide's format: criterion | Score | Remarks, the weighted average, then
      the score in %, the result, the date and the comment; one VA at a time. 💾 Save writes each VA changed into
      labreview:<id>.acts[<activity>], exactly as 🧑‍🏫 Trainer Inputs does (js/ft-sessions.js), so it reaches their
      Practice Lab page, 🏅 My Performance, the Scorecards and the Main Portal.
   🚫 Offboard (the Trainee Audit's and a batch folder's Revoke): the VA's access closes (POST /api/batch/offboard: a Portal
      ticket no longer signs them in, and an open session signs them out) and they leave Batch Folders, Rankings, the
      Trainee Audit and the trainer's tabs. Their records are kept: 🛡 Admin Master Control → 📁 Batches → 🚫 Offboarded VAs → ↩ Restore access.
   📦 Archive a batch (every 📦 Archive button): the trainer gives a Google Drive folder link, and the batch is saved into
      it, in "Batch <id> — Archive <date>": the Scorecard Summary, the Mock Call & Demo Scorecards and the Progress Matrix
      (CSV, made here from the same grading the Scorecards use), the batch summary (JSON) and every VA's full records
      (Full records/<name>.json, made by the Worker). Only once all of it is saved, the batch is archived and, unless the
      trainer unticks it, cleared from the platform (POST /api/batch/purge per VA): the working records go, and the trainee
      record stays, slimmed, with a snapshot of the scorecard, for the Main Portal's 📊 Progress & Feedback, which reads
      this program's records. The batch then shows on the Archive shelf as ☁ Saved to Drive, with the folder's link
      (batchbackup:<batch>, admins only). A batch archived earlier gets ☁ Save to Drive & clear on its card.
   Loaded after js/ft-sessions.js and js/ft-admin-ops.js and before js/ft-program.js, which puts the 🧑‍🏫 Graders tab in
   🏅 Scorecard and the 📁 Batches tab (batchesTab, below) in 🛡 Admin Master Control.
   ============================================================ */
(function(){
"use strict";
if(typeof window.ftAdminTab !== "function") return;
const e = v => esc(String(v == null ? "" : v));
const RUB = () => window.FT_RUBRICS || {list:{}, keys:() => [], forAct:() => null, average:() => null};
const STATUSES = ["Not yet", "Passed", "Redo"];
const tScore = r => r && r.score != null && r.score !== "" && isFinite(Number(r.score)) ? Math.round(Number(r.score)) : null;
// the passing mark: a weighted average of 3 out of 5 (60%). The Result is Passed or Failed by the score, and counts on the
// scorecards once graded; Redo only when the trainer asks for one (↻ Ask for a Redo), which keeps it off them
const PASS = 3;
function autoStatus(d){
  if(!d) return;
  const v = d.score !== "" && isFinite(Number(d.score)) ? Number(d.score) / 20 : null;
  d.status = d.redo ? "Redo" : v == null ? "Not yet" : v >= PASS ? "Passed" : "Failed";
  const rb = document.querySelector("[data-ms-result]"); if(rb && valOf(MS.va) === d) rb.textContent = d.status;
  const sel = document.querySelector("[data-ms-status]"); if(sel && valOf(MS.va) === d) sel.value = d.status;
}
const avgTxt = v => v == null ? "—" : (Math.round(v * 100) / 100).toFixed(2) + "/5";
const today = () => new Date().toISOString().slice(0, 10);
const gone = r => !!(r && (r.offboarded || r.purgedAt));
const keyOf = r => typeof batchKey === "function" ? batchKey(r) : String((r && r.batch) || "");
const labelOf = b => typeof batchLabel === "function" ? batchLabel(b) : b;
// the trainer-led activities: the Mock Calls and Demos (each with its Training Guide scorecard where it has one)
const trainerActs = () => (window.FTSessions && typeof FTSessions.trainerActs === "function" ? FTSessions.trainerActs() : []) || [];
const isAssess = a => /assessment/i.test(String(a && a.kind || ""));
const scoredActs = () => trainerActs().filter(a => RUB().forAct(a) || isAssess(a) || /mock|demo/i.test(String(a.kind || "") + " " + String(a.title || "")));
// 📅 the batch's weeks (the banner's: 7 days from the day it started, Weeks 1–6), for the Week dropdown
const WEEKS = 6, DAY = 864e5;
const t0Of = b => { const s = b && typeof batchStartDate === "function" ? batchStartDate(b) : ""; const t = s ? Date.parse(s + "T00:00:00Z") : NaN; return isFinite(t) ? t : null; };
function nowWeek(b){ const t0 = t0Of(b); if(t0 == null) return 1; if(window.ftWeeks) return ftWeeks.now(b);
  const td = window.FTTrackerRules ? FTTrackerRules.ptDate() : new Date().toISOString().slice(0, 10);
  return Math.max(1, Math.min(WEEKS, Math.floor((Date.parse(td + "T00:00:00Z") - t0) / (7 * DAY)) + 1)); }
const wkRange = (b, n) => { const t0 = t0Of(b); if(t0 == null) return "";
  const r = window.ftWeeks ? ftWeeks.range(b, n) : null; if(r){ const g = s => new Date(s + "T00:00:00Z").toLocaleDateString(undefined, {month: "short", day: "numeric", timeZone: "UTC"}); return g(r[0]) + " – " + g(r[1]); } const f = ms => new Date(ms).toLocaleDateString(undefined, {month: "short", day: "numeric", timeZone: "UTC"}), a = t0 + (n - 1) * 7 * DAY; return f(a) + " – " + f(a + 6 * DAY); };
async function api(path, body){
  const res = await authFetch(path, body || {});
  const j = await res.json().catch(() => ({}));
  if(!res.ok) throw Object.assign(new Error(j.error || ("HTTP " + res.status)), {code:j.code || ""});
  return j;
}

/* ---------- the ledger without the offboarded and the cleared: they're gone from every admin list ---------- */
function hideGone(){
  if(!Array.isArray(state.adminData)) return;
  state.adminDataAll = state.adminData;
  state.adminData = state.adminData.filter(r => !gone(r));
}
const __ledger = window.loadAdminLedger;
if(typeof __ledger === "function") window.loadAdminLedger = async function(){
  await __ledger.apply(this, arguments);
  hideGone(); render();
};
const __quiet = window.loadAdminLedgerQuiet;
if(typeof __quiet === "function") window.loadAdminLedgerQuiet = async function(){
  await __quiet.apply(this, arguments);
  hideGone();
};
const everyone = () => state.adminDataAll || state.adminData || [];

/* ---------- the batches: a Batch ID is B + MMDDYY, the day it started, so the current batch is the active one that started last ---------- */
// (a batch's first day as a time, for ordering: index.html batchStartDate — a B + DDMMYY Batch ID reads as its day; 0 when not a date)
const startOf = b => { const d = typeof batchStartDate === "function" ? batchStartDate(b) : ""; return d ? Date.parse(d + "T00:00:00Z") : 0; };
// (👥 an active trainee, the rule every trainer's list uses — js/ft-roster.js ftActiveTrainee: approved, and not archived,
// rejected, offboarded, cleared or on the platform's block list — so a trainee removed elsewhere is off Graders too)
const active = r => !!r && r.approved === true && !r.archived && !r.rejected && (!window.ftActiveTrainee || ftActiveTrainee(r));
function activeBatches(){
  const ks = new Set((state.adminData || []).filter(active).map(keyOf));
  if(typeof NO_BATCH !== "undefined") ks.delete(NO_BATCH);
  return [...ks].sort((a, b) => startOf(b) - startOf(a) || String(b).localeCompare(String(a)));
}
const registered = b => (state.adminData || []).filter(r => active(r) && keyOf(r) === b)
  .sort((x, y) => String(x.name || "").localeCompare(String(y.name || "")));

/* ============================================================
   📋 Admin → Mock Call Scorecards
   ============================================================ */
const MS = {batch:"", wk:"", act:"", va:"", rv:{}, tr:{}, loadedFor:"", loading:false, draft:{}, saving:false};
const cellOf = (id, act) => ((((MS.rv[id] || {}).acts) || {})[act]) || {};
const dkey = id => MS.act + "|" + id;
// 🎧 the Worker's automatic score of a Transcription Activity recording (trackerreview:<id>.transcribe[n], worker.js
// gradeTranscription), for transcription-1 / transcription-2
function autoOf(id, act){
  const m = /^transcription-([12])$/.exec(String(act || "")), g = m ? ((((MS.tr[id] || {}).transcribe) || {})[m[1]]) : null;
  return g && g.key === "transcription" && Array.isArray(g.scores) ? g : null;
}
function draftOf(id){
  const k = dkey(id);
  if(!MS.draft[k]){
    const c = cellOf(id, MS.act), rb = RUB().forAct(curAct()), got = c.rubric && rb && c.rubric.key === rb.key ? c.rubric : {};
    MS.draft[k] = {status:window.ftResult ? ftResult(c) : c.status || "Not yet", redo:c.redo === true, score:tScore(c) == null ? "" : String(tScore(c)), date:c.date || "", comment:c.comment || "", facilitator:c.facilitator || lastFac(),
      scores:(got.scores || []).slice(), feedback:(got.feedback || []).slice(), scoreTyped:!!c.scoreEdited && tScore(c) != null, dirty:false,
      timing:Object.assign({start:"", end:"", limit:defLimit(MS.act)}, c.timing || {})};
    // (a cell the trainer hasn't scored — no result, no score, no scorecard — starts from the automatic score, not saved
    // until the trainer reviews it: ✓ Accept, or any change, then 💾 Save)
    const auto = autoOf(id, MS.act);
    if(auto && rb && auto.key === rb.key && !c.status && tScore(c) == null && !c.rubric)
      Object.assign(MS.draft[k], {scores:auto.scores.slice(), feedback:auto.scores.map((v, i) => v == null ? "" : String(auto.feedback[i] || "")), score:auto.pct == null ? "" : String(auto.pct), autoFrom:auto.at});
  }
  return MS.draft[k];
}
const valOf = (id) => MS.draft[dkey(id)] || null;
/* ✓ STILL SAVED WHEN NOTHING REALLY CHANGED. A sheet is "● not saved" only while what is on it differs from what is saved:
   an accidental edit typed back (a score changed and put back, a remark typed and erased, Redo clicked twice), a clock
   started by a stray keystroke, or a kept copy brought back that matches the saved one, leaves it saved. Compared: the
   criteria scores and remarks, the score, Redo, the comment, and the date and facilitator where the saved sheet has one.
   (The timer alone never makes a sheet unsaved.) ↩ Undo changes puts a sheet back to what is saved. */
const nNum = v => v == null || v === "" || isNaN(Number(v)) ? null : Number(v);
const nTxt = v => String(v == null ? "" : v).trim();
function sameAsSaved(id, d, act){
  act = act || MS.act; const c = cellOf(id, act);
  if(!d || (d.autoFrom && d.accepted)) return false;   // (🤖 an automatic score ✓ Accepted is the trainer's to save)
  const rb = RUB().forAct(scoredActs().find(a => a.id === act) || null), got = c.rubric && rb && c.rubric.key === rb.key ? c.rubric : {};
  const n = Math.max((d.scores || []).length, (got.scores || []).length, (d.feedback || []).length, (got.feedback || []).length);
  for(let i = 0; i < n; i++){
    if(nNum((d.scores || [])[i]) !== nNum((got.scores || [])[i])) return false;
    if(nTxt((d.feedback || [])[i]) !== nTxt((got.feedback || [])[i])) return false;
  }
  if(nNum(d.score) !== nNum(tScore(c))) return false;
  if(!!d.redo !== (c.redo === true)) return false;
  if(nTxt(d.comment) !== nTxt(c.comment)) return false;
  if(c.date && nTxt(d.date) !== nTxt(c.date)) return false;
  if(c.facilitator && nTxt(d.facilitator) !== nTxt(c.facilitator)) return false;
  // (a sheet never scored: an auto-filled date or facilitator alone isn't a change)
  return true;
}
// (the sheet's "not saved" follows what is on it; a draft back to what is saved is dropped, so the sheet shows the saved one)
function syncDirty(id){
  const k = dkey(id), d = MS.draft[k]; if(!d) return false;
  d.dirty = !sameAsSaved(id, d);
  return d.dirty;
}
/* ⏱ THE GRADING TIMER (the small "Grading time" section at the bottom of each scoresheet)
   Automatic: it starts at the first score, remark or comment typed on the trainee's sheet (or ▶ Start), and finishes
   when the sheet is 💾 Saved (or ⏹ Finish). Time started, Time finished and the Duration are saved with the score
   (labreview:<id>.acts[act].timing). An optional time limit (the demo's ideal time by default: MedLOR 1 h 45, LV
   45 min, from js/ft-demo-guides-data.js; a limit picked is remembered for that activity on this device) shows the
   time left, turns amber in the last 20% and red once over, with a ⏰ alert. */
const TM = {iv:null, told:{}};
function defLimit(act){
  try{ const v = Number(localStorage.getItem("fms-limit:" + act)); if(v > 0) return v; }catch(err){}
  return window.FTDemoGuides && FTDemoGuides.minsFor ? FTDemoGuides.minsFor(act) : null;
}
const tLimit = t => t && Number(t.limit) > 0 ? Number(t.limit) : null;
const tSpent = t => !t || !t.start ? 0 : Math.max(0, (t.end ? Date.parse(t.end) : Date.now()) - Date.parse(t.start));
const hms = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
const tClock = iso => iso ? new Date(iso).toLocaleTimeString([], {hour:"numeric", minute:"2-digit", second:"2-digit"}) : "—";
function tLeft(t){
  const lim = tLimit(t); if(!lim || !t.start) return {txt:"", cls:""};
  const left = lim * 60000 - tSpent(t);
  return left >= 0 ? {txt:`${hms(left)} left`, cls:left <= lim * 60000 * 0.2 ? "warn" : ""} : {txt:`over by ${hms(-left)}`, cls:"over"};
}
function timeHtml(id, d){
  // (one compact line over the metrics: the clock, the time left, started → finished, the limit and ▶ / ⏹ / ↺)
  const t = d.timing || {}, run = t.start && !t.end, lim = tLimit(t), L = tLeft(t);
  const opts = [15, 20, 30, 45, 60, 90, 105, 120];
  if(lim && !opts.includes(lim)) opts.push(lim);
  const tip = "Starts by itself at the first score you type; finishes when you 💾 Save";
  return `<div class="fms-time${run ? " run" : ""}" data-timer="${e(id)}" title="${tip}">
    <span class="fms-time-h">⏱ <b data-t-dur>${t.start ? hms(tSpent(t)) : "0:00"}</b></span>
    <span class="fms-time-left ${L.cls}" data-t-left>${e(L.txt)}</span>
    <span class="fms-time-se" title="Time started → time finished"><b data-t-start>${e(tClock(t.start))}</b> → <b data-t-end>${e(tClock(t.end))}</b></span>
    <select aria-label="Time limit" onchange="FTMockScores.limit('${e(id)}', this.value)"><option value="">No limit</option>${opts.sort((a, b) => a - b).map(n => `<option value="${n}" ${n === lim ? "selected" : ""}>${n >= 60 ? Math.floor(n / 60) + " h" + (n % 60 ? " " + n % 60 + " min" : "") : n + " min"}</option>`).join("")}</select>
    ${run ? `<button type="button" class="fms-tbtn" onclick="FTMockScores.timer('${e(id)}','stop')" title="Finish" aria-label="Finish">⏹</button>`
      : `<button type="button" class="fms-tbtn" onclick="FTMockScores.timer('${e(id)}','start')" title="${t.start ? "Start again from now" : "Start the clock now"}" aria-label="Start">▶</button>`}${t.start ? `<button type="button" class="fms-tbtn" onclick="FTMockScores.timer('${e(id)}','reset')" title="Clear the times" aria-label="Reset">↺</button>` : ""}</div>`;
}
// (every second: the running clocks on the page, without drawing it again; ⏰ once when a timer runs out)
function tick(){
  if(TM.iv) return;
  TM.iv = setInterval(() => {
    const els = document.querySelectorAll(".fms-time[data-timer]");
    if(!els.length){ clearInterval(TM.iv); TM.iv = null; return; }
    els.forEach(el => { const d = valOf(el.getAttribute("data-timer")); if(!d || !d.timing || !d.timing.start) return; const t = d.timing;
      const dur = el.querySelector("[data-t-dur]"); if(dur) dur.textContent = hms(tSpent(t));
      const L = tLeft(t), lf = el.querySelector("[data-t-left]"); if(lf){ lf.textContent = L.txt; lf.className = "fms-time-left " + L.cls; }
      const k = MS.act + "|" + el.getAttribute("data-timer") + "|" + t.start;
      if(L.cls === "over" && !t.end && !TM.told[k]){ TM.told[k] = true; const r = registered(MS.batch).find(x => x.id === el.getAttribute("data-timer")) || {};
        toast(`⏰ Time’s up: ${r.name || "the trainee"} has passed the ${tLimit(t)}-minute timer.`);
        try{ const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .35); }catch(err){} } });
  }, 1000);
}
const curAct = () => scoredActs().find(a => a.id === MS.act) || null;
const dirtyIds = () => Object.keys(MS.draft).filter(k => k.startsWith(MS.act + "|") && MS.draft[k].dirty).map(k => k.slice(MS.act.length + 1));

async function msLoad(force){
  const ids = registered(MS.batch).map(r => r.id), sig = MS.batch + "|" + ids.join(",");
  if(MS.loading || (!force && MS.loadedFor === sig)) return;
  MS.loading = true;
  // (🔁 the scores given on the simulators — the Google Calendar Simulator's scorecard, Ring Channel's graded calls — onto the
  // mock call scorecards nobody scored here, worker.js syncSimScores; once a visit per batch. In the background, AFTER the
  // scorecards are shown: it asks the Portal for every trainee, and waiting for it first kept 🧑‍🏫 Graders on "Loading…")
  const sync = MS.simSynced !== sig && typeof authFetch === "function"; if(sync) MS.simSynced = sig;
  try{
    // (and trackerreview:, for the Transcription Activity's automatic scores)
    const vals = await sharedGetMany(ids.flatMap(id => ["labreview:" + id, "trackerreview:" + id]));
    ids.forEach((id, i) => { MS.rv[id] = vals[i * 2] || {}; MS.tr[id] = vals[i * 2 + 1] || {}; });
    Object.keys(MS.draft).forEach(k => { if(!MS.draft[k].dirty) delete MS.draft[k]; });   // (what isn't being edited shows what is saved)
    restoreDrafts();   // (💾 scores typed before a refresh or a closed tab, not saved yet: back on their sheets)
    // (✓ a draft that matches what is saved — saved meanwhile, or brought back unchanged — is saved, not "● not saved")
    Object.keys(MS.draft).forEach(k => { const i = k.indexOf("|"), act = k.slice(0, i), id = k.slice(i + 1), d = MS.draft[k]; if(d && d.dirty && sameAsSaved(id, d, act)) delete MS.draft[k]; });
    MS.loadedFor = sig;
  }catch(err){ toast("Couldn’t load the scorecards. Check your connection."); }
  MS.loading = false;
  if(state.view === "admin" && state.adminTab === "graders" && !isTyping()) render();
  if(sync) simSync(ids, sig);
}
async function simSync(ids, sig){
  let filled = false;
  const chunks = []; for(let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
  await Promise.all(chunks.map(async c => { try{ const j = await (await authFetch("/api/sim-scores/sync", {ids: c})).json();
    if(j && j.filled && Object.values(j.filled).some(x => Array.isArray(x) ? x.length : x)) filled = true; }catch(err){} }));
  // (something filled: read the scorecards again, keeping what is being typed)
  if(filled && MS.loadedFor === sig && !MS.loading){ MS.loadedFor = ""; msLoad(true); }
}
/* 📝 an Assessment's scoresheet: what the trainee handed in, to grade from — Day 8's Intake Worksheet link (actsub:<id>.items.intakews,
   submitted on the slide, js/ft-intake.js) and Day 5's Attorney Calendar Management Activity's automatic check (calcheck:<id>,
   js/ft-calcheck.js: the share of fields right on the latest submission) */
async function refOf(r, a){
  const box = document.querySelector(`[data-ms-ref="${CSS.escape(r.id)}"]`); if(!box) return;
  let html = "";
  try{
    if(a.id === "intake-worksheet"){
      // (answered on the platform — the Intake lesson's ✍️ Knowledge Check: answers[] — or, before that, a Google Doc's link)
      const sub = (((await sharedGet("actsub:" + r.id)) || {}).items || {}).intakews, link = sub && /^https?:\/\//.test(String(sub.answer || "")) ? String(sub.answer) : "";
      const ans = sub && Array.isArray(sub.answers) ? sub.answers : null, at = e(sub && sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : "");
      html = ans ? `📝 <b>Their Intake Worksheet</b>, answered on the platform · submitted ${at} · ${ans.filter(x => String(x || "").trim()).length} of ${ans.length} documents answered · <details><summary>Read their answers</summary>${(window.FTIntake && FTIntake.wsRows ? FTIntake.wsRows() : ans.map((x, i) => "Document " + (i + 1))).map((t, i) => `<p><b>${e(t)}</b><br>${ans[i] ? e(ans[i]) : "<i>(unanswered)</i>"}</p>`).join("")}</details>`
        : link ? `📝 <b>Their Intake Worksheet</b> · submitted ${at} · <a href="${e(link)}" target="_blank" rel="noopener noreferrer">Open it ↗</a>`
        : `📝 No Intake Worksheet submitted yet (the trainee answers it on the platform: the Intake lesson’s ✍️ Knowledge Check).`;
    } else if(a.id === "lor-drafting"){
      const sub = (((await sharedGet("actsub:" + r.id)) || {}).items || {}).lor, ls = ((sub && sub.answers) || []).map(String).filter(u => /^https?:\/\//.test(u));
      html = ls.length ? `📤 <b>Their LORs</b> · submitted ${e(sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : "")} · ${ls.map((u, i) => `<a href="${e(u)}" target="_blank" rel="noopener noreferrer">${i ? "3P LOR with Affidavit" : "1P LOR"} ↗</a>`).join(" · ")}`
        : `📤 No LOR links submitted yet (the trainee hands them in on Day 11’s LOR Drafting Activity slide). Grade them from their Assessments/Activities folder.`;
    } else if(a.id === "atty-calendar-activity"){
      const it = typeof window.ftCalCheckItems === "function" ? (window.ftCalCheckItems({rec: {"calcheck:": await sharedGet("calcheck:" + r.id)}}) || [])[0] : null;
      html = it ? `📅 <b>Automatic check</b> · ${it.pct == null ? "—" : e(it.pct) + "%"} · ${e(it.note || "")} · your score here replaces it on the Score Card`
        : `📅 Done on the Portal’s 📝 Standard Training - Calendaring Activity? Its score fills this sheet on its own when you open 🧑‍🏫 Graders (the trainer’s final score there, else its automatic check). Nothing there yet: grade it from what they shared in the GC.`;
    } else html = "";
  }catch(err){ html = "Couldn’t load what they submitted. Check your connection."; }
  if(document.body.contains(box)) { if(html) box.innerHTML = html; else box.remove(); }
}
/* 🧾 Score summary (the Calendar Management Mock Call's scorecard): the score's rationale in words, from what the trainer
   entered — the weighted average from each criterion's score and weight, the % it makes, the strongest criteria and those
   to improve with their feedback notes, any criterion not scored yet, the result and the comment. Worked out, not written by
   an AI, so it always says exactly what the sheet holds; it follows each score as it is typed. */
function whyHtml(id){
  const a = curAct(), rb = a ? RUB().forAct(a) : null; if(!rb || rb.key !== "calendar") return "";
  const d = valOf(id) || draftOf(id), sc = rb.criteria.map((k, i) => ({n: k.n, w: k.w || 1, v: d.scores[i] == null || d.scores[i] === "" ? null : Number(d.scores[i]), fb: String(d.feedback[i] || "").trim()}));
  const got = sc.filter(x => x.v != null && isFinite(x.v)), avg = RUB().average(rb, d.scores);
  if(!got.length) return `<h4>🧾 Score summary</h4><p class="fss-muted">Score the criteria above: the summary of why the trainee gets their score is written here as you go.</p>`;
  const wsum = got.reduce((n, x) => n + x.w, 0), pts = got.reduce((n, x) => n + x.v * x.w, 0), pctv = d.score !== "" ? Number(d.score) : Math.round(avg / 5 * 100);
  const top = got.filter(x => x.v >= 4).sort((p, q) => q.v - p.v || q.w - p.w).slice(0, 4), low = got.filter(x => x.v < 3).sort((p, q) => p.v - q.v || q.w - p.w).slice(0, 4), left = sc.filter(x => x.v == null);
  const line = x => `<li><b>${e(x.n)}</b>: ${x.v}/5${x.w !== 1 ? ` (weighs ×${x.w})` : ""}${x.fb ? ` — ${e(x.fb)}` : ""}</li>`;
  return `<h4>🧾 Score summary</h4>
    <p><b>${isFinite(pctv) ? pctv + "%" : "—"}</b>${d.scoreTyped ? " (typed by the trainer)" : ""} from a weighted average of <b>${avgTxt(avg)}</b>: ${got.length} of ${sc.length} criteria scored, ${Math.round(pts * 100) / 100} points out of ${wsum * 5} possible (each criterion 0–5 × its weight), ÷ 5 × 100.</p>
    ${top.length ? `<p class="fms-why-ok">⭐ Strongest</p><ul>${top.map(line).join("")}</ul>` : ""}
    ${low.length ? `<p class="fms-why-imp">🔧 To improve</p><ul>${low.map(line).join("")}</ul>` : `<p class="fms-why-ok">No criterion below 3/5.</p>`}
    ${left.length ? `<p class="fss-muted">Not scored yet (the average counts only what is scored): ${left.map(x => e(x.n)).join(", ")}.</p>` : ""}
    <p>Result: <b>${e(d.status || "Not yet")}</b>${d.comment ? ` · Comment: ${e(String(d.comment).slice(0, 400))}` : ""}</p>`;
}
// mock call or demo: by the scorecard's title, else the activity's (for the Activity list's two groups)
const isMock = a => { const rb = RUB().forAct(a); return /mock call/i.test(rb ? rb.title : "") || (!rb && /mock/i.test(String(a.kind || "") + " " + String(a.title || ""))); };
// (a Remarks or Comment box grows with what is typed, so the text wraps and stays in view)
const grow = t => { if(t && t.tagName === "TEXTAREA"){ t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; } };
const growAll = () => document.querySelectorAll(".fms textarea").forEach(grow);
// 🧑‍🏫 who facilitated the mock call or demo: typed by the trainer, offered again next time (this device), saved with the scores
// 🧑‍🏫 "Facilitated by" as a dropdown: the names already used (saved scores, the admin signed in, the last one picked on this
// device), with ➕ Another name… to add one (it joins the list once saved with a score)
window.ftFacOptions = window.ftFacOptions || ((names, cur) => { const all = [...new Set([...names, cur].map(x => String(x || "").trim()).filter(Boolean))].sort();
  return `<option value="">Choose…</option>${all.map(n => `<option value="${String(n).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c])}" ${n === String(cur || "").trim() ? "selected" : ""}>${String(n).replace(/[&<>]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;"})[c])}</option>`).join("")}<option value="__new">➕ Another name…</option>`; });
window.ftFacOther = window.ftFacOther || (sel => {
  if(sel.value !== "__new"){ sel.setAttribute("data-prev", sel.value); return true; }
  const n = String(prompt("Facilitator’s name") || "").trim().slice(0, 120);
  if(!n){ sel.value = sel.getAttribute("data-prev") || ""; return false; }
  let o = [...sel.options].find(x => x.value === n);
  if(!o){ o = document.createElement("option"); o.value = n; o.textContent = n; sel.insertBefore(o, sel.options[sel.options.length - 1]); }
  sel.value = n; sel.setAttribute("data-prev", n); return true; });
const FAC_KEY = "ft-facilitator";
const lastFac = () => { try{ return localStorage.getItem(FAC_KEY) || ""; }catch(err){ return ""; } };
const keepFac = v => { try{ if(v) localStorage.setItem(FAC_KEY, v); }catch(err){} };
const facNames = () => [...new Set([lastFac(), state.adminName, ...Object.values(MS.rv).flatMap(rv => Object.values((rv && rv.acts) || {}).map(c => c && c.facilitator))].map(x => String(x || "").trim()).filter(Boolean))].sort();
window.addEventListener("resize", () => requestAnimationFrame(growAll));
/* 🧑‍🏫 Graders: Mock Calls & Demos — every mock call and demo scored on this one sheet, the Training Guide's format: the
   batch, the activity and the trainee picked at the top, then criterion | Score | Remarks (green header, banded rows) and the
   WEIGHTED AVERAGE; the score in %, the result, the date and the comment under it; 💾 Save. One trainee at a time
   (‹ › through the batch); what is typed for another trainee is kept until saved. */
function renderMockScores(){
  if(state.adminLoading || !state.adminData){
    if(!state.adminLoading && typeof loadAdminLedger === "function") setTimeout(() => loadAdminLedger(), 0);
    return `<div class="card" style="padding:24px;">Loading the batches…</div>`;
  }
  const batches = activeBatches(), allActs = scoredActs();
  if(!MS.batch || !batches.includes(MS.batch)) MS.batch = batches[0] || "";
  // 📅 the week picked (this week until another is): it sets the banner's week and dates; the Activity list always has
  // every mock call and demo, whatever the week
  const wk = MS.wk === "all" ? "all" : Number(MS.wk) >= 1 ? Number(MS.wk) : nowWeek(MS.batch);
  const mocks = allActs.filter(isMock), demos = allActs.filter(x => !isMock(x) && !isAssess(x)), assess = allActs.filter(isAssess), acts = mocks.concat(demos, assess);
  if(!MS.act || !acts.some(a => a.id === MS.act)) MS.act = (acts[0] || {}).id || "";
  const a = curAct(), rb = a ? RUB().forAct(a) : null, all = registered(MS.batch);
  if(!MS.va || !all.some(r => r.id === MS.va)) MS.va = (all[0] || {}).id || "";
  const r = all.find(x => x.id === MS.va) || null, at = all.findIndex(x => x.id === MS.va);
  const sig = MS.batch + "|" + all.map(x => x.id).join(",");
  if(MS.loadedFor !== sig) setTimeout(() => msLoad(), 0);
  const nDirty = dirtyIds().length, ready = !!(r && a && MS.loadedFor === sig);
  const opt = x => `<option value="${e(x.id)}" ${x.id === MS.act ? "selected" : ""}>${e(x.title)}</option>`;
  const d = ready ? (valOf(r.id) || draftOf(r.id)) : null;
  // (the Result follows the score: a scored sheet still on "Not yet" gets Passed or Redo, unless the trainer picked one)
  // (not an automatic score the trainer hasn't reviewed yet: that stays "Not yet" until they do)
  if(d && d.status === "Not yet" && !(d.autoFrom && !d.dirty)) autoStatus(d);
  const saveBtn = `<button class="btn btn-navy btn-sm fms-savebtn" data-ms-save ${nDirty && !MS.saving ? "" : "disabled"} onclick="FTMockScores.save(this)" title="Only the trainees you changed are saved">${nDirty ? `💾 Save ${nDirty} trainee${nDirty === 1 ? "’s" : "s’"} scores` : "✓ Saved"}</button>`;
  const hasDates = t0Of(MS.batch) != null;
  const ctl = `<div class="fms-pick">
      <label>Week <select aria-label="Week" class="fms-wk" onchange="FTMockScores.week(this.value)">${Array.from({length: WEEKS}, (x, i) => i + 1).map(n => `<option value="${n}" ${wk === n ? "selected" : ""}>Week ${n}${hasDates ? " · " + e(wkRange(MS.batch, n)) : ""}${n === nowWeek(MS.batch) && hasDates ? " (this week)" : ""}</option>`).join("")}<option value="all" ${wk === "all" ? "selected" : ""}>All weeks</option></select></label>
      <select aria-label="Batch" onchange="FTMockScores.batch(this.value)">${batches.length ? batches.map((b, i) => `<option value="${e(b)}" ${b === MS.batch ? "selected" : ""}>${e(labelOf(b))}${i === 0 ? " (current)" : ""}</option>`).join("") : `<option value="">No active batch</option>`}</select>
      <select aria-label="Activity" class="fms-act" onchange="FTMockScores.act(this.value)">${mocks.length ? `<optgroup label="📞 Mock calls">${mocks.map(opt).join("")}</optgroup>` : ""}${demos.length ? `<optgroup label="🖥 Demos">${demos.map(opt).join("")}</optgroup>` : ""}${assess.length ? `<optgroup label="📝 Assessments">${assess.map(opt).join("")}</optgroup>` : ""}</select>
      ${all.length ? `<div class="fms-step"><button class="btn btn-ghost btn-sm" ${at > 0 ? "" : "disabled"} onclick="FTMockScores.step(-1)" title="The previous trainee" aria-label="Previous trainee">‹</button>
        <select aria-label="Trainee" class="fms-va" onchange="FTMockScores.va(this.value)">${all.map(x => `<option value="${e(x.id)}" ${x.id === MS.va ? "selected" : ""}>${e(vaLabel(x, a))}</option>`).join("")}</select>
        <button class="btn btn-ghost btn-sm" ${at >= 0 && at < all.length - 1 ? "" : "disabled"} onclick="FTMockScores.step(1)" title="The next trainee" aria-label="Next trainee">›</button><em>${at + 1} / ${all.length}</em></div>` : ""}
      </div>`;
  // (the pickers sit in the banner's corner: the week, the batch, the activity and the trainee; 💾 Save and ↻ under the
  // scoresheet. No Result picker — the Result follows the score, Passed at 3/5 — and no ⬇ Download: the scores go to
  // management in the Weekly Report)
  const banner = typeof window.ftBanner === "function" ? ftBanner("Graders: Mock Calls &amp; Demos", MS.batch, ctl, {week: wk === "all" ? null : wk, cls: "fms-banner"})
    : `<div class="fms-banner">${ctl}</div>`;
  // (📘 the Demo Process Guides, read over the scoresheet: js/ft-demo-guides.js popup)
  // (📘 the Demo Process Guide, beside the scoresheet: js/ft-demo-guides.js side(); the button shows or hides it)
  const guideOn = !!(window.FTDemoGuides && FTDemoGuides.side && FTDemoGuides.sideOn());
  // (⏱ the grading timer, once a trainee's sheet is drawn, on the same line as 📘, on its left)
  let tbar = "";
  const head = () => `<div class="fms-guides">${tbar}${window.FTDemoGuides && FTDemoGuides.side ? `<button type="button" class="btn ${guideOn ? "btn-navy" : "btn-ghost"} btn-sm" onclick="FTDemoGuides.toggleSide()" title="${guideOn ? "Hide the guide beside the scoresheet" : "Show the steps of the demo beside the scoresheet"}">📘 Demo Process Guide${guideOn ? " ✓" : ""}</button>` : ""}</div>`;
  // 📊 the activity picked (or found with 🔎), every trainee of the batch at once: the result, the score, the date and who graded
  // it, from what is saved (and ● for a sheet typed here and not saved yet); a name opens that trainee's scoresheet
  const allTbl = () => !a || MS.loadedFor !== sig ? "" : `<details class="card fms-all" ${MS.allOpen ? "open" : ""} ontoggle="FTMockScores.allOpen(this.open)">
      <summary>📊 <b>${e(a.title)}</b> · every trainee in ${e(labelOf(MS.batch))} (${all.length})</summary>
      <table class="fms-all-tbl"><thead><tr><th>Trainee</th><th>Result</th><th>Score</th><th>Date</th><th>Graded by</th><th title="Time started → finished">⏱ Time</th></tr></thead><tbody>
      ${all.map(x => { const c = cellOf(x.id, a.id), res = window.ftResult ? ftResult(c) : (c.status || "Not yet"), sc = tScore(c), dd = MS.draft[MS.act + "|" + x.id], au = autoOf(x.id, a.id);
        const src = c.source === "simulator" ? ` <small title="Filled from the ${e(c.simFrom || "simulator")}">🔁</small>` : "";
        return `<tr class="${x.id === MS.va ? "on" : ""}"><td><a href="#" onclick="event.preventDefault();FTMockScores.va('${e(x.id)}')">${e(x.name || x.id)}</a>${dd && dd.dirty ? " <small>● not saved</small>" : ""}</td>
          <td class="fms-r ${res === "Passed" ? "ok" : res === "Failed" ? "bad" : res === "Redo" ? "mid" : ""}">${e(res)}</td>
          <td>${sc != null ? e(sc) + "%" + src : au && au.pct != null ? `<small>🤖 ${e(au.pct)}% to review</small>` : "—"}</td><td>${e(c.date || "")}</td><td>${e(c.facilitator || c.simBy || "")}</td><td>${c.timing && c.timing.start && c.timing.end ? `<span title="${e(tClock(c.timing.start))} → ${e(tClock(c.timing.end))}">${e(hms(tSpent(c.timing)))}</span>` : ""}</td></tr>`; }).join("")}
      </tbody></table></details>`;
  const sheet = inner => `<div class="card fss-admin fms">${head()}${inner}</div>`;
  const wrap = inner => `${banner}${guideOn ? `<div class="fms-split">${sheet(inner)}${FTDemoGuides.side(a ? a.id : "")}</div>` : sheet(inner)}${allTbl()}`;
  if(!batches.length) return wrap(`<p class="fss-muted">No active batch: a batch shows here once its trainees are registered and approved.</p>`);
  if(!a) return wrap(`<p class="fss-muted">No Mock Call, Demo or Assessment in 🧑‍🏫 Trainer Inputs’ list of activities.</p>`);
  if(!r) return wrap(`<p class="fss-muted">No trainees registered in ${e(labelOf(MS.batch))} yet.</p>`);
  if(!ready) return wrap(`<p class="fss-muted">Loading ${e(labelOf(MS.batch))}’s scorecards…</p>`);
  setTimeout(tick, 0);   // (⏱ the running clock)
  setTimeout(growAll, 0);   // (after the draw, the Remarks and Comment boxes take the height of what they hold)
  if(isAssess(a)) setTimeout(() => refOf(r, a), 0);
  const c = cellOf(r.id, a.id), id = e(r.id), auto = autoOf(r.id, a.id), isTr = /^transcription-[12]$/.test(a.id);
  // 🎧 the automatic score: where it came from, ✓ Accept (it then saves as the trainer's), and 🔁 Grade now (the Worker again)
  // (🔁 a scorecard filled from a simulator — worker.js syncSimScores — says so; a score typed here replaces it)
  const simC = r && a ? cellOf(r.id, a.id) : {}, simBar = simC.source === "simulator" ? `<div class="fms-auto">🔁 <b>From the ${e(simC.simFrom || "simulator")}</b>${simC.simBy ? " · " + e(simC.simBy) : ""}${simC.simAt ? " · " + e(String(simC.simAt).slice(0, 10)) : ""} · it follows the simulator until a score is saved here</div>`
    : simC.source === "portal" ? `<div class="fms-auto">🔁 <b>From the Google Calendar Sim</b> · saved there by the trainer (worker.js /api/calsim-card-in)</div>` : "";
  const autoBar = !isTr ? "" : `<div class="fms-auto">${auto ? `🤖 <b>Auto-scored ${e(new Date(auto.at).toLocaleDateString())}</b> · ${auto.pct == null ? "—" : e(auto.pct) + "%"} on ${e(auto.scored)} of ${e(auto.scores.length)} criteria${auto.ai ? "" : " (no AI: you score the rest)"}${d.autoFrom && !d.dirty ? ` · review and Save
      <button class="btn btn-navy btn-sm" type="button" data-ms-accept onclick="FTMockScores.accept('${id}')">✓ Accept the automatic score</button>` : ""}` : `🤖 No automatic score yet (scored when the trainee submits the recording).`}
      <button class="btn btn-ghost btn-sm" type="button" onclick="FTMockScores.regrade('${id}')" title="Score the trainee’s submitted minutes again">🔁 Grade now</button></div>`;
  // (no "name · activity · batch · Saved:" line over the scoresheet: the pickers above say whose it is, and ● not saved is in the trainee dropdown)
  const crit = rb ? rb.criteria.map((k, i) => `<tr${k.retired ? " hidden" : ""}><td>${e(k.n)}${k.w && k.w !== 1 ? ` <em>×${e(k.w)}</em>` : ""}</td>
      <td><input type="number" min="0" max="5" step="0.5" value="${e(d.scores[i] == null ? "" : d.scores[i])}"${d.autoFrom && d.scores[i] == null ? ` placeholder="you" title="The automatic check doesn’t score this one: you do"` : ""} aria-label="${e(k.n)} score" oninput="FTMockScores.crit('${id}',${i},this.value)"></td>
      <td><textarea rows="1" placeholder="Remarks" aria-label="${e(k.n)} remarks" oninput="FTMockScores.fb('${id}',${i},this.value)">${e(d.feedback[i] || "")}</textarea></td></tr>`).join("") : "";
  tbar = timeHtml(r.id, d);
  return wrap(`<div class="fms-sheet" data-va="${id}">
    ${simBar}${autoBar}
    ${rb && (rb.key === "calendar" || rb.key === "transcription") && typeof window.ftRubricAssist === "function" ? `<div class="fms-assist">${window.ftRubricAssist(r, a)}</div>` : ""}
    ${a.id === "intake-packet-demo" ? `<div class="ftis-mcase" data-trainee="${id}"></div>` : ""}
    ${isAssess(a) ? `<div class="fms-auto" data-ms-ref="${id}">Loading what ${e(r.name || "the trainee")} submitted…</div>` : ""}
    ${typeof window.ftMockLinks === "function" ? window.ftMockLinks(r, a) : ""}
    <table class="ftms-tbl fms-tbl"><thead><tr><th>${e((rb ? rb.title : a.title).toUpperCase())}</th><th>Score</th><th>Remarks</th></tr></thead><tbody>
      ${crit}
      ${rb ? `<tr class="ftms-avg"><td>WEIGHTED AVERAGE</td><td data-avg>${avgTxt(RUB().average(rb, d.scores))}</td><td></td></tr>` : ""}
    </tbody></table>
    <div class="fms-savebar"><span class="fms-result ${d.status === "Passed" ? "ok" : d.status === "Failed" ? "bad" : d.status === "Redo" ? "mid" : ""}">Result: <b data-ms-result>${e(d.status)}</b></span>
      ${rb && window.ftSandwichBtn ? ftSandwichBtn(`FTMockScores.sandwich('${id}', this)`) : ""}<button class="btn btn-ghost btn-sm fms-redo" onclick="FTMockScores.redo('${id}')" title="${d.redo ? "Count this score on the scorecards again" : "Ask the trainee to do it again: the score stays off the scorecards until it is re-done"}">${d.redo ? "✓ Redo asked · undo" : "↻ Ask for a Redo"}</button><button class="btn btn-ghost btn-sm" data-ms-undo ${d.dirty && hasSaved(r.id) ? "" : "hidden"} onclick="FTMockScores.undo('${id}')" title="Put this sheet back to what is saved">↩ Undo changes</button>${saveBtn}<button class="btn btn-ghost btn-sm fms-tool" onclick="FTMockScores.refresh()" title="Read the batch and the saved scores again" aria-label="Refresh">↻</button></div>
    <div class="fms-foot">
      ${a.id === CAL_ACT ? cal19Html(id, d) : `<label>Score (%) <input type="number" min="0" max="100" data-score value="${e(d.score)}" oninput="FTMockScores.score('${id}',this.value)"></label>`}
      <label>Facilitated by <select class="fms-fac" data-prev="${e(d.facilitator || "")}" onchange="if(ftFacOther(this)) FTMockScores.field('${id}','facilitator',this.value)">${ftFacOptions(facNames(), d.facilitator)}</select></label>
      <label>Date <input type="date" data-date value="${e(d.date)}" onchange="FTMockScores.field('${id}','date',this.value)"></label>
      <label class="fms-cmt">Comment <span>the trainee sees it</span><textarea rows="2" oninput="FTMockScores.field('${id}','comment',this.value)" placeholder="What went well, what to improve">${e(d.comment)}</textarea></label>
    </div>
    ${rb && rb.key === "calendar" ? `<div class="fms-why" data-why="${id}">${whyHtml(r.id)}</div>` : ""}
    <p class="fss-muted fms-note">Each criterion 0–5 (half points allowed). The weighted average becomes the score in % unless one is typed. Saved scores reach the trainee’s Practice Lab page, 🏅 My Performance, the Scorecards and the Main Portal.</p></div>`);
}
// the average and the score follow what was typed, without drawing the page again (the trainer may be mid-way through a row)
function refreshCol(id){
  const d = valOf(id), rb = RUB().forAct(curAct()); if(!d) return;
  // (⏱ the first thing typed on the sheet starts its clock)
  if(d.timing && !d.timing.start){ d.timing.start = new Date().toISOString(); d.timing.end = ""; const el = document.querySelector(`.fms-time[data-timer="${CSS.escape(id)}"]`);
    if(el){ el.outerHTML = timeHtml(id, d); } tick(); }
  if(!d.date) d.date = today();
  const box = document.querySelector(`.fms-sheet[data-va="${CSS.escape(id)}"]`);
  if(box){
    const avg = rb ? RUB().average(rb, d.scores) : null;
    const av = box.querySelector("[data-avg]"); if(av) av.textContent = avgTxt(avg);
    const s = box.querySelector("[data-score]"); if(s && !d.scoreTyped && !s.hasAttribute("data-cal19")){ d.score = avg == null ? "" : String(Math.round(avg / 5 * 100)); s.value = d.score; }
    autoStatus(d);
    const dt = box.querySelector("[data-date]"); if(dt && !dt.value) dt.value = d.date;
  }
  if(!box) autoStatus(d);
  const was = d.dirty; syncDirty(id);
  if(box){
    const tag = box.querySelector(".fms-tag"); if(tag){ tag.className = "fms-tag" + (d.dirty ? " dirty" : ""); if(d.dirty) tag.textContent = "● not saved"; }
    const un = box.querySelector("[data-ms-undo]"); if(un) un.hidden = !d.dirty || !hasSaved(id);
    if(document.activeElement && box.contains(document.activeElement)) grow(document.activeElement);
  }
  const w = document.querySelector(`.fms-why[data-why="${CSS.escape(id)}"]`); if(w) w.innerHTML = whyHtml(id);
  const n = dirtyIds().length, btn = document.querySelector("[data-ms-save]");
  if(btn){ btn.disabled = !n || MS.saving; btn.textContent = n ? `💾 Save ${n} trainee${n === 1 ? "’s" : "s’"} scores` : "✓ Saved"; }
  // (the trainee picker's "● not saved" follows too)
  if(was !== d.dirty){ const o = document.querySelector(`.fms-va option[value="${CSS.escape(id)}"]`); if(o) o.textContent = vaLabel(registered(MS.batch).find(x => x.id === id) || {id}, curAct()); }
}
// (a trainee in the picker: the saved result and score, and "● edited, not saved" beside it while changes wait for 💾 Save)
function vaLabel(x, a){
  const dd = MS.draft[MS.act + "|" + x.id], c = a ? cellOf(x.id, a.id) : {};
  const res = window.ftResult ? ftResult(c) : c.status, saved = res && res !== "Not yet" ? ` · ${res}${tScore(c) != null ? " " + tScore(c) + "%" : ""}` : "";
  const tag = dd && dd.dirty ? (saved ? saved + " · ● edited, not saved" : " · ● not saved") : saved || (a && autoOf(x.id, a.id) ? " · 🤖 auto-scored, to review" : "");
  return (x.name || x.id) + tag;
}
const hasSaved = id => { const c = cellOf(id, MS.act); return !!(c.status || tScore(c) != null || c.rubric || c.comment); };
/* 💾 SCORES TYPED BUT NOT SAVED YET are never lost: kept on this device as they are typed (every 2 s), put back on their
   sheets when Graders opens the same batch again (a refresh, a closed tab, a crash), and leaving the page with any unsaved asks
   first. A sheet saved, or its scores reset, is dropped from the kept copy. (Two trainees' MedLOR Recorded Demonstration
   scores were typed and never saved, with no copy anywhere to recover them from.) */
const KEEP = "ft_graders_unsaved_v1";
const dirtyAll = () => Object.keys(MS.draft).filter(k => MS.draft[k] && MS.draft[k].dirty);
let kept = "";
function keepDrafts(){
  try{
    const ks = dirtyAll(), v = ks.length ? JSON.stringify({batch: MS.batch, at: Date.now(), drafts: Object.fromEntries(ks.map(k => [k, MS.draft[k]]))}) : "";
    if(v === kept) return; kept = v;
    if(v) localStorage.setItem(KEEP, v); else localStorage.removeItem(KEEP);
  }catch(err){}
}
function restoreDrafts(){
  try{
    const v = JSON.parse(localStorage.getItem(KEEP) || "null"); if(!v || v.batch !== MS.batch || !v.drafts) return;
    let n = 0; Object.entries(v.drafts).forEach(([k, d]) => { if(d && !(MS.draft[k] && MS.draft[k].dirty)){ MS.draft[k] = Object.assign({}, d, {dirty: true}); n++; } });
    if(n && typeof toast === "function") toast(`💾 ${n} scoresheet${n === 1 ? "" : "s"} typed before and not saved yet ${n === 1 ? "is" : "are"} back: press 💾 Save to keep ${n === 1 ? "it" : "them"}.`);
  }catch(err){}
}
setInterval(keepDrafts, 2000);
window.addEventListener("beforeunload", ev => { keepDrafts(); if(dirtyAll().length){ ev.preventDefault(); ev.returnValue = ""; } });
/* 📅 The Attorney Calendar Management Activity is scored ALL OR NOTHING PER ITEM, not like the calendar mock call: the items fully
   right out of 19, read on the 5-point scale (4/19 = 1.05/5). The trainer types the items right; the score kept is their share
   (Math.round(n / 19 × 100), 21 for 4), which ftTrainerItems reads back as n/19 (its mark5 n/19 × 5) — the Portal's Calendaring
   Activity fills it the same way. */
const CAL_ACT = "atty-calendar-activity";
const of19 = v => { if(v === "" || v == null || !isFinite(Number(v))) return null; const n = Math.round(Number(v) * 19 / 100);
  return n >= 0 && n <= 19 && Math.round(n / 19 * 100) === Math.round(Number(v)) ? n : null; };
const cal19Txt = n => n == null ? "" : `= ${(Math.round(n / 19 * 500) / 100).toFixed(2)}/5 (${Math.round(n / 19 * 100)}%)`;
function cal19Html(id, d){
  const n = of19(d.score), odd = d.score !== "" && d.score != null && n == null;
  return `<label class="fms-cal19" title="All or nothing per item: an item counts only when every part of it is right">Items fully right
    <input type="number" min="0" max="19" step="1" data-score data-cal19 value="${n == null ? "" : n}"${odd ? ` placeholder="${e(d.score)}%"` : ""} oninput="FTMockScores.cal19('${id}',this)" aria-label="Items fully right, out of 19"> / 19
    <b data-cal19-of5>${cal19Txt(n)}</b>${odd ? ` <small>saved as ${e(d.score)}%</small>` : ""}</label>`;
}
window.FTMockScores = {
  // 📅 the Attorney Calendar Management Activity: the items right out of 19, kept as their share
  cal19(id, el){ const raw = String(el.value).trim(), n = raw === "" ? null : Number(raw), ok = n != null && Number.isInteger(n) && n >= 0 && n <= 19;
    el.setAttribute("aria-invalid", String(raw !== "" && !ok));
    if(raw !== "" && !ok) return;
    FTMockScores.score(id, ok ? String(Math.round(n / 19 * 100)) : "");
    const o = el.parentNode && el.parentNode.querySelector("[data-cal19-of5]"); if(o) o.textContent = cal19Txt(ok ? n : null); },
  // ⬇ the batch's Mock Call & Demo Scorecards (the same file as its ⬇ Records: every criterion, score and feedback)
  async download(){
    if(MS.dl || !MS.batch) return; MS.dl = true; render();
    try{ const members = registered(MS.batch).filter(r => !gone(r)), rows = await gather(members), f = buildFiles(MS.batch, rows).find(x => /Scorecards\.csv$/.test(x.name));
      if(!f){ toast("Nothing to download yet."); }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + f.text], {type: "text/csv"})); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    }catch(err){ toast("Couldn’t prepare the download. Try again."); }
    MS.dl = false; render();
  },
  batch(b){ MS.batch = b; MS.va = ""; render(); },
  week(w){ MS.wk = w; render(); },
  allOpen(v){ MS.allOpen = !!v; },
  // 🔎 the search over the scoresheets: an activity's or a trainee's name (or part of it) opens that activity / that trainee
  find(q){
    const n = String(q || "").trim().toLowerCase(); if(!n) return;
    const has = x => String(x || "").toLowerCase().includes(n), all = registered(MS.batch);
    const a = scoredActs().find(x => String(x.title).toLowerCase() === n) || scoredActs().find(x => has(x.title) || has(x.id));
    const v = all.find(x => String(x.name || x.id).toLowerCase() === n) || all.find(x => has(x.name) || has(x.id));
    if(!a && !v){ toast(`Nothing in ${labelOf(MS.batch)}’s scorecards matches “${q}”.`); return; }
    if(a) MS.act = a.id; if(v) MS.va = v.id;
    if(a && !v) MS.allOpen = true;   // (an activity searched for: every trainee's score for it, open)
    render();
  },
  // (the Result of the trainee on screen: it follows the score, with no picker of its own)
  status(){ const d = valOf(MS.va); return d ? d.status : ""; },
  // ↻ the trainer asks for a Redo (or takes it back): the Result is Redo, off the scorecards, until it is graded again
  redo(id){ const d = draftOf(id); d.redo = !d.redo; if(!d.date) d.date = today(); autoStatus(d); syncDirty(id); render(); },
  // ↩ Undo changes: the sheet back to what is saved (the unsaved edits dropped)
  undo(id){ if(!confirm("Put this scoresheet back to what is saved? The changes not saved are dropped.")) return; delete MS.draft[dkey(id)]; keepDrafts(); render(); },
  // one VA at a time: unsaved scores stay in their draft while another VA is shown, and 💾 Save saves every VA changed
  va(id){ MS.va = id; render(); },
  // ⤓ from the booking rule check (js/ft-calrules.js FTCalRules.fill): {criterion index: score}, never over a typed score
  // (and from ✍️ the writing check, js/ft-writing.js: notes, {criterion index: its Remarks}, where the Remarks are empty)
  fillCrit(vals, notes){ const id = MS.va, d = draftOf(id); let n = 0; Object.entries(vals || {}).forEach(([i, v]) => { if(d.scores[i] == null || d.scores[i] === ""){ d.scores[i] = v; n++;
      if(notes && notes[i] && !String(d.feedback[i] || "").trim()) d.feedback[i] = String(notes[i]).slice(0, 600); } });
    if(n){ d.dirty = true; if(!d.date) d.date = today(); if(!d.scoreTyped){ const avg = RUB().average(RUB().forAct(curAct()), d.scores); d.score = avg == null ? "" : String(Math.round(avg / 5 * 100)); } autoStatus(d); }
    render(); return n; },
  // 🎧 ✓ Accept the automatic score: the trainee's draft, as filled in from it, becomes the trainer's to save (the Result
  // follows its score, as when the trainer scores it)
  accept(id){ const d = draftOf(id); d.accepted = true; d.dirty = true; if(!d.date) d.date = today(); autoStatus(d); render(); },
  // 🔁 Grade now: the Worker scores the trainee's submitted minutes again (an admin's force), and the sheet shows it
  async regrade(id){
    const m = /^transcription-([12])$/.exec(MS.act); if(!m) return;
    try{ const j = await api("/api/transcribe/grade", {id, n:Number(m[1]), force:true});
      const tr = MS.tr[id] = MS.tr[id] || {}; tr.transcribe = Object.assign({}, tr.transcribe, {[m[1]]: j.grade});
      const k = dkey(id); if(MS.draft[k] && !MS.draft[k].dirty) delete MS.draft[k];
      toast(`🤖 Scored automatically: ${j.grade.pct == null ? "—" : j.grade.pct + "%"}. Review it, then Save.`); }
    catch(err){ toast("Couldn’t grade it: " + err.message); }
    render();
  },
  autoOf,
  // (the activity picked here: 🗣 Debrief Roundtable opens on its debrief)
  current(){ return MS.act; },
  // ⏱ ▶ Start (again from now), ⏹ Finish, ↺ clear; and the time limit picked (remembered for the activity on this device)
  timer(id, what){ const d = draftOf(id), t = d.timing = d.timing || {start:"", end:"", limit:defLimit(MS.act)};
    if(what === "start"){ t.start = new Date().toISOString(); t.end = ""; } else if(what === "stop"){ if(t.start && !t.end) t.end = new Date().toISOString(); } else { t.start = ""; t.end = ""; }
    syncDirty(id); render(); },
  limit(id, v){ const d = draftOf(id), n = Number(v) > 0 ? Number(v) : null; d.timing = Object.assign(d.timing || {start:"", end:""}, {limit:n});
    try{ localStorage.setItem("fms-limit:" + MS.act, n ? String(n) : "0"); }catch(err){} render(); },
  step(n){ const all = registered(MS.batch), i = all.findIndex(r => r.id === MS.va), j = i + n; if(j >= 0 && j < all.length){ MS.va = all[j].id; render(); } },
  act(a){ MS.act = a; render(); },
  refresh(){ MS.loadedFor = ""; MS.simSynced = "";   // (↻ reads the simulators again too)
    if(window.FTMockLinks) FTMockLinks.refresh(); if(typeof loadAdminLedger === "function") loadAdminLedger(); else render(); },
  crit(id, i, val){ const d = draftOf(id), t = String(val).trim(); d.scores[i] = t === "" ? null : Math.max(0, Math.min(5, Number(t))); refreshCol(id); },
  fb(id, i, val){ draftOf(id).feedback[i] = String(val).slice(0, 600); refreshCol(id); },
  // ✨ Humanize remarks (Sandwich): the trainee's Remarks and comment rewritten by the AI (js/ft-sessions.js ftSandwich), into the
  // draft — reviewed, then 💾 Save
  sandwich(id, btn){
    const d = draftOf(id), a = curAct(), rb = RUB().forAct(a), r = registered(MS.batch).find(x => x.id === id) || {};
    if(!rb || !window.ftSandwichRun) return;
    return ftSandwichRun(btn, {title: a.title, kind: a.kind, name: r.name || "", comment: d.comment,
      criteria: rb.criteria.map((k, i) => ({n: k.n, retired: k.retired, score: d.scores[i], remark: d.feedback[i]}))}, out => {
      out.remarks.forEach((t, i) => { if(t) d.feedback[i] = t; }); if(out.comment) d.comment = out.comment;
      d.dirty = true; if(!d.date) d.date = today(); render(); });
  },
  score(id, val){ const d = draftOf(id); d.score = String(val).trim(); d.scoreTyped = d.score !== ""; refreshCol(id); },
  field(id, f, val){ if(f === "status") draftOf(id).statusTyped = true; draftOf(id)[f] = f === "comment" ? String(val).slice(0, 4000) : f === "facilitator" ? String(val).slice(0, 120) : String(val); refreshCol(id); },
  async save(btn){
    const ids = dirtyIds(), act = MS.act, rb = RUB().forAct(curAct());
    for(const id of ids){ const s = valOf(id).score; if(s !== "" && !(Number(s) >= 0 && Number(s) <= 100)){ toast("A score is a number from 0 to 100."); return; } }
    MS.saving = true; if(btn) btn.disabled = true;
    ids.forEach(id => keepFac(String(valOf(id).facilitator || "").trim()));
    let ok = 0, sent = 0, unsent = 0;
    for(const id of ids){
      const d = valOf(id);
      try{
        // (strict: a failed read throws, never taken for an empty record and saved over the trainer's other reviews and scores)
        const cur = (await sharedGetStrict("labreview:" + id)) || {};
        cur.acts = cur.acts || {};
        const avg = rb ? RUB().average(rb, d.scores) : null;
        autoStatus(d);
        // (⏱ 💾 Save finishes a running clock; the times are kept with the score)
        const t = d.timing || {}; if(t.start && !t.end) t.end = new Date().toISOString();
        // (merged into what is saved: anything another screen keeps on the activity stays — scoreEdited, from a score typed
        // in the 📋 Batch Sheet, kept while the score is the trainer's own)
        cur.acts[act] = Object.assign({}, cur.acts[act] || {}, {scoreEdited:!!d.scoreTyped && d.score !== ""}, {status:d.status || "Not yet", redo:!!d.redo, score:d.score === "" ? null : Math.round(Number(d.score)), date:d.date || today(),
          comment:String(d.comment || "").trim().slice(0, 4000), facilitator:String(d.facilitator || "").trim().slice(0, 120), at:new Date().toISOString()},
          d.autoFrom ? {source:"auto-reviewed", autoAt:d.autoFrom} : {source:undefined, autoAt:undefined},
          t.start ? {timing:{start:t.start, end:t.end, limit:tLimit(t), mins:Math.round(tSpent(t) / 6000) / 10}} : {timing:undefined},
          // (☎ 🗂 the graded call on its Ring Channel line and the CMS record it was scored beside, js/ft-mockcall-links.js)
          window.FTMockLinks && FTMockLinks.sources(id, curAct()) ? {sources:FTMockLinks.sources(id, curAct())} : {},
          rb && d.scores.some(x => x != null) ? {rubric:{key:rb.key, scores:rb.criteria.map((k, i) => d.scores[i] == null ? null : d.scores[i]),
            feedback:rb.criteria.map((k, i) => String(d.feedback[i] || "").trim().slice(0, 600)), avg:avg == null ? null : Math.round(avg * 100) / 100}} : rb ? {rubric:undefined} : {});
        if(await sharedSet("labreview:" + id, cur) === false) throw new Error("save");
        MS.rv[id] = cur; delete MS.draft[dkey(id)]; ok++;
        // (🗓 a Calendar Management Mock Call with every criterion scored: sent to the trainee's Google Calendar Simulator
        // scorecards on the Training Portal too, js/ft-calrules.js pushCard, so both sides show the same card)
        if(rb && rb.key === "calendar" && window.FTCalRules && FTCalRules.pushCard){
          const p = await FTCalRules.pushCard(id, rb.criteria.map((k, i) => d.scores[i]), rb.criteria.map((k, i) => String(d.feedback[i] || "").trim()), String(d.facilitator || "").trim() || "Trainer");
          if(p === true) sent++; else if(p === false) unsent++;
        }
      }catch(err){ /* left as not saved: the button offers it again */ }
    }
    MS.saving = false;
    toast((ok === ids.length ? `✓ Saved ${ok} scorecard${ok === 1 ? "" : "s"}. Each VA sees theirs on their Practice Lab page.` : `Saved ${ok} of ${ids.length}. The rest weren’t saved: check your connection and save again.`)
      + (sent ? ` 🗓 ${sent} also on the Google Calendar Sim.` : "") + (unsent ? ` ${unsent} couldn’t be sent to the Google Calendar Sim.` : ""));
    render();
  }
};
ftAdminTab("graders", "🧑‍🏫 Graders: Mock Calls & Demos", renderMockScores);

/* ============================================================
   🚫 Offboarding a VA (the Trainee Audit's and a batch folder's Revoke)
   ============================================================ */
window.confirmRevokeTrainee = async function(id, name){
  const reason = prompt(`Offboard ${name}?\n\nTheir access to this program is revoked now (the Main Portal can't sign them in here again, and an open session signs out within a minute), and they're removed from the Batch Folders, Rankings, Trainee Audit, Trainer Inputs and the Scorecards. Their records are kept: 🛡 Admin Master Control → 📁 Batches → 🚫 Offboarded VAs → ↩ Restore access brings them back as they were.\n\nReason (optional, kept with the record):`, "");
  if(reason === null) return;
  try{ await api("/api/batch/offboard", {id, reason}); toast(`🚫 ${name} offboarded: access revoked and removed from the batch folders.`); }
  catch(err){ toast("Couldn’t offboard: " + err.message); return; }
  await loadAdminLedger();
};
window.restoreOffboarded = async function(id, name){
  if(!confirm(`Restore ${name}'s access? They can open the program from the Main Portal again and show up in their batch folder.`)) return;
  try{ await api("/api/batch/offboard", {id, restore:true}); toast(`↩ ${name}'s access is restored.`); }
  catch(err){ toast("Couldn’t restore: " + err.message); return; }
  await loadAdminLedger();
};
const __row = window.renderAdminRow;
if(typeof __row === "function") window.renderAdminRow = function(){
  return __row.apply(this, arguments).replace(/(onclick="confirmRevokeTrainee\([^"]*\)")>Revoke<\/button>/, `$1 title="Revoke this VA's access and remove them from the batch folders (their records are kept)">🚫 Offboard</button>`);
};

/* ============================================================
   📦 Archive a batch: saved to Google Drive first, then cleared from the platform
   ============================================================ */
const BB = {list:null, loading:false};
async function loadBackups(){
  if(BB.loading) return; BB.loading = true;
  try{ const keys = await sharedList("batchbackup:"); BB.list = (await sharedGetMany(keys)).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at))); }
  catch(err){ BB.list = BB.list || []; }
  BB.loading = false;
  if(state.view === "admin" && ["batches", "audit"].includes(state.adminTab) && !state.batchFolder && !isTyping()) render();
}
// (a cell that starts like a formula — =, +, -, @, a tab — is kept as text, so a name or a comment can't run in Excel or Sheets)
const csvCell = v => { const t = String(v == null ? "" : v); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
const csv = rows => rows.map(r => r.map(csvCell).join(",")).join("\r\n");
const pct = v => v == null ? "" : v;
// every VA's grades, from the same grading systems (and the same records) the Scorecards collect
async function gather(members){
  const P = window.LSH_PROGRAM || {}, srcs = (P.sources || []).filter(s => s.key), shared = P.shared || [];
  const want = []; members.forEach(r => srcs.forEach(s => want.push(s.key + r.id)));
  const vals = [];
  for(let i = 0; i < want.length; i += 90) vals.push(...await sharedGetMany(want.slice(i, i + 90)));
  const sh = {}, shv = shared.length ? await sharedGetMany(shared) : [];
  shared.forEach((k, i) => { sh[k] = shv[i] || null; });
  return members.map((r, i) => {
    const rec = {}; srcs.forEach((s, j) => { rec[s.key] = vals[i * srcs.length + j] || null; });
    let sc = null; try{ sc = window.lshProgram ? lshProgram.compute({id:r.id, progress:r.dayProgress || {}, rec, shared:sh}) : null; }catch(err){ sc = null; }
    return {r, rec, sc};
  });
}
const snapshot = (g, acts) => {
  const mine = ((g.rec["labreview:"] || {}).acts) || {};
  return {at:new Date().toISOString(), overall:g.sc ? g.sc.overall : null, lessons:g.sc ? {done:g.sc.done, total:g.sc.total} : null,
    systems:g.sc ? g.sc.rows.filter(x => !x.s.hidden).map(x => ({id:x.s.id, label:x.s.label, avg:x.avg, graded:x.graded})) : [],
    trainerActs:Object.fromEntries(acts.filter(a => mine[a.id]).map(a => { const c = mine[a.id];
      return [a.id, {title:a.title, status:c.status || "", score:tScore(c), avg:c.rubric ? c.rubric.avg : null, date:c.date || "", comment:String(c.comment || "").slice(0, 1500)}]; }))};
};
function buildFiles(batch, rows){
  // (a hidden grading system has no column of its own: its items are on another's, js/ft-program.js)
  const acts = trainerActs(), srcs = (rows.length && rows[0].sc ? rows[0].sc.rows.map(x => x.s) : ((window.LSH_PROGRAM || {}).sources || [])).filter(s => !s.hidden);
  const lab = g => ((g.rec["labreview:"] || {}).acts) || {};
  const name = g => g.r.name || g.r.id, B = labelOf(batch);
  const summary = [["Trainee", "Batch", "Status", "Lessons finished", ...srcs.map(s => s.label + " (%)"), "Overall (%)", ...acts.map(a => a.title + " (%)")]]
    .concat(rows.map(g => [name(g), B, g.r.archived ? "Archived" : "Active", g.sc ? `${g.sc.done}/${g.sc.total}` : "",
      ...(g.sc ? g.sc.rows.filter(x => !x.s.hidden).map(x => pct(x.avg)) : srcs.map(() => "")), g.sc ? pct(g.sc.overall) : "",
      ...acts.map(a => { const c = lab(g)[a.id]; return c ? (tScore(c) != null ? tScore(c) : c.status || "") : ""; })]));
  const cards = [["Trainee", "Batch", "Activity", "Kind", "Result", "Score (%)", "Weighted average (/5)", "Date", "Facilitated by", "Criterion", "Criterion score (/5)", "Criterion feedback", "Trainer's comment"]];
  rows.forEach(g => acts.forEach(a => {
    const c = lab(g)[a.id]; if(!c) return;
    const rb = RUB().forAct(a), base = [name(g), B, a.title, a.kind || "", c.status || "", pct(tScore(c)), c.rubric && c.rubric.avg != null ? c.rubric.avg : "", c.date || "", c.facilitator || ""];
    if(rb && c.rubric && c.rubric.key === rb.key) rb.criteria.forEach((k, i) => k.retired || cards.push([...base, k.n, c.rubric.scores[i] == null ? "" : c.rubric.scores[i], (c.rubric.feedback || [])[i] || "", i === 0 ? c.comment || "" : ""]));
    else cards.push([...base, "", "", "", c.comment || ""]);
  }));
  const lessons = typeof DAYS !== "undefined" ? DAYS : [], nm = d => typeof ftName === "function" ? ftName(d.id) : "Lesson " + d.id;
  const matrix = [["Trainee", "Batch", "Registered", "Last active", ...lessons.map(nm), ...acts.map(a => a.title), "Practice Sessions submitted", "Overall (%)"]]
    .concat(rows.map(g => { const dp = g.r.dayProgress || {}, runs = Object.values(((g.rec["sessions:"] || {}).runs) || {}).filter(x => x && x.submittedAt).length;
      return [name(g), B, String(g.r.registeredAt || "").slice(0, 10), String(g.r.lastActive || "").slice(0, 10),
        ...lessons.map(d => { const p = dp[d.id] || {}; return (p.done ? "✓" : "") + (typeof p.score === "number" ? (p.done ? " " : "") + p.score + "%" : ""); }),
        ...acts.map(a => { const c = lab(g)[a.id]; return c && c.status ? c.status + (tScore(c) != null ? " " + tScore(c) + "%" : "") : ""; }),
        runs, g.sc ? pct(g.sc.overall) : ""]; }));
  const json = {exportedAt:new Date().toISOString(), program:"LSH Standard Foundational Training", batch:B,
    trainees:rows.map(g => ({record:g.r, scorecard:snapshot(g, acts)}))};
  return [{name:`${B} - Scorecard Summary.csv`, text:csv(summary)}, {name:`${B} - Mock Call & Demo Scorecards.csv`, text:csv(cards)},
    {name:`${B} - Progress Matrix.csv`, text:csv(matrix)}, {name:`${B} - Batch Summary.json`, text:JSON.stringify(json, null, 1)}];
}

const FOLDER_PREF = "ft-archive-drive-folder";
const pref = () => { try{ return localStorage.getItem(FOLDER_PREF) || ""; }catch(err){ return ""; } };
const __archive = window.confirmArchiveBatch;   // the engine's own: archive without a backup (records stay)
function membersOf(batch){ return everyone().filter(r => keyOf(r) === batch && !gone(r)); }
function archiveDialog(batch){
  const members = membersOf(batch);
  if(!members.length){ toast("Nothing to archive in this batch."); return; }
  document.querySelectorAll(".fba-ov").forEach(x => x.remove());
  const ov = document.createElement("div");
  ov.className = "overlay fba-ov";
  ov.innerHTML = `<div class="card fba-card" role="dialog" aria-modal="true" aria-labelledby="fbaTitle">
    <h3 id="fbaTitle">📦 Archive ${e(folderLabel(batch))} <span>${members.length} VA${members.length === 1 ? "" : "s"}</span></h3>
    <p>Before the batch is archived, a backup is saved to Google Drive, in a folder <b>Batch ${e(labelOf(batch))} — Archive ${today()}</b> inside the folder you give:</p>
    <ul><li>📊 <b>Scorecard Summary</b> — each VA’s grades by grading system, the overall, and every Mock Call and Demo score</li>
      <li>📋 <b>Mock Call &amp; Demo Scorecards</b> — each scorecard criterion by criterion, with the feedback and comments</li>
      <li>📈 <b>Progress Matrix</b> — each VA × lesson, activity and result</li>
      <li>🗂 <b>Full records</b> — every VA’s complete records (JSON), and the batch summary</li></ul>
    <label class="fba-l">Google Drive folder link<input type="url" id="fbaFolder" placeholder="https://drive.google.com/drive/folders/…" value="${e(pref())}"></label>
    <p class="fba-hint">The folder has to be shared with the program’s Google service account as <b>Editor</b> (Content manager on a Shared Drive).</p>
    <label class="fba-c"><input type="checkbox" id="fbaPurge" checked> Then clear the batch’s records from this platform. The VAs’ scorecard stays recorded for the Main Portal, and their access closes.</label>
    <div class="fba-log" id="fbaLog" aria-live="polite"></div>
    <div class="fba-btns"><button class="btn btn-ghost btn-sm fba-del" data-del title="Delete the batch's VAs and every record of theirs, with no backup">🗑 Delete the batch</button><button class="btn btn-ghost btn-sm" data-cancel>Cancel</button><button class="btn btn-navy btn-sm" data-go>☁ Save to Drive &amp; archive</button></div></div>`;
  document.body.appendChild(ov);
  const log = (m, cls) => { const l = ov.querySelector("#fbaLog"); l.insertAdjacentHTML("beforeend", `<div class="${cls || ""}">${m}</div>`); l.scrollTop = l.scrollHeight; };
  ov.querySelector("[data-cancel]").onclick = () => { if(!ov.dataset.busy) ov.remove(); };
  ov.addEventListener("click", ev => { if(ev.target === ov && !ov.dataset.busy) ov.remove(); });
  ov.querySelector("#fbaFolder").focus();
  // 🗑 Delete the batch: no Drive backup; every VA's records go (POST /api/batch/purge), then their trainee record too, and their
  // access closes. Asked twice: the Batch ID typed back, since nothing can be restored after it.
  ov.querySelector("[data-del]").onclick = async () => {
    const id = labelOf(batch), typed = prompt(`Delete Batch ${id} and its ${members.length} VA${members.length === 1 ? "" : "s"} for good? Every record of theirs is removed from this platform, with no backup, and their access closes. This can't be undone.\n\nType the Batch ID (${id}) to delete it:`);
    if(typed == null) return;
    if(String(typed).trim().toUpperCase() !== String(id).trim().toUpperCase()){ toast("The Batch ID didn’t match: nothing was deleted."); return; }
    ov.dataset.busy = "1"; ov.querySelectorAll("button, input").forEach(x => { x.disabled = true; });
    try{
      for(const r of members){
        await api("/api/batch/purge", {id:r.id});
        await sharedDelete("trainee:" + r.id);
        log(`✓ Deleted: ${e(r.name || r.id)}`, "ok");
      }
      await sharedDelete("batchbackup:" + batch).catch(() => {});
      toast(`Batch ${id} deleted.`); ov.remove();
      state.adminData = null; if(typeof loadAdminLedger === "function") loadAdminLedger(); render();
    }catch(err){
      log(`✗ ${e(err.message)}: some VAs may already be deleted. Try again to delete the rest.`, "bad");
      delete ov.dataset.busy; ov.querySelectorAll("button, input").forEach(x => { x.disabled = false; });
    }
  };
  ov.querySelector("[data-go]").onclick = async () => {
    const folder = String(ov.querySelector("#fbaFolder").value || "").trim(), purge = ov.querySelector("#fbaPurge").checked;
    if(!/drive\.google\.com\/.*(folders\/|[?&]id=)[A-Za-z0-9_-]{10,}/.test(folder)){ toast("Paste the Google Drive folder’s link (…/drive/folders/…)."); return; }
    try{ localStorage.setItem(FOLDER_PREF, folder); }catch(err){}
    ov.dataset.busy = "1"; ov.querySelectorAll("button, input").forEach(x => { x.disabled = true; });
    try{ await runArchive(batch, members, folder, purge, log); ov.remove(); }
    catch(err){
      log(`✗ ${e(err.message)}`, "bad");
      log(err.code === "no-sa" ? "Nothing was archived or cleared. You can archive without the Drive backup (the records stay on the platform)." : "Nothing was archived or cleared. Fix the folder and try again.", "bad");
      delete ov.dataset.busy;
      ov.querySelectorAll("button, input").forEach(x => { x.disabled = false; });
      if(err.code === "no-sa" && __archive && !ov.querySelector("[data-plain]")){
        ov.querySelector(".fba-btns").insertAdjacentHTML("afterbegin", `<button class="btn btn-ghost btn-sm" data-plain>📦 Archive without the backup</button>`);
        ov.querySelector("[data-plain]").onclick = () => { ov.remove(); __archive(batch); };
      }
    }
  };
}
async function runArchive(batch, members, folder, purge, log){
  log("Collecting the scorecards…");
  const rows = await gather(members), acts = trainerActs();
  const files = buildFiles(batch, rows);
  log("Making the folder in Google Drive…");
  const f = await api("/api/batch/drive-folder", {folder, batch:labelOf(batch)});
  log(`✓ <a href="${e(f.folder.link)}" target="_blank" rel="noopener">Batch ${e(labelOf(batch))} — Archive ${today()}</a>`, "ok");
  const saved = (await api("/api/batch/backup-files", {parent:f.folder.id, files})).files || [];
  log(`✓ ${saved.map(x => e(x.name)).join(" · ")}`, "ok");
  const per = {};
  for(const g of rows){
    const r = await api("/api/batch/backup-trainee", {id:g.r.id, parent:f.records.id});
    per[g.r.id] = r.file; log(`✓ Full records: ${e(g.r.name || g.r.id)} (${r.keys} records)`, "ok");
  }
  // all saved: now archive, and clear
  const at = new Date().toISOString();
  for(const g of rows){
    if(purge){ await api("/api/batch/purge", {id:g.r.id, scorecard:snapshot(g, acts), backup:{folder:f.folder.link, file:(per[g.r.id] || {}).link || ""}}); log(`✓ Archived and cleared: ${e(g.r.name || g.r.id)}`, "ok"); }
    else if(!g.r.archived){ const rec = Object.assign({}, g.r, {archived:true, archivedAt:at}); delete rec.flaggedInvalidInput; await sharedSet("trainee:" + g.r.id, rec); log(`✓ Archived: ${e(g.r.name || g.r.id)}`, "ok"); }
  }
  await sharedSet("batchbackup:" + batch, {batch, label:labelOf(batch), at, folder:f.folder.link, files:saved, count:rows.length, cleared:!!purge,
    trainees:rows.map(g => ({id:g.r.id, name:g.r.name || g.r.id, overall:g.sc ? g.sc.overall : null, file:(per[g.r.id] || {}).link || ""}))});
  toast(`📦 ${folderLabel(batch)} saved to Google Drive and archived${purge ? " — its records are cleared from the platform" : ""}.`);
  if(state.batchFolder === batch) state.batchFolder = null;
  BB.list = null;
  await loadAdminLedger();
}
window.confirmArchiveBatch = archiveDialog;

/* ---------- Batch Folders: ☁ Save to Drive & clear on an archived batch, the 🚫 Offboarded VAs, and ☁ Saved to Drive ---------- */
const driveBtn = k => `<button type="button" onclick="event.stopPropagation();FTBatchAdmin.archive(this.dataset.b)" data-b="${e(k)}" title="Save this batch to Google Drive, then clear it from the platform">☁ Save to Drive &amp; clear</button>`;
const __card = window.bfCard;
if(typeof __card === "function") window.bfCard = function(k){
  const html = __card.apply(this, arguments);
  return typeof bfIsArchived === "function" && bfIsArchived(k) ? html.replace(/(↩ Restore<\/button>)/, "$1" + driveBtn(k)) : html;
};
const __folder = window.renderBatchFolder;
if(typeof __folder === "function") window.renderBatchFolder = function(k){
  const html = __folder.apply(this, arguments);
  return typeof bfIsArchived === "function" && bfIsArchived(k)
    ? html.replace(/(↩ Restore batch<\/button>)/, `$1<button class="btn btn-navy btn-sm" onclick="FTBatchAdmin.archive(this.dataset.b)" data-b="${e(k)}">☁ Save to Drive &amp; clear</button>`) : html;
};
const __folders = window.renderAdminBatchFolders;
if(typeof __folders === "function") window.renderAdminBatchFolders = function(){
  const html = __folders.apply(this, arguments);
  if(state.batchFolder || state.adminLoading || !state.adminData) return html;
  if(!BB.list && !BB.loading) setTimeout(loadBackups, 0);
  const off = everyone().filter(r => r.offboarded).sort((a, b) => String(b.offboarded.at || "").localeCompare(String(a.offboarded.at || "")));
  const backups = BB.list || [];
  return html + `
    <div class="bf-shelf fba-shelf"><h2>🚫 Offboarded VAs <span class="bf-count">(${off.length})</span></h2>
      <p>VAs whose access was revoked. They’re out of the batch folders, Rankings and the trainer’s tabs; their records are kept.</p>
      ${off.length ? `<div class="fba-list">${off.map(r => `<div class="fba-item"><div><b>${e(r.name || r.id)}</b> <span class="bf-count">${e(labelOf(keyOf(r)))} · offboarded ${e(String(r.offboarded.at || "").slice(0, 10))}${r.offboarded.reason ? " · " + e(r.offboarded.reason) : ""}</span></div>
        <button class="btn btn-ghost btn-sm" onclick="restoreOffboarded(this.dataset.id, this.dataset.n)" data-id="${e(r.id)}" data-n="${e(r.name || r.id)}">↩ Restore access</button></div>`).join("")}</div>`
        : `<div class="empty-note" style="margin:0;">No VA has been offboarded.</div>`}</div>
    <div class="bf-shelf fba-shelf"><h2>☁ Saved to Google Drive <span class="bf-count">(${backups.length})</span></h2>
      <p>Batches archived with their backup in Google Drive. A cleared batch’s records are only there now (and its scorecard on the Main Portal).</p>
      ${!BB.list ? `<div class="empty-note" style="margin:0;">Loading…</div>` : backups.length ? `<div class="fba-list">${backups.map(x => `<div class="fba-item"><div><b>${e(x.label || x.batch)}</b> <span class="bf-count">${x.count} VA${x.count === 1 ? "" : "s"} · saved ${e(String(x.at || "").slice(0, 10))}${x.cleared ? " · cleared from the platform" : ""}</span></div>
        <a class="btn btn-ghost btn-sm" href="${e(x.folder)}" target="_blank" rel="noopener">📁 Open the Drive folder</a></div>`).join("")}</div>`
        : `<div class="empty-note" style="margin:0;">Nothing saved yet. 📦 Archive a batch to save it to Drive.</div>`}</div>`;
};

/* ---------- 🛡 Admin Master Control → 📁 Batches: the batches' own tab, beside 🔓 Open Lessons' locking ----------
   The trainer keeps the batches with the other things they run: each batch's card with 📦 Archive and ⬇ Records, the
   📦 Archive shelf (restore), 🚫 Offboarded VAs (restore access) and ☁ Saved to Google Drive. A card opens that batch on the
   📋 Batch Sheet (js/ft-trainees-tab.js openBatchFolder). (The Batch Sheet keeps its own 📦 Archive batch, beside the batch
   picker, for the batch on screen.) Registered here, before js/lsh-program.js groups the tabs. */
function batchesTab(){
  if(state.adminLoading || !state.adminData){ if(!state.adminLoading && typeof loadAdminLedger === "function") setTimeout(loadAdminLedger, 0); return (window.FTBatchSheet && typeof FTBatchSheet.toolsHtml === "function" ? FTBatchSheet.toolsHtml() : "") + `<div class="card" style="padding:24px;">Loading the batches…</div>`; }
  // (a batch the 📋 Batch Sheet doesn't list — no batch, all archived — opens its own folder page here: its 🗂 Registry, its
  // records and ⬇ Full backup (JSON); ← All batch folders comes back to the cards. js/ft-trainees-tab.js openBatchFolder)
  if(state.batchFolder && typeof window.renderBatchFolder === "function"){
    try{ return `<div class="fba-batches">${window.renderBatchFolder(state.batchFolder)}</div>`; }catch(err){ state.batchFolder = null; }
  }
  const keep = state.batchFolder; state.batchFolder = null;
  let html = "";
  try{ html = window.renderAdminBatchFolders(); }catch(err){ html = ""; } finally{ state.batchFolder = keep; }
  const t = document.createElement("template"); t.innerHTML = html;
  t.content.querySelectorAll(".eyebrow").forEach(x => x.remove());
  const h1 = [...t.content.querySelectorAll("h1")].find(h => /Batch Folders/.test(h.textContent));
  if(h1){
    h1.textContent = "📁 Batches";
    const p = h1.nextElementSibling;
    if(p && p.tagName === "P") p.textContent = "Each batch: open its card to see its trainees on the 📋 Batch Sheet. Archive a batch when it finishes; its records stay on the Archive shelf.";
  }
  // (🛠 the batch's tools — ✏️ Fix the batch name, 🧹 Sweep inactive accounts, ✎ Fix a date — moved here from 📋 Batch Sheet)
  const tools = window.FTBatchSheet && typeof FTBatchSheet.toolsHtml === "function" ? FTBatchSheet.toolsHtml() : "";
  return `${tools}<div class="fba-batches">${t.innerHTML}</div>`;
}
ftAdminTab("batches", "📁 Batches", batchesTab);

window.FTBatchAdmin = {archive:archiveDialog};

(function(){ const s = document.createElement("style"); s.id = "ft-batch-admin"; s.textContent = `
/* 🧑‍🏫 Graders: the Training Guide's scoresheet (criterion | Score | Remarks), every text wrapping */
.fms-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px;} .fms-top h3{margin:0;} .fms-tools{margin-left:auto;display:flex;gap:6px;}
.fms-pick{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px;font-size:14px;}
.fms-pick label{display:flex;gap:6px;align-items:center;font-weight:700;color:var(--navy);}
.fms-pick select{font:inherit;font-size:15px;font-weight:700;color:#1E2340;padding:4px 8px;border:1px solid #C9D6BE;border-radius:8px;background:#fff;max-width:100%;white-space:normal;}
.fms-all{margin:14px 0 0;padding:10px 16px;} .fms-all > summary{cursor:pointer;font:700 16px Arial,sans-serif;color:#1E2340;padding:4px 0;}
.fms-all-tbl{width:100%;border-collapse:collapse;margin:10px 0 4px;font:600 15px Arial,sans-serif;color:#141A2E;}
.fms-all-tbl th{text-align:left;background:#2E7D32;color:#fff;padding:7px 10px;font-weight:800;} .fms-all-tbl td{padding:7px 10px;border-bottom:1px solid #E1E3E1;}
.fms-all-tbl tr:nth-child(even) td{background:#F4F8F1;} .fms-all-tbl tr.on td{background:#FFF7D6;} .fms-all-tbl a{color:#1E2340;font-weight:800;}
.fms-all-tbl .fms-r.ok{color:#15803D;} .fms-all-tbl .fms-r.bad{color:#B91C1C;} .fms-all-tbl .fms-r.mid{color:#9A5B00;}
.fms-pick .fms-savebtn{margin-left:auto;} .fms-save{display:flex;gap:8px;justify-content:flex-end;align-items:center;margin:12px 0 0;}
/* (🧑‍🏫 Graders: the pickers in the banner's top-right corner, on its dark blue) */
.ft-banner.fms-banner{align-items:flex-start;}
.fms-banner .ft-banner-right{flex:1 1 620px;justify-content:flex-end;min-width:0;}
.fms-banner .fms-pick{justify-content:flex-end;margin:0;gap:8px;}
.fms-banner .fms-pick label{color:#fff;} .fms-banner .fms-step em{color:#E8ECF7;}
.fms-banner .fms-pick .fms-savebtn{margin-left:0;background:#F6C08F;border-color:#F6C08F;color:#1E2340;font-weight:800;}
.fms-banner .fms-pick .fms-savebtn:disabled{background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.3);color:#C9D0E6;}
.fms-banner .fms-pick .btn-ghost{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.4);color:#fff;}
.fms-banner .fms-pick .btn-ghost:disabled{opacity:.45;}
.fms-pick select.fms-wk{background:#EEF2FF;border:2px solid #F6C08F;color:#1E2340;font-weight:800;}
.fms-step{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;} .fms-step em{font-style:normal;font-size:12.5px;color:var(--ink-soft);}
.fms-pick select.fms-va{min-width:200px;font-weight:700;}
/* (each dropdown its own colour, so Batch, Activity and Trainee are told apart at a glance) */
.fms-pick select[aria-label="Batch"]{background:#E8EDFB;border:2px solid #3B4A8C;color:#1E2340;font-weight:800;}
.fms-pick select.fms-act{background:#E6F4EA;border:2px solid #2E7D4F;color:#14532D;font-weight:800;}
.fms-pick select.fms-va{background:#FFF1DC;border:2px solid #C27A12;color:#7A4300;font-weight:800;} .fms-pick select.fms-act{min-width:200px;font-weight:700;}
.fms-who{margin:0 0 8px;font-size:14px;color:var(--navy);overflow-wrap:anywhere;}
.fms-tbl{width:100%;table-layout:fixed;border-collapse:collapse;font-size:13.5px;}
.fms-tbl th{background:#6AA84F;color:#fff;text-align:left;padding:6px 10px;font-weight:800;white-space:normal !important;overflow-wrap:anywhere;}
.fms-tbl th:nth-child(1){width:28% !important;} .fms-tbl th:nth-child(2){width:76px !important;text-align:center;}   /* (the criterion narrower, the score to its left: the Remarks get the room) */ .fms-tbl th:nth-child(3){width:auto !important;min-width:0 !important;}
.fms-tbl td{padding:4px 10px;border-bottom:1px solid #DDE7D5;color:#4E6B2E;font-weight:700;vertical-align:middle;white-space:normal;overflow-wrap:anywhere;word-break:normal;}
.fms-tbl td em{color:#7a5d00;font-style:normal;font-weight:600;}
.fms-tbl tbody tr:nth-child(odd) td{background:#EEF4E8;}
.fms-tbl td:nth-child(2){text-align:center;}
.fms-tbl input, .fms-tbl textarea{font:inherit;font-weight:600;width:100%;box-sizing:border-box;padding:4px 7px;border:1px solid #C9D6BE;border-radius:6px;background:#fff;color:#262B45;}
.fms-tbl input[type=number]{width:64px;text-align:center;}
/* (bigger and bolder, for the trainer to read and type at a glance) */
.fms-top h3{font-size:26px;} .fms-pick{font-size:16px;} .fms-pick label{font-size:16px;} .fms-pick select{font-size:16.5px;padding:6px 10px;}
.fms-who{font-size:16.5px;font-weight:700;}
.fms-tbl{font-size:16.5px;} .fms-tbl th{font-size:16px;padding:9px 12px;} .fms-tbl td{padding:7px 12px;color:#2F4A16;font-weight:800;}
.fms-tbl input, .fms-tbl textarea{font-size:16px;font-weight:700;padding:6px 9px;} .fms-tbl input[type=number]{width:70px;font-size:17px;font-weight:800;}
.fms-tbl .ftms-avg td{font-size:17.5px;}
.fms textarea{resize:vertical;overflow:hidden;min-height:30px;line-height:1.35;white-space:pre-wrap;overflow-wrap:anywhere;field-sizing:content;}
.fms-tbl .ftms-avg td{font-weight:900;color:#3B5A1E;border-top:2px solid #6AA84F;background:#fff !important;}
.fms-foot{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;margin:12px 0 0;}
/* (the Result and 💾 Save, under the weighted average) */
.fms-savebar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:flex-end;margin:10px 0 0;padding:10px 12px;background:#F4F9F0;border:1px solid #CFE3C2;border-radius:10px;}
.fms-savebar label{font:800 15px Arial,sans-serif;color:#1E2340;display:inline-flex;gap:8px;align-items:center;}
.fms-savebar select{font:800 15px Arial,sans-serif;padding:6px 10px;border-radius:8px;border:2px solid #6AA84F;}
.fms-savebar .fms-savebtn{font-size:15px;padding:8px 16px;}
.fms-result{font:800 15px Arial,sans-serif;color:#1E2340;margin-right:auto;padding:5px 12px;border-radius:999px;background:#EEF0F6;}
.fms-result.ok{background:#E7F5EE;color:#1E7F4F;} .fms-result.bad{background:#FDECEC;color:#B42318;} .fms-result.mid{background:#FEF7C3;color:#7a5d00;}
/* (the weighted average on one line: "2.79/5", never "2.79/" then "5") */
.fms-tbl [data-avg]{white-space:nowrap;}
.fms-foot label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700;color:var(--navy);}
.fms-foot label span{font-weight:500;color:var(--ink-soft);font-size:12px;}
.fms-foot label.fms-cal19{flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px;}
.fms-foot label.fms-cal19 input{width:64px;}
.fms-foot label.fms-cal19 small{font-weight:500;color:var(--ink-soft);}
.fms-foot input{font:inherit;font-size:14px;padding:5px 8px;border:1px solid var(--line);border-radius:8px;} .fms-foot input[type=number]{width:90px;}
.fms-foot .fms-fac{width:220px;max-width:100%;} .fms-foot .fms-cmt{flex:1 1 320px;} .fms-foot textarea{font:inherit;font-size:14px;padding:6px 9px;border:1px solid var(--line);border-radius:8px;width:100%;box-sizing:border-box;min-height:56px;}
.fms-note{margin:10px 0 0;}
.fms-time{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:0;padding:4px 10px;border:1px solid #DCE1EC;border-radius:999px;background:#F6F8FC;font-size:13px;color:#2E3450;}
.fms-time.run{border-color:#8FB3E8;background:#EEF4FD;} .fms-time-h{font-weight:800;color:#1E2340;} .fms-time b{font-variant-numeric:tabular-nums;color:#1E2340;}
.fms-time-se{color:#5A6080;} .fms-time select{padding:2px 4px;border:1px solid #AEB6C6;border-radius:6px;font-size:12.5px;}
.fms-time-left{font-weight:700;font-variant-numeric:tabular-nums;} .fms-time-left.warn{color:#9A5B00;} .fms-time-left.over{color:#B3261E;}
.fms-tbtn{border:1px solid #C9CFDD;background:#fff;border-radius:6px;padding:1px 7px;font-size:13px;line-height:1.5;cursor:pointer;color:#1E2340;} .fms-tbtn:hover{background:#E8ECF6;}
.fms-why{margin:12px 0 4px;padding:12px 16px;border:1px solid #C9D9B8;border-radius:10px;background:#F7FAF2;font-size:15px;line-height:1.5;color:#1B1E2E;}
.fms-why h4{margin:0 0 6px;font-size:16px;color:#2F4A14;} .fms-why p{margin:0 0 6px;} .fms-why ul{margin:0 0 8px;padding-left:20px;} .fms-why li{margin:2px 0;}
.fms-why-ok{color:#1E6B3A;font-weight:700;} .fms-why-imp{color:#8A3B12;font-weight:700;} .fms-assist{margin-top:8px;}
.fms-auto{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px;padding:8px 12px;border:1px solid #C7D2FE;border-radius:10px;background:#EEF2FF;color:#1B1E2E;font-size:14px;}
.fms-tag{display:inline-block;margin-left:4px;font-size:11.5px;font-weight:800;border-radius:999px;padding:1px 8px;background:#EEF0F6;color:#4A5070;}
.fms-tag.ok{color:#1E7F4F;background:#E7F5EE;} .fms-tag.mid{color:#7a5d00;background:#FEF7C3;} .fms-tag.dirty{background:#FEF7C3;color:#7a5d00;}
@media (max-width:640px){ .fms-tbl{font-size:12.5px;} .fms-tbl th, .fms-tbl td{padding:4px 5px;} .fms-tbl th:nth-child(1){width:34% !important;} .fms-tbl th:nth-child(2){width:52px !important;}
  .fms-tbl input[type=number]{width:44px;padding:4px 2px;} .fms-pick .fms-savebtn{margin-left:0;} .fms-pick select.fms-va, .fms-pick select.fms-act{min-width:0;flex:1 1 180px;} }
.fba-ov{z-index:9000;} .fba-ov .fba-card{max-width:620px;width:100%;max-height:92vh;overflow:auto;padding:22px 24px;}
.fba-card h3 span{font-size:13px;font-weight:600;color:var(--ink-soft);margin-left:6px;}
.fba-card p, .fba-card li{font-size:13.5px;color:var(--ink);} .fba-card ul{margin:6px 0 12px;padding-left:18px;} .fba-card li{margin:3px 0;}
.fba-l{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:700;color:var(--navy);}
.fba-l input{font:inherit;font-weight:500;font-size:14px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;}
.fba-hint{font-size:12.5px !important;color:var(--ink-soft) !important;margin:6px 0 10px;}
.fba-c{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--ink);background:#FFF7ED;border:1px solid #FED7AA;border-radius:10px;padding:9px 11px;}
.fba-c input{flex:0 0 auto;width:auto;margin:3px 0 0;}
.fba-log{max-height:180px;overflow:auto;font-size:12.5px;margin:10px 0 0;} .fba-log:empty{display:none;}
.fba-log div{padding:2px 0;} .fba-log .ok{color:#1E7F4F;} .fba-log .bad{color:var(--danger,#B42318);font-weight:700;}
.fba-btns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px;} .fba-btns .fba-del{margin-right:auto;color:#B42318;border-color:#E6A5A0;font-weight:800;}
.fba-list{display:grid;gap:6px;} .fba-item{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:13px;}
`; document.head.appendChild(s); })();
})();
