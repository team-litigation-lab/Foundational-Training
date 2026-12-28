/* ============================================================
   🎧 CALL LISTENING LOG (Days 3, 7, 11, 13)
   ------------------------------------------------------------
   The Training Guide's Call Listening sessions — the ten sample reception recordings on Day 3, then the intake,
   insurance communication and provider communication recordings on Days 7, 11 and 13. Trainees listened and the
   trainer had no record of what was heard. Now each recording gets a short log here (#/listening):
     • who called, and what they wanted;
     • how the VA handled it, step by step;
     • one phrase worth reusing, in the VA's own words;
     • what the trainee would do differently.
   A recording counts as logged when all five are filled in (each has its own minimum), so the log is checked for
   completeness, never for a "right answer": the trainer reads it, and sees at a glance who listened to what.
   The recordings themselves stay in the guide's Drive folders. A trainer can replace a set's folder, change how many
   recordings it has, and give each recording its own title and link (Admin → 🛠 Practice Lab → 🎧 Call Listening,
   settings:listening). Records: listening:<id> (the trainee's own) {logs:{<set>:{<n>:{who, purpose, handled, phrase,
   better, at}}}}. 🏅 My Performance shows the share of each set logged, and Day 3's Reception Listening Activity by its
   grade (ftListenItems).
   ============================================================ */
(function(){
"use strict";
const e = v => esc(String(v == null ? "" : v));
const has = v => String(v == null ? "" : v).trim().length > 0;
const len = v => String(v == null ? "" : v).trim().length;

// the guide's Call Listening sessions, in day order
const SETS = [
  {id:"reception", icon:"☎️", title:"Reception calls", day:3, lesson:4, n:10,
    folder:"https://drive.google.com/drive/folders/1l8_cBDRXnt-h8QvDZJWaZMO194DWtdSU?usp=sharing",
    about:"The ten sample call recordings from Day 3’s Reception Training discussion."},
  // (titles: each recording's name in the log, until a trainer renames it; Day 7's are on the platform, ft/day7/audio)
  {id:"intake", icon:"📋", title:"Intake calls", day:7, lesson:6, n:4,
    titles:["Intake Call: MVA", "Intake Call: Premise Liability", "Intake Call: Dog Bite", "Intake Call: Medical Malpractice"],
    folder:"https://drive.google.com/drive/folders/16o9xsbY9dRIl8-fSBN2B3fNWuEXmo52q?usp=sharing",
    about:"The sample intake audio recordings from Day 7’s Intake Training discussion."},
  // (no 📣 Insurance communication calls: Day 11 has no call listening activity)
  {id:"records", icon:"🩺", title:"Provider communication calls", day:13, lesson:8, n:7,
    titles:["Insurance Call: Obtain PIP Log", "Insurance Call: Obtain PD Estimate", "Inquiry: Hospital", "Inquiry: Where to Send the Records Request",
      "Follow-Up on a Records Request", "Recorded Call: Feb 23, 2023", "Recorded Call: Feb 27, 2023"],
    audio:["insurance-obtain-pip-log", "insurance-obtain-pd-estimate", "inquiry-hospital", "inquiry-where-to-send-records-request",
      "follow-up-records-request", "recorded-call-2023-02-23", "recorded-call-2023-02-27"].map(f => `/ft/day13/audio/${f}.mp3`),
    folder:"https://drive.google.com/drive/folders/17_v7RMsD93ebLoq9mu7srIqkcxEL-Egk?usp=drive_link",
    about:"Sample recordings from Day 13’s Medical Records Specialist discussion, for reference only: listen to them; they aren’t scored.", sample:true},
  // 📝 Day 3's Reception Listening Activity answers: the five Harbor & Pine practice calls (build/calls/pi-reception-activity.json,
  // played here: audio), each logged with its 5 data points and its challenge (fields: ACT_FIELDS); the deck's stop after the
  // calls opens it, and its Next goes on to the CRM/CMS videos. Not in the Practice Lab's Call Listening list (activity)
  {id:"recact", icon:"📝", title:"Reception Listening Activity: answers", day:3, lesson:4, n:5, activity:true,
    titles:["Call 1: The Missing Email", "Call 2: Third Time Calling", "Call 3: Which Office?", "Call 4: Just Confirming", "Call 5: No Ride Tomorrow"],
    audio:[1, 2, 3, 4, 5].map(n => `/ft/day3/audio/pi-activity-${n}.mp3`),
    secs:[166, 124, 104, 65, 137], va:"Oscar",   // (each call's length and VA: build/calls/pi-reception-activity.json)
    about:"Play each of the five Harbor & Pine practice calls, then log its 5 data points and its challenge: the obstacle, and how the VA handled it."}
];
const setOf = id => SETS.find(s => s.id === id);
// 🎲 each trainee's own five recordings of a set, chosen by the platform from their id (the same five every time, a different
// five for each trainee); a set of five or fewer, and the Reception Listening Activity's five calls, are logged whole
const MINE = 5;
function mine(l, who){
  if(!l || l.activity || l.recs.length <= MINE) return l;
  let h = 2166136261; String((who || "") + "|" + l.id).split("").forEach(c => { h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; });
  const pool = l.recs.slice(), out = [];
  while(out.length < MINE && pool.length){ h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
  out.sort((a, b) => a.n - b.n);
  return Object.assign({}, l, {recs: out, n: out.length});
}
const WHO = ["Existing client", "Potential client", "Authorized person on the file", "Medical provider", "Insurance adjuster", "Opposing counsel", "Court staff", "Other"];
// each field, with what makes it filled in: [name, label, kind, placeholder, minimum characters, full width]
const FIELDS = [
  ["who", "Who called", "select", "", 0, false],
  ["purpose", "What they wanted", "text", "In one line: the reason for the call", 15, false],
  ["handled", "How the VA handled it, step by step", "area", "The greeting, how they verified the caller, what they did about the request, how they closed", 60, true],
  ["phrase", "One phrase worth reusing, in the VA’s words", "text", "“…”", 12, true],
  ["better", "What you would do differently", "area", "One thing you would change, and why", 25, true]
];
// the Reception Listening Activity's answers: the 5 data points of the call, then its challenge
const ACT_FIELDS = [
  ["caller", "1. Caller: their name, and who they are", "text", "e.g. Jane Doe, existing client", 5, false],
  ["callback", "2. Callback number", "text", "With the extension or best time, if given", 7, false],
  ["verified", "3. Verified? How, or why nothing could be shared", "text", "Name, DOB, date of the accident …", 5, true],
  ["reason", "4. Reason for the call", "text", "The case and what they need", 10, true],
  ["action", "5. Action taken", "text", "Who it went to, and how (message, transfer, callback)", 10, true],
  ["obstacle", "🚧 The obstacle: what made the call difficult", "area", "Emotional distress, missing details, a language barrier …", 20, true],
  ["response", "🤝 The VA’s response: how they handled it", "area", "Active listening, de-escalation, boundary setting, clarifying questions …", 20, true]
];
const fieldsOf = s => (s && s.id === "recact") ? ACT_FIELDS : FIELDS;
const filled = (log, f) => f[2] === "select" ? WHO.includes(log[f[0]]) : len(log[f[0]]) >= f[4];
const done = (log, s) => !!log && fieldsOf(s).every(f => filled(log, f));

/* ---------- the trainer's version of the sets ---------- */
const X = {data: null, at: 0, loading: null};
function loadSets(force){
  if(X.loading) return X.loading;
  if(!force && X.data && Date.now() - X.at < 120000) return Promise.resolve(X.data);
  X.loading = sharedGet("settings:listening").then(v => { X.data = v && typeof v === "object" && v.sets ? v : {sets: {}}; X.at = Date.now(); })
    .catch(() => { if(!X.data) X.data = {sets: {}}; })
    .then(() => { X.loading = null; if(state.view === "listening" || state.view === "daydeck" || (state.view === "admin" && state.adminTab === "listening")) render(); return X.data; });
  return X.loading;
}
// a set as the trainee sees it: the guide's, with the trainer's changes over it
function setLive(id){
  const s = setOf(id), own = ((X.data || {}).sets || {})[id] || {};
  const n = Math.max(1, Math.min(30, Number(own.n) || s.n)), folder = has(own.folder) ? own.folder : s.folder;
  const recs = []; for(let i = 1; i <= n; i++){ const r = (own.recs || [])[i - 1] || {}; recs.push({n: i, title: has(r.title) ? r.title : (s.titles || [])[i - 1] || `Recording ${i}`, url: has(r.url) ? r.url : "", audio: (s.audio || [])[i - 1] || ""}); }
  return Object.assign({}, s, {n, folder, recs});
}

/* ---------- the trainee's record ---------- */
const R = {rec: null, recId: null, set: null, open: {}, saving: {}, draft: {}};
function load(force){
  // (a trainer, with no trainee of their own, sees the page as a trainee would: an empty log, not saved)
  const id = state.traineeId; if(!id){ if(R.recId){ R.rec = null; R.recId = null; } R.rec = R.rec || {logs: {}}; return Promise.resolve(); }
  if(!force && R.recId === id && R.rec) return Promise.resolve();
  // (🛡 a failed read isn't "nothing logged yet": sharedGet answers null when the server can't, so a null is checked with a strict
  // read, which throws then; the log stays unread (and unsaved) and is read again in a few seconds, rather than starting empty
  // and the next log saved writing over every other one)
  if(!force && R.recId === id && !R.rec && Date.now() - (R.failAt || 0) < 8000) return Promise.resolve();
  R.recId = id;
  const again = () => { if(state.view === "listening" || state.view === "daydeck") render(); };
  return sharedGet("listening:" + id).then(v => v || sharedGetStrict("listening:" + id)).then(v => { R.rec = v && typeof v === "object" && v.logs ? v : {logs: {}}; R.recFor = id;
    again(); }).catch(() => { if(R.recFor !== id) R.rec = null; R.failAt = Date.now(); setTimeout(again, 8500); });
}
const logOf = (sid, n) => ((R.rec || {logs: {}}).logs[sid] || {})[n] || {};
const countDone = (rec, s) => { const l = ((rec || {logs: {}}).logs || {})[s.id] || {}; let k = 0;
  (s.recs ? s.recs.map(r => r.n) : Array.from({length: s.n}, (_, i) => i + 1)).forEach(i => { if(done(l[i], s)) k++; }); return k; };
function readRec(sid, n){
  const out = {};
  fieldsOf(setOf(sid)).forEach(f => { const el = document.getElementById(`ln_${sid}_${n}_${f[0]}`); out[f[0]] = el ? String(el.value || "").trim().slice(0, 1500) : ""; });
  return out;
}
async function saveRec(sid, n){
  const id = state.traineeId; if(!id){ toast("👁 Trainee view: the log isn’t saved."); return; }
  await load();
  if(!R.rec){ toast("Couldn’t load your log just now. Check your connection and try again."); return; }
  const log = Object.assign(readRec(sid, n), {at: new Date().toISOString()});
  (R.rec.logs[sid] = R.rec.logs[sid] || {})[n] = log;
  fieldsOf(setOf(sid)).forEach(f => { delete R.draft[`ln_${sid}_${n}_${f[0]}`]; });
  R.saving[`${sid}|${n}`] = true; render();
  const ok = await sharedSet("listening:" + id, R.rec);
  R.saving[`${sid}|${n}`] = false;
  if(ok === false) toast("Couldn’t save the log. Check your connection.");
  else { const ok_ = done(log, setOf(sid)); R.open[`${sid}|${n}`] = !ok_; toast(ok_ ? `✓ ${setOf(sid).title}: call ${n} logged.` : "Saved. It counts once every line is filled in."); }
  render();
}

/* ---------- the page ---------- */
// (what was typed and not saved yet: kept when the pop-up is drawn again, js/ft-listening.js paintPop)
const draftOf = (sid, n, f) => R.draft[`ln_${sid}_${n}_${f}`];
// a field's grade, from 📝 Submit for Grading (trackerreview:<id>.assess.<set>.items.c<n>_<field>, worker.js /api/assess/grade)
function markHtml(g){
  if(!g) return "";
  const cls = g.pending ? "" : g.ok ? "ok" : g.pts > 0 ? "part" : "no";
  return `<span class="ln-mark-g ${cls}">${g.pending ? "⏳" : g.ok ? "✓" : g.pts > 0 ? "½" : "✗"}</span>${g.note ? `<span class="ln-gnote">${e(g.note)}</span>` : ""}`;
}
function recHtml(s, r, next, opt){
  opt = opt || {};
  const key = `${s.id}|${r.n}`, log = logOf(s.id, r.n), ok = done(log, s), open = opt.all || (R.open[key] !== undefined ? R.open[key] : r.n === next);
  const val = f => { const d = draftOf(s.id, r.n, f[0]); return d !== undefined ? d : log[f[0]] || ""; }, gi = f => ((opt.graded || {}).items || {})[`c${r.n}_${f[0]}`];
  const FL = fieldsOf(s), missing = FL.filter(f => !filled(log, f)).map(f => f[1].replace(/^\d\.\s*|^\S+\s/, ""));
  return `<div class="card ln-rec ${ok ? "ok" : ""}"><button class="ln-head" ${opt.all ? `type="button" tabindex="-1"` : `onclick="FTListen.toggle('${e(key)}')"`}>
      <span class="ln-mark">${ok ? "✓" : r.n}</span>
      <span><b>${e(r.title)}</b>${log.at ? `<small>Logged ${e(new Date(log.at).toLocaleDateString())}${ok ? "" : ` · still to fill in: ${e(missing.join(", "))}`}</small>` : `<small>Not logged yet</small>`}</span>
      ${r.url && !opt.noAudio ? `<a class="btn btn-ghost btn-sm" href="${e(r.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">🎧 Listen ↗</a>` : ""}
      ${opt.all ? "" : `<span>${open ? "▾" : "▸"}</span>`}</button>
    ${open ? `<div class="ln-form">${r.audio && !opt.noAudio ? `<audio class="w ln-audio" controls preload="none" src="${e(r.audio)}" title="${e(r.title)}"></audio>` : ""}${FL.map(f => `<label class="${f[5] ? "w" : ""}"><span>${e(f[1])}${markHtml(gi(f))}</span>
        ${f[2] === "select" ? `<select id="ln_${e(s.id)}_${r.n}_${f[0]}">${["<option value=\"\">Pick…</option>"].concat(WHO.map(w => `<option ${w === val(f) ? "selected" : ""}>${e(w)}</option>`)).join("")}</select>`
          : f[2] === "area" ? `<textarea id="ln_${e(s.id)}_${r.n}_${f[0]}" rows="3" placeholder="${e(f[3])}">${e(val(f))}</textarea>`
          : `<input id="ln_${e(s.id)}_${r.n}_${f[0]}" value="${e(val(f))}" placeholder="${e(f[3])}" autocomplete="off">`}</label>`).join("")}
      <div class="w ln-act"><button class="btn btn-navy btn-sm" ${R.saving[key] ? "disabled" : ""} onclick="FTListen.save('${e(s.id)}',${r.n})">${R.saving[key] ? "Saving…" : "💾 Save this log"}</button></div></div>` : ""}</div>`;
}
// 📝 an activity's answer sheet: its progress, then a card per call with its player and its form (the page, and the
// Day 3 deck's Answers slide, js/ft-day-decks.js)
// 🎧 the five recordings together, as on the deck's slide: a card each, its title, length and VA, and its player
function actCalls(cur){
  const set = setOf(cur.id) || {}, mmss = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  const emb = u => typeof window.lvEmbedUrl === "function" && u ? window.lvEmbedUrl(u) : "";
  return `<div class="lnx-card lnx-calls"><p class="lnx-card-h">🎧 The ${cur.recs.length} recording${cur.recs.length === 1 ? "" : "s"}</p><div class="lnx-calls-grid">${cur.recs.map((r, i) => {
    const t = String(r.title).replace(/^Call \d+:\s*/, ""), sec = (set.secs || [])[i];
    return `<div class="lnx-call"><p class="lnx-call-h"><span>${r.n}</span><b>${e(t)}</b>${sec ? `<small>${mmss(sec)}${set.va ? " · VA " + e(set.va) : ""}</small>` : ""}</p>
      ${r.audio ? `<audio controls preload="metadata" src="${e(r.audio)}" title="${e(r.title)}"></audio>`
        : emb(r.url) ? `<iframe class="lnx-call-emb" src="${e(emb(r.url))}" title="${e(r.title)}" loading="lazy" allow="autoplay"></iframe>`
        : r.url ? `<a class="btn btn-ghost btn-sm lnx-call-link" href="${e(r.url)}" target="_blank" rel="noopener noreferrer">🎧 Listen ↗</a>` : `<p class="lnx-call-none">Your trainer hasn’t added this recording yet.</p>`}</div>`; }).join("")}</div></div>`;
}
function actSheet(cur, noAudio){
  const k = countDone(R.rec, cur), next = (cur.recs.find(r => !done(logOf(cur.id, r.n), cur)) || {}).n;
  return `<div class="card ln-about"><div><b>Harbor &amp; Pine Injury Law · ${cur.n} practice calls</b><p>Your trainer reads your answers.</p></div>
      <div><span class="ln-count">${k} of ${cur.n} logged</span><div class="ln-bar"><span style="width:${Math.round(k / cur.n * 100)}%"></span></div></div></div>
    ${cur.recs.map(r => recHtml(cur, r, next, {all: true, noAudio})).join("")}`;
}
// 📋 a Call Listening set's instructions, in the deck's cards: what to do, what to log for each call, and the set itself
function setIns(cur){
  const step = (n, ic, t, body) => `<div class="lnx-step"><p class="lnx-step-h"><span>${n}</span>${ic} ${t}</p><p>${body}</p></div>`;
  return `<div class="lnx-card"><p class="lnx-card-h">📋 Instructions</p>
      <p class="lnx-lead">${e(cur.about || "")}</p>
      <div class="lnx-steps">${step(1, "🎧", "Listen", "Play each recording carefully. Pause, rewind and replay it as often as you need.")}${step(2, "🔍", "Notice", "How the VA opens the call, verifies the caller, handles the request and closes.")}${step(3, "📝", "Log", "Fill in every field of the recording's log on the right, then <b>💾 Save this log</b>. A recording counts once all its fields are filled.")}</div></div>
    <div class="lnx-card"><p class="lnx-card-h">📋 What to log for each call</p><ol class="lnx-pts">${FIELDS.map(f => `<li><b>${e(f[1])}</b>${f[3] ? `: ${e(f[3])}` : ""}</li>`).join("")}</ol></div>
    <div class="lnx-card lnx-done"><p>There’s no right answer to find: your log is what your trainer reads. Log ${cur.n === 1 ? "the recording" : `all ${cur.n} recordings`} to complete the set.</p>${deckBack(true)}</div>`;
}
// 📋 the activity's instructions, in the deck's cards (Day 3's Reception Listening Activity slide, build/day-decks.cjs PI_HTML)
function actIns(){
  const step = (n, ic, t, body) => `<div class="lnx-step"><p class="lnx-step-h"><span>${n}</span>${ic} ${t}</p><p>${body}</p></div>`;
  return `<div class="lnx-card"><p class="lnx-card-h">📋 Instructions</p>
      <p class="lnx-lead">Listen to five fictional inbound calls to <b>Harbor &amp; Pine Injury Law</b>, a personal injury firm in Tampa, Florida. Each one shows a challenge front-desk staff often meet.</p>
      <div class="lnx-steps">${step(1, "🎧", "Listen", "Play each call carefully. Pause, rewind and replay it as often as you need.")}${step(2, "🔍", "Analyze", "Identify the reception challenge and the caller's scenario.")}${step(3, "📝", "Extract", "Log the <b>5 data points</b> of each call in its form on the right.")}</div></div>
    <div class="lnx-card"><p class="lnx-card-h">📋 The 5 data points of every call</p><ol class="lnx-pts">
      <li><b>Caller</b>: their name, and who they are (client, potential client, provider, adjuster, family …)</li>
      <li><b>Callback number</b>: with the extension or best time, if given</li>
      <li><b>Verified?</b>: how the VA verified the caller (name, DOB, date of the accident), or why nothing could be shared</li>
      <li><b>Reason for the call</b>: the case and what they need</li>
      <li><b>Action taken</b>: who it went to, and how (message, transfer, callback)</li></ol></div>
    <div class="lnx-card"><p class="lnx-card-h">💭 The call's challenge</p><div class="lnx-two">
      <div><b>🚧 The Obstacle</b>What made the call difficult? (emotional distress, missing details, a language barrier, an aggressive caller, an urgent legal deadline)</div>
      <div><b>🤝 The VA's Response</b>How did the receptionist handle it? (active listening, de-escalation, boundary setting, clarifying questions)</div></div></div>
    <div class="lnx-card lnx-done"><p>Save each call as you go, then <b>📝 Submit for Grading</b>. Your trainer reads your answers.</p>${deckBack(true)}</div>`;
}
function renderPage(){
  if(!R.rec || !X.data){ load(); loadSets(); return `<div class="card" style="padding:24px;">Loading…</div>`; }
  // a set opens with its day: 🔓 once the trainer has opened the day (js/ft-day-locks.js); a trainee catches up on any set opened
  // (📝 the Reception Listening Activity is a tab of the log, beside the sets: its five calls, its 📝 Submit for Grading)
  const open = SETS.filter(s => setOpen(s));
  if(!open.length) return `<div class="card" style="padding:24px;"><h2 style="margin:0 0 6px;">🔒 Call Listening</h2><p style="margin:0;">The recordings open when your trainer unlocks the Call Listening step of the day.</p></div>`;
  const cur = mine(setLive(R.set && open.some(s => s.id === R.set) ? R.set : open[0].id), state.traineeId); R.set = cur.id;
  const k = countDone(R.rec, cur);
  // 📝 the Reception Listening Activity's answers: a page of its own, its five calls only
  const pills = `<div class="ln-pills">${open.map(s => { const l = mine(setLive(s.id), state.traineeId), c = countDone(R.rec, l);
        return `<button class="ln-pill ${s.id === cur.id ? "on" : ""}" onclick="FTListen.set('${e(s.id)}')">${s.icon} ${e(s.activity ? "Reception Listening Activity" : s.title)} <em>${c}/${l.n}</em></button>`; }).join("")}</div>`;
  if(cur.activity) return `<div class="lnx-top"><div><p class="lp-eyebrow">🛠 Practice Lab · Day ${cur.day}</p><h1>🎧 Reception Listening Activity</h1></div>${pills}</div>
    <div class="lnx">
      <aside class="lnx-ins">${actIns()}</aside>
      <section class="lnx-work">${actCalls(cur)}${actSheet(cur, true)}
        <div class="ln-end"><button class="btn btn-navy" onclick="FTListen.pop('recact')">📝 Submit for Grading</button>${deckBack()}</div></section>
    </div>`;
  // (as the Reception Listening Activity: its instructions on the left, the recordings and their logs on the right)
  const days = [...new Set(open.map(x => x.day))].sort((a, b) => a - b);
  return `<div class="lnx-top"><div><p class="lp-eyebrow">🛠 Practice Lab · Call Listening · Day${days.length > 1 ? "s" : ""} ${days.join(", ")}</p><h1>${cur.icon} ${e(cur.title)}</h1></div>${pills}</div>
    <div class="lnx">
      <aside class="lnx-ins">${setIns(cur)}</aside>
      <section class="lnx-work">${actCalls(cur)}
        <div class="card ln-about"><div><b>${cur.icon} ${e(cur.title)}: your log</b><p>Your trainer reads it.</p></div>
          <div><span class="ln-count">${k} of ${cur.n} logged</span><div class="ln-bar"><span style="width:${Math.round(k / cur.n * 100)}%"></span></div></div></div>
        ${cur.recs.map(r => recHtml(cur, r, 0, {all: true, noAudio: true})).join("")}
        <div class="ln-end">${deckBack()}</div></section>
    </div>`;   // (every recording open: no ▸ to click)
}
window.EXTRA_ROUTE_VIEWS = (window.EXTRA_ROUTE_VIEWS || []).concat(["listening"]);
window.EXTRA_ROUTE_LABELS = Object.assign({}, window.EXTRA_ROUTE_LABELS || {}, {listening: "Call Listening Log"});
const __render = window.render;
window.render = function(){
  const out = renderLn.apply(this, arguments); paintPop(); return out;
};
function renderLn(){
  if(state.view !== "listening") return __render.apply(this, arguments);
  // (a trainer, with no trainee of their own, sees the 👁 Trainee view; someone not signed in goes to the dashboard)
  if(!state.traineeId && !state.isAdmin && !state.adminPreview){ state.view = "dashboard"; return __render.apply(this, arguments); }
  load(); loadSets();
  const app = document.getElementById("app");
  app.innerHTML = renderTopbar() + `<main class="main-ln"><a class="back-link" onclick="FTLabRoute.home()">&larr; Back to the lesson</a>${renderPage()}</main>` + renderFooter();
  try{ afterRender(); }catch(err){}
}
/* ---------- 📝 the activity's answer sheet in a pop-up, over the deck (Day 3's calls slide: build/day-decks.cjs PI_CALLS_HTML) ----------
   Every call open to edit; 💾 each call saves to the log as on the page, and 📝 Submit for Grading saves them all, then has
   worker.js grade them against the key (/api/assess/grade, "recact" in assess-keys.js: the data points and the obstacle
   by the AI against the key, the VA's response out of 2). The grade goes to trackerreview:<id>.assess.recact and 🏅 My
   Performance; the pop-up marks each field with it. */
const POP = {sid: null, sending: false, review: null, x: 0, y: 0, w: "", h: "", slow: false, err: ""};
// 🔁 a grade saved by the broken grading (one AI request for the whole sheet, its reply cut off): the AI's reply unreadable
// (ai false) and answers marked ✗ with no note and not left to the trainer — graded again by itself (worker.js grades in
// batches now, and leaves to the trainer what it can't check)
window.ftStaleGrade = g => !!g && g.ai === false && Object.values(g.items || {}).some(r => r && !r.ok && !r.pending && !r.note);
const gradedOf = sid => ((POP.review || {}).assess || {})[sid] || null;
// (the trainee's own answer sheet opened with a broken grade on it: graded again, quietly)
async function regradeIfStale(sid){
  const g = gradedOf(sid); if(!ftStaleGrade(g) || POP.regrading || !state.traineeId || state.isAdmin) return;
  POP.regrading = true; try{ paintPop(); }catch(err){}
  try{ const r = await authFetch("/api/assess/grade", {id: state.traineeId, doc: sid});
    if(r.ok){ POP.review = (await sharedGet("trackerreview:" + state.traineeId)) || POP.review; const n = gradedOf(sid); if(n) toast(`🔁 Your answers were graded again: ${n.score} of ${n.max} (${n.pct}%).`); } }catch(err){}
  POP.regrading = false; try{ paintPop(); }catch(err){}
}
// (still loading after a while, or the sheet couldn't be drawn: said so, with ↻ Try again — never "Loading…" for good)
const popWait = () => `<div class="ln-pop-h"><div><p class="lp-eyebrow">Reception Listening Activity</p><h2>📝 Answer Sheet</h2></div><button type="button" class="ln-pop-x" onclick="FTListen.close()" title="Close (Esc)">✕</button></div>
  <div class="ln-pop-b"><div class="card" style="padding:24px;">${POP.err ? `⚠ The answer sheet couldn’t be shown: ${e(POP.err)}` : POP.slow ? "Still loading your answer sheet… (a slow connection, or the server is busy)" : "Loading your answer sheet…"}
    ${POP.err || POP.slow ? `<div style="margin-top:12px;"><button type="button" class="btn btn-navy btn-sm" onclick="FTListen.retry()">↻ Try again</button></div>` : ""}</div></div>`;
function popHtml(){
  if(!R.rec || !X.data) return popWait();
  const cur = setLive(POP.sid), g = gradedOf(POP.sid), k = countDone(R.rec, cur);
  return `<div class="ln-pop-h"><div><p class="lp-eyebrow">Day ${cur.day} · Reception Listening Activity</p><h2>📝 Answer Sheet</h2></div><span class="ln-pop-grip" title="Drag the bar to move it; drag the lower-right corner to resize it">✥ Drag to move · ↘ resize</span>
      <button type="button" class="ln-pop-x" onclick="FTListen.close()" title="Close (Esc)">✕</button></div>
    <div class="ln-pop-b">
      <p class="ln-pop-lead">For each call: play it, then log its <b>5 data points</b> and its <b>challenge</b> (the obstacle, and how the VA handled it). 💾 Save each call as you go, then 📝 Submit for Grading.</p>
      ${g ? `<p class="ln-pop-score">✓ Graded ${e(g.when || "")}: <b>${g.score} of ${g.max}</b> (${g.pct}%)${g.pending ? " · your trainer grades the rest" : ""}. Correct your answers and submit again any time; your score is on 🏅 My Performance.</p>` : ""}
      ${cur.recs.map(r => recHtml(cur, r, null, {all: true, graded: g})).join("")}</div>
    <div class="ln-pop-f"><span>${k} of ${cur.n} calls logged</span>
      <button type="button" class="btn btn-ghost" onclick="FTListen.close()">Close</button>
      <button type="button" class="btn btn-primary" onclick="FTListen.submit()"${POP.sending || POP.regrading ? " disabled" : ""}>${POP.sending ? "Grading…" : POP.regrading ? "🔁 Grading again…" : "📝 Submit for Grading"}</button></div>`;
}
function paintPop(){
  let box = document.getElementById("lnPop");
  if(!POP.sid || state.view !== "daydeck"){ if(box) box.remove(); POP.sid = null; return; }
  // (what was typed and not saved is kept, and so is where the sheet was scrolled to)
  let top = 0;
  if(box){ box.querySelectorAll("input[id^=ln_], select[id^=ln_], textarea[id^=ln_]").forEach(el => { R.draft[el.id] = el.value; });
    const b = box.querySelector(".ln-pop-b"); top = b ? b.scrollTop : 0;
    const was = box.querySelector(".ln-pop-in"); if(was){ POP.w = was.style.width; POP.h = was.style.height; } }
  else { box = document.createElement("div"); box.id = "lnPop"; box.className = "ln-pop";
    box.addEventListener("click", ev => { if(ev.target === box) FTListen.close(); }); document.body.appendChild(box); }
  // (a sheet that can't be drawn — a record in a shape it doesn't expect — says why instead of staying on "Loading…")
  let html; try{ html = popHtml(); POP.err = ""; }catch(err){ POP.err = String((err && err.message) || err).slice(0, 160); html = popWait(); try{ console.error("Answer Sheet", err); }catch(x){} }
  box.innerHTML = `<div class="ln-pop-in" role="dialog" aria-modal="true" aria-label="Reception Listening Activity: Answer Sheet">${html}</div>`;
  const b = box.querySelector(".ln-pop-b"); if(b) b.scrollTop = top;
  const pin = box.querySelector(".ln-pop-in"); pin.style.width = POP.w; pin.style.height = POP.h;
  movePop(pin, POP.x, POP.y);
}
// ✥ the pop-up moves by its header (and ↘ resizes by its corner), stays where it was put, and stays on the screen: its
// 📝 Submit for Grading with it
function movePop(el, x, y){
  if(!el) return;
  const r = el.getBoundingClientRect(), bx = r.left - POP.x, by = r.top - POP.y;
  POP.x = Math.max(-bx, Math.min(Math.max(-bx, innerWidth - bx - r.width), x));
  POP.y = Math.max(-by, Math.min(Math.max(-by, innerHeight - by - r.height), y));
  el.style.transform = POP.x || POP.y ? `translate(${POP.x}px, ${POP.y}px)` : "";
}
document.addEventListener("pointerdown", ev => {
  const h = ev.target.closest && ev.target.closest("#lnPop .ln-pop-h");
  if(!h || ev.button !== 0 || ev.target.closest("button")) return;
  const el = h.closest(".ln-pop-in"), sx = ev.clientX - POP.x, sy = ev.clientY - POP.y;
  ev.preventDefault(); h.setPointerCapture(ev.pointerId); h.classList.add("is-drag");
  const mv = e2 => movePop(el, e2.clientX - sx, e2.clientY - sy);
  const up = () => { h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); h.classList.remove("is-drag"); };
  h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
});
// (while it is open, ← / → don't turn the slide behind it, and Esc closes it)
document.addEventListener("keydown", ev => {
  if(!POP.sid) return;
  if(ev.key === "Escape"){ ev.preventDefault(); FTListen.close(); }
  else if(ev.key === "ArrowLeft" || ev.key === "ArrowRight") ev.stopImmediatePropagation();
}, true);
async function saveAll(sid){
  if(!R.rec) return false;   // (the log couldn't be read: nothing is written over it)
  const s = setLive(sid); R.rec.logs[sid] = R.rec.logs[sid] || {};
  s.recs.forEach(r => { const log = readRec(sid, r.n);
    if(Object.values(log).some(Boolean) || R.rec.logs[sid][r.n]) R.rec.logs[sid][r.n] = Object.assign(log, {at: new Date().toISOString()});
    fieldsOf(s).forEach(f => { delete R.draft[`ln_${sid}_${r.n}_${f[0]}`]; }); });
  return sharedSet("listening:" + state.traineeId, R.rec);
}
async function submitPop(){
  const sid = POP.sid; if(!sid || POP.sending) return;
  if(!state.traineeId || state.isAdmin || state.adminPreview){ toast("👁 Trainee view: trainees submit their own answers for grading."); return; }
  await load();
  const s = setLive(sid), want = s.n * fieldsOf(s).length;
  const left = want - s.recs.reduce((t, r) => t + fieldsOf(s).filter(f => String((document.getElementById(`ln_${sid}_${r.n}_${f[0]}`) || {}).value || "").trim()).length, 0);
  if(left > 0 && !confirm(`${left} of ${want} answers are still blank. Submit for grading anyway?`)) return;
  POP.sending = true; paintPop();
  try{
    if(await saveAll(sid) === false) throw new Error("save");
    // (the grading answers within 2 minutes, or the sheet says so — never "Grading…" for good)
    const late = new Promise((_, no) => setTimeout(() => no(new Error("late")), 120000));
    const r = await Promise.race([authFetch("/api/assess/grade", {id: state.traineeId, doc: sid}), late]), j = await r.json().catch(() => ({}));
    if(!r.ok) throw new Error(j.error || "send");
    POP.review = (await sharedGet("trackerreview:" + state.traineeId)) || POP.review;
    const g = gradedOf(sid); toast(g ? `✓ Graded: ${g.score} of ${g.max} (${g.pct}%). Your score is on 📋 My Progress & Performance.` : "✓ Submitted for grading.");
    if(window.ftActivityDone) ftActivityDone();
  }catch(err){ toast(err.message === "late" ? "The grading is taking long: your answers are saved. Close the sheet and open it again in a minute to see your score, or submit again." : err.message && !/^(save|send)$/.test(err.message) ? err.message : "Couldn’t submit. Check your connection and try again."); }
  // (the sheet painted again itself: the page's redraw doesn't always come round to it — FTListen.pop)
  POP.sending = false; try{ render(); }catch(err){} try{ paintPop(); }catch(err){}
}
// the way back to the deck the activity was opened from (FTListen.fromDeck)
const LN_RET = "ftLnBack";
try{ R.ret = JSON.parse(sessionStorage.getItem(LN_RET) || "null"); }catch(err){ R.ret = null; }
const deckBack = small => window.FTDayDecks ? `<button class="btn ${small ? "btn-ghost btn-sm" : "btn-primary"}" type="button" onclick="FTListen.toDeck()">📚 Back to the lesson${R.ret && R.ret.h ? ": " + e(R.ret.h) : ""} →</button>` : "";
window.FTListen = {
  save: saveRec, sets: SETS, setLive, done,
  // the trainer's titles and links, for the Activity deck's Call Listening slide (js/ft-day-decks.js listenSlide)
  loadSets, ready: () => !!X.data,
  open(sid){ if(sid) R.set = sid; goto("listening"); },
  // opened from a deck slide's Next (Day 3's Reception Listening Activity): the tab, then ← back to the deck on the slide
  // after that one (kept for the tab, so a reload still goes back where the trainee left off)
  fromDeck(sid){
    const d = window.FTDayDecks && FTDayDecks.state && FTDayDecks.state();
    const i = (Number(d && d.i) || 0) + 1, nx = d && d.day != null && FTDayDecks.list ? (FTDayDecks.list(d.day) || [])[i] : null;
    R.ret = d && d.day != null && state.view === "daydeck" ? {day: d.day, i, h: nx ? String(nx.h || "").replace(/^(AM|PM|Entire Day):\s*/, "") : ""} : null;
    try{ if(R.ret) sessionStorage.setItem(LN_RET, JSON.stringify(R.ret)); else sessionStorage.removeItem(LN_RET); }catch(err){}
    FTListen.open(sid);
  },
  toDeck(){ const r = R.ret; R.ret = null; try{ sessionStorage.removeItem(LN_RET); }catch(err){}
    if(!window.FTDayDecks) return goto("simulators");
    if(r) return FTDayDecks.open(r.day, r.i);
    // (opened from the Practice Lab: Day 3's deck, on the slide after the activity's instructions)
    const at = FTDayDecks.at ? FTDayDecks.at(3, "s1c") : -1; FTDayDecks.open(3, at >= 0 ? at + 1 : 0); },
  // 📝 the activity's answer sheet in a pop-up over the deck
  // (the sheet is painted again as soon as the trainee's log and the sets are in — not only through the page's redraw, which
  // a slide's own trouble could stop — and after 8 seconds still waiting it says so, with ↻ Try again)
  pop(sid){ const opened = sid || "recact"; POP.sid = opened; POP.slow = false; POP.err = "";
    const again = () => { if(POP.sid === opened) try{ paintPop(); }catch(err){} };
    Promise.all([Promise.resolve(load()).catch(() => {}), Promise.resolve(loadSets()).catch(() => {})]).then(again, again);
    setTimeout(() => { if(POP.sid === opened && (!R.rec || !X.data)){ POP.slow = true; again(); } }, 8000);
    paintPop();
    // (a broken grade on the sheet is graded again: the sheet it was opened on, whatever the redraw does meanwhile)
    if(state.traineeId) sharedGet("trackerreview:" + state.traineeId).then(v => { POP.review = v || {}; regradeIfStale(opened); try{ paintPop(); }catch(err){} }).catch(() => {}); },
  close(){ POP.sid = null; paintPop(); },
  // ↻ the sheet read again from the start (the trainee's log and the trainer's sets)
  retry(){ const sid = POP.sid; if(!sid) return; R.recId = null; R.rec = null; X.loading = null; X.at = 0; FTListen.pop(sid); },
  submit: submitPop, regrade: sid => regradeIfStale(sid || POP.sid),
  // (a call of a grade, c<n>, or one of its answers, c<n>_<field>, by its name — "Call 2: Third Time Calling · Reason for the
  // call" — for what the 📋 Batch Sheet says was done best and needs to be improved)
  answerName(sid, k){ const m = /^c(\d+)(?:_(\w+))?$/.exec(String(k || "")), s = setOf(sid); if(!m || !s) return String(k || "");
    const r = setLive(sid).recs[m[1] - 1], call = r ? r.title : "Call " + m[1], f = m[2] && fieldsOf(s).find(x => x[0] === m[2]);
    return !m[2] ? call : `${call} · ${f ? f[1].replace(/^\d\.\s*|^\S+\s/, "").replace(/[:?].*$/, "") : m[2]}`; },
  set(sid){ R.set = sid; render(); },
  toggle(key){ const el = document.querySelector(`.ln-rec [id^="ln_${key.replace("|", "_")}_"]`); R.open[key] = !el; render(); },
  state: () => R, reload: () => { X.at = 0; return Promise.all([load(true), loadSets(true)]); }
};
// a set opens with its day's 🎧 Call Listening step (js/ft-day-locks.js), not just with its day
const setOpen = s => !window.FTDayLocks || FTDayLocks.toolOpen("listening", s.day);
// 🛠 the Practice Lab's section
// (each set's card, filed under its day by the Practice Lab: rec is the trainee's listening:<id>, for ✓ Done when every recording is logged)
window.ftListenCards = rec => SETS.filter(s => setOpen(s) && !s.activity).map(s => { const l = mine(setLive(s.id), state.traineeId), c = rec ? countDone(rec, l) : 0;
      return `<div class="card fts-card" data-days="${s.day}" data-type="listening" data-status="${rec && c >= l.n ? "done" : c ? "live" : "todo"}"><div class="fts-kicker">Day ${s.day} · 🎧 Call Listening · ${l.n} recordings</div><h3>${s.icon} ${e(s.title)}</h3>
        <p class="fts-note">${e(s.about)}${c ? ` <b>${c} of ${l.n} logged.</b>` : ""}</p>
        <div class="fts-tool-act"><button class="btn btn-navy btn-sm" type="button" onclick="FTListen.open('${e(s.id)}')">Open the log</button></div></div>`; }).join("");

// 🏅 My Performance: the share of each set logged, and the Reception Listening Activity's grade
// (the sets as the trainer set them come with the Scorecard's read, ctx.shared, so the share is the same on every page,
// whether or not 🎧 Call Listening has been opened first)
window.ftListenItems = ctx => { const rec = ctx.rec["listening:"], logs = (rec && rec.logs) || {};
  const sv = ctx.shared && ctx.shared["settings:listening"];
  // (X.at stays 0: the copy only stands in until the sets are read fresh, which this never holds back)
  if(sv && typeof sv === "object" && sv.sets && !X.loading && (!X.data || !X.at)) X.data = sv;
  // (an activity's grade is in trackerreview:<id>, which the Scorecard reads for 📋 Task Tracker & Monitoring Sheet)
  const graded = ((ctx.rec["trackerreview:"] || {}).assess) || {};
  // (a set of sample recordings, for reference only — Day 13's provider calls — is never scored: sample)
  return SETS.filter(s => !s.sample).map(s => { const l = mine(setLive(s.id), ctx.id), c = countDone(rec, l), g = s.activity ? graded[s.id] : null;
    if(!c && !logs[s.id] && !g) return null;
    // 📝 the activity counts by its 📝 Submit for Grading, not by the share logged: one item, as each set is one, so the
    // average stays fair to the other sets (js/ft-drive.js leaves it out of 📋, so it counts once). Not submitted yet, or a
    // broken grade waiting to be graded again (ftStaleGrade), is not graded: no score, never a 0. assess: its grade's key,
    // for the 📋 Batch Sheet, which scores it on its own day (js/ft-batch-sheet.js)
    if(s.activity){ const ok = !!g && g.score != null && !ftStaleGrade(g) && typeof g.pct === "number" && isFinite(g.pct);
      // (ref: a trainer can edit it in place, js/ft-batch-sheet.js; why: each answer the grading marked down, with its note)
      const why = ok ? Object.entries(g.items || {}).filter(([, x]) => x && !x.ok && !x.pending).map(([k, x]) => `${FTListen.answerName ? FTListen.answerName(s.id, k) : k}${x.note ? ": " + x.note : ""}`).join("; ") : "";
      return {name: `${s.icon} Reception Listening Activity`, ref: "assess:" + s.id, why: why ? "Marked down: " + why : "", pct: ok ? g.pct : null, at: (g && g.at) || "", assess: s.id,
        note: ok ? `${g.score} of ${g.max} points${g.when ? " · graded " + g.when : ""}${g.pending ? " · your trainer grades the rest" : ""}`
          : g && g.score != null ? "Being graded again: the earlier grading marked right answers ✗"
          : `Not graded yet · ${c} of ${l.n} calls logged · 📝 Submit for Grading on the Call Listening Log`}; }
    return {name: `${s.icon} ${s.title}`, pct: Math.round(c / l.n * 100), note: `${c} of ${l.n} recordings logged`}; }).filter(Boolean); };

/* ---------- 🧑‍🏫 Admin → 🛠 Practice Lab → 🎧 Call Listening ---------- */
const AD = {rows: null, loading: false, batch: "", open: {}, set: SETS[0].id, edit: false};
async function loadAdmin(){
  AD.loading = true;
  try{
    const people = await ftActiveRoster();
    const keys = people.map(r => "listening:" + r.id), vals = [];
    vals.push(...await sharedGetMany(keys));
    AD.rows = people.map((r, i) => ({id: r.id, name: r.name || r.id, batch: r.batch || "", rec: vals[i] && vals[i].logs ? vals[i] : {logs: {}}}))
      .sort((a, b) => a.batch.localeCompare(b.batch) || a.name.localeCompare(b.name));
    if(!AD.batch) AD.batch = ftLatestBatch(AD.rows);
  }catch(err){ AD.rows = AD.rows || []; }
  AD.loading = false; if(state.view === "admin" && state.adminTab === "listening") render();
}
// (the roster changed: read the trainees again)
if(typeof window.addEventListener === "function") window.addEventListener("ft-roster-changed", () => { AD.rows = null; });
function adminLogs(r, s){
  const l = (r.rec.logs || {})[s.id] || {};
  return `<div class="ln-alogs">${s.recs.map(x => { const g = l[x.n]; if(!g || !Object.keys(g).length) return "";
    return `<div class="ln-alog"><b>${e(x.title)}</b>${done(g, s) ? `<span class="ln-ok">✓ complete</span>` : `<span class="ln-part">partly filled in</span>`}
      ${fieldsOf(s).map(f => has(g[f[0]]) ? `<p><em>${e(f[1])}:</em> ${e(g[f[0]])}</p>` : "").join("")}</div>`; }).join("") || `<p class="fss-muted">Nothing logged in this set yet.</p>`}</div>`;
}
function adminHtml(){
  // (each loaded only while it is missing: the roster loaded and the sets still coming must not read the roster again, which,
  // with the roster cached and no trainee to read, re-rendered without end and froze the page)
  if(!AD.rows || !X.data){ if(!AD.rows && !AD.loading) loadAdmin(); if(!X.data) loadSets(); return `<div class="card" style="padding:24px;">Loading…</div>`; }
  const batches = [...new Set(AD.rows.map(r => r.batch).filter(Boolean))].sort(), rows = AD.rows.filter(r => !AD.batch || r.batch === AD.batch);
  const s = setLive(AD.set), own = (X.data.sets || {})[AD.set] || {};
  return `<div class="card ln-admin"><div class="ff-bar"><div><h3>🎧 Call Listening</h3><p class="fss-muted">What each trainee heard on the Call Listening recordings, in their own words. The log is checked for completeness only — you read it. Change a set’s recordings below; trainees see it within two minutes.</p></div>
      <span><select onchange="FTListenAdmin.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option ${b === AD.batch ? "selected" : ""}>${e(b)}</option>`).join("")}</select>
      <select onchange="FTListenAdmin.set(this.value)">${SETS.map(x => `<option value="${e(x.id)}" ${x.id === AD.set ? "selected" : ""}>Day ${x.day}: ${e(x.title)}</option>`).join("")}</select>
      <button class="btn btn-ghost btn-sm" onclick="FTListenAdmin.edit()">${AD.edit ? "Close the recordings" : "✏️ Edit the recordings"}</button></span></div>
    ${AD.edit ? `<div class="ln-aedit"><p class="fss-muted">The set’s folder and how many recordings it has, then one recording per line: <code>title | link</code> (the link is optional; leave a line empty to keep its number only).</p>
      <label>Folder <input id="lnaFolder" value="${e(own.folder || s.folder || "")}"></label>
      <label>How many <input type="number" id="lnaN" min="1" max="30" value="${s.n}"></label>
      <label class="w">Recordings<textarea id="lnaRecs" rows="${Math.min(12, s.n + 1)}">${e(s.recs.map(r => [r.title, r.url].filter(Boolean).join(" | ")).join("\n"))}</textarea></label>
      <div class="w"><button class="btn btn-navy btn-sm" onclick="FTListenAdmin.saveSet()">💾 Save this set</button></div></div>` : ""}
    ${rows.length ? `<div class="ff-scroll"><table class="ff-tbl ln-atbl"><thead><tr><th>Trainee</th>${SETS.map(x => `<th>Day ${x.day}</th>`).join("")}<th>${e(s.title)}</th></tr></thead><tbody>
      ${rows.map(r => { const cells = SETS.map(x => { const l = mine(setLive(x.id), r.id), c = countDone(r.rec, l);
          return `<td class="${c >= l.n ? "ok" : c ? "mid" : ""}">${c}/${l.n}</td>`; }).join("");
        return `<tr><td><b>${e(r.name)}</b><span class="fss-muted"> ${e(r.batch)}</span></td>${cells}
          <td><button class="btn btn-ghost btn-sm" onclick="FTListenAdmin.open('${e(r.id)}')">${AD.open[r.id] ? "Hide" : "Read"} ${AD.open[r.id] ? "▾" : "▸"}</button></td></tr>
          ${AD.open[r.id] ? `<tr class="ln-aopen"><td colspan="${SETS.length + 2}">${adminLogs(r, s)}</td></tr>` : ""}`; }).join("")}
    </tbody></table></div>` : `<p class="fss-muted">No approved trainees${AD.batch ? " in this batch" : ""}.</p>`}</div>`;
}
window.FTListenAdmin = {
  batch(b){ AD.batch = b; render(); }, set(id){ AD.set = id; render(); }, open(id){ AD.open[id] = !AD.open[id]; render(); },
  edit(){ AD.edit = !AD.edit; render(); }, reload: () => loadAdmin(),
  async saveSet(){
    // read the form first: loading the saved sets re-renders the page and the form with it
    const v = id => String((document.getElementById(id) || {}).value || "").trim();
    const set = AD.set, folder = v("lnaFolder"), n = Math.max(1, Math.min(30, Number(v("lnaN")) || setOf(set).n));
    const recs = v("lnaRecs").split("\n").map(line => { const [title, url] = line.split("|").map(x => (x || "").trim()); return {title: title || "", url: url || ""}; });
    await loadSets(true);
    X.data.sets = X.data.sets || {};
    X.data.sets[set] = {n, folder, recs};
    const ok = await sharedSet("settings:listening", X.data);
    toast(ok === false ? "Couldn’t save. Check your connection." : "✓ Saved — trainees see it within two minutes.");
    X.at = Date.now(); render();
  }
};
ftAdminTab("listening", "🎧 Call Listening", adminHtml);

(function(){ const st = document.createElement("style"); st.id = "ft-listening"; st.textContent = `
main.main-ln:has(.lnx){max-width:none;}
.lnx-top{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px;} .lnx-top h1{margin:0;font:800 30px/1.15 'Poppins','Inter',sans-serif;color:#1E2340;}
.lnx{display:grid;grid-template-columns:minmax(340px,36%) minmax(0,1fr);gap:16px;align-items:start;}
.lnx-ins{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;display:flex;flex-direction:column;gap:12px;}
.lnx-work{display:flex;flex-direction:column;gap:12px;min-width:0;}
.lnx-card{flex-shrink:0;border:2px solid #343C66;border-radius:12px;background:#fff;padding:0 16px 14px;overflow:hidden;box-shadow:0 4px 12px rgba(30,35,64,.12);}
.lnx-card .lnx-card-h{margin:0 -16px 10px;padding:10px 16px;background:#1E2340;color:#fff;font:800 17px/1.3 'Poppins','Inter',sans-serif;border-bottom:3px solid #E8590C;}
.lnx-card p, .lnx-card li, .lnx-two div{font-size:15.5px;line-height:1.5;color:#1E2340;}
.lnx-lead{margin:0 0 10px;} .lnx-steps{display:grid;gap:8px;}
.lnx-step{border-left:4px solid #E8590C;background:#FFF6EE;border-radius:8px;padding:8px 12px;} .lnx-step p{margin:0;}
.lnx-step-h{font-weight:800;display:flex;align-items:center;gap:6px;} .lnx-step-h span{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#E8590C;color:#fff;font-size:12px;}
.lnx-pts{margin:0;padding-left:20px;display:grid;gap:4px;}
.lnx-two{display:grid;gap:8px;} .lnx-two div{border-radius:8px;background:#F1F3FA;padding:8px 12px;} .lnx-two b{display:block;margin-bottom:2px;}
.lnx-done{padding-top:12px;}
.lnx-calls-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;}
.lnx-call{border:2px solid #343C66;border-radius:12px;overflow:hidden;background:#fff;}
.lnx-card .lnx-call-h{margin:0;display:flex;align-items:center;gap:8px;padding:8px 12px;background:#1E2340;color:#fff;border-bottom:3px solid #E8590C;}
.lnx-call-h span{display:inline-grid;place-items:center;flex:0 0 24px;height:24px;border-radius:50%;background:#E8590C;color:#fff;font-weight:800;font-size:13px;}
.lnx-call-h b{flex:1;font:800 15.5px/1.2 'Poppins','Inter',sans-serif;color:#fff;} .lnx-call-h small{color:#FFD7B5;font-weight:700;white-space:nowrap;}
.lnx-call audio{display:block;width:calc(100% - 20px);margin:10px;}
.lnx-call-emb{display:block;width:calc(100% - 20px);height:96px;margin:10px;border:0;border-radius:8px;background:#F1F3FA;} .lnx-call-link{margin:10px;} .lnx-call-none{margin:10px;font-size:14px;color:#5A6080;} .lnx-done p{margin:0 0 8px;}
@media (max-width:1000px){ .lnx{grid-template-columns:minmax(0,1fr);} .lnx-ins{position:static;max-height:none;} }
main.main-ln{max-width:1500px;margin:0 auto;padding:18px 20px 48px;display:flex;flex-direction:column;gap:12px;}
main.main-ln > *{flex-shrink:0;}   /* (a card hides its overflow, so a shrunk one lost its contents) */
.ln-hero h1{margin:0 0 4px;} .ln-hero p{margin:0;color:var(--ink-soft);max-width:none;}
.ln-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;}
.ln-pill{border:1px solid var(--line,#d6d9e0);background:var(--card,#fff);color:var(--ink);border-radius:999px;padding:7px 14px;font:600 13px inherit;cursor:pointer;}
.ln-pill.on{background:var(--navy,#1F2A44);color:#fff;border-color:var(--navy,#1F2A44);} .ln-pill em{font-style:normal;opacity:.75;margin-left:4px;}
.ln-about{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;padding:14px 16px;}
.ln-about p{margin:4px 0 0;color:var(--ink-soft);max-width:60ch;} .ln-about > div:last-child{display:flex;flex-direction:column;gap:6px;align-items:flex-end;}
.ln-count{font-weight:700;} .ln-bar{width:180px;height:8px;border-radius:999px;background:#E8EBF2;overflow:hidden;} .ln-bar span{display:block;height:100%;background:#2E7D4F;}
.ln-rec{padding:0;overflow:hidden;} .ln-rec.ok .ln-mark{background:#E3F4EA;color:#1E6B40;}
.ln-head{display:grid;grid-template-columns:34px 1fr auto 18px;gap:12px;align-items:center;width:100%;padding:11px 16px;border:0;background:none;text-align:left;cursor:pointer;font:inherit;color:var(--ink);}
.ln-head small{display:block;color:var(--ink-soft);font-size:12.5px;margin-top:2px;}
.ln-mark{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:8px;background:#EEF1F6;color:var(--ink-soft);font-weight:800;}
.ln-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;padding:0 16px 14px;}
.ln-form label{display:flex;flex-direction:column;gap:4px;min-width:0;font-size:13px;font-weight:600;color:var(--ink-soft);} .ln-form label.w,.ln-form .w{grid-column:1/-1;}
.ln-form input,.ln-form select,.ln-form textarea{box-sizing:border-box;width:100%;min-width:0;font:inherit;font-weight:400;padding:8px 10px;border:1px solid var(--line,#d6d9e0);border-radius:8px;background:var(--card,#fff);color:var(--ink);}
.ln-act{display:flex;gap:8px;}
.ln-audio{width:100%;margin:2px 0 4px;} .ln-end{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;}
.ln-admin .ff-bar span{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
.ln-aedit{display:grid;grid-template-columns:2fr 1fr;gap:10px 12px;padding:12px 0;} .ln-aedit label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;color:var(--ink-soft);}
.ln-aedit .w{grid-column:1/-1;} .ln-aedit input,.ln-aedit textarea{box-sizing:border-box;width:100%;font:inherit;font-weight:400;padding:8px 10px;border:1px solid var(--line,#d6d9e0);border-radius:8px;}
.ln-atbl td.ok{color:#1E6B40;font-weight:700;} .ln-atbl td.mid{color:#8A5A00;font-weight:700;}
.ln-alog{padding:8px 0;border-top:1px solid var(--line,#eceef2);} .ln-alog p{margin:3px 0;} .ln-alog em{color:var(--ink-soft);font-style:normal;}
.ln-ok{color:#1E6B40;font-weight:700;margin-left:8px;} .ln-part{color:#8A5A00;font-weight:700;margin-left:8px;}
.ln-pop{position:fixed;inset:0;z-index:9000;background:rgba(14,18,38,.62);display:flex;align-items:center;justify-content:center;padding:20px;}
.ln-pop-in{width:min(980px,100%);max-width:100%;max-height:calc(100vh - 40px);resize:both;min-width:min(420px,100%);min-height:300px;display:flex;flex-direction:column;background:var(--bg,#F4F6FB);border-radius:16px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35);}
.ln-pop-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;background:#1E2340;color:#fff;border-bottom:3px solid #E8590C;cursor:grab;user-select:none;touch-action:none;}
.ln-pop-h.is-drag{cursor:grabbing;} .ln-pop-h .ln-pop-x{cursor:pointer;}
.ln-pop-h h2{margin:2px 0 0;color:#fff;font:800 21px/1.3 'Poppins','Inter',sans-serif;} .ln-pop-h .lp-eyebrow{margin:0;color:#F6B98A;}
.ln-pop-grip{margin-left:auto;font-size:12.5px;color:#C9CFE6;white-space:nowrap;}
.ln-pop-x{border:0;background:rgba(255,255,255,.12);color:#fff;width:36px;height:36px;border-radius:50%;font-size:17px;cursor:pointer;} .ln-pop-x:hover{background:rgba(255,255,255,.24);}
.ln-pop-b{flex:1;overflow:auto;padding:16px 20px;display:flex;flex-direction:column;gap:12px;} .ln-pop-b > *{flex-shrink:0;margin:0;}
.ln-pop-lead{color:var(--ink);font-size:15px;line-height:1.5;} .ln-pop-score{padding:10px 12px;border-radius:10px;background:#E3F4EA;color:#1E6B40;font-size:14.5px;}
.ln-pop-f{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:12px 20px;border-top:1px solid var(--line,#d6d9e0);background:var(--card,#fff);}
.ln-pop-f > span{margin-right:auto;color:var(--ink-soft);font-size:14px;}
.ln-pop .ln-head{cursor:default;} .ln-pop .ln-head > span:last-child{display:none;}
.ln-form label > span{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;}
.ln-mark-g{font-weight:800;} .ln-mark-g.ok{color:var(--success,#1E6B40);} .ln-mark-g.no{color:var(--danger,#C0392B);} .ln-mark-g.part{color:#B7791F;}
.ln-gnote{font-weight:400;color:var(--ink-soft);font-size:12.5px;}
@media (max-width:720px){ .ln-pop{padding:0;} .ln-pop-in{max-height:100vh;height:100%;border-radius:0;} }
@media (max-width:720px){ .ln-form{grid-template-columns:1fr;} .ln-head{grid-template-columns:30px 1fr 18px;} .ln-head .btn{grid-column:1/-1;justify-self:start;} .ln-aedit{grid-template-columns:1fr;} }
`; document.head.appendChild(st); })();
})();
