/* ============================================================
   LSH Standard Foundational Training — program layer
   Loaded last (after the EA/PA engine and js/eapa-updates.js). The engine
   gives sign-in and approvals, progress, admin, feedback, certificates,
   Presenter view and Trainee view; this file adapts it to the curriculum:
     1. Trainees see the lessons: each lesson is its Canva training deck,
        one slide per section, named by its title (no "Day N" labels). The
        engine still calls them days internally (DAYS, state.dayId…).
     2. Facilitator's notes are not in the page: /trainer/notes.json is
        sent only to a signed-in trainer (see worker.js). Trainers see them
        in Admin → 📘 Curriculum (the whole guide); never in Trainee view
        or in the slides window shared with the room.
     3. Lessons open when the trainer opens them for a batch (Admin → 📅 Open Lessons).
     4. No quizzes: a trainee marks a lesson finished; all finished = certificate.
     5. Dashboard, top bar and admin tabs trimmed to what this program uses.
     6. Drive files open in the draggable pop-out viewer.
   ============================================================ */
// Attendance lives on the Training Portal (/attendance.html) for every program and batch; this program's
// first days off the platform are listed there, in functions/_attendance.js PROGRAMS ('ft'.before).
const FT_TOTAL_DAYS = DAYS.length;
// eapa-updates.js adds EA/PA topics to some days; each day's topics are its curriculum sections only.
DAYS.forEach(d=>{ d.lessons = d.sections.map(x=>({h:x.h})); d.quiz = []; d.quickChecks = []; });

(function(){ const s = document.createElement("style"); s.id = "ft-layer"; s.textContent = `
/* top bar: the course name shows in full or not at all, never cut to "…" */
.topbar .brand-text b,.topbar .brand-text span{max-width:none;text-overflow:clip;}
@media(min-width:761px) and (max-width:1180px){.topbar .brand{flex:0 0 auto;}}  /* tablets: the search box has its own row */
@media(min-width:1181px){
  /* the title still gives way first (eapa-updates.js), but as a whole: when it doesn't fit beside the logo it wraps
     below it, out of sight (instead of a container query that hides it only once it is cut down to 170px) */
  .topbar .brand{flex:0 1000000 auto;min-width:74px;container-type:normal;flex-wrap:wrap;height:60px;overflow:hidden;}  /* 60px: the logo's full height (js/lsh-dashboard.js), wordmark included */
  .topbar .brand-text{flex:0 0 auto;overflow:visible;}
}
@media(max-width:760px){.topbar .brand-text span{display:none;} .topbar .brand-text b{white-space:normal;line-height:1.2;}}  /* phones: the title alone (as index.html intends), on a second line if it needs one */

/* curriculum section slides */
.ft-section h4{margin-bottom:14px;}
.ft-body{font-size:15.5px;line-height:1.6;color:var(--ink);text-align:left;}
.ft-body p{margin:8px 0;}
.ft-body ul, .ft-body ol{margin:8px 0;padding-left:22px;}
.ft-body li{margin:4px 0;}
.ft-body h3{margin:18px 0 8px;font-size:16px;color:var(--navy);}
.ft-body a{color:var(--orange-deep);overflow-wrap:anywhere;}
.ft-body a.btn{color:#fff;text-decoration:none;} .ft-body a.btn:hover{color:#fff;}
.ft-body .url-list{display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere;}
.ft-body .plain-list{line-height:1.8;}
.ft-body .naming{background:#F6F7FB;border:1px solid var(--line);border-radius:8px;padding:10px 14px;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:14px;color:var(--navy);margin:8px 0;overflow-wrap:anywhere;}
.ft-body .naming div + div{margin-top:4px;}
.ft-body hr.stars{border:none;text-align:center;margin:16px 0;color:var(--ink-soft);letter-spacing:.3em;}
.ft-body hr.stars{display:none !important;}   /* (no row of asterisks: the owner asked them gone) */
.ft-body .shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin:10px 0;}
.ft-body .shots figure{margin:0;}
.ft-body .shots a{display:flex;align-items:center;justify-content:center;background:#F6F7FB;border:1px solid var(--line);border-radius:8px;padding:6px;height:160px;}
.ft-body .shots img{max-width:100%;max-height:100%;object-fit:contain;}
.ft-body .shots figcaption{font-size:13px;color:var(--ink-soft);margin-top:4px;text-align:center;}
.ft-body .canva-frame{position:relative;width:100%;height:0;padding-top:56.25%;overflow:hidden;border-radius:8px;background:#161829;margin-top:10px;}
.ft-body .canva-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:none;}
.ft-body .actions{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:10px;font-size:14px;color:var(--ink-soft);}
.ft-body .btn-row{display:flex;gap:8px;flex-wrap:wrap;}
.ft-body .btn.ghost{background:transparent;color:var(--navy);border:1px solid var(--line);}
.ft-body .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:10px 0;}
.ft-body .res-card{background:#fff;border:1px solid var(--line);border-left:6px solid #dc2626;border-radius:10px;padding:12px 14px;cursor:pointer;transition:box-shadow .15s, transform .15s;}
.ft-body .res-card:hover{box-shadow:0 12px 32px rgba(15,33,72,.12);transform:translateY(-2px);}
.ft-body .res-head{display:inline-block;padding:3px 9px;border-radius:6px;background:#fef2f2;color:#b91c1c;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;}
.ft-body .facilitator, .pv-cues .facilitator{background:#F3F5FA;border:1px dashed #9AA1BC;border-radius:8px;padding:12px 16px;margin:12px 0;}
.ft-body .res-card .trainer-slot-in{margin-top:10px;padding-top:10px;border-top:1px dashed #C9CFDC;cursor:default;}
.ft-body .res-card .trainer-slot-in .facilitator{margin:0;padding:0;border:0;background:none;box-shadow:none;}
.ft-body .cards:has(.trainer-slot-in){grid-template-columns:minmax(0,1fr);}
.ft-body .facilitator::before{content:"🧑‍🏫 Trainer only";display:block;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--orange-deep);margin-bottom:6px;}
.ft-empty-day{padding:40px;text-align:center;}
/* deck slides: the deck fills the slide at 16:9, with its Full screen button, no scrolling */
.lesson-slide:has(> .ft-deck){overflow:hidden;}
.lesson-slide > .card.ft-deck{height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:12px 16px 16px;margin:0;}
.ft-deck .topic-separator{margin:0 0 8px;}
.ft-deck .ft-body{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;}
.ft-deck .ft-body .canva-frame{flex:1 1 auto;min-height:0;padding-top:0;height:auto;margin:0;container-type:size;background:transparent;overflow:visible;}
.ft-deck .ft-body .canva-frame iframe{position:absolute;inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100cqw, 100cqh * 16 / 9);height:min(100cqh, 100cqw * 9 / 16);border-radius:8px;background:#161829;}
.ft-deck .ft-body .actions{margin-top:8px;flex:0 0 auto;justify-content:center;}
.ft-deck .ft-body .actions > span:empty{display:none;}
.ft-deck .topic-separator{align-self:center;}
/* centred in the stage: a deck slide doesn't keep the presenter figure's column */
.stage-body:has(.ft-deck){grid-template-columns:minmax(0,1fr);}
.stage-body:has(.ft-deck) .stage-presenter{display:none;}
.stage-body:has(.ft-deck) #lessonSlideWrap{align-items:center;}
.ft-body p.li, .ftc-body p.li{display:flex;gap:.5em;margin:4px 0 4px calc(var(--lvl,0) * 24px);}
.ft-body p.li .lbl, .ftc-body p.li .lbl{flex:0 0 auto;min-width:1.4em;font-weight:700;color:var(--navy);}
.ft-body h5{margin:14px 0 6px;font-size:15px;color:var(--navy);}
/* the curriculum styles much of its body text as headings: keep them body-sized inside a slide */
.lesson-card .ft-body h3, .lesson-card .ft-body h4, .lesson-card .ft-body h5, .lesson-stage #lessonSlideWrap .lesson-card .ft-body h3, .lesson-stage #lessonSlideWrap .lesson-card .ft-body h4, .lesson-stage #lessonSlideWrap .lesson-card .ft-body h5, #audienceRoot .ft-body h3, #audienceRoot .ft-body h4, #audienceRoot .ft-body h5{font-family:var(--font-ui) !important;font-size:16px !important;line-height:1.45 !important;text-align:left !important;margin:14px 0 6px !important;color:var(--navy) !important;font-weight:700 !important;letter-spacing:0 !important;text-transform:none !important;}
.lesson-card .ft-body h3, .lesson-stage #lessonSlideWrap .lesson-card .ft-body h3{font-size:17px !important;}
.lesson-card .ft-body p, .lesson-card .ft-body li, .lesson-card .ft-body td{text-align:left !important;}
.ft-body .lbl-h, .ftc-body .lbl-h{margin-right:.35em;}
.ft-body .tbl-wrap, .ftc-body .tbl-wrap{overflow-x:auto;margin:10px 0;}
.ft-body table.ft-table, .ftc-body table.ft-table{border-collapse:collapse;width:100%;font-size:14px;}
.ft-body table.ft-table td, .ftc-body table.ft-table td{border:1px solid var(--line);padding:8px 10px;vertical-align:top;}
.ft-body table.ft-table td p, .ftc-body table.ft-table td p{margin:4px 0;}
.ft-body .redacted, .ftc-body .redacted{background:#FFF6EC;border:1px solid var(--orange-soft,#F0C08A);border-radius:8px;padding:8px 12px;font-weight:600;}
/* Admin → 📘 Curriculum */
.ftc{padding:18px 20px;}
.ftc-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0 14px;}
.ftc-top select{font:inherit;padding:7px 10px;border-radius:8px;border:1px solid var(--line);max-width:100%;}
.ftc-body{font-size:15px;line-height:1.6;}
.ftc-body a{color:var(--orange-deep);overflow-wrap:anywhere;}
.ftc-body h3{font-size:17px;color:var(--navy);margin:18px 0 8px;} .ftc-body h4, .ftc-body h5{color:var(--navy);margin:14px 0 6px;}
.ftc-body hr.stars{border:none;text-align:center;margin:14px 0;color:var(--ink-soft);letter-spacing:.3em;} .ftc-body hr.stars{display:none !important;}
.ftc-body .shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin:10px 0;}
.ftc-body .shots figure{margin:0;} .ftc-body .shots a{display:flex;align-items:center;justify-content:center;background:#F6F7FB;border:1px solid var(--line);border-radius:8px;padding:6px;height:160px;}
.ftc-body .shots img{max-width:100%;max-height:100%;object-fit:contain;} .ftc-body .shots figcaption{font-size:13px;color:var(--ink-soft);text-align:center;}
.ftc-body a.ft-lesson-link{display:inline-block;background:var(--navy);color:#fff;padding:8px 14px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;}
.ftc-body a.ft-lesson-link:hover{background:var(--gold-btn-hover);color:var(--gold-btn-ink);}
.ftc-body .canva-frame{position:relative;width:100%;height:0;padding-top:56.25%;overflow:hidden;border-radius:8px;background:#161829;}
.ftc-body .canva-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:none;}
/* dashboard: every lesson on one timeline row */
.step-timeline{flex-wrap:nowrap;}
.step-timeline .step-circle{width:38px;height:38px;font-size:14px;}
.step-timeline .step-dash{flex:1 1 8px;min-width:6px;width:auto;}
@media (max-width:900px){ .step-timeline{flex-wrap:wrap;row-gap:10px;} }
.ft-open-days{padding:22px 26px;margin-bottom:18px;font-size:16px;}
.ft-open-days h3{margin:0 0 6px;color:var(--navy);font-size:24px;}
.ft-open-days .ft-od-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0;}
.ft-open-days select{font:inherit;font-size:16.5px;font-weight:700;padding:8px 12px;border-radius:8px;border:2px solid #3B4A8C;}
/* (auto-fit: the lessons stretch across the whole screen, no empty slots at the end) */
.ft-od-days{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:10px;}
.ft-od-day,.ft-od-day b{overflow-wrap:normal;word-break:normal;hyphens:none;}
.ft-od-day{display:flex;gap:10px;align-items:flex-start;border:2px solid var(--line);border-radius:12px;padding:14px 14px;font-size:16px;background:#fff;cursor:pointer;min-height:64px;}
.ft-od-day input[type=checkbox]{width:18px;height:18px;margin-top:2px;flex:0 0 auto;}
.ft-od-day.on{border-color:var(--orange);background:#FFF6EC;}
.ft-od-day.nocontent{opacity:.55;}
.ft-od-one{margin-top:16px;border-top:1px solid var(--line);padding-top:12px;}
.ft-od-one h4{margin:0 0 6px;font-size:18px;}
.module-finish-btn.ft-video-locked{opacity:.6;cursor:not-allowed;}
/* the progress band (Program complete, Lessons finished, feedback) sits below the lesson cards */
.dash-layout > .dash-side{order:1;}
/* (the footer: the copyright alone) */
body.one-screen #app > .footer-note::before{content:var(--lsh-copyright) !important;}
/* the band's tiles (Program complete, Lessons finished, Ranking, Batch Sheet, Tests today …): a blue-to-gold gradient grid */
body .dash-side .dash-side-inner > .card{background:linear-gradient(135deg,#1B2452 0%,#2A4594 55%,#C9A227 88%,#E8C766 100%) !important;border:1px solid rgba(240,192,138,.55) !important;box-shadow:0 6px 16px rgba(10,14,40,.28) !important;}
body .dash-side .dash-side-inner > .card:hover{border-color:#F0C08A !important;}
.topics-modal-list .tm-pages{font-size:11.5px;font-weight:700;color:var(--ink-soft);margin-left:6px;white-space:nowrap;}
.ft-od-day b{display:block;color:var(--navy);font-weight:800;}
/* pop-out viewer (same as the LSH Training Portal's Recorded Lectures) */
#lecture-viewer-pane{position:fixed;right:24px;bottom:24px;width:380px;max-width:calc(100vw - 48px);height:250px;max-height:calc(100vh - 48px);background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,.35);display:none;flex-direction:column;z-index:3000;overflow:hidden;}
#lecture-viewer-pane.open{display:flex;}
body.lv-dragging iframe{pointer-events:none;}
body.lv-dragging{user-select:none;}
#lecture-viewer-header{background:#161829;color:#fff;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;cursor:move;user-select:none;flex-shrink:0;border-bottom:2px solid #dc2626;}
#lecture-viewer-meet{font-size:11.5px;font-weight:700;color:#FFD9A8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:12px;flex-shrink:1;min-width:0;}
#lecture-viewer-title{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:12px;}
#lecture-viewer-actions{display:flex;gap:6px;flex-shrink:0;align-items:center;}
#lecture-viewer-tabs{display:flex;gap:6px;margin:0 auto 0 4px;flex-shrink:0;} #lecture-viewer-tabs:empty{display:none;}
#lecture-viewer-tabs button{background:transparent;border:1px solid rgba(255,255,255,.4);color:#fff;font:700 12px/1 inherit;border-radius:999px;padding:5px 11px;cursor:pointer;}
#lecture-viewer-tabs button.on{background:var(--gold-btn);border-color:#e0a43a;color:var(--gold-btn-ink);}
#lecture-viewer-open-link, #lecture-viewer-fullscreen, #lecture-viewer-close{background:transparent;border:1px solid rgba(255,255,255,.4);color:#fff;font-size:12px;font-weight:700;font-family:inherit;border-radius:5px;padding:4px 8px;cursor:pointer;text-decoration:none;line-height:1.4;display:inline-block;}
#lecture-viewer-open-link:hover, #lecture-viewer-fullscreen:hover{background:rgba(255,255,255,.15);}
#lecture-viewer-close:hover{background:#dc2626;border-color:#dc2626;}
#lecture-viewer-body{flex:1;position:relative;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;}
#lecture-viewer-frame-holder{display:contents;}
#lecture-viewer-body iframe{width:100%;height:100%;border:none;background:#fff;}
#lecture-viewer-fallback{padding:40px 24px;text-align:center;font-size:12px;color:#94a3b8;}
#lecture-viewer-fallback a{color:#dc2626;font-weight:700;}
`; document.head.appendChild(s); })();

const FT_IS_AUDIENCE = typeof PV_IS_AUDIENCE !== "undefined" && PV_IS_AUDIENCE;

/* ---------- 1. one slide per curriculum section ---------- */
/* Topic dividers, as in the EA/PA and CM courses: in a lesson rebuilt from its deck (one slide per deck
   page), each topic opens with a divider slide (the lesson · Topic N of M · the topic's title). A topic
   starts at the page with that id (page ids stay put when pages are added). A lesson that is one Canva
   deck has no dividers: the deck has its own title page. */
const FT_TOPICS = {
  1: [["v002", "Objective, Agenda & Introduction"], ["v020", "Kickstart Your Legal VA Career"], ["v021", "Legal Practice and Virtual Assistants"],
      ["v025", "Overview of Tasks and Roles"],
      ["v036", "Types of Law Firms"], ["v134", "Tips to Stand Out as a Legal VA"]],
  2: [["v002", "Objectives & Agenda"], ["v004", "Inbound Calls: Caller Roles"], ["v007", "Inbound Call Best Practices"],
      ["v024", "Outbound Calls"], ["v027", "Client Contact Calls"], ["v030", "Invoice Follow-Up Calls"], ["v036", "Provider Calls"],
      ["v040", "Calls to Adjusters"], ["v045", "Court Calls"], ["v048", "Calls to Opposing Counsel"], ["v053", "Outbound Caller Best Practices"]],
  3: [["v002", "Introduction & the Case Stages"], ["v004", "Intake Specialist"], ["v007", "Claims Specialist"],
      ["v010", "Client Communication Specialist"], ["v012", "Medical Records Specialist"], ["v014", "Demand Drafter"],
      ["v017", "Lien Negotiator"], ["v020", "Litigation"], ["v021", "Receptionist, Calendar Management, Appointment Setter & Scheduler"]],
  4: [["v002", "Introduction & Common Reception Tasks"], ["v008", "Handling Callers: Leads, Clients, Sales, Opposing Counsel, Providers, Courts, Insurers & Others"],
      ["v028", "Mass Tort Calls, Authorization & Call Routing"], ["v034", "Receptionist Best Practices"], ["v048", "Payment Calls"],
      ["v051", "Routing Calls: Transfers & Conference Calls"]],
  5: [["v002", "Objective, Agenda & Introduction"], ["v006", "Calendars, Tools & Features"], ["v009", "Calendar Organization & Setup"],
      ["v022", "Scheduling Best Practices"], ["v027", "Advanced Calendar Techniques"], ["v030", "Time Management Strategies"],
      ["v035", "Troubleshooting Common Calendar Challenges"], ["v038", "Advance Schedule Management"], ["v043", "Conclusion: Mastering Calendar Management"]],
  6: [["v002", "Table of Contents & Introduction"], ["v007", "Requirements of a Good Intake System"], ["v011", "Lead Call Flow & Required Information"],
      ["v018", "Checklist of Documents & Sample Intake Form"], ["v030", "Documents to Support the Claim"], ["v043", "Conflict Awareness During Intake"],
      ["v054", "Intake Red Flags"], ["v056", "Intake Specialist Best Practices"], ["v064", "The Intake Packet"],
      ["v097", "Fee Arrangements"], ["v102", "Consultation Scheduling & Wrap-Up"]],
  8: [["v002", "Objective, Agenda & Introduction"], ["v006", "Protecting Sensitive Information (PHI, HIPAA & State Laws)"],
      ["v020", "Medical Records Request"], ["v028", "Checklist for Requesting Bills and Records"],
      ["v038", "Drafting, Sending & Following Up on Requests"], ["v044", "Documentation & the Request Letter"],
      ["v049", "Lien Balance Verification"]],
  7: [["v002", "Objective, Introduction & Workflow"], ["v005", "Determination of Coverages & Opening a Claim"], ["v013", "Claim Filing"],
      ["v021", "Letter of Representation"], ["v034", "Insurance Disclosure & Declarations Pages"], ["v043", "Understanding Coverages"],
      ["v047", "Policies & Limits"], ["v053", "Understanding Liability"], ["v074", "Liability and Coverage & Wrap-Up"]]
};
// the day's topics that are in it: [{h, at: index of the topic's first page}]
function ftTopics(d){
  const ids = (d.sections||[]).map(x=>x.id);
  return (FT_TOPICS[d.id]||[]).map(([id, h])=>({h, at: ids.indexOf(id)})).filter(t=>t.at >= 0).sort((a, b)=>a.at - b.at);
}
window.buildDaySlides = function(d){
  const topics = ftTopics(d), out = [];
  (d.sections||[]).forEach((x, i)=>{
    const k = topics.findIndex(t=>t.at === i);
    if(k >= 0) out.push({type:"ftDivider", topic:k, before:i});
    out.push({type:"ftSection", index:i});
  });
  return out;
};
const __ftSlideTitle = window.daySlideTitle;
window.daySlideTitle = function(d, slide){
  if(slide && slide.type==="ftDivider") return `Topic ${slide.topic+1}: ${ftTopics(d)[slide.topic].h}`;
  return slide && slide.type==="ftSection" ? d.sections[slide.index].h : __ftSlideTitle(d, slide);
};
const __ftSlideContent = window.renderDaySlideContent;
window.renderDaySlideContent = function(d, slide, idx){
  if(slide && slide.type==="ftDivider"){
    const topics = ftTopics(d), t = topics[slide.topic];
    return `
    <div class="topic-divider">
      <div class="td-kicker">${esc(ftLabel(d))} &middot; ${esc(d.title)}</div>
      <div class="td-num">Topic ${slide.topic+1} of ${topics.length}</div>
      <h2 class="td-title">${esc(t.h)}</h2>
    </div>`;
  }
  if(!slide || slide.type!=="ftSection") return __ftSlideContent(d, slide, idx);
  const sec = d.sections[slide.index];
  const sep = `<div class="topic-separator">${esc(d.title)}${d.sections.length>1 ? ` &middot; PART ${slide.index+1} OF ${d.sections.length}` : ""}</div>`;
  // A deck page shown as its own image (build/slides/image_lesson.py) carries its own title: the page alone.
  if(/^\s*<div class="cs cs-pages"/.test(sec.html)) return `
    <div class="card lesson-card ft-section ft-page" data-part="1"><div class="ft-body">${sec.html}</div></div>`;
  // A deck (or the word game) is the whole slide: no big heading, and it's sized to fit the slide.
  if(/^\s*<div class="canva-frame"/.test(sec.html)) return `
    <div class="card lesson-card ft-section ft-deck" data-part="1">${sep}<div class="ft-body">${sec.html}</div></div>`;
  return `
    ${sep}
    <div class="card lesson-card ft-section" data-part="1">
      <h4><span class="lnum">${String(slide.index+1).padStart(2,"0")}</span>${esc(sec.h)}</h4>
      <div class="ft-body">${sec.html}</div>
    </div>`;
};
/* Saved places are slide positions, and before the dividers a slide was a page. So each trainee's
   "resume here" (lastSlide) and "furthest reached" (slideProgress) move once, per day, to the same page.
   Each of the two saved objects records which days it already holds in the new layout (its "_ftTopics"
   list), so the positions and that marker are always saved, synced and restored together (e.g. an older
   copy restored from the cloud is moved again, a moved one never twice). */
function ftMoveToDividers(){
  let changed = false;
  for(const [key, field] of [["last-slide", "lastSlide"], ["slide-progress", "slideProgress"]]){
    const obj = state[field] = (state[field] && typeof state[field]==="object") ? state[field] : {};
    const done = Array.isArray(obj._ftTopics) ? obj._ftTopics : [];
    let mine = false;
    for(const d of DAYS){
      if(!ftTopics(d).length || done.includes(d.id)) continue;
      const at = obj[d.id];
      if(typeof at==="number" && at > 0){
        const i = buildDaySlides(d).findIndex(x=>x.type==="ftSection" && x.index===at);
        if(i >= 0) obj[d.id] = i;
      }
      done.push(d.id); mine = true;
    }
    if(mine){ obj._ftTopics = done; storeSet(key, obj); changed = true; }
  }
  return changed;
}
// Saved progress is loaded (and migrateDayOrder runs) when the page starts, which can be before this file
// loads, and again after signing in or a cloud restore: move it now if it's loaded, and after every load.
const __ftMigrateDayOrder = window.migrateDayOrder;
window.migrateDayOrder = async function(){
  if(typeof __ftMigrateDayOrder === "function") await __ftMigrateDayOrder.apply(this, arguments);
  ftMoveToDividers();
};
if(state.dayOrderMigrated !== undefined) ftMoveToDividers();
// "Before you start": the day's sections as the curriculum lists them (no objectives, quiz or timing).
window.renderDayIntro = function(d){
  return `
    <div class="lesson-stage day-intro">
      <div class="lesson-slide"><div class="card lesson-card">
        <div class="di-kicker">${ftLabel(d)} · Before you start</div>
        <h2>${esc(d.heading || d.title)}</h2>
        <div class="di-grid" style="grid-template-columns:1fr;">
          <div class="di-box"><b>🗺 What this lesson covers</b><ol class="di-topics">${(ftTopics(d).length ? ftTopics(d) : d.sections).map(x=>`<li>${esc(x.h)}</li>`).join("")}</ol></div>
        </div>
      </div></div>
      <div class="slide-nav"><button class="btn btn-ghost" onclick="goto('modules')">← 📚 Dashboard</button><span class="slide-counter">${ftTopics(d).length ? `${ftTopics(d).length} topics · ${d.sections.length} pages` : `${d.sections.length} parts`}</span><button class="btn btn-primary" onclick="startDayFromIntro(${d.id})">Start lesson →</button></div>
    </div>`;
};
const __ftRenderDay = window.renderDay;
window.renderDay = function(id){
  const d = DAYS.find(x=>x.id===id);
  if(!d) return __ftRenderDay(id);
  const head = `<a class="back-link" onclick="goto('modules')">&larr; Back to Dashboard</a>`;
  if(!dayUnlocked(id)){
    return `${head}
      <div class="card ft-empty-day">
        <div style="font-size:34px;margin-bottom:10px;">🔒</div>
        <h2 style="color:var(--navy);margin:0 0 8px;">${esc(ftName(id))} is locked</h2>
        <p style="color:var(--ink-soft);font-size:14px;">${esc(dayLockReason(id))}</p>
        <button class="btn btn-primary" style="margin-top:14px;" onclick="goto('modules')">Back to Dashboard</button>
      </div>`;
  }
  if(!d.sections.length){
    return `${head}
      <div class="card ft-empty-day">
        <div style="font-size:34px;margin-bottom:10px;">🗂</div>
        <h2 style="color:var(--navy);margin:0 0 8px;">${esc(d.heading)}</h2>
        <p style="color:var(--ink-soft);font-size:14px;">This lesson's deck hasn't been added to the platform yet.</p>
      </div>`;
  }
  // this program's lessons have no Knowledge Check: a saved or linked quiz view opens the slides instead
  if(state.dayViewMode === "knowledgeCheck" && !(d.quiz||[]).length) state.dayViewMode = "slides";
  return __ftRenderDay(id);
};

/* ---------- 2. facilitator's notes (trainer only) ---------- */
const FT = {notes:null, loading:null, tried:false, cookie:null};
function ftTrainerView(){ return !!state.isAdmin && !state.adminPreview && !FT_IS_AUDIENCE; }
// A sample task in the notes kept current (Day 8's SA demo task): <span class="ft-live-date"> becomes today's date
// (mm/dd/yyyy, Pacific) and <span class="ft-live-batch"> the Batch ID of a batch on its Day 8 today (B + the MMDDYY
// of the Monday a week before this one)
function ftLiveNotes(slots){
  const p = n=>String(n).padStart(2, "0"), parts = {};
  try{ new Intl.DateTimeFormat("en-US", {timeZone:"America/Los_Angeles", year:"numeric", month:"2-digit", day:"2-digit"}).formatToParts(new Date()).forEach(x=>{ parts[x.type] = x.value; }); }catch(err){}
  const now = parts.year ? new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day)) : new Date();
  const mon = new Date(now.getTime() - (((now.getUTCDay() + 6) % 7) + 7) * 864e5);
  const date = `${p(now.getUTCMonth() + 1)}/${p(now.getUTCDate())}/${now.getUTCFullYear()}`, batch = `B${p(mon.getUTCMonth() + 1)}${p(mon.getUTCDate())}${p(mon.getUTCFullYear() % 100)}`;
  Object.keys(slots).forEach(k=>{ if(typeof slots[k] === "string") slots[k] = slots[k]
    .replace(/(<span class="ft-live-date">)[^<]*(<\/span>)/g, `$1${date}$2`).replace(/(<span class="ft-live-batch">)[^<]*(<\/span>)/g, `$1${batch}$2`); });
  return slots;
}
function ftLoadNotes(){
  if(FT.notes) return Promise.resolve(FT.notes);
  if(FT.loading) return FT.loading;
  FT.tried = true;
  FT.loading = fetch("/trainer/notes.json", {cache:"no-store", headers: state.adminToken ? {Authorization: "Bearer " + state.adminToken} : {}})
    .then(r=>r.ok ? r.json() : null)
    .then(j=>{ FT.notes = j ? ftLiveNotes(j.slots || {}) : null; FT.loading = null; return FT.notes; })
    .catch(()=>{ FT.loading = null; return null; });
  return FT.loading;
}
// (the day deck's 🧑‍🏫 Facilitator notes drawer says which: still loading, or the notes couldn't be read)
window.ftNotesState = () => FT.notes ? "ok" : FT.loading ? "loading" : FT.tried ? "failed" : "loading";
// Trainer-only screenshots load as <img>, which can't send the token: keep it in a cookie scoped to /trainer.
function ftSyncTrainerCookie(){
  const want = state.isAdmin && state.adminToken ? state.adminToken : "";
  if(FT.cookie === want) return;
  FT.cookie = want;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = want ? `ft_admin=${encodeURIComponent(want)}; path=/trainer; max-age=43200; SameSite=Strict${secure}` : `ft_admin=; path=/trainer; max-age=0; SameSite=Strict${secure}`;
}
function ftFillSlots(){
  ftSyncTrainerCookie();
  const on = ftTrainerView();
  if(on && !FT.notes && !FT.tried){ ftLoadNotes().then(n=>{ if(n) ftFillSlots(); }); }
  document.querySelectorAll(".trainer-slot").forEach(el=>{
    const html = on && FT.notes ? (FT.notes[el.getAttribute("data-slot")] || "") : "";
    if(el.innerHTML !== html) el.innerHTML = html;
    // a trainer's note right under a resource card (the 🎬 Recorded Lecture and its Facilitator Training Deck link)
    // goes inside that card, as one card (not on a day deck's slide: there the notes open in a drawer beside it,
    // js/ft-day-decks.js, and the slide is laid out as the trainee's)
    const prev = el.previousElementSibling, card = prev && prev.matches(".cards") && !el.closest(".ftdd-slides") ? prev.querySelector(":scope > .res-card:last-child") : null;
    if(html && card && !card.contains(el)){
      el.classList.add("trainer-slot-in"); card.appendChild(el);
      el.addEventListener("click", ev => ev.stopPropagation()); el.addEventListener("keydown", ev => ev.stopPropagation());
    }
  });
  if(window.FTDayDecks && FTDayDecks.notesPaint) FTDayDecks.notesPaint();
}
const __ftAfterRender = window.afterRender;
window.afterRender = function(){
  const r = __ftAfterRender.apply(this, arguments);
  try{ ftFillSlots(); }catch(e){}
  // The open days are needed as soon as someone is signed in (the first check can run before sign-in).
  if(!state.ftOpenDays && !FT.odLoading && (state.traineeId || state.isAdmin) && !FT_IS_AUDIENCE){
    FT.odLoading = true;
    ftLoadOpenDays().then(()=>{ FT.odLoading = false; if(["dashboard","day"].includes(state.view)) render(); });
  }
  return r;
};
const __ftAdminLogout = window.adminLogout;
if(typeof __ftAdminLogout === "function") window.adminLogout = function(){ FT.notes = null; FT.tried = false; FTS_SCRIPT.data = null; FTS_SCRIPT.tried = false; FTC.data = null; FTC.failed = false; return __ftAdminLogout.apply(this, arguments); };
const __ftOpenAdmin = window.openAdmin;
if(typeof __ftOpenAdmin === "function") window.openAdmin = function(){ FT.tried = false; FTS_SCRIPT.tried = false; return __ftOpenAdmin.apply(this, arguments); };
/* Presenter view: the deck's page-by-page script, in the EA/PA format.
   trainer/scripts.json (trainer-only, like the notes) = {"<lesson id>": {"pages": [
     {"title": "…", "on": "what is on this page", "why": "① the why", "talk": "② talk it through",
      "walk": ["③ step", …], "ask": "④ ask the room / your turn", "scenario": "🎬 (optional)"}, …]}}
   The deck is one Canva embed, so the trainer steps through its pages here (← Page / Page →)
   alongside the deck. The facilitator's notes for the part follow as the Trainer note. */
const FTS_SCRIPT = {data:null, loading:null, tried:false, page:{}};
function ftLoadScripts(){
  if(FTS_SCRIPT.data) return Promise.resolve(FTS_SCRIPT.data);
  if(FTS_SCRIPT.loading) return FTS_SCRIPT.loading;
  FTS_SCRIPT.tried = true;
  FTS_SCRIPT.loading = fetch("/trainer/scripts.json", {cache:"no-store", headers: state.adminToken ? {Authorization: "Bearer " + state.adminToken} : {}})
    .then(r=>r.ok ? r.json() : null)
    .then(j=>{ FTS_SCRIPT.data = j || null; FTS_SCRIPT.loading = null; return FTS_SCRIPT.data; })
    .catch(()=>{ FTS_SCRIPT.loading = null; return null; });
  return FTS_SCRIPT.loading;
}
// A lesson rebuilt from its deck (build/slides/make_scripts.py) has one script per slide:
// {"sections": {"<section id>": {on, why, talk, walk, ask, scenario}}}. Headings in the notes (lines
// ending in ":") are shown in bold, the other walk-through lines as bullets.
function ftScriptLines(lines, bullets){
  return (lines || []).filter(Boolean).map(t=>/:\s*$|[–-] Speaker[’']s Notes$/.test(t) && t.length <= 90
    ? `<span class="fts-h">${esc(t)}</span>` : bullets ? `<span class="fts-li">${esc(t)}</span>` : `<span class="fts-p">${esc(t)}</span>`).join("");
}
function ftSectionScript(d, sec, sc){
  const i = d.sections.indexOf(sec), last = i === d.sections.length - 1;
  const row = (k, v)=> v ? `<div class="script-row"><b>${k}</b><p>${esc(v)}</p></div>` : "";
  const talk = (sc.talk || "").split("\n"), walk = sc.walk || [];
  return `<div class="pn">
      ${sc.on ? `<div class="pn-on"><b>On this page</b><p>${esc(sc.on)}</p></div>` : ""}
      <div class="script-block"><div class="script-head"><span>🎙 Script — read aloud</span></div>
        ${row("① The why", sc.why)}
        ${talk.filter(Boolean).length ? `<div class="script-row"><b>② Talk it through</b><div class="fts">${ftScriptLines(talk, false)}</div></div>` : ""}
        ${walk.length ? `<div class="script-row"><b>③ Walk through it</b><div class="fts">${ftScriptLines(walk, true)}</div></div>` : ""}
        ${row(last ? "④ Your turn" : "④ Ask the room", sc.ask)}
      </div>
      ${sc.scenario ? `<div class="pn-scen"><b>🎬 Scenario</b><p>${esc(sc.scenario)}</p></div>` : ""}
    </div>`;
}
function ftScriptHtml(d, sec){
  const deck = (FTS_SCRIPT.data || {})[String(d.id)];
  const sc = deck && deck.sections && deck.sections[sec.id];
  if(sc) return ftSectionScript(d, sec, sc);
  if(FTS_SCRIPT.loading && /^<div class="cs"/.test(sec.html)) return `<p class="pv-empty">Loading the script…</p>`;
  const pages = deck && sec.id === "deck" ? (deck.pages || []) : [];
  if(!pages.length){
    if(sec.id !== "deck") return "";
    return `<p class="pv-empty">${FTS_SCRIPT.data || FTS_SCRIPT.tried ? "The page-by-page script for this deck isn’t written yet." : "Loading the script…"}</p>`;
  }
  const i = Math.max(0, Math.min(FTS_SCRIPT.page[d.id] || 0, pages.length - 1)), pg = pages[i], last = i === pages.length - 1;
  const row = (k, v)=> v ? `<div class="script-row"><b>${k}</b><p>${esc(v)}</p></div>` : "";
  const walk = (pg.walk || []).filter(Boolean);
  return `<div class="ft-pg-nav"><button class="btn btn-ghost btn-sm" onclick="ftScriptPage(${d.id},-1)" ${i===0?"disabled":""}>← Page</button>
      <b>Page ${i+1} of ${pages.length}${pg.title ? ` · ${esc(pg.title)}` : ""}</b>
      <button class="btn btn-ghost btn-sm" onclick="ftScriptPage(${d.id},1)" ${last?"disabled":""}>Page →</button></div>
    <div class="pn">
      ${pg.on ? `<div class="pn-on"><b>On this page</b><p>${esc(pg.on)}</p></div>` : ""}
      <div class="script-block"><div class="script-head"><span>🎙 Script — read aloud · page ${i+1} of ${pages.length}</span></div>
        ${row("① The why", pg.why)}
        ${row("② Talk it through", pg.talk)}
        ${walk.length ? `<div class="script-row"><b>③ Walk through it</b><p>${walk.map(esc).join("<br>")}</p></div>` : ""}
        ${row(last ? "④ Your turn" : "④ Ask the room", pg.ask)}
      </div>
      ${pg.scenario ? `<div class="pn-scen"><b>🎬 Scenario</b><p>${esc(pg.scenario)}</p></div>` : ""}
    </div>`;
}
window.ftScriptPage = function(id, delta){
  const deck = (FTS_SCRIPT.data || {})[String(id)], n = deck && deck.pages ? deck.pages.length : 0;
  FTS_SCRIPT.page[id] = Math.max(0, Math.min((FTS_SCRIPT.page[id] || 0) + delta, n - 1));
  const d = DAYS.find(x=>x.id===id), cu = document.getElementById("pvCues");
  if(!d || !cu) return;
  const slides = buildDaySlides(d), slide = slides[state.lessonSlide || 0];
  cu.innerHTML = presenterCues(d, slide); cu.parentElement.scrollTop = 0;
};
const __ftCues = window.presenterCues;
window.presenterCues = function(d, slide){
  if(slide && slide.type==="ftDivider"){
    const topics = ftTopics(d), t = topics[slide.topic], end = topics[slide.topic+1] ? topics[slide.topic+1].at : d.sections.length;
    return `<h3>Topic ${slide.topic+1} of ${topics.length}: ${esc(t.h)}</h3><p>Name the topic, then move on to its first page (${end - t.at} page${end - t.at === 1 ? "" : "s"}, from “${esc(d.sections[t.at].h)}”).</p>`;
  }
  if(!slide || slide.type!=="ftSection") return __ftCues(d, slide);
  const sec = d.sections[slide.index];
  const keys = [...sec.html.matchAll(/data-slot="([^"]+)"/g)].map(m=>m[1]);
  const refresh = ()=>{ const cu = document.getElementById("pvCues"); if(cu && state.presenting){ cu.innerHTML = presenterCues(d, slide); } };
  if(!FT.notes && !FT.tried){ ftLoadNotes().then(n=>{ if(n) refresh(); }); }
  if(!FTS_SCRIPT.data && !FTS_SCRIPT.tried){ ftLoadScripts().then(j=>{ if(j) refresh(); }); }
  const notes = keys.map(k=>(FT.notes && FT.notes[k]) || "").join("");
  const script = ftScriptHtml(d, sec);
  const trainer = notes ? `<div class="pn-on ft-tnote"><b>Trainer note</b>${notes}</div>` : "";
  const empty = FT.notes || FT.tried ? "No facilitator’s notes for this part." : "Loading the facilitator’s notes…";
  return `<h3>${esc(sec.h)}</h3>` + (script || trainer ? script + trainer : `<p class="pv-empty">${empty}</p>`);
};
(function(){ const st = document.createElement("style"); st.textContent = `
.ft-pg-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;padding:8px 10px;background:#F3F5FA;border-radius:10px;}
.ft-pg-nav b{font-size:13px;color:var(--navy);text-align:center;flex:1;min-width:0;}
.ft-tnote{margin-top:12px;} .ft-tnote p, .ft-tnote li{font-size:13.5px;}
.fts{font-size:13px;line-height:1.5;} .fts span{display:block;margin:2px 0;}
.fts .fts-h{font-weight:700;color:var(--navy);margin-top:6px;} .fts .fts-h:first-child{margin-top:0;}
.fts .fts-li{position:relative;padding-left:14px;} .fts .fts-li::before{content:"•";position:absolute;left:2px;color:var(--orange-deep);}`; document.head.appendChild(st); })();

/* Presenter view console: on a Canva deck step, the preview area becomes a button that brings the
   slides window to the front. The preview itself is a locked copy (clicks there can't reach the room),
   and Canva doesn't let another page turn its deck, so the deck is turned in the slides window. */
function ftDeckConsole(){
  const box = document.getElementById("pvMirror");
  if(!box || !state.presenting) return;
  const d = DAYS.find(x=>x.id===state.dayId), slides = d ? buildDaySlides(d) : [], slide = slides[state.lessonSlide||0];
  const sec = slide && slide.type==="ftSection" ? d.sections[slide.index] : null;
  const isDeck = !!(sec && /class="canva-frame"/.test(sec.html));
  let btn = document.getElementById("ftDeckGo");
  if(!isDeck){ if(btn) btn.remove(); return; }
  const canva = /canva\.com\/design\//.test(sec.html), kind = canva ? "deck" : "game";
  if(btn && btn.dataset.kind === kind) return;
  if(btn) btn.remove();
  btn = document.createElement("button");
  btn.type = "button"; btn.id = "ftDeckGo"; btn.className = "ft-deck-go"; btn.dataset.kind = kind;
  btn.innerHTML = canva
    ? `<b>🎞 Turn the deck’s pages</b><span>Click here to bring the slides window to the front, then click the deck and use ← → (or Canva’s arrows).</span>`
    : `<b>🎮 Run it in the slides window</b><span>Click here to bring the slides window to the front, then click inside it to play.</span>`;
  btn.onclick = ftFocusSlides;
  box.appendChild(btn);
}
window.ftFocusSlides = function(){
  // window.focus() on another window is often ignored by the browser. Opening the window by its name
  // from this click (with no address, so the deck doesn't reload) is what brings it to the front.
  let w = null;
  try{ if(typeof PV !== "undefined" && PV.win && !PV.win.closed){ w = window.open("", "lshAudience"); } }catch(e){}
  if(w){ try{ w.focus(); }catch(e){} if(typeof PV !== "undefined") PV.win = w; setTimeout(ftFocusCheck, 400); return; }
  if(typeof presenterReopen === "function") presenterReopen();
};
// If this tab still has focus, the browser kept the slides window behind: say how to get there.
function ftFocusCheck(){
  const btn = document.getElementById("ftDeckGo");
  if(!btn || !document.hasFocus()) return;
  const sp = btn.querySelector("span");
  if(sp) sp.innerHTML = "Your browser kept this tab in front. Switch to the <b>LSH Slides</b> window yourself (<b>Alt+Tab</b>, or <b>Cmd+`</b> on a Mac), click the deck, then use ← →.";
}
const __ftPvRefresh = window.presenterRefresh;
if(typeof __ftPvRefresh === "function") window.presenterRefresh = function(){ const r = __ftPvRefresh.apply(this, arguments); try{ ftDeckConsole(); }catch(e){} return r; };
const __ftAfterRender2 = window.afterRender;
window.afterRender = function(){ const r = __ftAfterRender2.apply(this, arguments); try{ ftDeckConsole(); }catch(e){} return r; };
(function(){ const st = document.createElement("style"); st.textContent = `
.ft-deck-go{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;border:0;border-radius:12px;background:#141833;color:#fff;font:inherit;text-align:center;cursor:pointer;}
.ft-deck-go b{font-family:'Fraunces',Georgia,serif;font-size:22px;color:var(--gold-text);}
.ft-deck-go span{font-size:14px;line-height:1.5;max-width:420px;opacity:.9;}
.ft-deck-go:hover{background:#1F2440;} .ft-deck-go:hover b{text-decoration:underline;}
.ft-deck-go:focus-visible{outline:3px solid #F0C08A;outline-offset:-3px;}`; document.head.appendChild(st); })();

/* ---------- 3. days open when the trainer opens them ----------
   settings:opendays = {all:[day ids], batches:{"<batch key>":[day ids]}} */
state.ftOpenDays = null;
/* A batch is keyed in its one form (canonicalBatch, index.html): B102826, B10282026 and B10282026-LSHTRAINEE-004 are
   one batch, so a lesson the trainer opens for B102826 opens for every trainee of it, whichever form their record carries.
   (Keyed by the text as typed before, a trainee whose record held an older form never saw the lessons opened for the batch.) */
function ftBatchKey(b){
  const c = typeof canonicalBatch === "function" ? canonicalBatch(b) : "";
  return String(c || b || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
// a saved {"<batch key>": [ids]} with keys saved in older forms merged into the batch's one key
function ftMergeBatchKeys(m){
  const out = {};
  Object.keys(m || {}).forEach(k => { const c = ftBatchKey(k) || k; out[c] = [...new Set([].concat(out[c] || [], m[k] || []).map(Number))].sort((a, b) => a - b); });
  return out;
}
function ftOpenFor(batch){
  const o = state.ftOpenDays || {};
  return new Set([].concat(o.all || [], (o.batches || {})[ftBatchKey(batch)] || []).map(Number));
}
let ftOpenDaysAt = 0;   // when the open lessons were last read (see ftRefreshOpenDays)
async function ftLoadOpenDays(){
  ftOpenDaysAt = Date.now();
  // Both settings in one request (/api/storage/get-many).
  // and, for a trainee, the AI discussion videos they asked for and the ones their trainer approved
  const me = state.traineeId && !state.isAdmin && !state.adminPreview ? state.traineeId : null;
  // (and Day 1's steps, js/ft-day1-flow.js: settings:day1steps, and every other day's, js/ft-day-locks.js: settings:daysteps,
  // in the same request)
  const [v, vv, d1, ds, vr, va] = await sharedGetMany(["settings:opendays", "settings:openvideos", "settings:day1steps", "settings:daysteps"].concat(me ? ["videoreq:" + me, "videoaccess:" + me] : []));
  // Nothing back (the server didn't answer: offline, or Cloudflare's request limit): everything already read stands until
  // the next check — the open lessons, and the days' steps too (a blip must neither lock a day nor switch the locks off)
  if(v == null && vv == null && d1 == null && ds == null && state.ftOpenDays) return false;
  const dsnext = (ds && typeof ds === "object") ? {all: ds.all || {}, batches: ds.batches || {}, sched: ds.sched || {all: {}, batches: {}}, times: ds.times || {}, legacy: ds.legacy || null, rows: ds.rows || {}} : {all: {}, batches: {}, sched: {all: {}, batches: {}}, times: {}};
  const dschanged = JSON.stringify(dsnext) !== JSON.stringify(state.ftDaySteps); state.ftDaySteps = dsnext;
  const d1next = (d1 && typeof d1 === "object") ? {all: Number(d1.all) || 0, batches: d1.batches || {}} : {all: 0, batches: {}};
  const d1changed = JSON.stringify(d1next) !== JSON.stringify(state.ftDay1Steps); state.ftDay1Steps = d1next;
  if(me){
    const req = (vr && vr.lessons) || {}, acc = (va && va.lessons) || {};
    const was = JSON.stringify([state.ftVideoReq, state.ftVideoAccess]);
    state.ftVideoReq = req; state.ftVideoAccess = acc;
    if(was !== JSON.stringify([req, acc]) && (v != null || vv != null)) state.ftVideosChanged = true;
  }
  const shape = x => (x && typeof x === "object") ? {all: x.all || [], batches: ftMergeBatchKeys(x.batches)} : {all: [], batches: {}};
  const next = shape(v), nextV = shape(vv);
  const changed = d1changed || dschanged || JSON.stringify(next) !== JSON.stringify(state.ftOpenDays) || JSON.stringify(nextV) !== JSON.stringify(state.ftOpenVideos) || !!state.ftVideosChanged;
  state.ftVideosChanged = false;
  state.ftOpenDays = next; state.ftOpenVideos = nextV;
  return changed;
}
/* A lesson's ▶ Video Presentation stays locked until a trainer unlocks it (Admin → 📅 Open Lessons → 🎬 Unlock Videos),
   for all batches or one batch: settings:openvideos = {all:[lesson ids], batches:{"<batch key>":[lesson ids]}}. */
state.ftOpenVideos = null;
function ftVideoUnlocked(id){
  if(state.isAdmin || state.adminPreview) return true;
  if((state.ftVideoAccess || {})[String(id)]) return true;   // approved for this trainee (videoaccess:<id>)
  const o = state.ftOpenVideos || {};
  return new Set([].concat(o.all || [], (o.batches || {})[ftBatchKey(state.traineeBatch)] || []).map(Number)).has(Number(id));
}
window.dayUnlocked = function(id){
  id = Number(id);
  const d = DAYS.find(x=>x.id===id); if(!d) return false;
  if(state.isAdmin || state.adminPreview) return true;
  if(!d.sections.length) return false;
  const own = state.progress && state.progress[id];
  if(own && own.done) return true;
  // opened for this one trainee (Admin → 📅 Open Lessons → 👤 Open for one trainee: unlockedDays on their record)
  if((state.adminUnlockedDays || []).map(Number).includes(id)) return true;
  return ftOpenFor(state.traineeBatch).has(id);
};
// A lesson address in a new or duplicated tab (#/day/3): the open lessons load a moment after start-up,
// so wait for them before deciding whether that lesson is locked.
const __ftOpenRoute = window.openRouteFromHash;
window.openRouteFromHash = function(){
  const r = typeof parseRouteHash === "function" ? parseRouteHash() : null;
  if(r && r.view === "day" && !state.isAdmin && !state.ftOpenDays){
    ftLoadOpenDays().then(()=>{ if(!__ftOpenRoute()) goto("dashboard"); }).catch(()=>goto("dashboard"));
    return true;
  }
  return __ftOpenRoute.apply(this, arguments);
};
window.dayLockReason = function(id){
  const d = DAYS.find(x=>x.id===id);
  if(d && !d.sections.length) return `${ftName(id)} hasn't been added to the platform yet.`;
  return `Your trainer opens this lesson when your batch starts it.`;
};
/* A lesson a trainer opens reaches open pages within 3 minutes while the page is in view, on coming back
   to the tab when a check is due, and on going back to the dashboard (unless read in the last minute).
   Nothing is asked while the tab is in the background: every /api/ request counts toward the Cloudflare
   account's request allowance, shared by every LSH site (POLL in index.html; POLL.openDays in the tests). */
const FT_OPEN_DAYS_EVERY = (typeof POLL !== "undefined" && POLL.openDays) || 3 * 60000;
function ftRefreshOpenDays(minAge){
  if(FT_IS_AUDIENCE || !(state.traineeId || state.isAdmin)) return;
  if(document.visibilityState === "hidden") return;
  if(minAge && Date.now() - ftOpenDaysAt < minAge) return;
  ftLoadOpenDays().then(changed=>{ if(changed && ["dashboard","modules","day","daydeck","knowtools","kc","process"].includes(state.view)) render(); });
}
setTimeout(()=>ftRefreshOpenDays(), 300);
setInterval(()=>ftRefreshOpenDays(), FT_OPEN_DAYS_EVERY);
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "visible") ftRefreshOpenDays(FT_OPEN_DAYS_EVERY); });
const __ftGoto = window.goto;
window.goto = function(view){ const r = __ftGoto.apply(this, arguments); if(view==="dashboard") ftRefreshOpenDays(60000); return r; };

/* The pages that list every trainee's sheet (📋 Task Trackers and 📒 Monitoring Sheets in the Admin screen,
   ✍️ Process Questions in its own feature) read them with sharedGetMany, 20 keys to a request (the requests sent together), not one request per key:
   a sheet can be up to about 1 MB, so this keeps each answer from the Worker a sensible size. Values come back
   in the order asked (null when missing). */
async function ftGetMany(keys, per){
  per = per || 20;
  const parts = [];
  for(let i = 0; i < keys.length; i += per) parts.push(keys.slice(i, i + per));
  return [].concat(...await Promise.all(parts.map(p => sharedGetMany(p))));
}

/* Admin → 📅 Open Days */
function ftKnownBatches(){
  const set = new Map();
  (state.adminData || []).forEach(r=>{ const b = String(r.batch||"").trim(); const c = (typeof canonicalBatch === "function" && canonicalBatch(b)) || b; if(b && !set.has(ftBatchKey(b))) set.set(ftBatchKey(b), c); });
  Object.keys((state.ftOpenDays||{}).batches || {}).forEach(k=>{ if(!set.has(k)) set.set(k, (typeof canonicalBatch === "function" && canonicalBatch(k)) || k); });
  return [...set.entries()].sort((a,b)=>a[1].localeCompare(b[1]));
}
function renderFtOpenDays(){
  const batches = ftKnownBatches();
  const sel = state.ftOdBatch || "__all";
  const o = state.ftOpenDays || {all:[], batches:{}};
  const open = new Set((sel==="__all" ? o.all : (o.batches||{})[sel] || []).map(Number));
  const everyone = new Set((o.all||[]).map(Number));
  // (the dark blue banner over the page, as on 📋 Batch Sheet, 🔗 Drive Links and 🧑‍🏫 Graders: js/ft-batch-sheet.js ftBanner)
  const banner = typeof window.ftBanner === "function" ? ftBanner("Open Lessons", sel === "__all" ? "" : sel, "") : "";
  return `${banner}
    <div class="card ft-open-days">
      <h3>📅 Open Lessons</h3>
      <p style="margin:0;color:var(--ink-soft);font-size:14px;">Trainees only see a lesson once it's open for them. Open each lesson when the batch starts it. A lesson opened for <b>All batches</b> is open for everyone.</p>
      <div class="ft-od-row">
        <label for="ftOdBatch"><b>Batch</b></label>
        <select id="ftOdBatch" onchange="ftSetOdBatch(this.value)">
          <option value="__all" ${sel==="__all"?"selected":""}>All batches</option>
          ${batches.map(([k, label])=>`<option value="${esc(k)}" ${sel===k?"selected":""}>${esc(label)}</option>`).join("")}
        </select>
        ${state.adminData ? "" : `<span style="font-size:13px;color:var(--ink-soft);">Loading batches…</span>`}
      </div>
      <div class="ft-od-days">
        ${DAYS.map(d=>{
          const on = open.has(d.id), viaAll = sel!=="__all" && everyone.has(d.id);
          return `<label class="ft-od-day ${on||viaAll?"on":""} ${d.sections.length?"":"nocontent"}">
            <input type="checkbox" ${on||viaAll?"checked":""} ${viaAll||!d.sections.length?"disabled":""} onchange="ftToggleOpenDay(${d.id}, this.checked)">
            <span><b>${esc(d.title)}</b>${viaAll?`<br><i>open for all batches</i>`:""}${d.sections.length?"":`<br><i>no content yet</i>`}</span>
          </label>`;
        }).join("")}
      </div>
      ${renderFtOpenForOne(sel, open, everyone)}
    </div>`;
}
/* 👤 Open for one trainee: a trainee who was absent, or is ahead or behind the batch. The lessons go on the trainee's
   record as unlockedDays (worker.js keeps trainees from writing it); their open page picks it up at its next sync
   (applyAdminUnlocks in index.html) and dayUnlocked() above opens the lesson's day cards. */
function renderFtOpenForOne(sel, open, everyone){
  const people = (state.adminData || []).filter(r => r && r.id && r.approved === true && !r.archived && !r.rejected && (!window.ftActiveTrainee || ftActiveTrainee(r)))
    .filter(r => sel === "__all" || ftBatchKey(r.batch) === sel)
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  const who = people.find(r => r.id === state.ftOdTrainee) || null;
  const mine = new Set(((who && who.unlockedDays) || []).map(Number));
  return `<div class="ft-od-one">
      <h4>👤 Open for one trainee</h4>
      <p style="margin:0 0 8px;color:var(--ink-soft);font-size:13.5px;">For a trainee who was absent, or who is ahead of or behind ${sel === "__all" ? "their batch" : "the batch"}: the lessons ticked here open for that trainee only, on top of what is open for the batch.</p>
      <div class="ft-od-row">
        <label for="ftOdTrainee"><b>Trainee</b></label>
        <select id="ftOdTrainee" onchange="ftSetOdTrainee(this.value)">
          <option value="">${state.adminData ? (people.length ? "Choose a trainee…" : "No approved trainees" + (sel === "__all" ? "" : " in this batch")) : "Loading trainees…"}</option>
          ${people.map(r => `<option value="${esc(r.id)}" ${who && who.id === r.id ? "selected" : ""}>${esc(r.name || r.id)}${r.batch ? " · " + esc((typeof canonicalBatch === "function" && canonicalBatch(r.batch)) || r.batch) : ""}</option>`).join("")}
        </select>
      </div>
      ${who ? `<div class="ft-od-days">
        ${DAYS.filter(d => d.sections.length).map(d => {
          const viaBatch = open.has(d.id) || everyone.has(d.id) || ftOpenFor(who.batch).has(d.id);
          const on = mine.has(d.id);
          return `<label class="ft-od-day ${on || viaBatch ? "on" : ""}">
            <input type="checkbox" ${on || viaBatch ? "checked" : ""} ${viaBatch && !on ? "disabled" : ""} onchange="ftToggleTraineeDay('${esc(who.id)}', ${d.id}, this.checked)">
            <span><b>${esc(d.title)}</b>${viaBatch && !on ? `<br><i>open for the batch</i>` : on ? `<br><i>open for ${esc(who.name || "this trainee")}</i>` : ""}</span>
          </label>`;
        }).join("")}
      </div>` : ""}
    </div>`;
}
window.ftSetOdTrainee = function(v){ state.ftOdTrainee = v; render(); };
window.ftToggleTraineeDay = async function(tid, id, on){
  const rec = await sharedGet("trainee:" + tid);
  if(!rec){ toast("Couldn't read that trainee's record. Check your connection and try again."); render(); return; }
  const list = new Set((Array.isArray(rec.unlockedDays) ? rec.unlockedDays : []).map(Number));
  on ? list.add(Number(id)) : list.delete(Number(id));
  rec.unlockedDays = [...list].sort((a, b) => a - b);
  const ok = await sharedSet("trainee:" + tid, rec);
  if(ok && state.adminData){ const i = state.adminData.findIndex(x => x.id === tid); if(i !== -1) state.adminData[i] = rec; }
  toast(ok ? `${ftName(id)} ${on ? "opened" : "closed"} for ${rec.name || "the trainee"}. Their open page updates within a minute.` : "Couldn't save — check your connection and try again.");
  render();
};
/* 🎬 A lesson's AI discussion video: the trainee asks for access (🔒 Request Video on the lesson card: videoreq:<id>,
   their own record), and the trainer approves it for them in Admin → 📅 Open Lessons → 🎬 Unlock Videos
   (videoaccess:<id>, which only admins write). Unlocking a video for a whole batch still works as before. */
// The lesson's video if it's open to this trainee, else the request (or a note that it's already asked for).
window.ftVideoOrAsk = function(id){
  if(ftVideoUnlocked(id)) return ftOpenVideo(id);
  if((state.ftVideoReq || {})[String(id)]){ toast("⏳ You asked for this video. It opens once your trainer approves it."); return; }
  return ftRequestVideo(id);
};
window.ftRequestVideo = async function(id){
  if(!state.traineeId || state.isAdmin || state.adminPreview){ toast("Trainees ask for a video from their own lesson card."); return; }
  if(!confirm(`Ask your trainer for access to the AI discussion video of ${ftName(id)}?`)) return;
  const req = Object.assign({}, state.ftVideoReq || {}, {[String(id)]: {at: new Date().toISOString()}});
  const ok = await sharedSet("videoreq:" + state.traineeId, {lessons: req});
  if(ok === false){ toast("Couldn't send the request. Check your connection and try again."); return; }
  state.ftVideoReq = req;
  toast("⏳ Asked. The video opens once your trainer approves it.");
  render();
};
const VREQ = {rows: null, loading: false, at: 0};
async function ftLoadVideoRequests(){
  if(VREQ.loading) return; VREQ.loading = true;
  try{
    let list = state.adminData;
    if(!list){ const keys = await sharedList("trainee:"); list = (await sharedGetMany(keys)).filter(Boolean); }
    const people = list.filter(r => r && r.id && r.approved === true && !r.archived && !r.rejected && (!window.ftActiveTrainee || ftActiveTrainee(r)));
    const vals = await ftGetMany([].concat(...people.map(p => ["videoreq:" + p.id, "videoaccess:" + p.id])));
    const rows = [];
    people.forEach((p, i) => {
      const req = (vals[2*i] && vals[2*i].lessons) || {}, acc = (vals[2*i+1] && vals[2*i+1].lessons) || {};
      Object.keys(req).forEach(l => rows.push({id: p.id, name: p.name || p.id, batch: p.batch || "", lesson: Number(l), at: req[l].at || "", approved: !!acc[l], access: acc}));
    });
    VREQ.rows = rows.sort((a, b) => (a.approved - b.approved) || String(b.at).localeCompare(String(a.at)));
    VREQ.at = Date.now();
  }catch(e){ VREQ.rows = VREQ.rows || []; }
  VREQ.loading = false;
  if(state.view === "admin") render();
}
// a trainee revoked or offboarded: their requests go from the list at its next read
if(typeof window.addEventListener === "function") window.addEventListener("ft-roster-changed", () => { VREQ.rows = null; VREQ.at = 0; });
window.ftApproveVideo = async function(tid, lesson, on){
  const cur = (await sharedGet("videoaccess:" + tid)) || {};
  const acc = Object.assign({}, cur.lessons || {});
  if(on) acc[String(lesson)] = {at: new Date().toISOString(), by: (state.adminName || "trainer")}; else delete acc[String(lesson)];
  const ok = await sharedSet("videoaccess:" + tid, {lessons: acc});
  if(ok === false){ toast("Couldn't save. Check your connection and try again."); return; }
  if(!on){   // declined or taken back: the request goes too, so the trainee can ask again
    const r = (await sharedGet("videoreq:" + tid)) || {}; const lessons = Object.assign({}, r.lessons || {}); delete lessons[String(lesson)];
    await sharedSet("videoreq:" + tid, {lessons});
  }
  toast(on ? `✓ ${ftName(lesson)} video approved.` : `${ftName(lesson)} video request removed.`);
  VREQ.at = 0; ftLoadVideoRequests();
};
function renderFtVideoRequests(){
  if(!VREQ.rows || Date.now() - VREQ.at > 60000) ftLoadVideoRequests();
  const rows = VREQ.rows;
  const pending = (rows || []).filter(r => !r.approved), done = (rows || []).filter(r => r.approved);
  const row = r => `<div class="ft-vreq">
      <span><b>${esc(r.name)}</b>${r.batch ? ` · ${esc(r.batch)}` : ""}<br><small>${esc(ftName(r.lesson))}${r.at ? " · asked " + esc(String(r.at).slice(0, 10)) : ""}</small></span>
      ${r.approved ? `<span class="pill pill-done">Approved</span><button type="button" class="btn btn-ghost btn-sm" onclick="ftApproveVideo('${esc(r.id)}', ${r.lesson}, false)">Take back</button>`
        : `<button type="button" class="btn btn-navy btn-sm" onclick="ftApproveVideo('${esc(r.id)}', ${r.lesson}, true)">✓ Approve</button><button type="button" class="btn btn-ghost btn-sm" onclick="ftApproveVideo('${esc(r.id)}', ${r.lesson}, false)">Decline</button>`}
    </div>`;
  return `<div class="ft-vreqs"><h4>🙋 Requests from trainees${pending.length ? ` <span class="nav-badge">${pending.length}</span>` : ""}</h4>
    ${rows == null ? `<p class="ft-vreq-note">Loading the requests…</p>`
      : pending.length ? pending.map(row).join("") : `<p class="ft-vreq-note">No requests waiting. A trainee asks from the lesson card's 🔒 Request Video.</p>`}
    ${done.length ? `<details class="ft-vreq-done"><summary>Approved (${done.length})</summary>${done.map(row).join("")}</details>` : ""}</div>`;
}
(function(){ const st = document.createElement("style"); st.textContent = `
.ft-vreqs{margin-top:14px;border-top:1px solid var(--line);padding-top:12px;}
.ft-vreqs h4{margin:0 0 8px;font-size:15px;display:flex;align-items:center;gap:8px;}
.ft-vreq{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line);font-size:14px;}
.ft-vreq > span:first-child{flex:1 1 220px;min-width:0;} .ft-vreq small{color:var(--ink-soft);}
.ft-vreq-note{margin:0;font-size:13.5px;color:var(--ink-soft);}
.ft-vreq-done summary{cursor:pointer;font-size:13.5px;color:var(--ink-soft);margin-top:8px;}
`; document.head.appendChild(st); })();
function renderFtOpenVideos(){
  const sel = state.ftOdBatch || "__all";
  const o = state.ftOpenVideos || {all:[], batches:{}};
  const open = new Set((sel==="__all" ? o.all : (o.batches||{})[sel] || []).map(Number));
  const everyone = new Set((o.all||[]).map(Number));
  const withVideo = DAYS.filter(d=>d.video);
  return `
    <div class="card ft-open-days">
      <h3>🎬 Unlock Videos</h3>
      <p style="margin:0;color:var(--ink-soft);font-size:14px;">A lesson’s AI discussion video stays locked for trainees (🔒) until a trainee asks for it and you approve it (Requests, below), or you unlock it here for ${sel==="__all" ? "<b>All batches</b>" : "batch <b>" + esc(sel) + "</b>"} (the batch chosen above). A video unlocked for All batches is unlocked for everyone.</p>
      <div class="ft-od-days" style="margin-top:10px;">
        ${withVideo.map(d=>{
          const on = open.has(d.id), viaAll = sel!=="__all" && everyone.has(d.id);
          return `<label class="ft-od-day ${on||viaAll?"on":""}">
            <input type="checkbox" ${on||viaAll?"checked":""} ${viaAll?"disabled":""} onchange="ftToggleOpenVideo(${d.id}, this.checked)">
            <span><b>${esc(d.title)}</b>${viaAll?`<br><i>unlocked for all batches</i>`:""}</span>
          </label>`;
        }).join("")}
      </div>
      ${renderFtVideoRequests()}
    </div>`;
}
// ✓ / ✗ a lesson (or its video) for the batch picked above, or for all batches: field is the state record, key its setting
async function ftToggleOpen(field, key, what, onWord, offWord, id, on){
  await ftLoadOpenDays();
  const o = state[field];
  const sel = state.ftOdBatch || "__all";
  const list = new Set((sel==="__all" ? o.all : (o.batches[sel] = o.batches[sel] || [])).map(Number));
  on ? list.add(id) : list.delete(id);
  const arr = [...list].sort((a,b)=>a-b);
  if(sel==="__all") o.all = arr; else o.batches[sel] = arr;
  const ok = await sharedSet(key, o);
  toast(ok ? `${ftName(id)}${what} ${on ? onWord : offWord} for ${sel==="__all" ? "all batches" : "batch " + sel}.` : "Couldn't save — check your connection and try again.");
  render();
}
window.ftToggleOpenVideo = (id, on) => ftToggleOpen("ftOpenVideos", "settings:openvideos", " video", "unlocked", "locked", id, on);
window.ftSetOdBatch = function(v){ state.ftOdBatch = v; render(); };
window.ftToggleOpenDay = (id, on) => ftToggleOpen("ftOpenDays", "settings:opendays", "", "opened", "closed", id, on);
/* Admin → 📘 Curriculum: the whole Training Guide (facilitator content included) from
   /trainer/curriculum.json, which the Worker sends only to a signed-in trainer.
   Log-in credentials are not in it: they point to the credentials document. */
const FTC = {data:null, loading:false, failed:false};
function ftLoadCurriculum(){
  if(FTC.data || FTC.loading) return;
  FTC.loading = true;
  fetch("/trainer/curriculum.json", {cache:"no-store", headers: state.adminToken ? {Authorization: "Bearer " + state.adminToken} : {}})
    .then(r=>r.ok ? r.json() : null)
    .then(j=>{ FTC.data = j; FTC.failed = !j; FTC.loading = false; if(state.view==="admin" && state.adminTab==="curriculum") render(); })
    .catch(()=>{ FTC.failed = true; FTC.loading = false; if(state.view==="admin") render(); });
}
function renderFtCurriculum(){
  if(!FTC.data){
    if(!FTC.failed) ftLoadCurriculum();   // (a failed load waits for Retry: re-fetching on every render loops forever)
    return `<div class="card ftc">${FTC.failed ? `Couldn’t load the curriculum — sign in again as Admin and retry. <button class="btn" onclick="FTC.failed=false;render()">Retry</button>` : "Loading the curriculum…"}</div>`;
  }
  const sel = state.ftcDay == null ? (FTC.data.days[0] || {}).id : state.ftcDay;
  const day = FTC.data.days.find(d=>d.id===sel) || FTC.data.days[0];
  return `<div class="card ftc">
    <h3 style="margin:0;color:var(--navy);">📘 Training Guide for LSH Trainees</h3>
    <p style="margin:4px 0 0;color:var(--ink-soft);font-size:14px;">The full curriculum, facilitator's notes included. Trainer only — trainees never see this tab. Log-in credentials aren’t stored here; they link to the credentials document.</p>
    <div class="ftc-top">
      <label for="ftcDay"><b>Day</b></label>
      <select id="ftcDay" onchange="state.ftcDay = +this.value; render();">
        ${FTC.data.days.map(d=>`<option value="${d.id}" ${d.id===day.id?"selected":""}>${esc(d.heading)}</option>`).join("")}
      </select>
    </div>
    <div class="ftc-body"><h3 style="font-family:'Fraunces',Georgia,serif;font-size:22px;">${esc(day.heading)}</h3>${day.html}</div>
  </div>`;
}
const __ftRenderAdmin = window.renderAdmin;
window.renderAdmin = function(){
  if(["rankings","sop","cues","studio"].includes(state.adminTab)) state.adminTab = "audit";
  const odTab = `<button class="admin-tab-btn ${state.adminTab==="opendays"?"active":""}" onclick="setAdminTab('opendays')">📅 Open Lessons</button>`;
  const curTab = `<button class="admin-tab-btn ${state.adminTab==="curriculum"?"active":""}" onclick="setAdminTab('curriculum')">📘 Curriculum</button>`;
  // borrow the tab bar from the engine (drawn as another tab, with nothing lit) for a tab of this program's own
  const borrowBar = tab=>{
    state.adminTab = "tfeedback";
    const out = __ftRenderAdmin();
    state.adminTab = tab;
    const end = out.indexOf("</div>", out.indexOf("admin-tabs"));
    return ftTrimAdminTabs(out.slice(0, end).replace(/admin-tab-btn active/g, "admin-tab-btn") + "</div>", odTab + curTab);
  };
  if(state.adminTab==="curriculum") return borrowBar("curriculum") + renderFtCurriculum();
  if(state.adminTab==="opendays"){
    const bar = borrowBar("opendays");
    if(!state.adminData && typeof loadAdminData === "function" && !state.adminLoading) loadAdminData();
    if(!state.ftOpenVideos) ftLoadOpenDays().then(()=>{ if(state.adminTab==="opendays") render(); });
    return bar + renderFtOpenDays() + (window.renderFtDay1Steps ? renderFtDay1Steps() : "") + renderFtOpenVideos();
  }
  return ftTrimAdminTabs(__ftRenderAdmin(), odTab + curTab);
};
function ftTrimAdminTabs(html, odTab){
  html = html.replace(/<button class="admin-tab-btn[^"]*" onclick="setAdminTab\('(rankings|sop|cues|studio)'\)">[^<]*<\/button>/g, "");
  return html.replace(/(<button class="admin-tab-btn[^"]*" onclick="setAdminTab\('audit'\)">[^<]*<\/button>)/, "$1" + odTab);
}

/* ---------- 4. finishing a day (no quizzes) ---------- */
async function ftFinishDay(id){
  const d = DAYS.find(x=>x.id===id); if(!d) return;
  if(state.isAdmin && !state.traineeId){ toast("Trainees mark their own lessons finished."); return; }
  if(!confirm(`Mark ${d.heading} as finished?`)) return;
  state.progress[id] = Object.assign({}, state.progress[id], {done:true, date:new Date().toISOString()});
  await storeSet("day-progress", state.progress);
  try{ syncToLedger(); }catch(e){}
  toast(`✓ ${ftName(id)} finished.`);
  goto("dashboard");
}
window.finishTrainingForDay = ftFinishDay;

/* ---------- 5. dashboard, day cards, top bar ---------- */
/* One icon per lesson, shown in the middle of its card. The engine's DAY_ICONS is the
   EA/PA course's ten-day set, and js/lsh-dashboard.js only draws an icon for a lesson
   that has a theme, which these don't, so the cards' middle was empty. */
const FT_LESSON_ICONS = {1:"🧑‍💻",2:"💬",3:"⚖️",4:"☎️",5:"📅",6:"📝",7:"🧾",8:"🏥"};
// A lesson card shows its title only (no list of its slides).
window.moduleCard = function(d){
  const prog = state.progress[d.id];
  const unlocked = dayUnlocked(d.id);
  const status = prog && prog.done ? "done" : (unlocked && d.sections.length ? "open" : "locked");
  const label = status==="done" ? " &middot; Finished" : (!d.sections.length ? " &middot; Coming soon" : (status==="locked" ? " &middot; 🔒 Locked" : ""));
  return `
  <div class="module-card mc-${status}" id="module-${d.id}">
    <div class="module-head">
      <div class="mh-day">${label.replace(/^ &middot; /,"") || "&nbsp;"}</div>
      <div class="mh-title">${esc(d.title)}</div>
    </div>
    <div class="module-body">
      ${FT_LESSON_ICONS[d.id] ? `<div class="module-icon">${FT_LESSON_ICONS[d.id]}</div>` : ""}
      ${typeof feedbackButton==="function" ? feedbackButton(d.id) : ""}
    </div>
    <button class="btn module-start-btn ${status==="locked"?"btn-ghost":"btn-navy"}" ${status==="locked"&&!(state.isAdmin&&d.sections.length)?"disabled":""} onclick="goto('day',${d.id})">${status==="done"?"Review":(state.isAdmin&&status==="locked"&&d.sections.length?"Open":"Start")}</button>
    ${status==="open" && typeof finishTrainingForDay==="function" ? `<button type="button" class="btn btn-ghost btn-sm module-finish-btn" onclick="event.stopPropagation(); finishTrainingForDay(${d.id})">✓ Finish Training</button>` : ""}
    ${d.video ? (ftVideoUnlocked(d.id)
      ? `<button class="btn btn-ghost btn-sm module-finish-btn" onclick="event.stopPropagation(); ftOpenVideo(${d.id})">▶ Video Presentation</button>`
      : window.FTDay1 && FTDay1.videoByStep(d.id)   // Day 1's video: no request, the trainer unlocks it (js/ft-day1-flow.js)
        ? `<button class="btn btn-ghost btn-sm module-finish-btn ft-video-locked" disabled title="Opens when your trainer unlocks Handouts and Videos">🔒 Video</button>`
      : (state.ftVideoReq || {})[String(d.id)]
        ? `<button class="btn btn-ghost btn-sm module-finish-btn ft-video-locked ft-video-pending" disabled title="You asked for this video: your trainer approves it">⏳ Video Requested</button>`
        : `<button class="btn btn-ghost btn-sm module-finish-btn ft-video-locked ft-video-ask" onclick="event.stopPropagation(); ftRequestVideo(${d.id})" title="Ask your trainer for access to this lesson's AI discussion video">🔒 Request Video</button>`) : ""}
  </div>`;
};
// There is only one landing-page format now: js/lsh-program.js's renderModules() (📚 Dashboard), the same
// hero/ribbon/step-timeline layout every LSH course uses. This file used to carry its own copy of that
// page (eyebrow, hero, step-timeline, module grid, sidebar stats) as window.renderDashboard. render()
// itself never reaches it any more (lsh-program.js's wrapper always routes "dashboard" to 📚 Dashboard
// first), but a few things below (FT_OFF_VIEWS' fallbacks) still call renderDashboard() directly by name,
// bypassing render() entirely — so it has to keep meaning something, or they'd fall through to the raw
// EA/PA engine's own renderDashboard() baked into index.html (its literal, unpatched EA/PA hero).
window.renderDashboard = function(){ return typeof renderModules === "function" ? renderModules() : ""; };
// the feedback card's "Rate <lesson>" button on the light band (js/lsh-dashboard.js makes every button in it white)
(function(){ const st = document.createElement("style"); st.id = "ft-dash-band"; st.textContent = `
.dash-main > .dash-side .tfb-dash .btn.btn-ghost{color:var(--navy) !important;background:#fff !important;border:1px solid #E7CDB3 !important;}`; document.head.appendChild(st); })();
const __ftCertData = window.certData;
window.certData = function(src){
  const c = __ftCertData.apply(this, arguments);
  c.eligible = c.passed === FT_TOTAL_DAYS;   // every day finished (no Knowledge Checks in this program)
  return c;
};
// EA/PA-only screens (client profile, practice labs, roleplays, handouts, facilitator guide) aren't
// part of this program: they open 📚 Dashboard, this platform's landing page. 🎲 Tasks is part of it —
// a trainer sends one from Admin → 🎲 Random Tasks (js/ft-admin-ops.js) and it is graded here.
// (🧭 Orientation stays, with this program's slides: js/ft-orientation.js.)
const FT_OFF_VIEWS = {clientprofile:"renderClientProfile", practice:"renderPracticeHub", tool:"renderTool", handouts:"renderHandouts",
  crisisroleplay:"renderCrisisRoleplayHub", openroleplay:"renderOpenRoleplay", facilitatorguide:"renderFacilitatorGuide"};
Object.keys(FT_OFF_VIEWS).forEach(v=>{ window[FT_OFF_VIEWS[v]] = function(){ state.view = "dashboard"; return renderDashboard(); }; });
const __ftGotoOff = window.goto;
window.goto = function(view){ if(FT_OFF_VIEWS[view]) arguments[0] = "dashboard"; return __ftGotoOff.apply(this, arguments); };
// These, and the engine's own dashboard, are aliases of 📚 Dashboard (#/modules): js/lsh-program.js sends
// every one of them there, so the sign-in, a saved link and a Back button all land on the same page.
window.LSH_HOME_ALIASES = Object.keys(FT_OFF_VIEWS).concat("dashboard");
const __ftTopbar = window.renderTopbar;
window.renderTopbar = function(){
  return __ftTopbar.apply(this, arguments)
    .replace(/<button class="[^"]*" onclick="goto\('(clientprofile|practice|crisisroleplay|handouts|facilitatorguide)'\)">[\s\S]*?<\/button>/g, "");
};

/* ---------- 6. Drive files open in the pop-out viewer ---------- */
(function(){
  if(document.getElementById("lecture-viewer-pane")) return;
  const pane = document.createElement("div");
  pane.id = "lecture-viewer-pane";
  pane.innerHTML = `<div id="lecture-viewer-header"><span id="lecture-viewer-title">Recorded Lecture</span><span id="lecture-viewer-meet" style="display:none" title="Google Meet sends a video’s sound only when it presents a browser tab with “Also share tab audio” turned on. Sharing a window, or the whole screen on a Mac, sends no sound.">🔊 Presenting in Meet? Present → A tab → this tab, with “Also share tab audio” on</span><span id="lecture-viewer-tabs"></span><div id="lecture-viewer-actions">
      <a id="lecture-viewer-open-link" href="#" target="_blank" rel="noopener noreferrer" title="Open the original link in a new tab">↗</a>
      <button id="lecture-viewer-fullscreen" type="button" title="Full Screen">⛶</button>
      <button id="lecture-viewer-close" type="button" title="Close">✕</button></div></div>
    <div id="lecture-viewer-body"><div id="lecture-viewer-frame-holder"></div></div>`;
  document.body.appendChild(pane);
})();
const LV = {kind:"video"};
function lvSrc(raw){ const s = String(raw||""); if(!/<iframe[\s>]/i.test(s)) return s; const m = s.match(/\bsrc=["']([^"']+)["']/i); return m ? m[1] : s; }
function lvEmbedUrl(raw){
  const url = lvSrc(raw).trim(); if(!url) return null;
  if(/youtube(-nocookie)?\.com\/embed\//i.test(url) || /drive\.google\.com\/.*\/preview/i.test(url) || /drive\.google\.com\/embeddedfolderview/i.test(url)) return url;
  let m = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i); if(m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i); if(m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = url.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/i); if(m) return `https://drive.google.com/embeddedfolderview?id=${m[1]}#grid`;
  m = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/); if(m) return `https://www.youtube.com/embed/${m[1]}`;
  m = url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/i); if(m) return `https://www.youtube.com/embed/${m[1]}`;
  // Google Docs, Sheets and Slides: the activity sheets, worksheets and answer keys the guide hands out.
  // A /edit link asks the viewer to sign in and can't be framed; /preview (/embed for Slides) can.
  m = url.match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/(?:e\/)?([a-zA-Z0-9_-]+)/i);
  if(m) return `https://docs.google.com/${m[1]}/d/${m[2]}/` + (m[1] === "presentation" ? "embed" : "preview");
  // Canva: the facilitator and training decks.
  m = url.match(/canva\.com\/design\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)/i);
  if(m) return `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`;
  // Loom: the recorded walk-throughs (Day 6's calendaring videos).
  m = url.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/i); if(m) return `https://www.loom.com/embed/${m[1]}`;
  return null;
}
function lvFit(){
  const body = document.getElementById("lecture-viewer-body"), f = body && body.querySelector("iframe");
  if(!f) return;
  let w = body.clientWidth, h = body.clientHeight; if(w<=0 || h<=0) return;
  if(LV.kind !== "doc"){ const hh = w/(16/9); if(hh > h){ w = h*(16/9); } else { h = hh; } }
  f.style.width = Math.round(w) + "px"; f.style.height = Math.round(h) + "px";
}
if(window.ResizeObserver) new ResizeObserver(lvFit).observe(document.getElementById("lecture-viewer-body"));
function lvReset(){
  const p = document.getElementById("lecture-viewer-pane"), doc = LV.kind === "doc";
  // a video is what the trainee is actually watching, so it opens wide — centred, most of the window —
  // and a document keeps the side pane it had
  if(doc) Object.assign(p.style, {top:"", left:"", transform:"", right:"24px", bottom:"24px", width:"820px", height:"600px", maxWidth:"", maxHeight:""});
  else Object.assign(p.style, {right:"", bottom:"", left:"50%", top:"50%", transform:"translate(-50%, -50%)",
    width:"min(1240px, calc(100vw - 48px))", height:"min(72vh, 760px)", maxWidth:"", maxHeight:""});
}
// The facilitator's training deck of each lesson (Canva, from the trainer notes), shown with the lesson's locked 🎬 Video:
// once the trainer approves the video, the trainee gets both (Receptionist Training, Lesson 4, has no deck link yet).
const FT_FACILITATOR_DECKS = {
  1: "https://www.canva.com/design/DAGtQfkdZeg/2q09DSRJeNS7rRNa0G-7Hw/view",
  2: "https://www.canva.com/design/DAGtUzUSX0A/o4fGwijKtWkkQ7fQR-oI9Q/view",
  3: "https://www.canva.com/design/DAGnZtLpFlA/0BPHCZmHCpIqY398SUNVXg/view",
  5: "https://www.canva.com/design/DAGW71bRci4/W8QMwl3Ui1QXIejya5aHUQ/view",
  6: "https://www.canva.com/design/DAGtVEq2L8E/FeCRMu4p2OHrj7LYPz6rRA/view",
  7: "https://www.canva.com/design/DAGtWGIfRwA/GSn28wFFTOSGH9chJlCk8g/view",
  8: "https://www.canva.com/design/DAGtiDcg6Rg/vf5ko9Ac9ayCD6mA0TsC7Q/view"
};
window.FT_FACILITATOR_DECKS = FT_FACILITATOR_DECKS;
// A lesson's video presentation (its AI Assisted Discussion video) plays in the pop-out viewer, with the lesson's
// 🎨 Facilitator Training Deck as a second tab. Lessons are finished from their last slide ("✓ Finish lesson").
window.ftOpenVideo = function(id){
  const d = DAYS.find(x=>x.id===id), deck = FT_FACILITATOR_DECKS[Number(id)];
  if(d && (d.video || deck) && !ftVideoUnlocked(id)){ toast("🔒 Ask your trainer for this video: it opens once they approve it."); return; }
  const tabs = [d && d.video ? {label:"🎬 AI Discussion Video", url:d.video} : null, deck ? {label:"🎨 Facilitator Training Deck", url:deck} : null].filter(Boolean);
  if(d && tabs.length) lvOpen({kind:"video", title:`${d.title} — Video Presentation`, url:tabs[0].url, tabs});
};
// what the viewer shows: the embed, or (a link that can't be embedded) a way to open it in a new tab
function lvFrameHtml(src, clean){
  return src ? `<iframe src="${esc(src)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
    : `<div id="lecture-viewer-fallback">This link can't be previewed inline.<br><a href="${esc(clean)}" target="_blank" rel="noopener noreferrer">Open in a new tab &rarr;</a></div>`;
}
// one of the viewer's tabs (the video, or the facilitator's deck)
window.lvTab = function(i){
  const t = (LV.tabs || [])[i]; if(!t) return;
  const holder = document.getElementById("lecture-viewer-frame-holder"), link = document.getElementById("lecture-viewer-open-link");
  const clean = lvSrc(t.url).trim(), src = lvEmbedUrl(t.url);
  if(clean){ link.href = clean; link.style.display = "inline-block"; } else link.style.display = "none";
  holder.innerHTML = lvFrameHtml(src, clean);
  document.querySelectorAll("#lecture-viewer-tabs button").forEach((b, k) => b.classList.toggle("on", k === i));
};
function lvOpen(item){
  // (a video opens straight away: no "Do you want to watch this video?" prompt first)
  LV.kind = item.kind === "doc" ? "doc" : "video";
  const p = document.getElementById("lecture-viewer-pane"), holder = document.getElementById("lecture-viewer-frame-holder"), link = document.getElementById("lecture-viewer-open-link");
  document.getElementById("lecture-viewer-title").textContent = item.title || "Recorded Lecture";
  // (🔊 a facilitator: how to share a video's sound in Google Meet — present this tab with "Also share tab audio" on)
  const tip = document.getElementById("lecture-viewer-meet");
  if(tip) tip.style.display = LV.kind === "video" && state.isAdmin && !state.adminPreview && !state.traineeId ? "" : "none";
  const clean = lvSrc(item.url).trim();
  // (item.noOpen: a reference to look at, not a file to take away: no link out to it, Day 8's sample intake forms)
  if(clean && !item.noOpen){ link.href = clean; link.style.display = "inline-block"; } else link.style.display = "none";
  const src = lvEmbedUrl(item.url);
  holder.innerHTML = lvFrameHtml(src, clean);
  LV.tabs = item.tabs && item.tabs.length > 1 ? item.tabs : null;
  document.getElementById("lecture-viewer-tabs").innerHTML = LV.tabs ? LV.tabs.map((t, i) => `<button type="button" class="${i ? "" : "on"}" onclick="lvTab(${i})">${esc(t.label)}</button>`).join("") : "";
  p.classList.remove("maximized");
  const fs = document.getElementById("lecture-viewer-fullscreen"); fs.textContent = "⛶"; fs.title = "Full Screen";
  lvReset(); p.classList.add("open"); lvFit();
}
// leave the browser's full screen if the viewer is what fills it
function lvExitFs(p){ if(lvFsEl() === p){ const ex = document.exitFullscreen || document.webkitExitFullscreen; if(ex) try{ const r = ex.call(document); if(r && r.catch) r.catch(() => {}); }catch(_){} } }
function lvClose(){ const p = document.getElementById("lecture-viewer-pane"); lvExitFs(p); p.classList.remove("open", "maximized"); document.getElementById("lecture-viewer-frame-holder").innerHTML = ""; }
// ⛶ Full Screen: the viewer fills the whole screen with the browser's own full screen (no Chrome tabs or address bar,
// so sharing the screen in Google Meet shows only the video or the deck). Esc or ⤢ brings it back.
// If the browser refuses full screen, the viewer still fills the window.
const lvFsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function lvSetMax(on){
  const p = document.getElementById("lecture-viewer-pane"), b = document.getElementById("lecture-viewer-fullscreen");
  if(on){
    p.classList.add("maximized");
    Object.assign(p.style, {top:"0", left:"0", right:"0", bottom:"0", width:"auto", height:"auto", maxWidth:"none", maxHeight:"none", transform:"none"});
    b.textContent = "⤢"; b.title = "Exit Full Screen (Esc)";
  } else { p.classList.remove("maximized"); lvReset(); b.textContent = "⛶"; b.title = "Full Screen"; }
  lvFit();
}
function lvToggleMax(){
  const p = document.getElementById("lecture-viewer-pane");
  if(!p.classList.contains("maximized")){
    lvSetMax(true);
    const req = p.requestFullscreen || p.webkitRequestFullscreen;
    if(req && !lvFsEl()){ try{ const r = req.call(p); if(r && r.catch) r.catch(() => {}); }catch(_){} }
  } else {
    lvExitFs(p);
    lvSetMax(false);
  }
}
["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => {
  const p = document.getElementById("lecture-viewer-pane");
  if(!lvFsEl() && p.classList.contains("maximized") && p.dataset.fs === "1") lvSetMax(false);
  p.dataset.fs = lvFsEl() === p ? "1" : "";
}));
document.getElementById("lecture-viewer-fullscreen").addEventListener("click", lvToggleMax);
document.getElementById("lecture-viewer-close").addEventListener("click", lvClose);
(function(){
  const p = document.getElementById("lecture-viewer-pane"), h = document.getElementById("lecture-viewer-header");
  const skip = ["lecture-viewer-close", "lecture-viewer-fullscreen", "lecture-viewer-open-link"];
  let drag = false, ox = 0, oy = 0;
  const can = t=>skip.indexOf(t.id) === -1 && !p.classList.contains("maximized");
  const start = (x, y)=>{ const r = p.getBoundingClientRect(); Object.assign(p.style, {transform:"none", right:"", bottom:"", left:r.left+"px", top:r.top+"px"}); ox = x-r.left; oy = y-r.top; drag = true; document.body.classList.add("lv-dragging"); };
  const move = (x, y)=>{ if(!drag) return; p.style.left = Math.max(-p.offsetWidth+120, Math.min(x-ox, innerWidth-60)) + "px"; p.style.top = Math.max(0, Math.min(y-oy, innerHeight-40)) + "px"; };
  const end = ()=>{ drag = false; document.body.classList.remove("lv-dragging"); };
  h.addEventListener("mousedown", e=>{ if(!can(e.target)) return; start(e.clientX, e.clientY); e.preventDefault(); });
  document.addEventListener("mousemove", e=>move(e.clientX, e.clientY));
  document.addEventListener("mouseup", end);
  h.addEventListener("touchstart", e=>{ if(!can(e.target)) return; start(e.touches[0].clientX, e.touches[0].clientY); }, {passive:true});
  document.addEventListener("touchmove", e=>{ if(drag) move(e.touches[0].clientX, e.touches[0].clientY); }, {passive:true});
  document.addEventListener("touchend", end);
})();
// Links and cards inside section slides (the slides are re-rendered, so listen on the document)
document.addEventListener("click", function(e){
  const a = e.target.closest && e.target.closest("a.viewer-link");
  if(a && !(e.ctrlKey || e.metaKey || e.shiftKey)){
    e.preventDefault();
    lvOpen({kind: a.getAttribute("data-kind"), title: a.getAttribute("data-title"), url: a.getAttribute("href"), noOpen: a.hasAttribute("data-noopen")});
    return;
  }
  const card = e.target.closest && e.target.closest(".res-card[data-url]");
  if(card){ lvOpen({kind: card.getAttribute("data-kind"), title: card.getAttribute("data-title"), url: card.getAttribute("data-url")}); return; }
  const fsb = e.target.closest && e.target.closest("[data-fullscreen]");
  if(fsb){ const el = document.getElementById(fsb.getAttribute("data-fullscreen")); const req = el && (el.requestFullscreen || el.webkitRequestFullscreen); if(req) req.call(el); }
});
document.addEventListener("keydown", function(e){
  const card = e.target.closest && e.target.closest(".res-card[data-url]");
  if(card && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); card.click(); }
});

if(typeof render === "function") render();
