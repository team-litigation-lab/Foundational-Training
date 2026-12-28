/* ============================================================
   🟢 Practice Sessions: real work, in real time, for the trainee's own firm
   Loaded after js/ft-simulators.js (whose 🛠 Practice Lab page shows these cards) and js/ft-firms.js.
   Instead of simulators, each session is the real task done live: the trainee starts it (the clock runs),
   does the work in the CMS on their firm's case (js/ft-firms.js), records what they
   did on the session's form, and submits it. Each one is then:
     1. checked automatically against the case file (js/ft-cases-data.js) and the firm's rules (a % per check);
     2. evaluated by the AI in the facilitator's feedback DNA (js/ft-facilitator-dna.js);
     3. reviewed by the trainer: a score and a comment (Admin → 🟢 Practice Sessions), which is final.
   The sessions:
     ☎️ Reception Mock Calls        lesson 4: the Call Simulator's line on ☎ LSH Ring Channel + the CMS Front Desk Drill;
                                    the call note
     📅 Standard Training - Appointment Setting Mock Calls
                                    lesson 5 (id "calendaring", once the Calendaring Practice Lab): the Calendar Management
                                    mock call (Ring Channel), then the appointment on the Google Calendar Simulator, under the
                                    firm's calendar rules. Beside it, its own card: 📅 Standard Training - Calendaring
                                    Activity (js/ft-calweek.js), the standalone next-week calendar.
     📋 Intake Mock Calls           lesson 6 (Days 8–9): Ring Channel's Intake Line, the details entered in the Prototype
                                    CMS; the intake recorded here. (The case that comes with the trainee's Intake Packet is the
                                    Day 8 demo's, Saving Intake Packet and Extracted Intake Documents to SA: js/ft-intake.js .ftis-mockcall)
     (Claims, lesson 7, is not a Practice Session: the Claims Specialist work is the 🧰 Drafting Tools'
      LOR Drafting Activity, js/ft-lor.js — the trainee drafts the 1P and 3P letters in the firm's own
      templates, with no CMS case file.)
     🩺 Medical Records: MedLOR     lesson 8 (Day 14): the MedLOR request prepared to the day's rules — file name, HIPAA,
                                    the boxes, the subject line or the fax address and signature
   (PI Process Flow, lesson 3, is not a Practice Session: Day 3 is a classroom discussion, with no case work.)
   Records:
     sessions:<id>      the trainee's own: {ack: {firm, at}, live: {sid, startedAt}, runs: {<session|case>: run}}
     labreview:<id>     the trainer's (trainee reads, admins write): {sessions: {<key>: {score, comment, at}},
                        acts: {<activity id>: {status, score, comment, at}}}
     settings:trainer-acts  the 🧑‍🏫 trainer-led activities that can't be simulated (demos, live mock calls with
                        the trainer): admins edit the list in Admin → 🧑‍🏫 Trainer Inputs and record each trainee's result.
   Admin → 🟢 Practice Sessions: 📡 Live now (sessions in progress, refreshed every 20 s while the tab is open),
   then every submission by batch and trainee, with its checks, the AI's evaluation and the trainer's review form.
   ============================================================ */
(function(){
const e = v => esc(String(v == null ? "" : v));
const has = v => String(v == null ? "" : v).trim().length > 0;
const norm = v => String(v == null ? "" : v).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/^atty\.?\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
const near = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };
const isTrainee = () => !!state.traineeId && !state.isAdmin;
const FF = () => window.FTFirms;
const PASS = 80;
// dates: "MM/DD/YYYY" (the case files) and "YYYY-MM-DD" (date inputs)
const addYears = (iso, n) => { const m = String(iso).match(/^(\d{4})-(\d\d)-(\d\d)$/); return m ? `${Number(m[1]) + n}-${m[2]}-${m[3]}` : ""; };
const mins = t => { const m = String(t || "").match(/^(\d{1,2}):(\d\d)/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const fmtDate = iso => { const m = String(iso || "").match(/^(\d{4})-(\d\d)-(\d\d)$/); return m ? `${m[2]}/${m[3]}/${m[1]}` : String(iso || ""); };
const CMS = "https://lshcasemanagementtraining-trainingcrm.pages.dev/";
/* 📞 Every mock call is taken on ☎ LSH Ring Channel, the training phone (the Call Simulator): the Main Portal opens it
   signed in — /simulators/call.html → /api/launch?tool=ringchannel&to=calls — on the session's line, with the phone's own
   keys (mute, hold, transfer), the case files in 🔎 Case lookup, and the trainer able to ring the same phone for a live
   mock call. A graded call rings at once with a caller the trainee doesn't see first, is graded on the line's Mock Calls
   Metrics, and counts here in its lesson (the Portal's /api/call-results → callsim:<id>, js/ft-simulators.js).
   It opens in its own tab (the trainee's Portal sign-in, like the Calendaring Simulators). */
const PORTAL_SIMS = "https://cm-training-activity.pages.dev/simulators/";
const calls = (line, graded) => PORTAL_SIMS + "call.html?" + new URLSearchParams(Object.assign({program:"FT", line}, graded ? {mode:"graded"} : {}));

/* ---------- the sessions: tools, the form, and the checks ---------- */
// field: [name, label, type ("text" | "date" | "time" | "number" | "textarea" | "select" | "checks" | "check"), options?]
const SESSIONS = [
  {id:"reception", icon:"☎️", title:"Reception Mock Calls", lesson:4,
    about:"Answer your firm’s front desk live on the Call Sim — ☎ LSH CommX, the training phone: the Main Line rings, you answer with your headset, verify the caller, find the file in 🔎 Case lookup and handle the call the way your firm’s rules say. Then write the call note here.",
    tools: () => [["🎯 Take a graded call", calls("Reception Mock Calls", true)], ["📞 Practice a caller", calls("Reception Mock Calls")], ["☎️ Front Desk Drill", CMS + "?program=reception&flow=reception&drill=1&from=standard"]],
    fields: f => [["greeting", "The greeting you used", "text"], ["caller", "Caller’s name", "text"], ["role", "Caller’s role", "select", ["Client", "Authorized person on the file", "Unauthorized family member or friend", "Medical provider", "Insurance adjuster", "Opposing counsel", "Media", "Other"]],
      ["callback", "Callback number", "text"], ["besttime", "Best time to call back", "text"], ["caseRef", "Case (client name or case number)", "text"], ["need", "What they need", "textarea"],
      ["urgency", "Urgency", "select", ["Routine", "Urgent: routed now"]], ["routed", "Routed to (name and ext)", "text"], ["verified", "I verified the caller before discussing the case (or didn’t discuss it)", "check"], ["initials", "Your initials", "text"]],
    check: (a, c, f) => [
      ["Opened with the firm’s greeting", near(a.greeting, f.greeting.replace(/\(your name\)/i, "")) || norm(a.greeting).includes(norm(f.name).split(" ")[0]), f.greeting],
      ["A complete message: caller, role, callback number and best time", has(a.caller) && has(a.role) && /\d{3}.*\d{4}/.test(a.callback || "") && has(a.besttime), ""],
      ["The case and what they need", has(a.caseRef) && String(a.need || "").trim().length >= 15, ""],
      ["Routed to a person on the firm’s team", has(a.routed) && [...(f.attorneys || []), ...(f.team || [])].some(p => near(a.routed, p.name) || (p.ext && String(a.routed).includes(p.ext))), (f.team || []).map(p => p.name + (p.ext ? " " + p.ext : "")).join(", ")],
      ["Caller verified first", !!a.verified, ""],
      ["Initials on the note", has(a.initials), ""]]},
  {id:"calendaring", icon:"📅", title:"Standard Training - Appointment Setting Mock Calls", lesson:5,
    about:"A caller phones in about one of the firm’s cases (the Call Sim’s Calendar Management line, on ☎ LSH CommX): get their name, verify them and find the file. Then book the appointment on the Google Calendar Sim under your firm’s calendar rules, and record it here.",
    // (the simulator is the Main Portal's Calendaring Simulators card for the mock calls, Standard Training - Mock Call: track=standard)
    tools: () => [["🎯 Take the graded call", calls("Calendar Management Mock Calls", true)], ["📞 Practice a caller", calls("Calendar Management Mock Calls")], ["📅 Google Calendar Sim: Standard Training - Mock Call", "calsim:standard"]],
    fields: f => [["caller", "Who called", "text"], ["caseRef", "Which case (client name or case number)", "text"], ["kind", "Appointment", "text"], ["attorney", "With (attorney)", "select", (f.attorneys || []).map(x => x.name)],
      ["date", "Date", "date"], ["start", "Start time (" + f.tz + ")", "time"], ["length", "Length (minutes)", "number"], ["color", "Event color", "select", FF().GCAL],
      ["meet", "Google Meet link added", "check"], ["reminder", "Email reminder 1 day before", "check"], ["desc", "Description (who, why, the case)", "textarea"]],
    check: (a, c, f) => {
      const s = mins(a.start), len = Number(a.length) || 0, rule = (f.colors || []).find(x => Number(x[0]) === len), open = mins(f.start), close = mins(f.end);
      const day = a.date ? new Date(a.date + "T12:00:00").getDay() : -1;
      return [
        ["The caller and the case", has(a.caller) && has(a.caseRef), ""],
        ["On a weekday", day >= 1 && day <= 5, ""],
        ["Inside the firm’s hours", s != null && open != null && close != null && s >= open && s + len <= close, f.hours],
        ["On the 15-minute grid", s != null && s % 15 === 0, ""],
        ["The right color for its length", rule ? rule[1] === a.color : has(a.color), (f.colors || []).map(x => `${x[0]} min ${x[1]}`).join(", ")],
        ["Google Meet and the reminder", !!a.meet && !!a.reminder, ""],
        ["A description that names the case and the purpose", String(a.desc || "").trim().length >= 20, ""]];
    }},
  // Days 8–9 (Training Guide, "Intake Mock Call Activity – Training Platform (Prototype CMS)"): the trainee asks the
  // intake questions on the call, enters what they gather straight into the Prototype CMS's fields — not a fillable
  // form — and records it here. No case is handed out: the caller is the lead. The checks are the call's own: every
  // detail an intake needs, dates that hold together, the statute of limitations under the firm's rule, a conflict
  // check and a decision.
  {id:"intake", icon:"📋", title:"Intake Mock Calls", lesson:6, program:"intake",
    about:"Take an intake call (the Call Sim’s Intake Line, on ☎ LSH CommX). Ask the intake questions, enter what you gather straight into the fields in LSH CaseWorX — not the fillable intake forms — then record the intake here. Between your turns, practice intake calls on the Call Sim.",
    tools: () => [["🎯 Take a graded call", calls("Intake Mock Calls", true)], ["📞 Practice a caller", calls("Intake Mock Calls")],
      ["🗂 LSH CaseWorX (Intake)", CMS + "?" + new URLSearchParams({program:"intake", from:"standard"})],
      ["📄 Fillable intake forms (what to ask)", "https://drive.google.com/file/d/1sdpjU_vYPuuvP1U07uHuHYiBcy2uG3kF/view?usp=sharing"]],
    fields: f => [["name", "Potential client’s full name", "text"], ["phone", "Callback number", "text"], ["dob", "Date of birth", "date"], ["dol", "Date of the accident (DOL)", "date"],
      ["type", "Case type", "select", ["MVA", "Slip and Fall", "Premise Liability", "Dog Bite", "Medical Malpractice", "Others"]],
      ["injuries", "Injuries and treatment so far", "textarea"], ["carrier", "At-fault party’s carrier (3P), or “Unknown”", "text"], ["sol", "Statute of limitations date", "date"],
      ["cms", "Every detail entered in LSH CaseWorX’ fields", "check"], ["conflict", "Conflict check run on every party", "check"],
      ["decision", "Decision", "select", ["Accept: send the retainer", "Refer to the Intake Attorney", "Decline and refer out"]]],
    check: (a, c, f) => {
      const today = new Date().toISOString().slice(0, 10), dob = String(a.dob || ""), dol = String(a.dol || "");
      const sol = addYears(dol, Number(f.solYears) || 2);
      return [["The client’s first and last name", String(a.name || "").trim().split(/\s+/).length >= 2, ""],
        ["A callback number (10 digits)", String(a.phone || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "").length === 10, ""],
        ["Date of birth before the accident", !!dob && !!dol && dob < dol, ""],
        ["Date of the accident, not in the future", !!dol && dol <= today, ""],
        ["Case type", has(a.type), ""],
        ["Injuries and treatment recorded", String(a.injuries || "").trim().length >= 20, ""],
        ["The at-fault party’s carrier, or “Unknown”", has(a.carrier), ""],
        [`Statute of limitations (${f.solYears || 2} years from the accident, ${f.state || "the firm’s state"})`, !!dol && a.sol === sol, dol ? fmtDate(sol) : "the accident date + " + (f.solYears || 2) + " years"],
        ["Entered in the Prototype CMS", !!a.cms, ""],
        ["Conflict check and a decision", !!a.conflict && has(a.decision), ""]]; }},
  // Day 14 (Training Guide, "Sending MedLOR and Requesting for Medical Bills & Records"): the trainee prepares the
  // MedLOR request the way the tutorial and the day's notes set it out — before the recorded demo with the trainer
  // (🧑‍🏫 Trainer Inputs: medlor-demo). No case is handed out; the checks are the day's own rules.
  {id:"records", icon:"🩺", title:"Medical Records: MedLOR and Request for Bills & Records", lesson:8,
    about:"Prepare a MedLOR request the way Day 14 sets it out: the combined MedLOR, Unsworn COR and HIPAA under the right file name, the HIPAA fields, both boxes on the MedLOR, and the e-mail subject line or the fax address and signature. Use the provider your trainer gave you for the demo (the client is John Test Doe).",
    tools: () => [["🎬 Tutorial: Sending MedLOR and requesting bills & records", "https://drive.google.com/file/d/16Oy2X1S9nokz5tqMm_P6nByqYaakvGDU/view?usp=drive_link"]],
    fields: f => [["provider", "Lien holder (medical provider), e.g. JML(Lyons Physical Therapy)", "text"], ["npim", "NPIM doctor (only when the provider is NPIM)", "text"],
      ["file", "File name of the combined MedLOR, Unsworn COR and HIPAA", "text"],
      ["hipaaDate", "HIPAA: Validity of Authorization (the date the client signed)", "date"], ["relation", "HIPAA: Relationship to Patient", "select", ["Self", "Spouse", "Parent", "Guardian", "Other"]],
      ["boxes", "MedLOR: boxes ticked", "checks", ["Medical bills", "Medical records"]],
      ["method", "Sent by", "select", ["E-mail / E-filing", "Fax"]],
      ["subject", "E-mail subject line (e-mail only)", "text"], ["fax", "Fax number as entered in the recipient field (fax only)", "text"],
      ["sig", "Below the closing (fax only)", "checks", ["Full name", "General Virtual Assistant", "Work email address", "Phone number"]]],
    check: a => {
      const prov = String(a.provider || "").trim(), file = String(a.file || "").trim(), npim = /\bNPIM\b|Nevada Personal Injury Management/i.test(prov + " " + file);
      const doc = String(a.npim || "").replace(/^Dr\.?\s*/i, "").trim().split(/\s+/).pop() || "";
      const out = [["The file name follows the convention", /^MED - .+\(.+\) - MedLOR with Unsworn COR and HIPAA \d{2}\.\d{2}\.\d{2} \([^()]+\)$/.test(file), "MED - Lien Holder(Medical Provider) - MedLOR with Unsworn COR and HIPAA mm.dd.yy (your first name)"],
        ["The file name names the provider", !!prov && near(file, prov) || (!!prov && norm(file).includes(norm(prov))), prov || "the provider"],
        ["NPIM: the doctor’s name with the provider", !npim || (!!doc && new RegExp("Dr\\.?\\s*[^)]*" + doc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(file)), "e.g. MED - JML(Fabito Anesthesia Pain Center Dr. Fabito) - …"],
        ["HIPAA: the date the client signed", has(a.hipaaDate), ""],
        ["HIPAA: Relationship to Patient is Self", a.relation === "Self", "Self"],
        ["MedLOR: both bills and records ticked", ["Medical bills", "Medical records"].every(x => (a.boxes || []).includes(x)), "Medical bills, Medical records"],
        ["How it was sent", has(a.method), ""]];
      if(a.method === "Fax"){
        out.push(["The fax address: +1, no dashes, @metrofax.com", /^\+1\d{10}@metrofax\.com$/i.test(String(a.fax || "").trim()), "+17029982171@metrofax.com"]);
        out.push(["Name, General Virtual Assistant, work email and phone below the closing", ["Full name", "General Virtual Assistant", "Work email address", "Phone number"].every(x => (a.sig || []).includes(x)), ""]);
      }else{
        const subj = String(a.subject || "").trim();
        out.push(["The subject line: client – provider – Request for Medical Bills and Records", /^.+ - .+ - Request for Medical Bills and Records$/i.test(subj) && (!prov || norm(subj).includes(norm(prov))), `John Test Doe - ${prov || "Provider"} - Request for Medical Bills and Records`]);
      }
      return out; }}
];
const sessionById = id => SESSIONS.find(s => s.id === id) || null;

/* ---------- the trainee's record ---------- */
const S = {id:null, data:null, loading:null, saving:null, review:null, rvAt:0, cur:null, tick:null, busy:false};
function load(force){
  if(!isTrainee() || S.loading) return S.loading;
  if(!force && S.id === state.traineeId) return null;
  // (🛡 sharedGetMany answers null when the server can't: a null is checked with a strict read, which throws then, so a failed read
  // keeps the runs read before (or none, read again in a few seconds) instead of an empty record the next start or answer saves
  // over every run already handed in)
  if(!force && S.id !== state.traineeId && Date.now() - (S.failAt || 0) < 8000) return null;
  const id = state.traineeId;
  S.loading = sharedGetMany(["sessions:" + id, "labreview:" + id, "settings:trainer-acts"]).then(async v => {
    if(!v[0]) v[0] = await sharedGetStrict("sessions:" + id);
    S.id = id; S.data = v[0] && typeof v[0] === "object" ? v[0] : {v:1, runs:{}}; if(!S.data.runs) S.data.runs = {};
    S.review = v[1] && typeof v[1] === "object" ? v[1] : {}; S.rvAt = Date.now(); T.acts = (v[2] && v[2].acts) || null;
  }).catch(() => { S.failAt = Date.now(); if(S.id !== id) setTimeout(() => { if(["simulators", "session", "firm"].includes(state.view)) render(); }, 8500); })
    .then(() => { S.loading = null; if(["simulators", "session", "firm"].includes(state.view)) render(); });
  return S.loading;
}
window.addEventListener("focus", () => { if(isTrainee() && S.id && Date.now() - S.rvAt > 120000 && ["simulators", "session"].includes(state.view)) load(true); });
async function save(){ if(!S.data) return false; S.data.updatedAt = new Date().toISOString(); return sharedSet("sessions:" + S.id, S.data); }
const keyOf = (s, c) => s.id + "|" + (c ? c.id : "-");
const caseFor = s => s.area ? (FF().myCases(s.area)[0] || null) : null;
// An admin has no firm of their own, so the preview borrows the first firm's first case. The session
// page and its tool buttons have to agree on which case that is: a tool's link is built from it
// (🗂 MC-01 in the CMS), and a tool is opened by its position in the same list.
const previewFirm = () => FF().firms()[0] || null;
const previewCase = s => { const f = previewFirm(); return s.area && f ? (FF().caseById((f.cases || [])[0]) || null) : null; };
const sessionCase = s => isTrainee() ? caseFor(s) : previewCase(s);
const runOf = (s, c) => (S.data && S.data.runs[keyOf(s, c)]) || null;
const reviewOf = key => ((S.review || {}).sessions || {})[key] || null;
// (worked out again from the saved scorecard without its retired criteria — Tools Utilization — js/ft-rubrics.js scoreOf)
const tScore = r => { const v = window.FT_RUBRICS && FT_RUBRICS.scoreOf ? FT_RUBRICS.scoreOf(r) : r && r.score; return v != null && v !== "" && isFinite(Number(v)) ? Math.round(Number(v)) : null; };
// ☎ 🗂 what a mock call was scored beside (the graded call on its Ring Channel line, the CMS record), js/ft-mockcall-links.js
const mockSources = (id, actId) => { const a = acts().find(x => x.id === actId); return a && window.FTMockLinks ? FTMockLinks.sources(id, a) : undefined; };
function scoreOf(run, rv){ const t = tScore(rv); return t != null ? t : run && run.auto ? run.auto.pct : null; }
// a trainer's review counts for the attempt it was given on: a session submitted again after it is a new attempt, to review
// again (the review records the attempt it scored; an older review without one is compared by its time)
function forRun(run, rv){
  if(!rv || !run || !run.submittedAt) return rv || null;
  if(rv.attempt != null) return Number(rv.attempt) === Number(run.attempts) ? rv : null;
  return rv.at && Date.parse(run.submittedAt) > Date.parse(rv.at) ? null : rv;
}

window.FTSessions = {
  ack: () => S.data && S.data.ack,
  async acknowledge(firm){ await load(); if(!S.data) return; S.data.ack = {firm, at:new Date().toISOString()}; if(await save() === false) toast("Couldn’t save. Check your connection."); else toast("✓ Thanks. Your sessions are checked against these rules."); render(); },
  open(id){ S.cur = id; goto("session"); },
  start(id){
    const s = sessionById(id), c = caseFor(s); if(!s || !S.data) return;
    const k = keyOf(s, c), run = S.data.runs[k] = S.data.runs[k] || {answers:{}, attempts:0};
    run.startedAt = new Date().toISOString(); delete run.submittedAt; delete run.auto; delete run.ai;
    S.data.live = {sid:id, key:k, startedAt:run.startedAt};
    save(); render();
  },
  tool(i){
    const s = sessionById(S.cur); if(!s) return;
    const c = sessionCase(s), t = (s.tools(c) || [])[i]; if(!t) return;
    if(t[1] === "calsim:standard"){ if(window.ftsCalsim) ftsCalsim("standard"); return; }
    // a Drive video or document opens in the platform's viewer (js/ft-updates.js), like every resource link
    if(/^https:\/\/(drive|docs)\.google\.com\//.test(t[1]) && typeof window.lvOpen === "function"){ lvOpen({kind: /video|tutorial/i.test(t[0]) ? "video" : "doc", title: t[0].replace(/^\S+\s/, ""), url: t[1]}); return; }
    if(window.ftsShowTool) ftsShowTool(t[1], `${t[0].replace(/^\S+\s/, "")} · ${s.title}`); else window.open(t[1], "_blank");
  },
  set(name, v){ const s = sessionById(S.cur), run = runOf(s, caseFor(s)); if(!run) return; run.answers[name] = v; clearTimeout(S.saving); S.saving = ftSaveLater(save, 1200); },
  toggle(name, opt, on){ const s = sessionById(S.cur), run = runOf(s, caseFor(s)); if(!run) return; const l = new Set(run.answers[name] || []); on ? l.add(opt) : l.delete(opt); run.answers[name] = [...l]; clearTimeout(S.saving); S.saving = ftSaveLater(save, 1200); },
  async submit(){
    if(S.busy) return;
    const s = sessionById(S.cur), c = caseFor(s), f = FF().myFirm(), run = runOf(s, c);
    if(!run || !run.startedAt){ toast("Start the session first."); return; }
    S.busy = true; const btn = document.getElementById("fssSubmit"); if(btn){ btn.disabled = true; btn.textContent = "Checking your work…"; }
    const checks = (s.check(run.answers, c, f) || []).map(([label, ok, want]) => ({label, ok:!!ok, want:want || ""}));
    const pct = checks.length ? Math.round(checks.filter(x => x.ok).length / checks.length * 100) : 0;
    run.submittedAt = new Date().toISOString();
    run.minutes = Math.max(1, Math.round((new Date(run.submittedAt) - new Date(run.startedAt)) / 60000));
    run.auto = {pct, checks}; run.attempts = (run.attempts || 0) + 1;
    run.history = (run.history || []).concat([{pct, at:run.submittedAt, minutes:run.minutes}]).slice(-10);
    if(S.data.live && S.data.live.key === keyOf(s, c)) delete S.data.live;
    run.ai = {pending:true};
    await save(); render();
    // the facilitator's evaluation (the AI, in her feedback DNA); the checks above stand on their own if it's unavailable
    try{
      const prompt = `You are the training facilitator of Legal Support Help evaluating a trainee Legal VA's live Practice Session: "${s.title}" for the law firm ${f.name} (${f.location})${c ? `, on case ${c.id} (${c.client.name}, ${c.type}, ${c.phase})` : ""}. They took ${run.minutes} minutes.
What they recorded:
${Object.entries(run.answers).map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\n")}
The automated checks against the case file and the firm's rules (${pct}%):
${checks.map(x => `- ${x.ok ? "PASS" : "MISS"}: ${x.label}${!x.ok && x.want ? ` (expected: ${x.want})` : ""}`).join("\n")}
The firm's rules for this work:
${((f.rules || {})[{reception:"reception", calendaring:"calendar", intake:"intake", records:"records"}[s.id]] || []).map(x => "- " + x).join("\n")}

Write the evaluation the way the facilitator writes it (her feedback DNA, below): a verdict label, then "Demonstrated … understanding of …" naming exactly what was done correctly, then "However, improvement is needed in …" naming each missed item with the correct value, then the habit or rule that prevents it, tying it to the firm's rules. 3-5 sentences, third person, using the trainee's work only.

FACILITATOR'S FEEDBACK DNA:
${window.ftDnaGuide ? ftDnaGuide() : String(((window.FT_FACILITATOR_DNA || {}).guide) || "").slice(0, 3000)}

Return ONLY JSON: {"summary":"..."}`;
      const out = await callAIJson(prompt, 900, undefined, "grading");
      run.ai = {summary:String((out && out.summary) || "").slice(0, 2000), at:new Date().toISOString()};
    }catch(err){ run.ai = {error:"The AI evaluation isn’t available right now. Your checks and your trainer’s review still count."}; }
    S.busy = false; await save(); render(); window.scrollTo(0, 0);
    toast(pct >= PASS ? `✓ ${pct}% on the checks. Submitted to your trainer.` : `${pct}% on the checks: see what was missed. Submitted to your trainer.`); if(window.ftActivityDone) ftActivityDone();
  },
  again(){ const s = sessionById(S.cur); this.start(s.id); },
  // a session's tool links (its graded and practice calls, its case in the CMS), for the checks in .github/scripts
  links(id){ const s = sessionById(id); return s ? (s.tools(s.area ? caseFor(s) : null) || []).map(t => t[1]) : []; },
  // Can a trainee open this session right now? The Practice Lab card's own gate, in one place, so a
  // screen that links straight to a session (js/ft-next-step.js) cannot get round the lesson lock or
  // offer a session that works on a case when the firm has none in its caseload.
  openable(id){
    const s = sessionById(id); if(!s) return false;
    if(state.isAdmin || state.adminPreview) return true;
    if(typeof window.dayUnlocked === "function" && !window.dayUnlocked(s.lesson)) return false;
    if(!dayLocksOpen(s)) return false;
    if(!FF().myFirm()) return false;
    return !(s.area && !caseFor(s));
  }
};
// 🔓 a session waits for one of its days to be opened by the trainer, too (Admin → 📅 Open Lessons → Activity Locks, js/ft-day-locks.js)
const dayLocksOpen = s => !window.FTDayLocks || FTDayLocks.labOpen(window.FTDays ? FTDays.forSession(s.id) : []);
// the kicker names the day's role as the Training Guide heads it (trainer/curriculum.json, js/ft-day-activities.js
// role): "Day 7 · Intake Training", the section the Practice Lab files the card under; the lesson's title when no day has it
const roleOf = (days, fallback) => { const r = [...new Set((days || []).map(n => ((window.FTDays && FTDays.of(n)) || {}).role).filter(Boolean))];
  return r.length ? r.join(" / ") : (fallback || ""); };
// the Practice Lab page's cards (js/ft-simulators.js)
FTSessions.cards = function(){
  if(isTrainee()) load();
  const f = isTrainee() ? FF().myFirm() : null;
  // a trainee sees a session from the day its lesson opens (js/ft-simulators.js: the Practice Lab goes by the day)
  const shown = s => !isTrainee() || state.adminPreview || (window.dayUnlocked(s.lesson) && dayLocksOpen(s));
  return SESSIONS.filter(shown).map(s => {
    const c = isTrainee() ? caseFor(s) : null, run = isTrainee() ? runOf(s, c) : null, rv = run ? forRun(run, reviewOf(keyOf(s, c))) : null, sc = scoreOf(run, rv);
    const open = state.isAdmin || state.adminPreview || window.dayUnlocked(s.lesson);
    const status = !run ? "" : run.submittedAt ? `<span class="fss-pill ${sc >= PASS ? "ok" : "mid"}">${tScore(rv) != null ? "🧑‍🏫 " : ""}${sc}%</span>` : run.startedAt ? `<span class="fss-pill live">🟢 In progress</span>` : "";
    const lessonT = (DAYS.find(d => d.id === s.lesson) || {}).title || "";
    const dayT = window.FTDays ? FTDays.label(FTDays.forSession(s.id)) : "";
    // (✓ done: submitted; the Practice Lab files the card under its first day and shows Done / Review: js/ft-simulators.js)
    const st = !open ? "locked" : run && run.submittedAt ? "done" : run && run.startedAt ? "live" : "todo";
    return `<div class="card fts-card fss-card ${open ? "" : "fts-locked"}" data-sid="${e(s.id)}" data-days="${window.FTDays ? FTDays.forSession(s.id).join(",") : ""}" data-status="${st}" data-type="session"><div class="fts-kicker">${dayT ? e(dayT) + " · " : ""}${e(roleOf(window.FTDays ? FTDays.forSession(s.id) : [], lessonT))}${open ? "" : " · opens with this lesson"}</div>
      <h3>${s.icon} ${e(s.title)} ${status}</h3><p class="fts-note">${e(s.about)}</p>
      ${window.ftsGradedLine ? ftsGradedLine(s.lesson) : ""}
      ${s.area && isTrainee() ? `<p class="fss-case">${c ? `🗂 Your case: <b>${e(c.id)}</b> · ${e(c.client.name)}` : "🗂 This session works on a case, and your firm has none in its caseload yet — ask in the training GC."}</p>` : ""}
      <div class="fts-tool-act">${!open ? `<button class="btn btn-ghost btn-sm" disabled>🔒 Locked</button>`
        : isTrainee() && !f ? `<button class="btn btn-ghost btn-sm" disabled>Waiting for your firm</button>`
        : isTrainee() && s.area && !c ? `<button class="btn btn-ghost btn-sm" disabled title="Your firm has no case for this session yet">No case yet</button>`
        : `<button class="btn ${run && run.submittedAt ? "btn-ghost" : "btn-navy"} btn-sm" onclick="FTSessions.open('${s.id}')">${run && run.submittedAt ? "👁 Review" : run && run.startedAt ? "▶ Continue" : "▶ Start the session"}</button>`}</div></div>`;
  }).join("");
};

/* ---------- one session (#/session) ---------- */
window.EXTRA_ROUTE_VIEWS = (window.EXTRA_ROUTE_VIEWS || []).concat(["session"]);
window.EXTRA_ROUTE_LABELS = Object.assign({}, window.EXTRA_ROUTE_LABELS || {}, {session:"Practice Session"});
function field([name, label, type, opts], a, ro){
  const v = a[name], dis = ro ? "disabled" : "";
  const on = `onchange="FTSessions.set('${name}', this.type==='checkbox' ? this.checked : this.value)"`;
  if(type === "check") return `<label class="fss-check"><input type="checkbox" ${v ? "checked" : ""} ${dis} ${on}> ${e(label)}</label>`;
  if(type === "checks") return `<fieldset class="fss-f fss-wide"><legend>${e(label)}</legend>${opts.map(o => `<label class="fss-check"><input type="checkbox" ${(v || []).includes(o) ? "checked" : ""} ${dis} onchange="FTSessions.toggle('${name}', ${e(JSON.stringify(o))}, this.checked)"> ${e(o)}</label>`).join("")}</fieldset>`;
  if(type === "select") return `<label class="fss-f">${e(label)}<select ${dis} ${on}><option value="">—</option>${opts.map(o => `<option ${o === v ? "selected" : ""}>${e(o)}</option>`).join("")}</select></label>`;
  if(type === "textarea") return `<label class="fss-f fss-wide">${e(label)}<textarea rows="3" ${dis} oninput="FTSessions.set('${name}', this.value)">${e(v || "")}</textarea></label>`;
  return `<label class="fss-f">${e(label)}<input type="${type}" value="${e(v || "")}" ${dis} oninput="FTSessions.set('${name}', this.value)"></label>`;
}
function checksHtml(run){
  const a = run.auto; if(!a) return "";
  return `<div class="fss-checks"><div class="fss-checks-h"><b>Automated checks</b><span class="fss-pill ${a.pct >= PASS ? "ok" : "mid"}">${a.pct}%</span><span class="fss-muted">${PASS}% passes · ${run.minutes} min · attempt ${run.attempts}</span></div>
    <ul>${a.checks.map(x => `<li class="${x.ok ? "ok" : "miss"}">${x.ok ? "✓" : "✗"} ${e(x.label)}${!x.ok && x.want ? `<span>Expected: ${e(x.want)}</span>` : ""}</li>`).join("")}</ul></div>`;
}
function aiHtml(run){
  const ai = run.ai; if(!ai) return "";
  if(ai.pending) return `<div class="fss-ai"><b>🤖 Facilitator-style evaluation</b><p class="fss-muted">Writing your evaluation…</p></div>`;
  return `<div class="fss-ai"><b>🤖 Facilitator-style evaluation</b><p>${ai.summary ? e(ai.summary) : `<span class="fss-muted">${e(ai.error || "")}</span>`}</p></div>`;
}
function reviewHtml(rv){
  if(!rv || (!has(rv.comment) && tScore(rv) == null)) return `<div class="fss-rv fss-muted">🧑‍🏫 Your trainer reviews this session and adds their score and comments.</div>`;
  return `<div class="fss-rv"><b>🧑‍🏫 Your trainer’s review</b>${tScore(rv) != null ? `<span class="fss-pill ${tScore(rv) >= PASS ? "ok" : "mid"}">${tScore(rv)}% · final</span>` : ""}${has(rv.comment) ? `<p>${e(rv.comment)}</p>` : ""}</div>`;
}
function renderSession(){
  const back = `<a class="back-link" onclick="FTLabRoute.home()">&larr; Back to the lesson</a>`;
  const s = sessionById(S.cur);
  if(!s){ return `${back}<div class="card fss-card" style="padding:24px;">Pick a session in the Practice Lab.</div>`; }
  const preview = !isTrainee();
  if(!preview){ load(); if(!S.data) return `${back}<div class="card" style="padding:24px;">Loading your session…</div>`; }
  const f = preview ? previewFirm() : FF().myFirm(), c = sessionCase(s);
  // Nobody assigns a firm any more (js/ft-firms.js): there is one only when no profile exists at all.
  if(!f) return `${back}<div class="card" style="padding:24px;">No firm profile is set up yet, so this session has no rules to check your work against.</div>`;
  const run = preview ? null : runOf(s, c), rv = run ? forRun(run, reviewOf(keyOf(s, c))) : null;
  const started = run && run.startedAt && !run.submittedAt, done = run && run.submittedAt;
  const ruleKey = {reception:"reception", calendaring:"calendar", intake:"intake", records:"records"}[s.id];
  return `${back}
    <div class="fss-hero"><p class="lp-eyebrow">🟢 Practice Session · ${e(f.name)}</p><h1>${s.icon} ${e(s.title)}</h1><p>${e(s.about)}</p>
      ${c ? `<p class="fss-case">🗂 Case <b>${e(c.id)}</b> · ${e(c.client.name)} · ${e(c.type)}</p>` : ""}
      ${started ? `<div class="fss-timer">🟢 Live · <b id="fssClock">0:00</b> since you started</div>` : ""}</div>
    <div class="fss-layout">
      <div class="card fss-side"><h3>🧰 Do the work</h3>
        ${(s.tools(c) || []).map((t, i) => `<button class="btn ${i ? "btn-ghost" : "btn-navy"} btn-sm" ${started || preview ? "" : "disabled"} onclick="FTSessions.tool(${i})">${e(t[0])}</button>`).join("")}
        ${!started && !preview ? `<p class="fss-muted">Start the session to open the tools: the clock runs from the start.</p>` : ""}
        <h3>📏 ${e(f.name)}’s rules</h3><ol class="fss-rules">${((f.rules || {})[ruleKey] || []).map(x => `<li>${e(x)}</li>`).join("")}</ol>
        <a class="fss-link" onclick="goto('firm')">🏛 The whole firm profile →</a></div>
      <div class="card fss-main">
        ${preview ? `<p class="fss-muted">Admin preview: trainees fill this in on their own firm and case. ${e(f.name)}${c ? ", " + e(c.id) : ""} shown.</p>` : ""}
        ${!run || (!run.startedAt && !done) ? (preview ? "" : `<div class="fss-start"><p>When you’re ready, start the session: the clock starts, the tools open, and you record your work below as you go.</p><button class="btn btn-navy" onclick="FTSessions.start('${s.id}')">▶ Start the session</button></div>`) : ""}
        ${done ? `${reviewHtml(rv)}${checksHtml(run)}${aiHtml(run)}` : ""}
        ${run || preview ? `<h3>${done ? "What you submitted" : "📝 Record your work"}</h3><div class="fss-form">${s.fields(f).map(x => field(x, (run && run.answers) || {}, !started)).join("")}</div>` : ""}
        <div class="fp-actions">${started ? `<button class="btn btn-navy" id="fssSubmit" onclick="FTSessions.submit()">📤 Submit for review</button>` : done ? `<button class="btn btn-ghost" onclick="FTSessions.again()">🔁 Do it again</button>` : ""}</div>
      </div></div>`;
}
function clock(){
  const el = document.getElementById("fssClock"); if(!el){ clearInterval(S.tick); S.tick = null; return; }
  const s = sessionById(S.cur), run = s && runOf(s, caseFor(s)); if(!run || !run.startedAt) return;
  const t = Math.max(0, Math.floor((Date.now() - new Date(run.startedAt)) / 1000));
  el.textContent = `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ":" + String(Math.floor(t / 60) % 60).padStart(2, "0") : Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
const __render = window.render;
window.render = function(){
  if(state.view !== "session") return __render.apply(this, arguments);
  if(!state.traineeId && !state.isAdmin && !state.adminPreview){ state.view = "dashboard"; return __render.apply(this, arguments); }
  if(!S.cur && S.data && S.data.live) S.cur = S.data.live.sid;
  if(!S.cur){ state.view = "simulators"; return window.render(); }
  const app = document.getElementById("app");
  app.innerHTML = renderTopbar() + `<main class="main-fss">${renderSession()}</main>` + renderFooter();
  try{ afterRender(); }catch(err){}
  clock(); if(!S.tick) S.tick = setInterval(clock, 1000);
};

/* ---------- 🧑‍🏫 trainer-led activities (can't be simulated): the trainer records the result ---------- */
const DEFAULT_ACTS = [
  {id:"reception-live", title:"Reception Mock Call with the trainer", lesson:4, kind:"Mock call"},
  {id:"calendar-live", title:"Calendar Management Mock Call with the trainer", lesson:5, kind:"Mock call"},
  {id:"intake-live", title:"Intake Mock Call with the trainer", lesson:6, kind:"Mock call"},
  {id:"intake-packet-demo", title:"Saving Intake Packet and Extracted Intake Documents Demo", lesson:6, kind:"Demo"},
  {id:"transcription-1", title:"Minutes Transcription: Recording 1 (🎧 Transcription Activity)", lesson:6, kind:"Transcription"},
  {id:"transcription-2", title:"Minutes Transcription: Recording 2 (🎧 Transcription Activity)", lesson:6, kind:"Transcription"},
  {id:"lor-demo", title:"LOR Uploading and Sending Demo (1P & 3P)", lesson:7, kind:"Demo"},
  // (no "Sending MedLOR and Requesting Medical Bills & Records Demo": the MedLOR Recorded Demonstration below is the MedLOR demo,
  // the one scored; a score given under the old entry counts as its: ONE_MEDLOR)
  {id:"medlor-recorded-demo", title:"MedLOR Recorded Demonstration (Day 15)", lesson:8, kind:"Demo"},
  {id:"lv-demo", title:"LV (Lien Verification) Request Demo", lesson:8, kind:"Demo"},
  {id:"settlement-demo", title:"Reduction / Closing & Settlement Demo", lesson:9, kind:"Demo"},
  // 📝 the two worksheet-style activities the trainer grades too (🧑‍🏫 Graders → 📝 Assessments): a score in % and a comment,
  // no criteria (the curriculum gives none). Day 5's activity is also checked field by field (📅 Calendar checks): once the
  // trainer scores it here, theirs counts instead (js/ft-program.js). Day 8's Intake Worksheet is a Google Doc whose link the
  // trainee submits on the slide (actsub:<id>.items.intakews), which had no score anywhere.
  {id:"atty-calendar-activity", title:"Attorney Calendar Management Activity (Day 5)", lesson:5, kind:"Assessment"},
  {id:"intake-worksheet", title:"Intake Worksheet (Day 8)", lesson:6, kind:"Assessment"},
  // (Day 11's LOR Drafting Activity: the 1P and 3P letters edited on the trainee's computer, uploaded to Drive, their links
  // handed in on the slide — actsub:<id>.items.lor, js/ft-lor.js — and scored here)
  {id:"lor-drafting", title:"LOR Drafting Activity (Day 11)", lesson:7, kind:"Assessment"}
];
const T = {acts:null};
// (an activity added after a trainer saved their own list joins it, unless that list already has one for its scorecard)
const ADDED_ACTS = ["medlor-recorded-demo", "atty-calendar-activity", "intake-worksheet", "lor-drafting"];
// (🧑‍🏫 the Sending MedLOR Demo was the MedLOR demo again: off a trainer's own saved list too)
const RETIRED_ACTS = a => !a || a.id === "medlor-demo" || a.rubric === "medlor";
// a trainee's 🧑‍🏫 activity records, a score given under the retired Sending MedLOR Demo counted as the MedLOR Recorded
// Demonstration's (when that has none of its own; not a copy that came from it)
const ONE_MEDLOR = acts => { acts = acts || {}; const old = acts["medlor-demo"], own = acts["medlor-recorded-demo"];
  return old && isScored(old) && old.movedFrom !== "medlor-recorded-demo" && !isScored(own) ? Object.assign({}, acts, {"medlor-recorded-demo": old}) : acts; };
const withAdded = list => !list ? DEFAULT_ACTS : list.filter(a => !RETIRED_ACTS(a)).concat(DEFAULT_ACTS.filter(d => ADDED_ACTS.includes(d.id) && !list.some(a => a.id === d.id || (d.id === "medlor-recorded-demo" && a.rubric && a.rubric === "medlor-recorded"))));
const acts = () => withAdded(T.acts);
// (the Result: Passed or Failed by the score, 3/5 passes — js/ft-rubrics.js ftResult; the trainer's own choice is only a
// Redo, which keeps the score off the scorecards until it is done again)
const RES = r => window.ftResult ? ftResult(r) : (r && r.status) || "Not yet";
const STATUSES = ["By the score", "Redo"];
const pillCls = v => v === "Passed" ? "ok" : v === "Failed" ? "bad" : v === "Redo" ? "mid" : "";
// What this module's live work is: its Practice Session and anything done with the trainer.
// Used by 📚 Dashboard to show each module's activities next to it (js/ft-program.js).
// (the trainer-led activities as the trainers listed them: js/ft-reference.js judges each by its scorecard)
FTSessions.acts = () => acts();
FTSessions.forLesson = function(lesson){
  const l = Number(lesson);
  return SESSIONS.filter(x => x.lesson === l).map(x => ({kind:"session", id:x.id, icon:x.icon, title:x.title}))
    .concat(acts().filter(x => Number(x.lesson) === l).map(x => ({kind:"trainer", id:x.id, icon:"🧑‍🏫", title:x.title})));
};
// What a classroom day's platform activities are (js/ft-day-activities.js maps the 16 days).
// forLesson is by lesson deck; this is by the Training Guide's day.
FTSessions.forDay = function(day){
  const items = window.FTDays ? FTDays.items(day) : [];
  return items.filter(x => x.at === "session" || x.at === "trainer").map(x => {
    const s = x.at === "session" ? sessionById(x.id) : null, a = x.at === "trainer" ? acts().find(y => y.id === x.id) : null;
    return {kind:x.at, id:x.id, icon:s ? s.icon : "🧑‍🏫", title:(s && s.title) || (a && a.title) || x.t, as:x.t, why:x.kind};
  });
};
// The days a trainer-led activity is done on: the day map's, else (the transcriptions, which the map lists under the tool)
// the Transcription Activity's day, else the last day of its lesson.
function actDays(a){
  if(!window.FTDays) return [];
  const d = FTDays.forAct(a.id); if(d.length) return d;
  if(/^transcription/.test(a.id)) return FTDays.forTool("transcribe");
  const l = a.lesson ? FTDays.forLesson(a.lesson) : [];
  return l.length ? [l[l.length - 1]] : [];
}
FTSessions.trainerCards = function(){
  if(isTrainee()) load();
  const mine = ONE_MEDLOR((S.review || {}).acts);
  // a trainee sees an activity from its lesson's opening, or (no lesson) from the first day that has it
  const shown = a => !isTrainee() || state.adminPreview || ((a.lesson ? window.dayUnlocked(a.lesson) : (window.ftsReached ? ftsReached(window.FTDays ? FTDays.forAct(a.id) : []) : true))
    && (!window.FTDayLocks || FTDayLocks.labOpen(window.FTDays ? FTDays.forAct(a.id) : [])));
  return acts().filter(a => DAYS.find(d => d.id === a.lesson) || !a.lesson).filter(shown).map(a => { const r = mine[a.id] || {}, sc = tScore(r);
    const dayT = window.FTDays ? FTDays.label(actDays(a)) : "";
    const res = RES(r), st = !isTrainee() ? "todo" : res === "Passed" || res === "Failed" ? "done" : res === "Redo" ? "redo" : "todo";
    return `<div class="card fts-card" data-days="${actDays(a).join(",")}" data-status="${st}" data-type="trainer"><div class="fts-kicker">${dayT ? e(dayT) + " · " : ""}${e(a.kind || "With your trainer")}${(t => t ? " · " + e(t) : "")(roleOf(actDays(a), a.lesson ? (DAYS.find(d => d.id === a.lesson) || {}).title : ""))}</div>
      <h3>${e(a.title)} ${res !== "Not yet" ? `<span class="fss-pill ${pillCls(res)}">${e(res)}${sc != null ? " · " + sc + "%" : ""}</span>` : ""}</h3>
      <p class="fts-note${isTrainee() && has(r.comment) ? "" : " fts-note-std"}">${isTrainee() ? (has(r.comment) ? `🧑‍🏫 ${e(r.comment)}` : "You do this live with your trainer, who records your result here.") : "Trainers record each trainee’s result in Admin → 🧑‍🏫 Trainer Inputs."}</p>
      ${(() => { const rb = RUB().forAct(a); if(!rb) return "";
        const got = isTrainee() && r.rubric && r.rubric.key === rb.key ? r.rubric : null;
        return `<details class="ti-rub-card"><summary>📋 Scorecard${got && got.avg != null ? ` · weighted average <b>${avgTxt(got.avg)}</b>` : ` · ${rb.criteria.filter(k => !k.retired).length} criteria`}</summary>
          ${rb.time ? `<p class="ti-rub-time">⏱ ${e(rb.time)}</p>` : ""}<ul>${rb.criteria.map((k, i) => k.retired ? "" : `<li><span>${e(k.n)}</span>${got && got.scores[i] != null ? `<b>${e(got.scores[i])}/5</b>` : ""}${got && got.feedback && got.feedback[i] ? `<em>${e(got.feedback[i])}</em>` : ""}</li>`).join("")}</ul></details>`; })()}</div>`; }).join("");
};

/* ---------- Admin → 🟢 Practice Sessions ---------- */
const AD = {rows:null, loading:false, batch:"", open:{}, live:true, timer:null, at:0};
window.addEventListener("ft-roster-changed", () => { AD.rows = null; });
async function loadAdmin(quiet){
  AD.loading = true;
  try{
    const ok = r => r && r.id && r.approved === true && !r.archived && !r.rejected && !r.offboarded && !r.purgedAt && (!window.ftActiveTrainee || ftActiveTrainee(r));
    let people = state.adminData;
    // (a cached list with no approved trainee, say one loaded before the approvals, is read again from storage)
    if(!people || !people.some(ok)){ const keys = await sharedList("trainee:"), got = []; got.push(...(await sharedGetMany(keys)).filter(Boolean)); people = got; }
    people = people.filter(ok);   // (an offboarded VA leaves the trainer's tabs and the deck's metrics sheet: js/ft-batch-admin.js)
    // (and trackerreview:, the Transcription Activity's automatic scores and writing checks, worker.js gradeTranscription)
    const keys = people.flatMap(r => ["sessions:" + r.id, "labreview:" + r.id, "trackerreview:" + r.id]), vals = [];
    vals.push(...await sharedGetMany(keys));
    AD.rows = people.map((r, i) => ({id:r.id, name:r.name || r.id, batch:r.batch || "", s:vals[i * 3] || {runs:{}}, rv:vals[i * 3 + 1] || {}, tr:vals[i * 3 + 2] || {}}))
      .sort((a, b) => a.batch.localeCompare(b.batch) || a.name.localeCompare(b.name));
    if(!AD.batch) AD.batch = ftLatestBatch(AD.rows);
    // (🧑‍🏫 a score given under the retired Sending MedLOR Demo, saved as the MedLOR Recorded Demonstration's — once, only where
    // that has no score of its own; the old entry is kept as it was)
    AD.rows.forEach(r => { const a = (r.rv || {}).acts || {}; if(ONE_MEDLOR(a) === a) return;
      writeReview(r.id, cur => { cur.acts = cur.acts || {}; const o = cur.acts["medlor-demo"];
        if(isScored(o) && o.movedFrom !== "medlor-recorded-demo" && !isScored(cur.acts["medlor-recorded-demo"])) cur.acts["medlor-recorded-demo"] = Object.assign({}, o, {movedFrom: "medlor-demo"}); else return false; }).catch(() => {}); });
    // the trainer-led activities as the trainer listed them (Admin → Trainer Inputs → ✏️ Edit the activities), so the deck's
    // metrics sheet saves to the same activity Trainer Inputs shows
    try{ const v = await sharedGet("settings:trainer-acts"); if(v && Array.isArray(v.acts) && v.acts.length) T.acts = v.acts; }catch(err){}
  }catch(err){ if(!AD.rows) AD.rows = []; }
  // (stamped on a failed read too: the deck's sheet retries a minute later, not in a loop)
  AD.at = Date.now();
  AD.loading = false;
  // (a deck redraws for its metrics sheet unless the trainer is typing in it)
  const typing = document.activeElement && /TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName);
  // (the scoresheet pop-up redraws on its own, unless the trainer is typing in it)
  if(MS.open){ if(!(typing && document.activeElement.closest("#ftmsModal"))) drawSheet(); return; }
  if(state.view === "daydeck" ? !(typing && document.activeElement.closest(".ftms")) : state.view === "admin" && ["sessions", "trainerinputs", "graders"].includes(state.adminTab) && !(quiet && typing)) render();   // (graders: 🧑‍🏫 Graders draws Trainer Inputs too)
}
function liveRows(){
  return (AD.rows || []).filter(r => r.s && r.s.live && Date.now() - new Date(r.s.live.startedAt) < 4 * 3600000);
}
function sessionRow(r, key, run){
  const [sid, mc] = key.split("|"), s = sessionById(sid), old = ((r.rv || {}).sessions || {})[key] || null, rv = forRun(run, old) || {}, k = r.id + "§" + key, open = !!AD.open[k];
  const firm = FF().firms()[0] || null;          // everyone works for the same firm now
  return `<div class="fss-arow"><div class="fss-arow-h" onclick="FTSessionsAdmin.open('${e(k)}')">${open ? "▾" : "▸"} ${s ? s.icon + " " + e(s.title) : e(sid)} ${mc !== "-" ? `<span class="ff-mc">${e(mc)}</span>` : ""}
      ${run.submittedAt ? `<span class="fss-pill ${run.auto && run.auto.pct >= PASS ? "ok" : "mid"}">auto ${run.auto ? run.auto.pct : "—"}%</span>` : `<span class="fss-pill live">🟢 in progress</span>`}
      ${tScore(rv) != null ? `<span class="fss-pill ok">🧑‍🏫 ${tScore(rv)}%</span>` : run.submittedAt ? `<span class="fss-pill">${tScore(old) != null ? "new attempt · " : ""}to review</span>` : ""}
      <span class="fss-muted">${run.submittedAt ? `${e(new Date(run.submittedAt).toLocaleString())} · ${run.minutes} min · attempt ${run.attempts}` : `started ${e(new Date(run.startedAt).toLocaleTimeString())}`}</span></div>
    ${open ? `<div class="fss-abody">${firm ? `<p class="fss-muted">Firm: ${e(firm.name)}</p>` : ""}
      ${s ? `<div class="fss-form">${s.fields(firm || {}).map(x => field(x, run.answers || {}, true)).join("")}</div>` : ""}
      ${checksHtml(run)}${aiHtml(run)}
      ${run.submittedAt ? `<div class="fss-rvform"><label>Score <input type="number" min="0" max="100" data-score value="${tScore(rv) != null ? tScore(rv) : ""}" placeholder="${run.auto ? run.auto.pct : ""}"> %</label>
        <label class="fss-wide">Your comment<textarea rows="3" data-comment placeholder="Your review: the trainee sees it with the session">${e(rv.comment || "")}</textarea></label>
        <button class="btn btn-navy btn-sm" onclick="FTSessionsAdmin.save('${e(r.id)}', '${e(key)}', this)">Save my review</button>
        <span class="fss-muted">Your score is final (empty keeps the automated %).</span></div>` : ""}</div>` : ""}</div>`;
}
function renderAdminSessions(){
  if(!AD.rows){ if(!AD.loading) loadAdmin(); return `<div class="card" style="padding:24px;">Loading the Practice Sessions…</div>`; }
  const batches = [...new Set(AD.rows.map(r => r.batch).filter(Boolean))].sort();
  const rows = AD.rows.filter(r => !AD.batch || r.batch === AD.batch), live = liveRows();
  return `<div class="card fss-admin"><div class="ff-bar"><div><h3>📡 Live now</h3><p class="fss-muted">Trainees with a Practice Session in progress. ${AD.live ? "Updates every 20 seconds while this tab is open." : ""}</p></div>
      <span><label class="fss-check"><input type="checkbox" ${AD.live ? "checked" : ""} onchange="FTSessionsAdmin.live(this.checked)"> update on its own</label><button class="btn btn-ghost btn-sm" onclick="FTSessionsAdmin.refresh()">↻</button></span></div>
      ${live.length ? `<div class="fss-live">${live.map(r => { const s = sessionById(r.s.live.sid); return `<div class="fss-liverow">🟢 <b>${e(r.name)}</b> <span>${s ? s.icon + " " + e(s.title) : ""}</span><span class="fss-muted">${e(r.batch)} · started ${e(new Date(r.s.live.startedAt).toLocaleTimeString())} · ${Math.round((Date.now() - new Date(r.s.live.startedAt)) / 60000)} min</span></div>`; }).join("")}</div>` : `<p class="fss-muted">No session in progress.</p>`}</div>
    ${window.FTUtil ? FTUtil.card(rows, batches, AD.batch) : ""}
    <div class="card fss-admin"><div class="ff-bar"><div><h3>🟢 Practice Sessions</h3><p class="fss-muted">Every session a trainee submitted: what they recorded, the automated checks against their case and firm, the AI’s evaluation in the facilitator’s voice, and your review.</p></div>
      <span><select onchange="FTSessionsAdmin.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option ${b === AD.batch ? "selected" : ""}>${e(b)}</option>`).join("")}</select></span></div>
      ${rows.length ? rows.map(r => { const runs = Object.entries((r.s && r.s.runs) || {}).filter(([k, v]) => v && v.startedAt).sort((a, b) => String(b[1].submittedAt || b[1].startedAt).localeCompare(String(a[1].submittedAt || a[1].startedAt)));
        const toReview = runs.filter(([k, v]) => v.submittedAt && tScore(forRun(v, ((r.rv || {}).sessions || {})[k])) == null).length;
        return `<div class="fss-trainee"><b>${e(r.name)}</b> <span class="fss-muted">${e(r.batch)} · ${runs.length} session${runs.length === 1 ? "" : "s"}${toReview ? ` · <b>${toReview} to review</b>` : ""}${FF().firms()[0] ? " · " + e(FF().firms()[0].name) : ""}</span>
          ${runs.map(([k, v]) => sessionRow(r, k, v)).join("")}</div>`; }).join("") : `<p class="fss-muted">No approved trainees${AD.batch ? " in this batch" : ""}.</p>`}</div>`;
}
async function writeReview(id, mut){
  // (strict: a failed read throws, never taken for an empty record and saved over the trainer's other reviews)
  const cur = (await sharedGetStrict("labreview:" + id)) || {}; mut(cur);
  if(await sharedSet("labreview:" + id, cur) === false) throw new Error("save");
  const row = (AD.rows || []).find(r => r.id === id); if(row) row.rv = cur;
  return cur;
}
window.FTSessionsAdmin = {
  batch(b){ AD.batch = b; render(); },
  open(k){ AD.open[k] = !AD.open[k]; render(); },
  refresh(){ loadAdmin(); },
  live(on){ AD.live = on; render(); },
  async save(id, key, btn){
    const box = btn.closest(".fss-rvform"), sv = String(box.querySelector("[data-score]").value || "").trim();
    if(sv !== "" && !(Number(sv) >= 0 && Number(sv) <= 100)){ toast("The score is a number from 0 to 100."); return; }
    btn.disabled = true;
    try{ await writeReview(id, cur => { cur.sessions = cur.sessions || {}; cur.sessions[key] = {attempt:(((((AD.rows || []).find(r => r.id === id) || {}).s || {}).runs || {})[key] || {}).attempts ?? null, score:sv === "" ? null : Math.round(Number(sv)), comment:String(box.querySelector("[data-comment]").value || "").trim().slice(0, 4000), at:new Date().toISOString()}; });
      toast("✓ Review saved. The trainee sees it with the session."); }
    catch(err){ toast("Couldn’t save the review. Check your connection."); }
    btn.disabled = false; render();
  }
};
setInterval(() => {
  if(AD.live && state.view === "admin" && state.adminTab === "sessions" && !document.hidden && !AD.loading && Date.now() - AD.at > 19000) loadAdmin(true);
}, 5000);
ftAdminTab("sessions", "🟢 Practice Sessions", renderAdminSessions);

/* ---------- Admin → 🧑‍🏫 Trainer Inputs: the activities, and each trainee's result ---------- */
// the Training Guide's scorecard for a mock call or demo (js/ft-rubrics.js): each criterion 0–5 (and a feedback note on
// the mock calls), its weighted average out of 5, and that average as the activity's score in %
const RUB = () => window.FT_RUBRICS || {list:{}, keys:() => [], forAct:() => null, average:() => null};
const avgTxt = v => v == null ? "—" : (Math.round(v * 100) / 100).toFixed(2) + "/5";
function rubricForm(a, c){
  const rb = RUB().forAct(a); if(!rb) return "";
  const got = (c.rubric && c.rubric.key === rb.key) ? c.rubric : {scores:[], feedback:[]}, avg = RUB().average(rb, got.scores);
  return `<div class="fss-wide ti-rub" data-rubric="${e(rb.key)}"><div class="ti-rub-h"><b>📋 ${e(rb.title)} — scorecard</b><span class="fss-muted">Each criterion 0–5 (half points allowed). The weighted average becomes the score.</span></div>
    ${rb.time ? `<p class="ti-rub-time">⏱ ${e(rb.time)}</p>` : ""}
    <table class="ti-rub-tbl"><thead><tr><th>${e(rb.title.toUpperCase())}</th><th>Score</th>${rb.feedback ? "<th>Remarks</th>" : ""}</tr></thead><tbody>
      ${rb.criteria.map((k, i) => `<tr${k.retired ? " hidden" : ""}><td>${e(k.n)}</td><td><input type="number" min="0" max="5" step="0.5" data-crit="${i}" value="${e((got.scores || [])[i] == null ? "" : got.scores[i])}" oninput="FTInputs.calc(this)"></td>
        ${rb.feedback ? `<td><input data-fb="${i}" value="${e((got.feedback || [])[i] || "")}" placeholder="Remarks"></td>` : ""}</tr>`).join("")}
      <tr class="ti-rub-avg"><td>WEIGHTED AVERAGE</td><td data-avg>${avgTxt(avg)}</td>${rb.feedback ? "<td></td>" : ""}</tr></tbody></table></div>`;
}
function rubricRead(box){
  const el = box.querySelector("[data-rubric]"); if(!el) return null;
  const rb = RUB().list[el.getAttribute("data-rubric")]; if(!rb) return null;
  const scores = rb.criteria.map((k, i) => { const v = String((el.querySelector(`[data-crit="${i}"]`) || {}).value || "").trim(); return v === "" ? null : Math.max(0, Math.min(5, Number(v))); });
  const feedback = rb.criteria.map((k, i) => String((el.querySelector(`[data-fb="${i}"]`) || {}).value || "").trim().slice(0, 600));
  return {key:el.getAttribute("data-rubric"), rb, scores, feedback, avg:RUB().average(rb, scores)};
}
const TI = {cell:null, editList:false};
function renderTrainerInputs(){
  if(!AD.rows){ if(!AD.loading){ loadAdmin(); sharedGet("settings:trainer-acts").then(v => { T.acts = (v && v.acts) || null; render(); }).catch(() => {}); } return `<div class="card" style="padding:24px;">Loading…</div>`; }
  const batches = [...new Set(AD.rows.map(r => r.batch).filter(Boolean))].sort();
  const rows = AD.rows.filter(r => !AD.batch || r.batch === AD.batch), list = acts();
  const cellOf = (r, a) => (((r.rv || {}).acts) || {})[a.id] || {};
  // 🎧 the automatic score of a recording the trainer hasn't scored (no result, no score, no scorecard): shown in its cell
  // and filled into its form, saved only when the trainer saves
  const autoOf = (r, a, c) => { const m = /^transcription-([12])$/.exec(a.id), g = m && (((r.tr || {}).transcribe) || {})[m[1]];
    return g && Array.isArray(g.scores) && !c.status && tScore(c) == null && !c.rubric ? g : null; };
  const editing = TI.cell && rows.find(r => r.id === TI.cell[0]) && list.find(a => a.id === TI.cell[1]);
  return `<div class="card fss-admin"><div class="ff-bar"><div><h3>🧑‍🏫 Trainer Inputs</h3><p class="fss-muted">The trainee–trainer activities that can’t be simulated (the demos, the live mock calls with you). Record each trainee’s result: it shows on their Practice Lab page and their Scorecard.</p></div>
      <span><select onchange="FTSessionsAdmin.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option ${b === AD.batch ? "selected" : ""}>${e(b)}</option>`).join("")}</select>
      <button class="btn btn-ghost btn-sm" onclick="FTInputs.list()">${TI.editList ? "Close the list" : "✏️ Edit the activities"}</button></span></div>
    ${TI.editList ? `<div class="fss-acts-edit"><p class="fss-muted">One activity per line: <code>title | lesson number | kind | scorecard</code> (kind: Demo, Mock call, or anything; scorecard: one of the Training Guide’s — ${RUB().keys().map(k => `<code>${e(k)}</code>`).join(", ")} — or empty to find it by the title). Keep a line’s title to keep its results.</p>
      <textarea id="tiList" rows="${list.length + 3}">${e(list.map(a => [a.title, a.lesson || "", a.kind || "", a.rubric || ""].join(" | ").replace(/(\s\|\s)+$/, "")).join("\n"))}</textarea>
      <div class="fp-actions"><button class="btn btn-navy btn-sm" onclick="FTInputs.saveList(this)">💾 Save the activities</button></div></div>` : ""}
    ${rows.length ? `<div class="ff-scroll"><table class="ff-tbl fss-grid"><thead><tr><th>Trainee</th>${list.map(a => `<th title="${e(a.title)}">${e(a.title.length > 28 ? a.title.slice(0, 26) + "…" : a.title)}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${e(r.name)}</b><span class="fss-muted"> ${e(r.batch)}</span></td>${list.map(a => { const c = cellOf(r, a), sc = tScore(c);
        return `<td><button class="fss-cell ${pillCls(RES(c))}" onclick="FTInputs.cell('${e(r.id)}','${e(a.id)}')">${RES(c) !== "Not yet" ? e(RES(c)) + (sc != null ? " " + sc + "%" : "") : autoOf(r, a, c) ? `🤖 ${e(autoOf(r, a, c).pct)}%` : "＋"}</button></td>`; }).join("")}</tr>`).join("")}
    </tbody></table></div>` : `<p class="fss-muted">No approved trainees${AD.batch ? " in this batch" : ""}.</p>`}
    ${editing ? (() => { const r = rows.find(x => x.id === TI.cell[0]), a = list.find(x => x.id === TI.cell[1]), c = cellOf(r, a), au = autoOf(r, a, c);
      return `<div class="fss-rvform fss-cellform"><b>${e(r.name)} · ${e(a.title)}</b>
        ${au ? `<p class="fss-wide fss-muted">🤖 Filled in from the automatic check of ${e(new Date(au.at).toLocaleString())} (${au.pct == null ? "—" : e(au.pct) + "%"}): review it and Save. Your score replaces it on the trainee’s Scorecard.</p>` : ""}
        <label title="Passed at 3/5 (60%) or more, Failed below; Redo keeps it off the scorecards until it is done again">Result <select data-status>${STATUSES.map(s => `<option ${s === (c.redo === true ? "Redo" : "By the score") ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        ${rubricForm(a, au ? {rubric:{key:au.key, scores:au.scores, feedback:au.feedback}} : c)}${typeof window.ftRubricAssist === "function" ? window.ftRubricAssist(r, a) : ""}${typeof window.ftMockLinks === "function" ? window.ftMockLinks(r, a) : ""}
        <label>Score <input type="number" min="0" max="100" data-score value="${tScore(c) != null ? tScore(c) : au && au.pct != null ? au.pct : ""}"> %</label>
        <label>Date <input type="date" data-date value="${e(c.date || new Date().toISOString().slice(0, 10))}"></label>
        <label class="fss-wide">Comment<textarea rows="3" data-comment placeholder="What went well, what to improve (the trainee sees it)">${e(c.comment || "")}</textarea></label>
        ${RUB().forAct(a) ? `<button class="btn btn-ghost btn-sm" onclick="FTInputs.draft(this)">✨ Draft the comment in the facilitator’s voice</button>${SANDWICH_BTN("FTInputs.sandwich(this)")}` : ""}
        <button class="btn btn-navy btn-sm" onclick="FTInputs.save(this)">Save</button><button class="btn btn-ghost btn-sm" onclick="FTInputs.cell()">Close</button></div>`; })() : ""}</div>`;
}
/* ✨ HUMANIZE (SANDWICH): the trainer's Remarks, rewritten by the AI in a warm, human voice with the Sandwich Method — what
   went well, then what to fix, then encouragement — on every grading sheet (🧑‍🏫 Graders, the deck's scoresheet pop-up,
   Trainer Inputs). A criterion the trainer marked with a miss ("Missed this") keeps its point, rewritten kindly and
   specifically; a criterion with no remark and no miss (scored 4/5 or more, or not marked down) gets a short, specific
   "did great" line; one scored low with no remark gets a gentle note on what to work on. Nothing is invented beyond the
   criterion, its score and the trainer's words. The trainer reviews it and saves: nothing is saved by this.
   opts: {title, kind, name, criteria:[{n, score, remark, retired}], comment}; returns {remarks:[…by criterion], comment} */
window.ftSandwich = async function(o){
  const first = String(o.name || "").split(/\s+/)[0] || "the trainee";
  const rows = o.criteria.map((c, i) => c.retired ? null : `${i}. ${c.n} | score: ${c.score == null || c.score === "" ? "not scored" : c.score + "/5"} | trainer's remark: ${String(c.remark || "").trim() || "(none)"}`).filter(Boolean);
  const prompt = `You are the training facilitator of Legal Support Help. Rewrite your grading remarks for ${first}'s ${o.kind || "activity"}: ${o.title}, so they read as warm, natural feedback from a real person (humanized: plain words, no jargon, no robotic phrasing, no "As an AI"), using the Sandwich Method.

THE SCORESHEET (index. criterion | score | your remark):
${rows.join("\n")}
${String(o.comment || "").trim() ? `Your overall notes so far: ${o.comment}` : ""}

RULES, for each criterion's remark (1–2 short sentences, addressed to ${first} as "you"):
- A remark that names a miss or a problem (e.g. "Missed this", "forgot the DOB", "late"): keep exactly that point, say it kindly and specifically with what to do next time, and end on a short encouraging note.
- No remark and no miss (scored 4/5 or more, or not scored and not marked down): a short, specific "did great" line about that criterion (e.g. "Did great here: …"). Vary the wording; don't repeat the same phrase.
- No remark but a low score (under 3/5): a gentle, specific note on what to work on for that criterion, then encouragement.
- A remark that is already positive: keep it positive, just make it sound natural.
- Never invent details beyond the criterion, its score and your remark. No scores or numbers in the remarks.
Then the OVERALL COMMENT (3–4 sentences, Sandwich Method): start with what ${first} did well (name criteria), then what to improve (the misses, specifically), then end with encouragement.

Return ONLY JSON: {"remarks":{"<index>":"..."},"comment":"..."}`;
  const out = await callAIJson(prompt, 1400, undefined, "rewrite");
  const rm = (out && out.remarks) || {};
  return {remarks: o.criteria.map((c, i) => c.retired ? null : String(rm[i] != null ? rm[i] : Array.isArray(rm) ? rm[i] || "" : "").trim().slice(0, 600) || null),
    comment: String((out && out.comment) || "").trim().slice(0, 4000)};
};
// (the button's busy state, shared by the sheets)
window.ftSandwichRun = async function(btn, opts, apply){
  if(!opts.criteria.some(c => !c.retired && ((c.score != null && c.score !== "") || String(c.remark || "").trim()))){ toast("Score the criteria or write a remark first."); return; }
  const was = btn.textContent; btn.disabled = true; btn.textContent = "✨ Rewriting…";
  try{ const r = await ftSandwich(opts); if(!r.remarks.some(Boolean) && !r.comment) toast("The AI returned nothing. Try again."); else { apply(r); toast("✨ Rewritten in the Sandwich Method. Review it, then Save."); } }
  catch(err){ toast(typeof friendlyAiError === "function" ? friendlyAiError(err) : "The AI isn’t available right now. Try again in a moment."); }
  btn.disabled = false; btn.textContent = was;
};
const SANDWICH_BTN = (on) => `<button type="button" class="btn btn-ghost btn-sm ft-sandwich" title="The AI rewrites your Remarks (and the comment) warmly, in the Sandwich Method: a criterion you marked with a miss keeps its point, said kindly; one with no miss is filled with what went well. Review it, then Save." onclick="${on}">✨ Humanize remarks (Sandwich)</button>`;
window.ftSandwichBtn = SANDWICH_BTN;
window.FTInputs = {
  // a criterion typed: the weighted average, and the score in % that follows it
  calc(inp){
    const box = inp.closest(".fss-cellform"), r = rubricRead(box); if(!r) return;
    box.querySelector("[data-avg]").textContent = avgTxt(r.avg);
    box.querySelector("[data-score]").value = r.avg == null ? "" : Math.round(r.avg / 5 * 100);
  },
  async draft(btn){
    const box = btn.closest(".fss-cellform"), r = rubricRead(box), [id, act] = TI.cell || [];
    const row = (AD.rows || []).find(x => x.id === id), a = acts().find(x => x.id === act);
    if(!r || !row || !a) return;
    if(!r.scores.some(v => v != null)){ toast("Score the criteria first."); return; }
    btn.disabled = true; const was = btn.textContent; btn.textContent = "Writing…";
    try{
      const prompt = `You are the training facilitator of Legal Support Help writing your feedback on a trainee Legal VA's ${a.kind || "activity"}: ${a.title}.
Trainee's first name: ${String(row.name).split(/\s+/)[0]}
The scorecard (each criterion out of 5${r.rb.feedback ? ", with your feedback note" : ""}):
${r.rb.criteria.map((k, i) => k.retired ? "" : `- ${k.n}: ${r.scores[i] == null ? "not scored" : r.scores[i] + "/5"}${r.feedback[i] ? ` (${r.feedback[i]})` : ""}`).filter(Boolean).join("\n")}
Weighted average: ${avgTxt(r.avg)}
${r.rb.time ? `Time rule: ${r.rb.time}` : ""}
${String(box.querySelector("[data-comment]").value || "").trim() ? `Your notes so far: ${box.querySelector("[data-comment]").value}` : ""}

Write the comment the trainee will read, in your feedback DNA (below): a verdict label, the strengths naming the criteria scored well, then "However, improvement is needed in …" naming the exact criteria scored low and what to fix, tied to its purpose. 2–4 sentences.

FACILITATOR'S FEEDBACK DNA:
${window.ftDnaGuide ? ftDnaGuide() : String(((window.FT_FACILITATOR_DNA || {}).guide) || "").slice(0, 3000)}

Return ONLY JSON: {"comment":"..."}`;
      const out = await callAIJson(prompt, 700, undefined, "rewrite");
      const t = String((out && out.comment) || "").trim().slice(0, 3000);
      if(t) box.querySelector("[data-comment]").value = t; else toast("The AI returned nothing. Try again.");
    }catch(err){ toast("The AI isn’t available right now. Write the comment yourself."); }
    btn.disabled = false; btn.textContent = was;
  },
  // ✨ Humanize remarks (Sandwich): the Remarks and the comment rewritten (ftSandwich); a scorecard with no Remarks column gets the comment
  sandwich(btn){
    const box = btn.closest(".fss-cellform"), r = rubricRead(box), [id, act] = TI.cell || [];
    const row = (AD.rows || []).find(x => x.id === id), a = acts().find(x => x.id === act); if(!r || !row || !a) return;
    const cm = box.querySelector("[data-comment]");
    return ftSandwichRun(btn, {title: a.title, kind: a.kind, name: row.name, comment: cm ? cm.value : "",
      criteria: r.rb.criteria.map((k, i) => ({n: k.n, retired: k.retired, score: r.scores[i], remark: r.feedback[i]}))}, out => {
      out.remarks.forEach((t, i) => { const f = box.querySelector(`[data-rubric] [data-fb="${i}"]`); if(f && t) f.value = t; });
      if(cm && out.comment) cm.value = out.comment; });
  },
  cell(id, act){ TI.cell = id ? [id, act] : null; render(); },
  list(){ TI.editList = !TI.editList; render(); },
  async saveList(btn){
    const cur = acts(), out = []; let bad = false;
    String(document.getElementById("tiList").value || "").split("\n").map(l => l.trim()).filter(Boolean).forEach(l => {
      const [title, lesson, kind, rubric] = l.split("|").map(x => x.trim()); if(!title) return;
      const old = cur.find(a => a.title === title);
      let id = old ? old.id : slugPart(title).slice(0, 40) || ("act-" + Date.now().toString(36)); while(!old && out.some(a => a.id === id)) id += "-2";
      const it = {id, title, lesson:Number(lesson) || 0, kind:kind || ""};
      if(rubric){ if(!RUB().list[rubric]){ toast(`“${rubric}” isn’t one of the scorecards: ${RUB().keys().join(", ")}.`); bad = true; } else it.rubric = rubric; }
      out.push(it);
    });
    if(bad) return;
    if(!out.length){ toast("Add at least one activity."); return; }
    btn.disabled = true;
    if(await sharedSet("settings:trainer-acts", {acts:out, updatedAt:new Date().toISOString()}) === false) toast("Couldn’t save. Check your connection.");
    else { T.acts = out; TI.editList = false; toast("✓ Activities saved."); }
    btn.disabled = false; render();
  },
  async save(btn){
    const box = btn.closest(".fss-cellform"), [id, act] = TI.cell, sv = String(box.querySelector("[data-score]").value || "").trim();
    if(sv !== "" && !(Number(sv) >= 0 && Number(sv) <= 100)){ toast("The score is a number from 0 to 100."); return; }
    btn.disabled = true;
    const rr = rubricRead(box);
    try{ await writeReview(id, cur => { cur.acts = cur.acts || {}; const redo = box.querySelector("[data-status]").value === "Redo", score = sv === "" ? null : Math.round(Number(sv));
      cur.acts[act] = Object.assign({status:RES({score, redo, status:cur.acts[act] && cur.acts[act].status}), redo, score,
        date:box.querySelector("[data-date]").value, comment:String(box.querySelector("[data-comment]").value || "").trim().slice(0, 4000), at:new Date().toISOString()},
        rr && rr.scores.some(v => v != null) ? {rubric:{key:rr.key, scores:rr.scores, feedback:rr.feedback, avg:rr.avg == null ? null : Math.round(rr.avg * 100) / 100}} : {},
        // (☎ 🗂 the graded call and the CMS record the mock call was scored beside, js/ft-mockcall-links.js)
        mockSources(id, act) ? {sources:mockSources(id, act)} : {}); });
      TI.cell = null; toast("✓ Saved. The trainee sees it on their Practice Lab page."); }
    catch(err){ toast("Couldn’t save. Check your connection."); }
    btn.disabled = false; render();
  }
};
ftAdminTab("trainerinputs", "🧑‍🏫 Trainer Inputs", renderTrainerInputs);
// (🧑‍🏫 Graders: Mock Calls & Demos, the one grading page for every mock call and demo: js/ft-batch-admin.js)

/* 📋 The metrics on a mock-call or demo slide (js/ft-day-decks.js): the Training Guide's table, criterion | Score, and its
   WEIGHTED AVERAGE. A trainee reads it as the guide prints it. A trainer scores on it during the mock calls and the demos:
   the batch and a trainee from it, each criterion 0–5 with a Remarks column, the result, and 💾 Save, which writes the
   same record as Admin → 🧑‍🏫 Trainer Inputs (labreview:<id> acts[<activity>]: the scores, the remarks, the weighted
   average and the score in %), so it reaches the trainee's Scorecard, 📬 My Feedback and ⤓ the Weekly Ranking. */
const MS = {batch:"", who:{}, draft:{}, act:{}, open:null};   // (open: the rubric whose scoresheet pop-up is open)   // (draft: what is typed and not saved yet, per sheet and trainee, kept across redraws)
// the activities a rubric scores (Transcription scores Recording 1 and Recording 2): the sheet saves to the one picked
const actsOfRubric = key => acts().filter(a => { const rb = RUB().forAct(a); return rb && rb.key === key; });
const actOfRubric = key => { const l = actsOfRubric(key); return l.find(a => a.id === MS.act[key]) || l[0] || null; };
function metricsTable(key, view){
  const rb = RUB().list[key]; if(!rb) return "";
  const head = `<thead><tr><th>${e(rb.title.toUpperCase())}</th><th>Score</th>`;
  // (view: the trainee's read-only scorecard, whoever is looking)
  const trainer = !view && !!state.isAdmin && !state.adminPreview, a = actOfRubric(key);
  // (a trainee: their own scores and the trainer's remarks once the trainer has saved them, read only; until then, 0s)
  const mine = !trainer && a ? myScored(a.id, key) : null;
  if(!trainer || !a) return `<table class="ftms-tbl">${head}${mine ? "<th>Remarks</th>" : ""}</tr></thead><tbody>
    ${rb.criteria.map((k, i) => k.retired ? "" : `<tr><td>${e(k.n)}</td><td>${mine && mine.rubric.scores[i] != null ? e(mine.rubric.scores[i]) : "0"}</td>${mine ? `<td>${e((mine.rubric.feedback || [])[i] || "")}</td>` : ""}</tr>`).join("")}
    <tr class="ftms-avg"><td>WEIGHTED AVERAGE</td><td>${mine && mine.rubric.avg != null ? e(Number(mine.rubric.avg).toFixed(2)) : "0"}</td>${mine ? "<td></td>" : ""}</tr></tbody></table>
    ${mine ? `<p class="ftms-mine">✅ Scored by your trainer${RES(mine) !== "Not yet" ? ": " + e(RES(mine)) : ""}${tScore(mine) != null ? " · " + tScore(mine) + "%" : ""}</p>` : ""}`;
  // (on the slide: the read-only table above and one button; the sheet itself opens over the slide, sized to one screen)
  // (on a deck, only a hidden marker: the 🧑‍🏫 Scoresheet button in the bar under the slide opens the sheet; no hint line)
  return `<div class="ftms-launch" data-ms="${e(key)}" data-act="${e(a.id)}"${state.view === "daydeck" ? " hidden" : ""}><button type="button" class="btn btn-orange ftms-open" onclick="FTMetrics.open('${e(key)}')">🧑‍🏫 Score a trainee: open the ${e(rb.title)} scoresheet</button></div>`;
}
/* 🔔 A trainee's scored mock calls and demos: their labreview:<id> (the trainer's scoresheet saves there), read when a
   metrics table is drawn and about once a minute while they use the platform. A scoresheet the trainer saved since they last
   looked is announced once (a toast), and the read-only table on the slide shows their scores and remarks. */
const MY = {rec: null, id: null, at: 0, loading: false, told: new Set()};   // told: the results announced this session
// a trainer's saved result on an activity: its scoresheet, or a score or result entered in Admin → 🧑‍🏫 Trainer Inputs
const isScored = c => !!c && ((c.rubric && (c.rubric.scores || []).some(v => v != null)) || (c.score != null && c.score !== "") || (!!c.status && c.status !== "Not yet"));   // (id: whose record it is)
const myScored = (act, key) => { if(MY.id !== state.traineeId){ MY.rec = null; MY.at = 0; } const c = (((MY.rec || {}).acts) || {})[act]; if(!MY.rec) loadMyReview(); return c && c.rubric && c.rubric.key === key && (c.rubric.scores || []).some(v => v != null) ? c : null; };
function loadMyReview(){
  if(!state.traineeId || state.isAdmin || MY.loading || Date.now() - MY.at < 60000) return;
  MY.loading = true; MY.at = Date.now(); const id = state.traineeId;
  sharedGet("labreview:" + id).then(v => {
    if(id !== state.traineeId) return;
    const was = JSON.stringify(MY.rec); MY.id = id; MY.rec = v && typeof v === "object" ? v : {acts: {}};
    // (the first look on this device takes the results already there as seen, silently: only a new one is announced)
    const init = "ft-scored-init:" + id; let first = false; try{ first = !localStorage.getItem(init); localStorage.setItem(init, "1"); }catch(err){ first = true; }
    Object.entries(MY.rec.acts || {}).forEach(([act, c]) => {
      if(!isScored(c) || !c.at) return;
      const seen = "ft-scored:" + id + ":" + act, mark = act + "|" + c.at; let last = ""; try{ last = localStorage.getItem(seen) || ""; }catch(err){}
      if(last === c.at || MY.told.has(mark)) return;
      MY.told.add(mark); try{ localStorage.setItem(seen, c.at); }catch(err){}
      if(first) return;
      const id2 = act;
      const a = acts().find(x => x.id === id2), rb = a && RUB().forAct(a);
      toast(`📋 Your trainer scored your ${a ? a.title : "mock call"}${c.rubric && c.rubric.avg != null ? `: ${Number(c.rubric.avg).toFixed(2)}/5` : ""}${tScore(c) != null ? ` (${tScore(c)}%)` : ""}. See it on the ${rb ? rb.title : ""} Metrics and 📬 My Feedback.`);
    });
    if(JSON.stringify(MY.rec) !== was && state.view === "daydeck") render();
  }).catch(() => {}).then(() => { MY.loading = false; });
}
setInterval(() => { if(!document.hidden) loadMyReview(); }, 60000);
// 📋 the scoresheet in the pop-up (FTMetrics.open): the batch and trainee to pick, each criterion's score and Remarks, the
// Result and 💾 Save, all on one screen
// (the trainer who facilitated: the name last typed on this device, offered on the next sheet; js/ft-batch-admin.js keeps the same)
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
const facLast = () => { try{ return localStorage.getItem("ft-facilitator") || ""; }catch(err){ return ""; } };
function metricsSheet(key){
  const rb = RUB().list[key], a = actOfRubric(key); if(!rb || !a) return "";
  const head = `<thead><tr><th>${e(rb.title.toUpperCase())}</th><th>Score</th>`;
  if(!AD.rows){ if(!AD.loading) loadAdmin(true); return `<div class="ftms ftms-trainer"><p class="fss-muted">Loading the trainees…</p></div>`; }
  if(!AD.loading && Date.now() - (AD.at || 0) > 60000) loadAdmin(true);   // (the batch's trainees and their saved scores, kept fresh)
  const batches = [...new Set(AD.rows.map(r => r.batch).filter(Boolean))].sort();
  if(!MS.batch || !batches.includes(MS.batch)) MS.batch = AD.batch && batches.includes(AD.batch) ? AD.batch : batches[batches.length - 1] || "";
  const people = AD.rows.filter(r => !MS.batch || r.batch === MS.batch);
  if(!AD.rows.length) return `<div class="ftms ftms-trainer"><p class="ftms-none">No approved trainees to score yet. Approve your trainees in Admin → 👥 Trainees: they show here, by batch, as soon as they are approved.</p></div>`;
  const id = people.some(r => r.id === MS.who[key]) ? MS.who[key] : "", row = people.find(r => r.id === id), several = actsOfRubric(key);
  const c = row ? ((((row.rv || {}).acts) || {})[a.id] || {}) : {}, dr = MS.draft[key + "|" + a.id + "|" + id];
  const got = dr || (c.rubric && c.rubric.key === key ? c.rubric : {scores:[], feedback:[]}), status = (dr && dr.status) || (c.redo === true ? "Redo" : "By the score");
  const avg = RUB().average(rb, got.scores);
  return `<div class="ftms ftms-trainer" data-ms="${e(key)}" data-act="${e(a.id)}">
    <div class="ftms-pick"><b>🧑‍🏫 Score a trainee</b>
      <select aria-label="Batch" onchange="FTMetrics.batch(this.value)">${batches.map(b => `<option ${b === MS.batch ? "selected" : ""}>${e(b)}</option>`).join("")}</select>
      ${several.length > 1 ? `<select aria-label="Activity" onchange="FTMetrics.act('${e(key)}', this.value)">${several.map(x => `<option value="${e(x.id)}" ${x.id === a.id ? "selected" : ""}>${e(x.title)}</option>`).join("")}</select>` : ""}
      <select aria-label="Trainee" onchange="FTMetrics.who('${e(key)}', this.value)"><option value="">Choose a trainee…</option>${people.map(r => `<option value="${e(r.id)}" ${r.id === id ? "selected" : ""}>${e(r.name)}</option>`).join("")}</select>
      ${row && RES(c) !== "Not yet" ? `<span class="fss-pill ${pillCls(RES(c))}">Saved: ${e(RES(c))}${tScore(c) != null ? " · " + tScore(c) + "%" : ""}</span>` : ""}
      <label>Facilitated by <select data-fac data-prev="${e(((dr && dr.facilitator != null ? dr.facilitator : c.facilitator) || facLast()))}" ${row ? "" : "disabled"} onchange="if(ftFacOther(this)) FTMetrics.calc(this)">${ftFacOptions([facLast(), state.adminName, ...AD.rows.flatMap(x => Object.values(((x.rv || {}).acts) || {}).map(v => v && v.facilitator))], ((dr && dr.facilitator != null ? dr.facilitator : c.facilitator) || facLast()))}</select></label>
      <label>Result <select data-status ${row ? "" : "disabled"} onchange="FTMetrics.calc(this)">${STATUSES.map(x => `<option ${x === status ? "selected" : ""}>${x}</option>`).join("")}</select></label>
      ${row ? SANDWICH_BTN("FTMetrics.sandwich(this)") : ""}
      <button type="button" class="btn btn-navy btn-sm ftms-save" title="The weighted average becomes the score in %, saved to the trainee’s scores (🧑‍🏫 Trainer Inputs)" ${row ? "" : "disabled"} onclick="FTMetrics.save(this)">💾 Save to ${row ? e(String(row.name).split(/\s+/)[0]) + "’s" : "the trainee’s"} scores</button></div>
    ${rb.time ? `<p class="ti-rub-time">⏱ ${e(rb.time)}</p>` : ""}
    ${a.id === "intake-packet-demo" && row ? `<div class="ftis-mcase" data-trainee="${e(id)}"></div>` : ""}
    ${row && typeof window.ftMockLinks === "function" ? window.ftMockLinks(row, a, true) : ""}
    <table class="ftms-tbl" data-rubric="${e(key)}">${head}<th>Remarks</th></tr></thead><tbody>
      ${rb.criteria.map((k, i) => `<tr${k.retired ? " hidden" : ""}><td>${e(k.n)}</td><td><input type="number" min="0" max="5" step="0.5" data-crit="${i}" value="${e((got.scores || [])[i] == null ? "" : got.scores[i])}" ${row ? "" : "disabled"} oninput="FTMetrics.calc(this)"></td>
        <td><textarea rows="1" data-fb="${i}" placeholder="Remarks" ${row ? "" : "disabled"} oninput="FTMetrics.calc(this)">${e((got.feedback || [])[i] || "")}</textarea></td></tr>`).join("")}
      <tr class="ftms-avg"><td>WEIGHTED AVERAGE</td><td data-avg>${avg == null ? "0" : (Math.round(avg * 100) / 100).toFixed(2)}</td><td></td></tr></tbody></table></div>`;
}
// the pop-up: drawn over the page (outside #app, so the deck's redraws leave it alone), redrawn on a pick or a save
function drawSheet(){
  let box = document.getElementById("ftmsModal");
  if(!MS.open){ if(box) box.remove(); return; }
  const rb = RUB().list[MS.open]; if(!rb){ MS.open = null; if(box) box.remove(); return; }
  if(!box){ box = document.createElement("div"); box.id = "ftmsModal"; box.className = "ftms-modal"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); document.body.appendChild(box); }
  box.setAttribute("aria-label", rb.title + " scoresheet");
  box.innerHTML = `<div class="ftms-modal-box"><div class="ftms-modal-h"><b>📋 ${e(rb.title)} scoresheet</b>
      <button type="button" class="ftms-x" onclick="FTMetrics.close()" title="Close (Esc). What you typed is kept until you save.">✕</button></div>
    <div class="ftms-modal-b">${metricsSheet(MS.open)}</div></div>`;
}
const redraw = () => MS.open ? drawSheet() : render();
document.addEventListener("keydown", ev => {
  if(!MS.open) return;
  if(ev.key === "Escape"){ ev.preventDefault(); ev.stopImmediatePropagation(); FTMetrics.close(); return; }
  // (the slides don't turn behind the pop-up)
  if(/^Arrow|^Page/.test(ev.key) && !/INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || "")) ev.stopImmediatePropagation();
}, true);
window.FTMetrics = {
  table: metricsTable, view: key => metricsTable(key, true), actOf: actOfRubric, sheet: metricsSheet,
  // a trainee's saved scoresheet for an activity (any of its rubrics), else null: what makes their mock call done (js/ft-buffer.js)
  scored(act){ if(!state.traineeId || state.isAdmin) return null; if(MY.id !== state.traineeId){ MY.rec = null; MY.at = 0; } if(!MY.rec) loadMyReview();
    const c = (((MY.rec || {}).acts) || {})[act]; return isScored(c) ? c : null; },
  open(key){ MS.open = key; drawSheet(); const f = document.querySelector("#ftmsModal select[aria-label=Trainee]"); if(f) f.focus(); },
  close(){ MS.open = null; drawSheet(); },
  batch(b){ MS.batch = b; redraw(); },
  who(key, id){ MS.who[key] = id; redraw(); },
  act(key, id){ MS.act[key] = id; redraw(); },
  // ✨ Humanize remarks (Sandwich) on the deck's scoresheet: the Remarks rewritten (ftSandwich), kept in the sheet's draft
  sandwich(btn){
    const box = btn.closest(".ftms"), r = rubricRead(box), key = box.getAttribute("data-ms"), a = acts().find(x => x.id === box.getAttribute("data-act")), row = (AD.rows || []).find(x => x.id === MS.who[key]);
    if(!r || !a || !row) return;
    return ftSandwichRun(btn, {title: a.title, kind: a.kind, name: row.name, criteria: r.rb.criteria.map((k, i) => ({n: k.n, retired: k.retired, score: r.scores[i], remark: r.feedback[i]}))}, out => {
      let last = null; out.remarks.forEach((t, i) => { const f = box.querySelector(`[data-fb="${i}"]`); if(f && t){ f.value = t; last = f; } });
      if(last) FTMetrics.calc(last); });
  },
  calc(inp){ const box = inp.closest(".ftms"), r = rubricRead(box); if(!r) return;
    box.querySelector("[data-avg]").textContent = r.avg == null ? "0" : (Math.round(r.avg * 100) / 100).toFixed(2);
    // (what is typed, and the Result picked, kept for this sheet, activity and trainee until saved: a redraw doesn't lose them)
    const key = box.getAttribute("data-ms"), act = box.getAttribute("data-act"), st = box.querySelector("[data-status]"), fac = box.querySelector("[data-fac]");
    if(MS.who[key]) MS.draft[key + "|" + act + "|" + MS.who[key]] = {scores:r.scores, feedback:r.feedback, status:st ? st.value : "", facilitator:fac ? fac.value : ""}; },
  async save(btn){
    const box = btn.closest(".ftms"), key = box.getAttribute("data-ms"), act = box.getAttribute("data-act"), id = MS.who[key];
    const row = (AD.rows || []).find(r => r.id === id), rr = rubricRead(box); if(!row || !rr) return;
    if(!rr.scores.some(v => v != null)){ toast("Score at least one criterion first."); return; }
    btn.disabled = true;
    const facIn = box.querySelector("[data-fac]"), facilitator = String(facIn ? facIn.value : "").trim().slice(0, 120);
    try{ if(facilitator) localStorage.setItem("ft-facilitator", facilitator); }catch(err){}
    // (the Day 8 Intake Demo: the case that came with the trainee's packet, read fresh; undefined keeps the saved one when it can't be known)
    const played = act === "intake-packet-demo" && window.FTIntake && FTIntake.callOf ? await FTIntake.callOf(id) : undefined;
    try{
      await writeReview(id, cur => { cur.acts = cur.acts || {}; const prev = cur.acts[act] || {};
        const redo = box.querySelector("[data-status]").value === "Redo", score = rr.avg == null ? null : Math.round(rr.avg / 5 * 100);
        cur.acts[act] = Object.assign({}, prev, {status:RES({score, redo, status:prev.status}), redo, score,
          date:prev.date || new Date().toISOString().slice(0, 10), facilitator, at:new Date().toISOString(),
          rubric:{key:rr.key, scores:rr.scores, feedback:rr.feedback, avg:rr.avg == null ? null : Math.round(rr.avg * 100) / 100}},
          // (the CMS call the trainee was assigned, js/ft-intake.js; null when none, so an earlier case isn't carried over)
          played !== undefined ? {case:played} : {}, mockSources(id, act) ? {sources:mockSources(id, act)} : {}); });
      delete MS.draft[key + "|" + act + "|" + id]; toast(`✓ Saved to ${row.name}’s scores.`);
    }catch(err){ toast("Couldn’t save. Check your connection."); }
    btn.disabled = false; redraw();
  }
};

// 📬 My Feedback (js/ft-trainer-feedback.js) names the trainer-led activities and the sessions
FTSessions.trainerActs = () => acts();
FTSessions.sessionTitle = id => (sessionById(id) || {}).title || id;
// ☎ 🗂 a session's title and form fields ([name, label, type]), for the mock call scorecards' CMS record (js/ft-mockcall-links.js)
FTSessions.sessionInfo = id => { const s = sessionById(id); if(!s) return null; let fl = [];
  try{ fl = s.fields((FF() && FF().firms()[0]) || {attorneys:[], team:[], tz:""}) || []; }catch(err){ fl = []; }
  return {id:s.id, title:s.title, lesson:s.lesson, fields:fl.map(x => [x[0], x[1], x[2]])}; };

// the Scorecard's sources (js/ft-program.js): the sessions (the trainer's score, else the automated %) and the trainer inputs
window.ftSessionItems = ctx => {
  const runs = ((ctx.rec["sessions:"] || {}).runs) || {}, rv = ((ctx.rec["labreview:"] || {}).sessions) || {};
  // a review counts for the attempt it was given on: a session submitted again after it is the new attempt's automated checks
  // until the trainer reviews it; a session started again (not submitted yet) keeps the trainer's score of the last attempt
  return Object.entries(runs).filter(([k, v]) => v && (v.submittedAt || tScore(rv[k]) != null)).map(([k, v]) => { const [sid, mc] = k.split("|"), s = sessionById(sid);
    const t = tScore(forRun(v, rv[k])), name = (s ? s.title : sid) + (mc !== "-" ? " · " + mc : "");
    const at = (rv[k] && rv[k].at) || v.submittedAt || "";
    // (ref: the item a trainer can edit in place, js/ft-batch-sheet.js; why: the trainer's comment, else the AI's evaluation)
    const why = String((t != null && rv[k] && rv[k].comment) || (v.ai && v.ai.summary) || "");
    if(t != null) return {name, ref:"run:" + k, at, pct:t, note:v.submittedAt ? "Trainer’s score" : "Trainer’s score · started again, not submitted yet", why};
    return {name, ref:"run:" + k, at, pct:v.auto ? v.auto.pct : null, note:tScore(rv[k]) != null ? "New attempt · automated checks · waiting for your trainer" : "Automated checks · waiting for your trainer", why}; });
};
// 🎯 a lesson's Mock Call as the trainer scored it on 🧑‍🏫 Graders (labreview:<id>.acts, the scorecard): for the Scorecard's
// Graded calls (js/ft-program.js), Passed or Failed; null when the trainer hasn't scored it (a Redo stays off until done again)
window.ftMockCallItem = (ctx, lesson) => {
  const mine = ONE_MEDLOR((ctx.rec["labreview:"] || {}).acts), list = withAdded((ctx.shared["settings:trainer-acts"] || {}).acts);
  const a = list.find(x => Number(x.lesson) === Number(lesson) && /mock call/i.test(x.kind || "") && mine[x.id]);
  if(!a) return null;
  const r = mine[a.id], res = RES(r), t = tScore(r);
  if(res === "Not yet" || res === "Redo") return {redo: res === "Redo"};
  return {ref: "act:" + a.id, pct: t != null ? t : res === "Passed" ? 100 : null, at: r.at || "", why: actWhy(r), note: `Trainer’s scorecard · ${res}${r.date ? " · " + r.date : ""}${r.facilitator ? " · " + r.facilitator : ""}`};
};
// (a scored activity's why, for a hover: each criterion scored on its scorecard with its remark, then the trainer's comment)
function actWhy(r){
  const rb = r && r.rubric && RUB().list ? RUB().list[r.rubric.key] : null;
  const crit = rb ? (rb.criteria || []).map((c, i) => { const v = (r.rubric.scores || [])[i], f = (r.rubric.feedback || [])[i]; return c.retired || v == null || v === "" ? "" : `${c.n} ${v}/5${f ? ": " + f : ""}`; }).filter(Boolean) : [];
  return [r && r.scoreEdited ? "Score edited by the trainer" : "", crit.join("; "), r && r.comment ? r.comment : ""].filter(Boolean).join(" · ");
}
window.ftTrainerItems = ctx => {
  // (an activity added since the trainers saved their own list — the 📝 Assessments — is on it too, as on 🧑‍🏫 Graders)
  const mine = ONE_MEDLOR((ctx.rec["labreview:"] || {}).acts), list = withAdded((ctx.shared["settings:trainer-acts"] || {}).acts);
  // 🎧 a Transcription Activity recording the trainer hasn't scored: its automatic score (trackerreview:<id>.transcribe[n],
  // worker.js gradeTranscription) counts, marked auto (the Weekly Ranking's ⤓ Fill leaves it out until the trainer reviews it)
  const auto = (((ctx.rec["trackerreview:"] || {}).transcribe) || {});
  const of19 = pct => { const n = Math.round(Number(pct) * 19 / 100); return n >= 0 && n <= 19 && Math.round(n / 19 * 100) === Math.round(Number(pct)) && Math.abs(n / 19 * 100 - Number(pct)) < 0.5 ? {n, of5: Math.round(n / 19 * 500) / 100} : null; };
  const autoItem = a => { const m = /^transcription-([12])$/.exec(a.id), g = m && auto[m[1]];
    return g && typeof g.pct === "number" ? {name:a.title, ref:"act:" + a.id, kind:a.kind || "", at:g.at || "", pct:g.pct, auto:true, note:"Automatic check, not reviewed by your trainer yet", why:String(g.summary || g.comment || "")} : null; };
  // (a graded one counts at once, Passed or Failed; a Redo the trainer asked for stays off until it is done again — and is
  // never replaced by the automatic score)
  // (📝 the Intake Worksheet graded on 📦 Intake Packets — trackerreview .assess.intakews, on the Score Card as 📄 Intake Worksheet — is
  // counted there: the same worksheet scored on 🧑‍🏫 Graders too isn't counted twice)
  const wsElsewhere = (((ctx.rec["trackerreview:"] || {}).assess) || {}).intakews;
  const recorded = a => mine[a.id] && RES(mine[a.id]) !== "Not yet" && !(a.id === "intake-worksheet" && wsElsewhere && wsElsewhere.score != null);
  return list.filter(a => recorded(a) ? RES(mine[a.id]) !== "Redo" : !!autoItem(a)).map(a => { if(!recorded(a)) return autoItem(a);
    const r = mine[a.id], t = tScore(r);
    // (mark5: the scorecard's own weighted average out of 5, which ⤓ Fill in the Weekly Ranking takes as it is, unrounded)
    const av = window.FT_RUBRICS && FT_RUBRICS.avg5Of ? FT_RUBRICS.avg5Of(r) : r.rubric && r.rubric.avg, avg = av != null && isFinite(Number(av)) ? Number(av) : null;
    // (📅 the Attorney Calendaring Activity, scored all or nothing per item out of 19: its whole % — 47 for 9/19 — read back as the
    // items right, so its mark out of 5 is n/19 × 5 (2.37), not the whole % × 5 (2.35); a % no n/19 rounds to stays as it is)
    const cal = !avg && t != null && a.id === "atty-calendar-activity" ? of19(t) : null;
    return {name:a.title, ref:"act:" + a.id, rubric:(RUB().forAct(a) || {}).key, kind:a.kind || "", why:actWhy(r), at:r.at || "", pct:t != null ? t : RES(r) === "Passed" ? 100 : null, mark5:avg != null && t != null && Math.abs(t - avg / 5 * 100) <= 0.6 ? avg : cal ? cal.of5 : null, of19:cal ? cal.n : null, note:RES(r) + (avg != null ? " · scorecard " + avg.toFixed(2) + "/5" : "") + (cal ? ` · ${cal.n}/19 items right (${cal.of5.toFixed(2)}/5)` : "") + (r.date ? " · " + r.date : "")}; });
};

(function(){ const s = document.createElement("style"); s.id = "ft-sessions"; s.textContent = `
.ftms-launch{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:8px 0 4px;}
.ftms-modal{position:fixed;inset:0;z-index:10050;background:rgba(15,18,40,.55);display:flex;align-items:center;justify-content:center;padding:12px;}
.ftms-modal-box{background:#fff;border-radius:14px;width:min(1100px,100%);max-height:calc(100vh - 24px);display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.35);overflow:hidden;}
.ftms-modal-h{display:flex;align-items:center;gap:10px;padding:10px 16px;background:var(--navy,#262B45);color:#fff;font-size:16px;}
.ftms-modal-h .ftms-x{margin-left:auto;background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1;padding:2px 6px;}
.ftms-modal-b{padding:10px 16px 12px;overflow:auto;}
.ftms-modal .ftms-pick{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px;font-size:14px;}
.ftms-modal .ftms-pick select{font:inherit;font-size:14px;padding:4px 8px;border:1px solid #C9D6BE;border-radius:8px;background:#fff;}
.ftms-modal .ftms-pick .ftms-save{margin-left:auto;}
.ftms-pick label{display:inline-flex;align-items:center;gap:6px;} .ftms-pick [data-fac]{font:inherit;font-size:14px;padding:4px 8px;border:1px solid #C9D6BE;border-radius:8px;width:180px;max-width:100%;}
.ftms-modal .ftms-tbl{width:100%;border-collapse:collapse;font-size:13px;}
.ftms-mine{margin:6px 0 0;font-weight:700;color:#166534;} .ftms-none{margin:6px 0;font-weight:600;color:#1E2340;}
.ftms-modal .ftms-tbl th{background:#6AA84F;color:#fff;text-align:left;padding:5px 10px;font-weight:800;position:sticky;top:-10px;}
.ftms-modal .ftms-tbl th:nth-child(2){text-align:center;width:80px;}
.ftms-modal .ftms-tbl td{padding:2px 10px;border-bottom:1px solid #DDE7D5;color:#4E6B2E;font-weight:700;}
.ftms-modal .ftms-tbl tbody tr:nth-child(odd) td{background:#EEF4E8;}
.ftms-modal .ftms-tbl td:nth-child(2){text-align:center;}
.ftms-modal .ftms-tbl input{font:inherit;font-weight:600;width:100%;box-sizing:border-box;padding:3px 6px;border:1px solid #C9D6BE;border-radius:6px;background:#fff;color:#262B45;}
.ftms-modal .ftms-tbl input[type=number]{width:64px;text-align:center;}
.ftms-tbl textarea{font:inherit;font-weight:600;width:100%;box-sizing:border-box;padding:3px 6px;border:1px solid #C9D6BE;border-radius:6px;background:#fff;color:#262B45;resize:vertical;min-height:28px;line-height:1.35;white-space:pre-wrap;overflow-wrap:anywhere;field-sizing:content;display:block;}
.ftms-modal .ftms-tbl th, .ftms-modal .ftms-tbl td{white-space:normal;overflow-wrap:anywhere;}
.ftms-modal .ftms-tbl .ftms-avg td{font-weight:900;color:#3B5A1E;border-top:2px solid #6AA84F;}
main.main-fss{max-width:1180px;margin:0 auto;padding:24px 16px 40px;}
.fss-hero h1{margin:0 0 6px;color:var(--navy);font-size:27px;} .fss-hero > p{margin:0 0 8px;color:var(--ink-soft);font-size:15px;max-width:820px;}
.fss-case{margin:0;font-size:14px;color:var(--navy);} .fss-muted{color:var(--ink-soft);font-size:13px;}
.fss-timer{display:inline-block;margin:6px 0 12px;background:#E7F5EE;color:#1E7F4F;border-radius:999px;padding:5px 14px;font-size:14px;}
.fss-layout{display:grid;grid-template-columns:minmax(240px,320px) 1fr;gap:16px;align-items:start;margin-top:10px;}
@media(max-width:860px){ .fss-layout{grid-template-columns:1fr;} }
.fss-side, .fss-main{padding:16px 18px;} .fss-side{display:flex;flex-direction:column;gap:8px;} .fss-side h3, .fss-main h3{margin:6px 0 4px;color:var(--navy);font-size:16px;}
.fss-rules{margin:0;padding-left:20px;font-size:13.5px;} .fss-rules li{margin:4px 0;} .fss-link{cursor:pointer;color:var(--orange-deep);font-weight:700;font-size:13.5px;}
.fss-start{background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:12px 14px;margin-bottom:10px;} .fss-start p{margin:0 0 8px;}
.fss-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;}
.fss-f{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700;color:var(--navy);border:0;padding:0;margin:0;} .fss-wide{grid-column:1/-1;}
.fss-f input, .fss-f select, .fss-f textarea, .fss-rvform input, .fss-rvform select, .fss-rvform textarea, .fss-acts-edit textarea{font:inherit;font-weight:500;font-size:14px;padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:#fff;}
.fss-f legend{margin-bottom:4px;} .fss-check{display:flex;gap:7px;align-items:center;font-size:13.5px;font-weight:500;color:var(--ink);}
.fss-pill{display:inline-block;font-size:12px;font-weight:800;border-radius:999px;padding:2px 9px;background:#F3F4F8;color:#4A5070;vertical-align:2px;}
.fss-pill.ok{background:#E7F5EE;color:#1E7F4F;} .fss-pill.mid{background:#FEF7C3;color:#7a5d00;} .fss-pill.bad{background:#FDECEC;color:#B42318;} .fss-pill.live{background:#E7F5EE;color:#1E7F4F;}
.fss-checks{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;} .fss-checks-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.fss-checks ul{list-style:none;margin:8px 0 0;padding:0;font-size:14px;} .fss-checks li{padding:4px 0;border-top:1px solid #F1F2F6;}
.fss-checks li.ok{color:#1E7F4F;} .fss-checks li.miss{color:#B5531A;} .fss-checks li span{display:block;font-size:12.5px;color:var(--ink-soft);margin-left:18px;}
.fss-ai, .fss-rv{border-left:4px solid var(--navy);background:#F7F8FB;border-radius:8px;padding:10px 12px;margin:10px 0;font-size:14px;} .fss-ai p, .fss-rv p{margin:6px 0 0;}
.fss-rv{border-color:var(--orange);} .fss-rv b{margin-right:8px;}
.fss-admin{padding:18px 20px;margin-bottom:16px;} .fss-admin h3{margin:0 0 4px;color:var(--navy);}
.fss-live{display:grid;gap:6px;margin-top:8px;} .fss-liverow{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#F2FBF6;border:1px solid #CDEBDC;border-radius:10px;padding:7px 12px;font-size:14px;}
.fss-trainee{border-top:1px solid var(--line);padding:10px 0;} .fss-trainee > b{color:var(--navy);}
.fss-arow{border:1px solid var(--line);border-radius:10px;margin:6px 0;background:#fff;} .fss-arow-h{cursor:pointer;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:7px 12px;font-size:14px;color:var(--navy);}
.fss-abody{padding:4px 12px 12px;}
.fss-rvform{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed var(--line);font-size:13.5px;font-weight:700;color:var(--navy);}
.fss-rvform input[type=number]{width:80px;} .fss-rvform .fss-wide{display:flex;flex-direction:column;gap:4px;width:100%;}
.fss-cellform{background:#F7F8FB;border-radius:10px;padding:12px;margin-top:12px;}
.ti-rub{display:block !important;}
.ti-rub-h{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:6px;}
.ti-rub-time{margin:0 0 6px;font-size:12.5px;font-weight:600;color:#7a5d00;background:#FEF7C3;border-radius:8px;padding:5px 9px;}
.ti-rub-tbl{border-collapse:collapse;width:100%;max-width:900px;font-size:13px;font-weight:600;}
.ti-rub-tbl th{background:#5B9A32;color:#fff;text-align:left;padding:6px 8px;font-size:12.5px;}
.ti-rub-tbl td{border:1px solid #C9D9B8;padding:3px 8px;color:#3F5F1E;}
.ti-rub-tbl tbody tr:nth-child(odd) td{background:#EEF5E4;}
.ti-rub-tbl td:nth-child(2){width:90px;text-align:center;}
.ti-rub-tbl input[data-crit]{width:64px;text-align:center;padding:3px 5px !important;}
.ti-rub-tbl input[data-fb]{width:100%;padding:3px 6px !important;font-size:12.5px !important;}
.ti-rub-avg td{font-weight:800;color:#2F4A14;}
.ti-rub-card{margin-top:6px;font-size:13px;} .ti-rub-card summary{cursor:pointer;color:var(--navy);font-weight:700;}
.ti-rub-card ul{list-style:none;margin:6px 0 0;padding:0;} .ti-rub-card li{display:flex;gap:8px;flex-wrap:wrap;padding:3px 0;border-top:1px solid #F1F2F6;}
.ti-rub-card li span{flex:1 1 auto;} .ti-rub-card li em{flex-basis:100%;color:var(--ink-soft);font-size:12.5px;}
.fss-acts-edit textarea{width:100%;box-sizing:border-box;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:13px;}
.fss-cell{font:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--line);background:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;min-width:70px;}
.fss-cell.ok{background:#E7F5EE;color:#1E7F4F;border-color:#CDEBDC;} .fss-cell.mid{background:#FEF7C3;color:#7a5d00;} .fss-cell.bad{background:#FDECEC;color:#B42318;border-color:#F5C2C0;}
.fss-grid td span{display:block;}
`; document.head.appendChild(s); })();
})();
