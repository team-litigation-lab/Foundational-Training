/* ============================================================
   🗣 DEBRIEF ROUNDTABLE (#/admin → 🗣 Debrief Roundtable, beside 🧑‍🏫 Graders)
   ------------------------------------------------------------
   The roundtable a facilitator runs after every mock call and demo, as slides to present: the structure and
   ground rules, the LEAP approach (Look back · Examine the impact · Acknowledge the competencies · Plan the leap
   forward), each step's guide questions, the role's competencies to self-rate, a Q&A with model answers (shown
   one by one, on a click) and the close. Facilitators only. The content: js/ft-debrief-data.js.
     • the dropdown picks the activity (it opens on the one last picked in 🧑‍🏫 Graders)
     • ‹ › or the arrow keys move between slides; 🗒 Notes shows the facilitator's notes under each slide
     • ⛶ Present shows the slide full screen; 🖨 Print gives every slide, with the notes and answers, as a handout
   ============================================================ */
(function(){
"use strict";
const e = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const LIST = () => window.FT_DEBRIEFS || [];
const D = {cur: "", slide: 0, notes: false, shown: {}};
const isAdmin = () => typeof state === "object" && !!state.isAdmin && !state.adminPreview;
const here = () => typeof state === "object" && state.view === "admin" && state.adminTab === "debrief";
const redraw = () => { if(typeof render === "function") render(); };
const cur = () => LIST().find(x => x.id === D.cur) || LIST()[0];

// the four steps of LEAP, as the facilitator runs them
const LEAP = [
  {k: "L", name: "Look Back", ask: "What Happened?", mins: 7, how: "Each trainee, in turn, retells their call or demo in their own words. Facts first, no judging yet."},
  {k: "E", name: "Examine the Impact", ask: "Why Does It Matter?", mins: 8, how: "Connect what happened to the client, the attorney, the case and the firm. Let them find the stakes before you name them."},
  {k: "A", name: "Acknowledge the Competencies", ask: "What Does Mastery Take?", mins: 7, how: "Each trainee rates themselves 1–5 on the role’s competencies and names their strongest and their lowest."},
  {k: "P", name: "Plan the Leap Forward", ask: "What Will I Do Differently?", mins: 5, how: "Each trainee commits to one concrete, observable change for the next call or demo."}
];

// the slides of a debrief: {h, body, notes, cls}
function slides(d){
  const q = list => `<ol class="fdb-q">${list.map(x => `<li>${e(x)}</li>`).join("")}</ol>`;
  const step = (i, body, notes) => ({cls: "fdb-step", h: `<span class="fdb-k">${LEAP[i].k}</span> ${e(LEAP[i].name)} <small>${e(LEAP[i].ask)} · ${LEAP[i].mins} Min</small>`, body, notes});
  const out = [
    {cls: "fdb-title", h: "", body: `<p class="fdb-eyebrow">🗣 Debrief Roundtable · ${e(d.kind)} · ${e(d.day)}</p><h2>${e(d.title)}</h2>
      <p class="fdb-sub">A roundtable using the <b>LEAP</b> approach: <b>L</b>ook Back · <b>E</b>xamine the Impact · <b>A</b>cknowledge the Competencies · <b>P</b>lan the Leap Forward</p>
      <p class="fdb-goal">🎯 By the end, every trainee can say <b>why mastery of this role matters</b> and <b>which competencies it takes</b>, in their own words.</p>`,
      notes: "Run it right after the last trainee’s turn, while it is fresh: about 40 minutes. Scores are not discussed here; they come with each trainee’s scoresheet."},
    {h: "🪑 The Roundtable: Structure & Ground Rules", body: `<div class="fdb-cols"><div><h4>Set-Up</h4><ul>
        <li>Everyone in the circle (on a call: gallery view, cameras on).</li>
        <li><b>Facilitator</b> asks and guides, speaks least.</li>
        <li><b>Timekeeper</b> (a trainee) keeps each round on time.</li>
        <li><b>Scribe</b> (a trainee) notes the commitments of step P.</li>
        <li>Rounds go around the table: <b>every trainee speaks in every round</b>.</li></ul></div>
      <div><h4>Flow · About 40 Min</h4><table class="fdb-flow"><tr><td>Opening</td><td>3</td></tr>${LEAP.map(s => `<tr><td><b>${s.k}</b> ${e(s.name)}</td><td>${s.mins}</td></tr>`).join("")}<tr><td>Q&amp;A</td><td>7</td></tr><tr><td>Close</td><td>3</td></tr></table></div>
      <div><h4>Ground Rules</h4><ul><li>One voice at a time; listen to understand.</li><li>Talk about the work, not the person.</li><li>No comparing scores.</li><li>Mistakes are the material: share them.</li><li>What is said here stays here.</li></ul></div></div>`,
      notes: "Name the timekeeper and the scribe before you start. If a trainee passes in a round, come back to them at the end of it."},
    {h: "🧭 The LEAP Approach", body: `<div class="fdb-leap">${LEAP.map(s => `<div><span class="fdb-k">${s.k}</span><b>${e(s.name)}</b><em>${e(s.ask)}</em><p>${e(s.how)}</p></div>`).join("")}</div>`,
      notes: "Ask more than you tell: the goal is that the trainees realize it themselves. Use their own words when you summarize."},
    step(0, q(d.L), "Go around the table. Ask follow-ups like “What did you do next?” and “What did the caller say then?” Keep it factual."),
    step(1, q(d.E) + `<details class="fdb-reveal"><summary>💡 After the Round: Why Mastery of This Role Matters</summary><p>You are <b>${e(d.role)}</b>.</p><ul>${d.why.map(x => `<li>${e(x)}</li>`).join("")}</ul></details>`,
      "Let the trainees name the stakes first. Open the box only after the round, to confirm and complete what they said."),
    step(2, `<p class="fdb-lead">Rate yourself 1–5 on each one. Which is your strongest? Which is your lowest?</p><table class="fdb-comp"><thead><tr><th>Competency</th><th>Mastery Looks Like…</th><th>Me (1–5)</th></tr></thead><tbody>${d.comps.map(([n, w]) => `<tr><td><b>${e(n)}</b></td><td>${e(w)}</td><td class="fdb-rate">☐1 ☐2 ☐3 ☐4 ☐5</td></tr>`).join("")}</tbody></table>${q(d.A)}`,
      "These are the scorecard’s criteria. Ask for one example of each competency seen today, from anyone at the table."),
    step(3, q(d.P) + `<p class="fdb-commit">✍️ <b>My Commitment:</b> “On my next ${d.kind === "Demo" ? "demo" : "call"}, I will …”</p>`,
      "Each commitment must be specific and observable (“I will read the date back in both time zones”), not “I will do better”. The scribe writes them down."),
    {h: "❓ Q&amp;A: Guide Questions", qa: true, body: `<p class="fdb-lead">Ask the question to the table first; reveal the model answer after they have tried.</p><div class="fdb-qa">${d.qa.map(([qq, a], i) => `<div class="fdb-qa-i"><p class="fdb-qq"><b>Q${i + 1}.</b> ${e(qq)}</p>
        <button type="button" class="btn btn-ghost btn-sm" data-qa="${i}" onclick="FTDebrief.answer(${i})">${D.shown[d.id + ":" + i] ? "Hide the answer" : "👁 Show the answer"}</button>
        <p class="fdb-qa-a" ${D.shown[d.id + ":" + i] ? "" : "hidden"}>${e(a)}</p></div>`).join("")}</div>`,
      notes: "Invite the trainees’ own questions too. One you can’t answer: note it and bring the answer to the next session (❓ Trainee Questions keeps them)."},
    {cls: "fdb-close", h: "✅ Close", body: `<ul class="fdb-big"><li>One word each: how do you feel about this role now?</li><li>Read back the commitments (the scribe).</li><li>What is the one competency you will practise before the next ${d.kind === "Demo" ? "demo" : "mock call"}?</li></ul>
      <p class="fdb-goal">Mastery of this role matters because you are <b>${e(d.role)}</b>.</p>`,
      notes: "Thank them for their openness. Share the commitments in the training GC so they can hold each other to them."}
  ];
  return out;
}

// (📐 one screen: the slide takes the height left on the screen under the page's bars, above ‹ Previous / Next ›, and a
//  slide with more on it than fits is scaled down to fit, so the whole slide and its controls are seen without scrolling)
function fit(){
  const st = document.getElementById("fdbStage"); if(!st) return;
  const sl = st.querySelector(".fdb-slide"), f = sl && sl.querySelector(".fdb-fit"); if(!f) return;
  const full = document.fullscreenElement === st, narrow = window.innerWidth <= 900;
  if(narrow){ sl.style.height = ""; f.style.zoom = ""; return; }
  // (the page may be zoomed on a large screen: k turns the screen's pixels into the slide's own)
  const k = (st.getBoundingClientRect().width / st.offsetWidth) || 1;
  if(full) sl.style.height = Math.floor(window.innerHeight * 0.92 / k) + "px";
  else {
    // (the page scrolls inside <main>, with the footer under it: the room is what <main> shows from the stage down)
    let box = st.parentElement; while(box && box !== document.body && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    const inBox = box && box !== document.body, r = inBox ? box.getBoundingClientRect() : {top: 0, bottom: window.innerHeight};
    const kb = inBox ? ((r.bottom - r.top) / box.offsetHeight || 1) : 1, sc = (inBox ? box.scrollTop : window.scrollY) * kb;
    const ctl = document.querySelector(".fdb-ctl"), notes = document.querySelector(".fdb-notes"), sr = st.getBoundingClientRect(), lr = sl.getBoundingClientRect();
    const top = sr.top - r.top + sc, pad = sr.height - lr.height;
    const below = (ctl ? ctl.getBoundingClientRect().height + 12 * k : 0) + (notes ? notes.getBoundingClientRect().height + 10 * k : 0) + 18 * k;
    const room = Math.min(r.bottom, window.innerHeight) - r.top - top - pad - below;
    sl.style.height = Math.floor(Math.max(380, Math.min(room / k, st.clientWidth * 0.5625))) + "px";
  }
  const cs = getComputedStyle(sl), inner = sl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const fits = z => { f.style.zoom = String(z); return f.getBoundingClientRect().height / k <= inner + 1; };
  if(fits(1)) return;
  let lo = 0.4, hi = 1; for(let i = 0; i < 7; i++){ const m = (lo + hi) / 2; if(fits(m)) lo = m; else hi = m; }
  f.style.zoom = String(lo);
}
let fitT = 0; const fitSoon = () => { clearTimeout(fitT); fitT = setTimeout(() => { fitT = 0; fit(); }, 30); };
window.addEventListener("resize", fitSoon);
document.addEventListener("fullscreenchange", fitSoon);
// (a font the slide starts loading after it is drawn changes its height: fitted again once it has loaded)
if(document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitSoon);
document.addEventListener("toggle", ev => { if(ev.target && ev.target.closest && ev.target.closest(".fdb-slide")) fitSoon(); }, true);

function html(){
  if(!isAdmin()) return `<div class="card" style="padding:24px;">🗣 The Debrief Roundtable is for facilitators only.</div>`;
  const list = LIST(); if(!list.length) return `<div class="card" style="padding:24px;">No debriefs found.</div>`;
  if(!D.cur){ const a = window.FTMockScores && FTMockScores.current ? FTMockScores.current() : ""; const m = list.find(x => x.acts.includes(a)); D.cur = (m || list[0]).id; }
  // (fitted as soon as the page is drawn, before the screen shows it: a slide drawn at its full 16:9 height first put
  // ‹ Previous / Next › off the screen until the timer came, and the page's own scaling, js/ft-screen-fit.js, measured that)
  queueMicrotask(fit); fitSoon(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
  const d = cur(), S = slides(d); D.slide = Math.max(0, Math.min(S.length - 1, D.slide)); const s = S[D.slide];
  const grp = k => list.filter(x => x.kind === k).map(x => `<option value="${e(x.id)}" ${x.id === d.id ? "selected" : ""}>${e(x.title)} · ${e(x.day)}</option>`).join("");
  return `<div class="card fdb" style="padding:18px 22px;">
    <div class="fdb-head"><div><h3>🗣 Debrief Roundtable</h3></div>
      <label class="fdb-pick">Activity <select aria-label="Debrief activity" onchange="FTDebrief.pick(this.value)"><optgroup label="📞 Mock Calls">${grp("Mock Call")}</optgroup><optgroup label="🖥 Demos">${grp("Demo")}</optgroup></select></label></div>
    <div class="fdb-stage" id="fdbStage"><div class="fdb-slide ${s.cls || ""}"><div class="fdb-fit">${s.h ? `<h3 class="fdb-h">${s.h}</h3>` : ""}<div class="fdb-body">${s.body}</div></div>
      <span class="fdb-n">${D.slide + 1} / ${S.length}</span></div></div>
    <div class="fdb-ctl"><button type="button" class="btn btn-ghost btn-sm" ${D.slide ? "" : "disabled"} onclick="FTDebrief.go(-1)" aria-label="Previous slide">‹ Previous</button>
      <span class="fdb-dots">${S.map((x, i) => `<button type="button" class="fdb-dot${i === D.slide ? " on" : ""}" onclick="FTDebrief.to(${i})" aria-label="Slide ${i + 1}"></button>`).join("")}</span>
      <button type="button" class="btn btn-navy btn-sm" ${D.slide < S.length - 1 ? "" : "disabled"} onclick="FTDebrief.go(1)" aria-label="Next slide">Next ›</button>
      <span class="fdb-tools"><button type="button" class="btn btn-ghost btn-sm ${D.notes ? "on" : ""}" onclick="FTDebrief.notes()">🗒 Notes</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="FTDebrief.present()">⛶ Present</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="FTDebrief.print()">🖨 Print</button></span></div>
    ${D.notes && s.notes ? `<p class="fdb-notes">🗒 <b>Facilitator:</b> ${e(s.notes)}</p>` : ""}
  </div>`;
}

window.FTDebrief = {
  pick(id){ D.cur = id; D.slide = 0; redraw(); },
  go(n){ D.slide += n; redraw(); },
  // (true while the slide is still being fitted: a fit waiting on its timer, or the page's fonts still loading, after which
  // it is fitted again. The browser test waits for it to be false before it measures a slide)
  fitting(){ return !!fitT || !!(document.fonts && document.fonts.status === "loading"); },
  to(i){ D.slide = i; redraw(); },
  notes(){ D.notes = !D.notes; redraw(); },
  answer(i){ const k = cur().id + ":" + i; D.shown[k] = !D.shown[k]; redraw(); },
  present(){ const st = document.getElementById("fdbStage"); if(st && st.requestFullscreen) st.requestFullscreen().catch(() => {}); },
  // (🖨 every slide with its notes and every answer, as a handout)
  print(){
    const d = cur(), w = window.open("", "_blank"); if(!w){ if(typeof toast === "function") toast("Allow pop-ups to print the debrief."); return; }
    const box = document.createElement("div");
    box.innerHTML = slides(d).map(s => `<section>${s.h ? `<h2>${s.h}</h2>` : ""}${s.body}${s.notes ? `<p class="n">🗒 Facilitator: ${e(s.notes)}</p>` : ""}</section>`).join("");
    box.querySelectorAll("button").forEach(b => b.remove()); box.querySelectorAll("[hidden]").forEach(x => x.removeAttribute("hidden")); box.querySelectorAll("details").forEach(x => x.setAttribute("open", ""));
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Debrief Roundtable · ${e(d.title)}</title><style>body{font-family:Arial,sans-serif;max-width:900px;margin:24px auto;color:#1B1E2E;line-height:1.45;}
      section{page-break-after:always;border-bottom:1px solid #ccd;padding:10px 0 18px;} h2{color:#262B45;} .n{background:#F6F8FC;padding:8px 10px;border-radius:6px;font-size:13px;}
      table{border-collapse:collapse;width:100%;} td,th{border:1px solid #ccd;padding:5px 7px;text-align:left;font-size:13px;} .fdb-k{font-weight:800;} .fdb-qa-a{color:#1E5A3A;}</style></head><body>${box.innerHTML}</body></html>`);
    w.document.close(); setTimeout(() => { try{ w.focus(); w.print(); }catch(err){} }, 500);
  },
  slides
};
// (← → move between the slides while the page is open, unless typing in a field)
document.addEventListener("keydown", ev => {
  if(!here() || !isAdmin() || /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || "") || (ev.target || {}).isContentEditable) return;
  const n = slides(cur()).length;
  if(ev.key === "ArrowRight" && D.slide < n - 1){ ev.preventDefault(); FTDebrief.go(1); }
  else if(ev.key === "ArrowLeft" && D.slide > 0){ ev.preventDefault(); FTDebrief.go(-1); }
});
if(typeof window.ftAdminTab === "function") ftAdminTab("debrief", "🗣 Debrief Roundtable", html);
(function(){ const s = document.createElement("style"); s.id = "ft-debrief"; s.textContent = `
/* full width: the roundtable uses the whole screen, not the admin pages' 1880px column */
main:has(.fdb), main.ft-admin-main:has(.fdb){max-width:none;padding-left:10px;padding-right:10px;} .ft-admin-screen:has(.fdb){padding-left:10px;padding-right:10px;max-width:none;} .card.fdb{max-width:none;padding-left:14px!important;padding-right:14px!important;}
.fdb h3{margin:0 0 4px;color:#1E2340;} .fdb-head{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;margin-bottom:12px;}
.fdb-pick{display:flex;align-items:center;gap:8px;font-weight:700;color:#1E2340;}
.fdb-pick select{padding:7px 10px;border:1.5px solid #AEB6C6;border-radius:8px;font-size:15px;font-weight:600;max-width:440px;}
.fdb-stage{background:linear-gradient(135deg,#262B45,#343A5C);border-radius:16px;padding:14px;container-type:inline-size;width:100%;min-width:0;box-sizing:border-box;}
.fdb-stage:fullscreen{display:flex;align-items:center;justify-content:center;padding:3vw;} .fdb-stage:fullscreen .fdb-slide{width:min(1700px,96vw);}
.fdb-slide{position:relative;background:#fff;border-radius:12px;height:calc(100cqw * 0.5625);overflow:hidden;display:flex;flex-direction:column;padding:28px 42px 34px;color:#1B1E2E;font-size:27px;font-weight:700;line-height:1.4;box-sizing:border-box;}
.fdb-h{font-size:42px;font-weight:900;color:#262B45;margin:0 0 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;} .fdb-h small{font-size:22px;color:#5A6080;font-weight:600;}
.fdb-k{display:inline-grid;place-items:center;width:54px;height:54px;border-radius:12px;background:#DB8437;color:#fff;font-weight:900;font-size:30px;}
.fdb-title{justify-content:center;text-align:center;} .fdb-fit{flex:0 0 auto;width:100%;} .fdb-title h2{font-size:54px;font-weight:900;color:#262B45;margin:6px 0 10px;}
.fdb-eyebrow{margin:0;font-weight:800;color:#B5651F;font-size:22px;} .fdb-sub{font-size:30px;margin:0 0 12px;}
.fdb-goal{background:#FFF6EC;border-left:5px solid #DB8437;padding:10px 14px;border-radius:8px;font-size:27px;margin:8px auto 0;max-width:1100px;text-align:left;}
.fdb-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;} .fdb-cols h4{margin:0 0 8px;color:#B5651F;font-size:26px;font-weight:900;}
.fdb-cols ul{margin:0;padding-left:24px;} .fdb-cols li{margin-bottom:6px;} .fdb-flow{border-collapse:collapse;width:100%;} .fdb-flow td{padding:6px 8px;border-bottom:1px solid #EEF0F5;} .fdb-flow td:last-child{text-align:right;font-weight:700;}
.fdb-leap{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;} .fdb-leap > div{background:#F6F8FC;border:1px solid #DCE1EC;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px;}
.fdb-leap b{font-size:29px;color:#262B45;} .fdb-leap em{color:#B5651F;font-style:normal;font-weight:700;} .fdb-leap p{margin:0;font-size:23px;}
.fdb-q{font-size:31px;padding-left:34px;margin:0;} .fdb-q li{margin:0 0 12px;} .fdb-lead{margin:0 0 12px;font-weight:800;color:#2E3450;}
.fdb-reveal{margin-top:10px;background:#F2F8F4;border:1px solid #CFE6D8;border-radius:10px;padding:8px 14px;} .fdb-reveal summary{cursor:pointer;font-weight:900;color:#1E5A3A;}
.fdb-comp{border-collapse:collapse;width:100%;margin-bottom:14px;font-size:21px;} .fdb-comp th{background:#262B45;color:#fff;text-align:left;padding:8px 10px;} .fdb-comp td{border-bottom:1px solid #E6E9F1;padding:8px 10px;vertical-align:top;}
.fdb-rate{white-space:nowrap;color:#5A6080;} .fdb-commit{font-size:28px;background:#F6F8FC;border:1px dashed #AEB6C6;border-radius:10px;padding:12px 14px;margin-top:6px;}
.fdb-qa{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;align-items:start;} .fdb-qa-i .btn{font-size:16px;padding:5px 12px;margin-top:4px;} .fdb-qa-i{border:1px solid #E1E5EE;border-radius:10px;padding:8px 14px;} .fdb-qq{margin:0 0 4px;font-size:27px;line-height:1.3;} .fdb-qa-a{margin:8px 0 0;background:#F2F8F4;border-radius:8px;padding:10px 14px;color:#1E3A2A;font-size:24px;}
.fdb-big{font-size:33px;} .fdb-big li{margin-bottom:10px;} .fdb-n{position:absolute;right:18px;bottom:10px;font-size:15px;color:#8A90A8;font-weight:700;}
.fdb-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px;} .fdb-dots{display:flex;gap:6px;} .fdb-tools{margin-left:auto;display:flex;gap:8px;}
.fdb-dot{width:11px;height:11px;border-radius:50%;border:none;background:#C9CFDD;cursor:pointer;padding:0;} .fdb-dot.on{background:#DB8437;}
.fdb-tools .on{background:#262B45;color:#fff;} .fdb-notes{margin:10px 0 0;background:#FFF9E8;border:1px solid #F1DFA6;border-radius:10px;padding:12px 16px;font-size:17px;font-weight:600;}
@media (max-width:900px){ .fdb-qa{grid-template-columns:1fr;} .fdb-slide{aspect-ratio:auto;height:auto!important;min-height:420px;overflow:visible;font-size:18px;padding:20px;} .fdb-cols,.fdb-leap{grid-template-columns:1fr;} }`; document.head.appendChild(s); })();
})();
