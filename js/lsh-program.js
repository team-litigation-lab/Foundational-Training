/* ============================================================
   The LSH program layout: the main setup for every LSH program. The same file in every LSH course repo
   (Foundational-Training, EA-PA-TRAINING, Case-Management-Training, medsumanddemandtraining,
   propertydamageclaimstraining); change it in all of them. A program is organised in sections, and the top bar
   shows exactly those sections, named and ordered as the platform spec sets them out:

     📚 Dashboard              #/modules: the program's landing page — every way into the platform opens it, in
                               the trainer view and the trainee view alike. Any arrival with no address of its
                               own lands here: a Portal ticket, the admin password, a saved session coming back,
                               the brand mark, a Back button, an old #/dashboard link. No automatic resume jumps
                               a viewer into the middle of a lesson; the page's own ▶ Resume where you left off
                               does that when they ask. A real address (#/day/3, #/tool/<id>, a duplicated tab)
                               still opens that page: it is a link, not a landing. The page fits one screen, with
                               no page scroll (js/lsh-dashboard.js).
                               The modules (its lessons), and the program's training pages (Task Tracker,
                               Monitoring Sheet, My Notes, My Performance), which share a bar of tabs under
                               the top bar. ✍️ Knowledge Check is not one of them: it is its own feature
     📁 Client Profile         the program's own case material (caseProfile below): the client, firm and case
                               files the trainee works on
     🛠 Practice Lab           the Practice Lab Sessions, connected with the simulators (#/simulators)
     ✍️ Knowledge Check        #/process: each module's answer sheet, graded out of 100 (70% passes); an admin
                               sees every trainee's
     🎯 Focus                  a trainee's focus panel: their trainer's feedback and what to work on next
     🏅 Scorecards             an admin's: every trainee's scorecard in one table. A trainee's own grades are
                               🏅 My Performance (#/scorecard), a page under 📚 Dashboard
     👁 Switch View            an admin sees the program exactly as a trainee does, and switches back
     🛡 Admin                  the Admin screen (admins only, never in the trainee view)
     🎓 Training Directory     the LSH Training Portal: it signs everyone in, and it holds the log out

   So a trainee's bar is 📚 Dashboard · 📁 Client Profile · 🎯 Focus · 🎓 Training Directory (🛠 Practice Lab and
   ✍️ Knowledge Check are hidden in the trainee view), and a trainer's is 📚 Dashboard · 📁 Client Profile · 🛠 Practice Lab · ✍️ Knowledge Check ·
   🏅 Scorecards · 👁 Switch View · 🛡 Admin · 🎓 Training Directory. Nothing else belongs in the bar: no search box,
   no full screen, no log out.
   What sits in each section is the program's own: it sets window.LSH_PROGRAM before this file loads
   (js/ft-program.js here):
     { modules: [{view | run, icon, label, about, who?: "trainee" | "admin", badge?()}], moduleViews: [...],
       labViews: [...], caseProfile: {view, views: [...], title} | null (📁 Client Profile),
       pinned?(): [lessons shown first], shared: ["public key", …],
       sources: [{id, icon, label, about, key?, items(ctx)}] }
   A scorecard source with a key (e.g. "callsim:") has the trainee's record key + id read for it; items(ctx) gets
   ctx = {id, progress, rec: {<key>: that record}, shared: {<public key>: record}, since: the day they registered} and returns
   [{name, pct: 0–100 (null when not graded yet), note}]. A source's score is the average of its graded items;
   the overall score is the average of the sources that have a score, so each grading system counts the same.
   A trainee's records come in one get-many when the Scorecard opens (again after a minute, or coming back to the
   tab after two); the admin tab reads every trainee's with get-many (up to 100 keys a request).
   Loaded last, after js/lsh-dashboard.js and the card files.
   ============================================================ */
(function(){
if(typeof window.renderTopbar !== "function" || window.lshProgram) return;
const CFG = Object.assign({modules:[], moduleViews:[], labViews:["simulators"], caseProfile:null, pinned:() => [], shared:[], sources:[]}, window.LSH_PROGRAM || {});
const e = v => esc(String(v == null ? "" : v));
const isTrainee = () => !!state.traineeId && !state.isAdmin;
const adminOn = () => !!state.isAdmin && !state.adminPreview && !state.traineeId;   // a trainee session is never an admin one: no 🏅 Scorecards, no 🛡 Admin
const lessons = () => DAYS.filter(d => d && d.sections && d.sections.length);
const doneIn = p => lessons().filter(d => p && p[d.id] && (CFG.lessonDone ? CFG.lessonDone(p[d.id]) : p[d.id].done)).length;
const tier = pct => pct == null ? "none" : pct >= 85 ? "top" : pct >= 70 ? "ok" : "low";
const pctTxt = pct => pct == null ? "—" : Math.round(pct) + "%";
const batchLabel = id => {
  const v = String(id == null ? "" : id).trim();
  const m = /^B(\d{2})(\d{2})(\d{2})?(\d{2})(?:-?LSH[A-Z]*-?\d+)?$/i.exec(v.replace(/\s+/g, ""));
  return m ? "B" + m[1] + m[2] + m[4] : v;
};
window.EXTRA_ROUTE_VIEWS = (window.EXTRA_ROUTE_VIEWS || []).concat(["modules", "scorecard"]);
window.EXTRA_ROUTE_LABELS = Object.assign({}, window.EXTRA_ROUTE_LABELS || {}, {modules:"Dashboard", scorecard:"My Performance"});

/* ---------- 📚 Dashboard is the landing page: every way in opens it ---------- */
// One home, one name for it. Signing in (from the Portal or on this platform), coming back to a saved
// session, the brand mark, a Back button and an old #/dashboard link all open 📚 Dashboard, instead of a
// second, half-empty home page beside it. A program names the views it used as a home before this in
// window.LSH_HOME_ALIASES (js/ft-updates.js lists the pages this program has turned off); the engine's
// own dashboard is always one.
const HOME = "modules";
const atHome = v => ["dashboard", "home"].concat(window.LSH_HOME_ALIASES || []).includes(v);
const __goto = window.goto;
window.goto = function(view){ if(atHome(view)) arguments[0] = HOME; return __goto.apply(this, arguments); };

/* A trainee coming back (the next day, a new tab, from the Portal) is taken straight back to where they left off,
   automatically: the engine's own resume, to the lesson slide, the Activity deck slide or the Practice Lab tool they
   were on. 📚 Dashboard keeps its "▶ Resume where you left off" button too. */

/* ---------- the sections ---------- */
// The 📚 Dashboard pages this viewer has (an admin's own pages, or a trainee's; the trainee view sees the trainee's).
const pages = () => CFG.modules.filter(m => !m.who || m.who === (adminOn() ? "admin" : "trainee"));
const moduleViews = () => ["modules"].concat(CFG.moduleViews, pages().map(m => m.view).filter(Boolean));
const CASE = CFG.caseProfile && CFG.caseProfile.view ? CFG.caseProfile : null;
const caseViews = () => (CASE && CASE.views) || (CASE ? [CASE.view] : []);
function section(){
  const v = state.view;
  if(v === "admin" && state.adminTab === "scorecards") return "scorecard";
  if(v === "scorecard") return adminOn() ? "scorecard" : "modules";   // a trainee's 🏅 My Performance is a 📚 Dashboard page
  if(v === "admin") return "admin";
  if(caseViews().includes(v)) return "case";
  if(CFG.labViews.includes(v)) return "lab";
  if(moduleViews().includes(v)) return "modules";
  return v === "dashboard" ? "home" : "";
}
// The top bar, in the order the spec sets: 📚 Dashboard · 📁 Client Profile · 🛠 Practice Lab · ✍️ Knowledge Check ·
// then 🎯 Focus for a trainee, or 🏅 Scorecards (every trainee's) · 👁 Switch View · 🛡 Admin for a trainer, and
// 🎓 Training Directory last. A trainee's own pages (My Performance, My Notes, Task Tracker, Monitoring Sheet) are
// 📚 Dashboard pages, so the bar stays the six buttons the spec lists.
const PORTAL_HOME = "https://cm-training-activity.pages.dev/";
const TRAINER_PULSE = "https://trainerpulse.legalsupporthelp.workers.dev/#/home";
const PORTAL_DIRECTORY = PORTAL_HOME + "programs.html";   // 🎓 Training Directory (the Portal's programs page) ends the bar
function barSection(){
  const v = state.view, sec = section();
  if(v === "process" || v === "kc") return "process";
  if(sec === "home" || sec === "modules") return "modules";
  return sec;
}
// 🎯 Focus: the trainee's own button in the bar, with the count of what their trainer has not seen them act on.
function focusBtn(){
  const n = typeof window.focusNewCount === "function" ? Number(window.focusNewCount()) || 0 : 0;
  return `<button type="button" class="lp-sec lp-focus" onclick="openFocusPanel()" title="Your trainer’s feedback and what to work on next">🎯 Focus${n ? `<span class="nav-badge">${n}</span>` : ""}</button>`;
}
const __top = window.renderTopbar;
window.renderTopbar = function(){
  const html = __top.apply(this, arguments);
  if(!state.traineeId && !state.isAdmin && !state.adminPreview) return html;
  const t = document.createElement("template"); t.innerHTML = html;
  const bar = t.content.querySelector(".topbar"), nav = t.content.querySelector(".topbar .nav");
  if(!bar || !nav) return html;
  const sec = barSection(), onc = b => b.getAttribute("onclick") || "";
  const viewOf = b => (onc(b).match(/^goto\('([a-z]+)'\)$/) || [])[1];
  // the training pages' own buttons move into the sections: the bar holds the spec's buttons and nothing else,
  // so an admin's 🧭 Orientation is a 📚 Dashboard page like the rest (orientation is centralised on the Portal)
  const moved = new Set(CFG.modules.map(m => m.view).filter(Boolean).concat(CFG.labViews, caseViews(), ["modules"])), runs = new Set(CFG.modules.map(m => m.run).filter(Boolean));
  [...nav.children].forEach(b => { const v = viewOf(b); if((v && moved.has(v)) || runs.has(onc(b))) b.remove(); });
  const btn = (id, label, onclick, title) => `<button type="button" class="lp-sec${sec === id ? " active" : ""}" onclick="${onclick}"${title ? ` title="${title}"` : ""}>${label}</button>`;
  const processGo = "goto('process')";   // one feature, one page: an admin sees every trainee's sheets there
  const secs = btn("modules", "📚 Dashboard", "goto('modules')", "The Legal VA Foundational Track: its modules")
    + (CASE ? btn("case", "📁 Client Profile", `goto('${CASE.view}')`, CASE.title || "") : "")
    // 🛠 Practice Lab and ✍️ Knowledge Check: a trainer's bar only — the trainee view (a trainee, or an admin's 👁 Switch View) hides them
    // (no 🛠 Practice Lab: the Practice Lab is off the platform; each activity opens from its lesson's slide)
    + (adminOn() ? btn("process", "✍️ Knowledge Check", processGo, "Every trainee's answer sheets") : "")
    + pagesMenu()
    // 🔓 Open Lessons, one click from every page for a trainer (a program that lists it: LSH_PROGRAM.adminTopOpenLessons)
    + (adminOn() && CFG.adminTopOpenLessons ? btn("opendays", "🔓 Open Lessons", "state.adminTab='opendays'; goto('admin')", "Open a lesson for a batch, or for one trainee") : "")
    + (adminOn() ? (CFG.adminTopScorecards === false ? "" : btn("scorecard", "🏅 Scorecards", "lshProgram.scorecard()", "Every trainee's scorecard")) : state.traineeId && !state.isAdmin ? focusBtn() : "");   // 🎯 Focus: a signed-in trainee only, never an admin (nor an admin's 👁 Switch View)
  const portal = `<button type="button" class="lp-sec lp-portal" onclick="location.href='${PORTAL_DIRECTORY}'" title="🎓 LSH Academy Index on the LSH Training Portal: every program">🎓 LSH Academy Index</button>`;
  const home = [...nav.children].find(b => viewOf(b) === "dashboard");
  if(home) home.insertAdjacentHTML("beforebegin", secs), home.remove();
  else nav.insertAdjacentHTML("afterbegin", secs);
  const adm = [...nav.children].find(b => onc(b) === "openAdmin()");
  if(adm){ adm.innerHTML = "🛡 Admin"; adm.title = "Admin Master Control"; adm.classList.add("lp-sec"); adm.classList.toggle("active", sec === "admin"); }
  // the spec's order ends the bar 👁 Switch View · 🛡 Admin · 🎓 Training Directory
  const sw = [...nav.children].find(b => b.classList.contains("nav-viewswitch"));
  if(sw && adm) nav.insertBefore(sw, adm);
  // 💓 TrainerPulse, the facilitators' own app: a trainer's bar only (never a trainee's, nor 👁 Switch View), in a new tab
  if(adminOn()) nav.insertAdjacentHTML("beforeend", `<button type="button" class="lp-sec lp-pulse" data-href="${TRAINER_PULSE}" onclick="window.open(this.dataset.href, '_blank', 'noopener')" title="TrainerPulse: opens in a new tab">💓 TrainerPulse</button>`);
  nav.insertAdjacentHTML("beforeend", portal);
  return t.innerHTML;
};

/* ---------- 📚 Dashboard (#/modules): the modules, then the training pages ---------- */
// What the program adds to the landing page. A file that used to hang something on the dashboard (a stat
// card, a badge on a lesson card) registers it here instead: window.LSH_HOME_STATS holds () => HTML for the
// row of stat cards under the progress bar, window.LSH_HOME_LESSON_TAGS holds (lesson) => HTML for a tag
// beside that lesson's Knowledge Check score, and window.LSH_HOME_NOTICES holds () => HTML for anything
// that needs the trainee's eye the moment they open the page (a live 🎲 task). js/ft-simulators.js
// registers the graded calls in the first two; js/ft-admin-ops.js registers the task card.
// window.LSH_HOME_CARD_EXTRA holds (lesson) => HTML for a button beside a lesson card's Start,
// window.LSH_HOME_GRID_CARDS holds () => [{after: lesson id, html}] — cards of the program's own placed in the
// lesson grid right after a lesson (in the order they run), and window.LSH_HOME_BELOW_LESSONS holds () => HTML
// for a row under the lesson cards (wrap it in .lsh-below).
const hooks = (name, arg) => (window[name] || []).map(f => { try{ return f(arg) || ""; }catch(err){ return ""; } }).join("");
const lessonTags = d => hooks("LSH_HOME_LESSON_TAGS", d);

// 📚 Dashboard's own pages (CFG.modules, this viewer's — Task Tracker, Monitoring Sheet, My Notes, Tasks,
// My Performance; an admin's Orientation): one 📂 My Pages ▾ menu in the top bar, so the dashboard itself
// keeps its height for the lesson cards. 🎯 Focus is already its own button in the bar, so it isn't repeated.
// The menu uses js/lsh-topbar.js's .lsh-grp markup and styles (its outside-click close included).
function pagesMenu(){
  if(state.adminPreview) return "";   // an admin's 👁 Switch View: no 📂 My Pages (Notes, My Performance are a trainee's own)
  const items = pages().filter(m => (m.view || m.run) && m.run !== "openFocusPanel()");
  if(!items.length) return "";
  let total = 0, on = false;
  const rows = items.map(m => {
    const n = typeof m.badge === "function" ? (Number(m.badge()) || 0) : 0;
    const act = !!(m.view && state.view === m.view);
    total += n; on = on || act;
    const go = (m.run ? m.run : `goto('${m.view}')`) + ";if(window.lshCloseTopMenus)lshCloseTopMenus()";
    return `<button type="button" role="menuitem"${act ? ` class="active"` : ""} onclick="${go}" title="${e(m.about || "")}">${e(m.icon || "")} ${e(m.label || "")}${n ? `<span class="nav-badge">${n}</span>` : ""}</button>`;
  }).join("");
  const toggle = "event.stopPropagation();var g=this.parentNode,o=!g.classList.contains('open');if(window.lshCloseTopMenus)lshCloseTopMenus();if(o){g.classList.add('open');this.setAttribute('aria-expanded','true');}";
  return `<div class="lsh-grp lp-pages-menu" data-grp="mypages"><button type="button" class="lp-sec${on ? " active" : ""}" aria-haspopup="true" aria-expanded="false" title="Your own pages" onclick="${toggle}">📂<span class="lsh-grp-word"> My Pages</span> ▾${total ? `<span class="nav-badge">${total}</span>` : ""}</button><div class="lsh-grp-menu" role="menu">${rows}</div></div>`;
}

// Resume, the certificate and the feedback card: the landing page carries them, so nothing a trainee
// needs is left on a home page they no longer open.
function homeActions(done, total){
  const resume = typeof window.resumeLabel === "function" ? resumeLabel() : "";
  const cert = (typeof window.certData === "function" && state.traineeId) ? certData() : null;
  const html = (resume ? `<button class="btn btn-primary resume-btn" onclick="resumeWhereLeftOff()">▶ Resume where you left off <span>${e(resume)}</span></button>` : "")
    + (cert ? (cert.eligible
      ? `<button class="btn cert-hero-btn" onclick="downloadCertificatePdf(null)">🎓 Download my Certificate</button><button class="btn btn-ghost cert-hero-view" onclick="openCertificate()">View</button>`
      : `<span class="cert-hero-locked" title="Finish the lessons to unlock your certificate (${done}/${total} lessons finished)">🎓 Certificate · ${done}/${total}</span>`) : "");
  return html ? `<div class="lp-home-acts">${html}</div>` : "";
}
// The step-timeline (a circle per lesson, under the hero) is gone: the lesson cards sit right below it and say
// the same thing, and the row it took is the room the day cards needed on one screen.
// The pinned 📌 Training Orientation and Rules card (first, on the left) and what needs the eye next (the
// next-step band, a live task) share one compact row, side by side, so the lesson cards keep the height for the one-screen rule. Either one
// alone takes the whole row; phones and narrow windows stack them.
const topRow = (notices, pins, scores) => (notices || scores) && pins
  ? `<div class="dash-pair"><div class="dash-pair-pin">${pins}</div><div class="dash-pair-now">${notices}${scores}</div></div>`
  : notices + pins + scores;
// 📚 Dashboard's lesson cards, compact: the lesson's icon sits beside its Start button instead of on a band of its
// own, so a card is about half as tall and many more fit on one screen (only here: other pages keep the full card).
function gridCards(all){
  const extra = []; (window.LSH_HOME_GRID_CARDS || []).forEach(f => { try{ extra.push(...(f() || [])); }catch(err){} });
  const cards = {}; all.forEach(d => { cards[d.id] = compactCard(moduleCard(d), d); });
  // A course can lay the grid out itself (window.LSH_HOME_GRID_LAYOUT): it is handed every lesson's card, the
  // cards its own hook made and tags(lesson) for the badges LSH_HOME_LESSON_TAGS registers (the graded call of
  // a mock-call lesson), and returns the whole grid. Foundational Training lays it out by day.
  if(typeof window.LSH_HOME_GRID_LAYOUT === "function"){
    try{ const out = window.LSH_HOME_GRID_LAYOUT({lessons: all, cards, extra, tags: lessonTags}); if(out) return out; }catch(err){}
  }
  return all.map(d => cards[d.id] + extra.filter(x => Number(x.after) === Number(d.id)).map(x => x.html).join("")).join("");
}
function compactCard(html, d){
  const t = document.createElement("template"); t.innerHTML = String(html).trim();
  const card = t.content.firstElementChild; if(!card) return html;
  const icon = card.querySelector(".module-body .module-icon"), start = card.querySelector(".module-start-btn");
  if(!start) return html;
  const row = document.createElement("div"); row.className = "mc-startrow";
  if(icon) row.appendChild(icon);
  row.appendChild(start);
  // a program's own button beside Start (window.LSH_HOME_CARD_EXTRA: (lesson) => HTML), e.g. the day's instructions deck
  const extra = d ? hooks("LSH_HOME_CARD_EXTRA", d) : "";
  if(extra) row.insertAdjacentHTML("beforeend", extra);
  const grid = card.querySelector(".mc-grid");
  (grid || card.lastElementChild).before(row);
  const body = card.querySelector(".module-body");
  if(body && !body.textContent.trim() && !body.querySelector("img, svg")) body.remove();
  // the small buttons in one line: a short label, the full one on hover
  card.querySelectorAll(".mc-grid > button").forEach(b => {
    const full = b.textContent.trim(), short = full.replace(/Finish Training/, "Finish").replace(/Video Presentation/, "Video");
    if(short !== full){ b.title = b.title || full; b.setAttribute("aria-label", full); [...b.childNodes].forEach(n => { if(n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/Finish Training/, "Finish").replace(/Video Presentation/, "Video"); }); }
  });
  card.classList.add("mc-compact");
  return card.outerHTML;
}
function renderModules(){
  const all = lessons(), done = doneIn(state.progress), pinned = (CFG.pinned() || []).filter(Boolean);
  const viewer = isTrainee() || !!state.adminPreview;
  const pct = all.length ? Math.round(done / all.length * 100) : 0;
  // Hero + step-timeline, then one top row: the pinned orientation card and, beside it, the scores (.dash-side,
  // drawn as tiles; a live notice such as a trainer's task goes above them), then the lesson cards (moduleCard(),
  // with js/lsh-dashboard.js's Start / Topics / Finish Training row) across the full width, with whatever
  // LSH_HOME_GRID_CARDS places between them (the no-discussion days' instruction decks, in day order).
  return `<div class="dash-top">
      <div class="dash-hero">
        <div class="dash-hero-text">
          <h1><span class="hl"><svg class="hero-spark hero-spark-lead" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5 Z" fill="#F0C08A"/><path d="M33 3 L34.6 7.4 L39 9 L34.6 10.6 L33 15 L31.4 10.6 L27 9 L31.4 7.4 Z" fill="#fff"/><circle cx="6" cy="33" r="2.4" fill="#B5651F"/></svg>Legal VA Personal Injury Foundations Workshop<svg class="hero-spark" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5 Z" fill="#F0C08A"/><path d="M33 3 L34.6 7.4 L39 9 L34.6 10.6 L33 15 L31.4 10.6 L27 9 L31.4 7.4 Z" fill="#fff"/><circle cx="6" cy="33" r="2.4" fill="#B5651F"/></svg></span></h1>
          <p>Build the foundation every legal VA needs: how U.S. law firms work, the roles in a case, and how to communicate like a pro.</p>
        </div>
        ${viewer ? `<div class="dash-hero-ribbon">${completionRibbonSvg(pct, done)}</div>` : ""}
      </div>
    </div>
    <div class="dash-main">
      ${topRow(hooks("LSH_HOME_NOTICES"), pinned.map(d => moduleCard(d)).join(""), `<div class="dash-side"><div class="dash-side-inner">
        <div class="card stat"><div class="num" data-ft-pts="progress">${pct}%</div><div class="lbl">Program complete</div></div>
        <div class="card stat"><div class="num">${done} / ${all.length}</div><div class="lbl">Lessons finished</div></div>
        ${typeof renderFeedbackDashCard === "function" ? renderFeedbackDashCard() : ""}
        ${typeof renderRankingCard === "function" ? renderRankingCard() : ""}
        ${hooks("LSH_HOME_STATS")}
        ${homeActions(done, all.length)}
      </div></div>`)}
      <div class="module-grid">${gridCards(all)}</div>
      ${hooks("LSH_HOME_BELOW_LESSONS")}
    </div>`;
}
// Exposed globally so a direct, non-routed call (e.g. js/ft-updates.js's FT_OFF_VIEWS fallbacks, which call
// renderDashboard() by name instead of going through render()) still reaches this page, not the raw engine's.
window.renderModules = renderModules;

/* ---------- 🏅 the Scorecard: every grading system's items, its average, and the overall ---------- */
// ✎ a trainer's own score on an item (labreview:<id>.overrides[ref] = {pct, note, at, by}): only for the items whose ref is in
// OVERRIDABLE, which have no trainer's field of their own (an answer sheet's grade, a Monitoring Sheet items' review). Every
// other editable item (EDITABLE: a Knowledge Check, a mock call or demo, a Practice Session, the Monitoring Sheet) is edited in
// its own trainer's field, so it reads like any trainer's score. No ref, no edit: never matched by name.
const EDITABLE = /^(?:(?:kc|kcread|act|run|assess|items):.+|monitor)$/;
const OVERRIDABLE = /^(?:assess|items):.+$/;
const numPct = v => v != null && v !== "" && isFinite(Number(v)) ? Math.max(0, Math.min(100, Math.round(Number(v)))) : null;
const overrideOf = (rec, ref) => { const o = ref && OVERRIDABLE.test(ref) ? ((((rec || {})["labreview:"] || {}).overrides) || {})[ref] : null; return o && numPct(o.pct) != null ? o : null; };
// (+ the trainer's added points, labreview:<id>.extra = {points, note, at, by}: straight onto the overall, which stays at 100 at most)
const extraOf = rec => { const x = (((rec || {})["labreview:"] || {}).extra) || null, n = x && x.points != null && x.points !== "" && isFinite(Number(x.points)) ? Math.round(Number(x.points) * 10) / 10 : 0;
  return n ? {points:n, note:String(x.note || ""), at:x.at || "", by:x.by || ""} : null; };
function compute(ctx){
  // (the trainee's live progress, progress:<id>.data["day-progress"], when it was read with the rest — as the 📋 Batch Sheet
  // reads it — over the copy kept on their trainee record, which can be behind: a Knowledge Check graded on the trainee's page
  // is in the live one first, so the 📊 Weekly Ranking and the summaries showed it empty while the Batch Sheet showed its %)
  const live = ctx && ctx.rec && ctx.rec["progress:"] && ctx.rec["progress:"].data && ctx.rec["progress:"].data["day-progress"];
  if(live && typeof live === "object") ctx = Object.assign({}, ctx, {progress: Object.assign({}, ctx.progress || {}, live)});
  const rows = CFG.sources.map(s => {
    let items = [];
    // (ctx.reviewedOnly: without the automatic scores no trainer has reviewed yet, items marked auto — the Weekly Ranking's ⤓ Fill)
    try{ items = (s.items(ctx) || []).filter(x => x && !(ctx.reviewedOnly && x.auto)); }catch(err){ items = []; }
    // (✎ an override keeps the item's own date, so a week's ⤓ Fill still places it in its week)
    // (CFG.overridesReference: a trainer's override is kept as a note, not as the item's score)
    items = items.map(x => { const o = overrideOf(ctx.rec, x.ref); if(o && CFG.overridesReference) return Object.assign({}, x, {override:o});
      return o ? Object.assign({}, x, {orig:x.pct, pct:numPct(o.pct), overridden:true, auto:false,
      why:`Trainer’s score ${numPct(o.pct)}% (was ${typeof x.pct === "number" ? Math.round(x.pct) + "%" : "—"})${o.note ? ": " + o.note : ""}${x.why || x.note ? " · " + (x.why || x.note) : ""}`}) : x; });
    // (📎 an item the program doesn't score — CFG.scored, or a source marked reference — is shown with no score and counted nowhere)
    const isRef = x => !!(s.reference || x.reference || (typeof CFG.scored === "function" && !CFG.scored(x, s)));
    items = items.map(x => isRef(x) ? Object.assign({}, x, {reference:true, refPct:x.pct, pct:null, mark5:null, note:x.refNote != null ? x.refNote : x.note}) : x);
    const g = items.filter(x => typeof x.pct === "number" && isFinite(x.pct));
    return {s, items, graded:g.length, reference:!!(s.reference || (items.length && items.every(i => i.reference))), avg:g.length ? Math.round(g.reduce((n, x) => n + x.pct, 0) / g.length) : null};
  });
  // (a source marked noOverall is shown with its own average but left out of the overall: its scores come from the others)
  const have = rows.filter(r => r.avg != null && !r.s.noOverall && !r.reference);
  // (CFG.overallReference: no overall score and no added points: 📎 Additional Reference)
  if(CFG.overallReference) return {rows, overall:null, overallBase:null, extra:null, refExtra:ctx.range ? null : extraOf(ctx.rec), reference:true, graded:have.reduce((n, r) => n + r.graded, 0), systems:have.length, done:doneIn(ctx.progress), total:lessons().length};
  const base = have.length ? Math.round(have.reduce((n, r) => n + r.avg, 0) / have.length) : null;
  // (+ points: on the whole training's overall only, not a week's — they carry no week)
  const extra = ctx.range ? null : extraOf(ctx.rec);
  const overall = extra && base != null ? Math.max(0, Math.min(100, Math.round(base + extra.points))) : base;
  return {rows, overall, overallBase:base, extra, graded:have.reduce((n, r) => n + r.graded, 0), systems:have.length, done:doneIn(ctx.progress), total:lessons().length};
}
// how the overall was worked out, in words (for a hover)
const overallWhy = sc => sc && sc.reference ? REF_LABEL + ": no overall score" : !sc || sc.overall == null ? "Nothing graded yet" : `The average of ${sc.systems} grading system${sc.systems === 1 ? "" : "s"} = ${sc.overallBase}%`
  + (sc.extra ? ` · base ${sc.overallBase}% ${sc.extra.points < 0 ? "−" : "+"} ${Math.abs(sc.extra.points)} point${Math.abs(sc.extra.points) === 1 ? "" : "s"}${sc.extra.note ? " (" + sc.extra.note + ")" : ""} = ${sc.overall}%${sc.overallBase + sc.extra.points > 100 ? " (100% at most)" : ""}` : "");
// ✎ the trainer's writes (labreview:<id>): read strictly — a failed read throws, never taken for an empty record and saved over
// the trainer's other reviews — merged into the fresh record, then the Scorecards read again
async function writeLab(id, mut){
  const cur = (await sharedGetStrict("labreview:" + id)) || {};
  mut(cur);
  if(await sharedSet("labreview:" + id, cur) === false) throw new Error("save");
  AS.rows = null; SC.at = 0;
  return cur;
}
async function setOverride(id, ref, o){
  if(!id || !OVERRIDABLE.test(String(ref || ""))) throw new Error("ref");
  const v = o ? numPct(o.pct) : null;
  return writeLab(id, cur => { cur.overrides = cur.overrides || {};
    if(v == null) delete cur.overrides[ref];
    else cur.overrides[ref] = {pct:v, note:String((o && o.note) || "").trim().slice(0, 600), at:new Date().toISOString(), by:"trainer"}; });
}
async function setExtra(id, x){
  if(!id) throw new Error("id");
  const n = x && x.points != null && String(x.points).trim() !== "" && isFinite(Number(x.points)) ? Math.max(-100, Math.min(100, Math.round(Number(x.points) * 10) / 10)) : null;
  return writeLab(id, cur => { if(!n) delete cur.extra;
    else cur.extra = {points:n, note:String((x && x.note) || "").trim().slice(0, 600), at:new Date().toISOString(), by:"trainer"}; });
}
const keyed = () => CFG.sources.filter(s => s.key);
// the trainee's own records
const SC = {id:null, rec:{}, shared:{}, sharedIn:false, at:0, loading:null};
function loadMine(force){
  if(!isTrainee() || SC.loading) return SC.loading;
  if(!force && SC.id === state.traineeId && Date.now() - SC.at < 120000) return null;
  const id = state.traineeId, mine = keyed().map(s => s.key + id), pub = SC.sharedIn ? [] : CFG.shared.slice();
  SC.at = Date.now();
  SC.loading = sharedGetMany(mine.concat(pub)).then(vals => {
    if(state.traineeId !== id) return;
    SC.id = id; SC.rec = {};
    keyed().forEach((s, i) => { SC.rec[s.key] = vals[i] || null; });
    pub.forEach((k, i) => { SC.shared[k] = vals[mine.length + i] || null; });
    if(pub.length) SC.sharedIn = true;
  }).catch(() => {}).then(() => { SC.loading = null; if(state.view === "scorecard" || state.view === "mysheet") render(); });
  return SC.loading;
}
const mineCtx = () => ({id:state.traineeId, progress:state.progress || {}, rec:SC.id === state.traineeId ? SC.rec : {}, shared:SC.shared, since:String(state.traineeRegisteredAt || "").slice(0, 10)});
window.addEventListener("focus", () => { if(isTrainee() && SC.id && state.view === "scorecard") loadMine(); });
function detail(sc){
  return `<div class="sc-grid">${sc.rows.filter(r => !r.s.hidden).map(r => `<div class="card sc-src">
      <div class="sc-src-h"><span class="sc-src-ic">${r.s.icon}</span><b>${e(r.s.label)}</b>${r.reference ? `<span class="sc-pill t-none">${REF_LABEL}</span>` : `<span class="sc-pill t-${tier(r.avg)}">${pctTxt(r.avg)}</span>`}</div>
      ${r.s.about ? `<p class="sc-about">${e(r.s.about)}</p>` : ""}
      ${r.items.length ? `<table class="sc-tbl"><tbody>${r.items.map(x => `<tr><td>${e(x.name)}${x.note ? `<span>${e(x.note)}</span>` : ""}${x.why && x.why !== x.note ? `<details class="sc-why"><summary>Why</summary>${e(x.why)}</details>` : ""}${x.override && x.override.note ? `<span>${REF_LABEL} · trainer’s note: ${e(x.override.note)}</span>` : ""}</td><td class="sc-n t-${tier(x.pct)}" title="${e(x.why || x.note || "")}">${x.reference ? `<small>${REF_LABEL}</small>` : pctTxt(x.pct)}${x.overridden ? ` <small aria-label="the trainer’s score">✎</small>` : ""}</td></tr>`).join("")}</tbody></table>`
        : `<p class="sc-empty">Nothing graded here yet.</p>`}
    </div>`).join("")}</div>`;
}
function ring(pct, why){
  if(CFG.overallReference) return `<div class="sc-ring t-none" style="--p:0"${why ? ` title="${e(why)}"` : ""}><span>📎</span><small>Additional Reference</small></div>`;
  const p = pct == null ? 0 : Math.max(0, Math.min(100, pct));
  return `<div class="sc-ring t-${tier(pct)}" style="--p:${p}"${why ? ` title="${e(why)}"` : ""}><span>${pctTxt(pct)}</span><small>overall</small></div>`;
}
// (a source marked hidden has no card or column of its own: its items are shown on another's, js/ft-program.js)
const shown = () => CFG.sources.filter(s => !s.hidden);
const REF_LABEL = "📎 Not scored";
const HOW = (CFG.overallReference ? "Only what the Training Guide grades is scored: each grading system’s score is the average of its scored items. Everything else is shown in grey with a 📎 (for reference): shown with its feedback, with no score, counted nowhere — and there is no overall score." : "Each grading system’s score is the average of its graded items; the overall score is the average of the grading systems that have a score, so each one counts the same.") +
  (shown().some(s => s.noOverall) ? ` (${shown().filter(s => s.noOverall).map(s => s.label).join(", ")}: shown, but not counted again in the overall, as its marks come from the other systems.)` : "");
function renderScorecard(){
  const sc = compute(mineCtx()), loaded = !isTrainee() || SC.id === state.traineeId;
  return `<div class="card sc-hero">
      ${ring(loaded ? sc.overall : null, loaded ? overallWhy(sc) : "")}
      <div class="sc-hero-t"><p class="lp-eyebrow">📚 Dashboard · My Performance</p><h1>🏅 My Performance</h1>
        <p>Every grade the platform gives you, collected from all of its grading systems: ${shown().map(s => e(s.label)).join(", ")}.</p>
        <div class="sc-facts"><span><b>${sc.done} / ${sc.total}</b> lessons finished</span><span><b>${sc.graded}</b> graded item${sc.graded === 1 ? "" : "s"}</span><span><b>${sc.systems} / ${shown().length}</b> grading systems with a score</span></div></div>
      <div class="sc-hero-acts"><button class="btn btn-ghost btn-sm" onclick="(window.lshNoCopy&&lshNoCopy.printOwn?lshNoCopy.printOwn():window.print())">🖨 Print</button></div>
    </div>
    ${loaded ? detail(sc) : `<div class="card" style="padding:28px;text-align:center;color:var(--ink-soft);">Collecting your grades…</div>`}
    <p class="sc-how">${HOW}</p>`;
}

/* ---------- the pages ---------- */
const __render = window.render;
window.render = function(){
  // Anything that still sets a home view directly (the engine's sign-in, a resume, a page this program
  // has turned off) lands on 📚 Dashboard, so there is one landing page however the trainee got here — signed
  // in or not (renderModules() already has its own "not signed in" note instead of a personal progress bar).
  if(atHome(state.view)){ state.view = HOME; try{ if(typeof syncRouteHash === "function") syncRouteHash(); }catch(err){} }
  const v = state.view;
  if(v !== "scorecard" && v !== "modules") return __render.apply(this, arguments);
  if(v === "scorecard" && adminOn()){ state.adminTab = "scorecards"; state.view = "admin"; return __render.apply(this, arguments); }
  // (a trainee's 🏅 My Performance is part of 📋 My Progress & Performance, js/ft-batch-sheet.js #/mysheet)
  if(v === "scorecard" && isTrainee() && window.FTBatchSheet){ state.view = "mysheet"; try{ if(typeof syncRouteHash === "function") syncRouteHash(); }catch(err){} return window.render(); }
  // 📚 Dashboard is the landing page for every viewer, signed in or not (renderModules() already has its own
  // "not signed in" note instead of a personal progress bar) — only 🏅 My Performance still needs an identity
  // to compute, so that one alone falls back to the old dashboard/login flow when there isn't one.
  if(v === "scorecard" && !state.traineeId && !state.isAdmin && !state.adminPreview){ state.view = "dashboard"; return __render.apply(this, arguments); }
  const app = document.getElementById("app");
  app.innerHTML = renderTopbar() + (v === "modules" ? `<main class="main-dash">${renderModules()}</main>` : `<main class="main-lp">${renderScorecard()}</main>`) + renderFooter();
  try{ afterRender(); }catch(err){}
  if(v === "scorecard" && isTrainee()) loadMine(SC.id !== state.traineeId || Date.now() - SC.at > 60000);
};

/* ---------- 🛡 Admin Master Control → 🏅 Scorecards: every trainee's, in one table ---------- */
const AS = {rows:null, loading:false, fresh:false, batch:"", open:{}};
window.addEventListener("ft-roster-changed", () => { AS.rows = null; });
async function loadAdmin(){
  AS.loading = true;
  try{
    if(AS.fresh && typeof loadAdminLedgerQuiet === "function"){ AS.fresh = false; await loadAdminLedgerQuiet(); }   // ↻ Refresh: the trainees again too
    const people = await ftActiveRoster();
    const ks = keyed(), want = [];
    people.forEach(r => ks.forEach(s => want.push(s.key + r.id)));
    const vals = await sharedGetMany(want.concat(CFG.shared)), shared = {};
    CFG.shared.forEach((k, i) => { shared[k] = vals[want.length + i] || null; });
    AS.rows = people.map((r, i) => {
      const rec = {}; ks.forEach((s, j) => { rec[s.key] = vals[i * ks.length + j] || null; });
      return {id:r.id, name:r.name || r.id, batch:r.batch || "", sc:compute({id:r.id, progress:r.dayProgress || {}, rec, shared, since:String(r.registeredAt || "").slice(0, 10)})};
    }).sort((a, b) => (a.batch || "").localeCompare(b.batch || "") || (a.name || "").localeCompare(b.name || ""));
  }catch(err){ AS.rows = []; }
  AS.loading = false;
  if(state.view === "admin" && state.adminTab === "scorecards") render();
}
function renderAdminScores(){
  if(!AS.rows){ if(!AS.loading) loadAdmin(); return `<div class="card" style="padding:28px;text-align:center;color:var(--ink-soft);">Collecting every trainee’s grades…</div>`; }
  const batches = [...new Set(AS.rows.map(r => batchLabel(r.batch)).filter(Boolean))].sort();
  const rows = AS.rows.filter(r => !AS.batch || batchLabel(r.batch) === AS.batch);
  const cell = pct => `<td class="sc-n t-${tier(pct)}">${pctTxt(pct)}</td>`;
  return `<div class="card sc-admin">
    <div class="sc-admin-bar"><div><h2>🏅 Scorecards</h2><p class="sc-about">Each trainee’s grades, collected from all of the platform’s grading systems. Click a trainee for the details.</p></div>
      <span><select onchange="lshProgram.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option ${b === AS.batch ? "selected" : ""}>${e(b)}</option>`).join("")}</select>
      <button class="btn btn-ghost btn-sm" onclick="lshProgram.refresh()">↻ Refresh</button></span></div>
    ${rows.length ? `<div class="sc-scroll"><table class="sc-tbl sc-admin-tbl"><thead><tr><th>Trainee</th><th>Batch</th><th>Lessons</th>${shown().map(s => `<th>${s.icon} ${e(s.label)}</th>`).join("")}<th>Overall</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="sc-row" onclick="lshProgram.toggle('${e(r.id)}')"><td class="sc-who"><b>${e(r.name)}</b></td><td class="sc-batch" title="${e(r.batch)}">${e(batchLabel(r.batch))}</td><td>${r.sc.done} / ${r.sc.total}</td>${r.sc.rows.filter(x => !x.s.hidden).map(x => x.reference ? `<td class="sc-n t-none"><small>${REF_LABEL}</small></td>` : cell(x.avg)).join("")}${r.sc.reference ? `<td class="sc-n t-none" title="${e(overallWhy(r.sc))}"><small>${REF_LABEL}</small></td>` : cell(r.sc.overall).replace("<td ", `<td title="${e(overallWhy(r.sc))}" `)}</tr>
        ${AS.open[r.id] ? `<tr class="sc-open"><td colspan="${shown().length + 4}">${detail(r.sc)}</td></tr>` : ""}`).join("")}
    </tbody></table></div>` : `<p class="sc-empty">No approved trainees${AS.batch ? " in this batch" : ""} yet.</p>`}
    <p class="sc-how">${HOW}</p></div>`;
}
// The Admin screen's tabs, grouped in the same sections: a row of sections, then the open section's tabs (one row each,
// scrolling sideways on a phone) instead of every tab in one long bar. A tab not in LSH_PROGRAM.adminGroups goes to
// Admin Master Control, so a new tab is never lost.
const GROUPS = [
  {id:"admin", label:"🛡 Admin Master Control"}, {id:"modules", label:"📚 Dashboard"},
  {id:"lab", label:"🛠 Practice Lab"}, {id:"scorecard", label:"🏅 Scorecard"}
];
Object.entries(CFG.adminGroupLabels || {}).forEach(([id, label]) => { const g = GROUPS.find(x => x.id === id); if(g) g.label = label; });
// (a program's own sections, after the four: LSH_PROGRAM.adminSections, e.g. 📊 Weekly Reports beside 🏅 Scorecard)
(CFG.adminSections || []).forEach(x => { if(x && x.id && !GROUPS.some(g => g.id === x.id)) GROUPS.push({id:x.id, label:x.label || x.id}); });
// (a program's order for the section buttons: LSH_PROGRAM.adminOrder, ids first to last; a section it doesn't list keeps its place after them)
if(Array.isArray(CFG.adminOrder)){ const o = CFG.adminOrder, at = g => { const i = o.indexOf(g.id); return i < 0 ? o.length : i; }; GROUPS.sort((a, b) => at(a) - at(b)); }
const groupOf = tab => { const g = CFG.adminGroups || {}; return Object.keys(g).find(k => (g[k] || []).includes(tab)) || "admin"; };
function groupTabs(out){
  if(out.indexOf("lp-admin-tabs") >= 0) return out;   // (grouped already)
  const a = out.indexOf('<div class="admin-tabs"'); if(a < 0) return out;
  // (the strip's own closing tag, nested <div>s counted: a tab added later — 📢 Announcements, 📧 EOD Inbox — sits after one)
  let b = -1; { const re = /<div\b|<\/div>/g; re.lastIndex = a; let depth = 0, m; while((m = re.exec(out))){ depth += m[0] === "</div>" ? -1 : 1; if(!depth){ b = m.index + 6; break; } } }
  if(b < 0) return out;
  const t = document.createElement("template"); t.innerHTML = out.slice(a, b);
  const tabs = [...t.content.querySelectorAll(".admin-tab-btn")].map(x => ({id:((x.getAttribute("onclick") || "").match(/setAdminTab\('([^']+)'\)/) || [])[1], html:x.outerHTML})).filter(x => x.id && !(CFG.adminHidden || []).includes(x.id));
  if(!tabs.length) return out;
  const cur = groupOf(state.adminTab || "audit");
  // a section's lead tab (LSH_PROGRAM.adminLead, e.g. {scorecard: "batchsheet"}) comes first, so the section's button opens on it
  const lead = CFG.adminLead || {};
  const secs = GROUPS.map(g => ({g, tabs:tabs.filter(x => groupOf(x.id) === g.id).sort((a, b) => (b.id === lead[g.id]) - (a.id === lead[g.id]))})).filter(x => x.tabs.length);
  // (a section with one tab — 📊 Weekly Reports, 🔗 Drive Links, 📦 Intake Packets, a 🏅 Scorecard left with its Batch Sheet — is a
  // button of its own: no count, and no row under it repeating the same button; the row stays in the page, hidden, so the open
  // tab is still there)
  const solo = x => x.tabs.length === 1;
  const open = secs.find(x => x.g.id === cur) || secs[0];
  const bar = `<div class="admin-tabs lp-admin-tabs"><div class="lp-admin-secs">${secs.map(x => `<button type="button" class="lp-admin-sec${x.g.id === cur ? " active" : ""}" onclick="setAdminTab('${x.tabs[0].id}')">${x.g.label}${solo(x) ? "" : `<span>${x.tabs.length}</span>`}</button>`).join("")}</div>
    <div class="lp-admin-row"${solo(open) ? " hidden" : ""}>${open.tabs.map(x => x.html).join("")}</div></div>`;
  return out.slice(0, a) + bar + out.slice(b);
}
// (the tabs are grouped by whichever wrapper of renderAdmin runs last — window.lshAdminOut — so a tab a later script adds
// (ftAdminTab: 📢 Announcements, 📧 EOD Inbox) is in its section like the rest, not left loose in the bar)
window.lshAdminOut = (me, out) => window.renderAdmin === me ? groupTabs(out) : out;
const __admin = window.renderAdmin;
const lshAdmin = window.renderAdmin = function(){
  // a program can fold the 🏅 Scorecards tab into a page of its own (LSH_PROGRAM.adminScorecardsTab: the tab to open instead)
  if(CFG.adminScorecardsTab && state.adminTab === "scorecards") state.adminTab = CFG.adminScorecardsTab;
  const tab = CFG.adminScorecardsTab ? "" : `<button class="admin-tab-btn ${state.adminTab === "scorecards" ? "active" : ""}" onclick="setAdminTab('scorecards')">🏅 Scorecards</button>`;
  if(state.isAdmin && state.adminTab === "scorecards"){
    state.adminTab = "opendays";                   // borrow the tab bar…
    const out = __admin.apply(this, arguments);
    state.adminTab = "scorecards";
    const end = out.indexOf("</div>", out.indexOf("admin-tabs"));
    return lshAdminOut(lshAdmin, out.slice(0, end).replace(/admin-tab-btn active/g, "admin-tab-btn") + tab + "</div>" + renderAdminScores());
  }
  const out = __admin.apply(this, arguments);
  const end = out.indexOf("</div>", out.indexOf("admin-tabs"));
  return lshAdminOut(lshAdmin, end > 0 ? out.slice(0, end) + tab + out.slice(end) : out);
};

// 🛡 Admin Master Control (SOPs, Database Maintenance, Orientation, Attendance, Batches), 🔓 Open Lessons (Open Lessons,
// Curriculum, Feedback and Monitoring Rubric, Feedback Style) and 🏅 Scorecard (📋 Batch Sheet): bigger, bolder text, the way the Main Portal's admin pages
// read. The page is marked while one of those sections is open (body.lp-sec-admin), and only then.
const BIG_SECS = ["admin", "modules", "scorecard"];
const __lpRender = window.render;
if(typeof __lpRender === "function") window.render = function(){
  try{ document.body.classList.toggle("lp-sec-admin", state.view === "admin" && !!state.isAdmin && !state.traineeId && BIG_SECS.includes(groupOf(state.adminTab || "audit"))); }catch(err){}
  return __lpRender.apply(this, arguments);
};

window.lshProgram = {
  compute, section, mine:() => compute(mineCtx()),
  // ✎ the trainer's edits (js/ft-batch-sheet.js FTBatchSheet.editScore): which refs can be edited, the override on one, and
  // the writes; overallWhy(sc): the overall in words
  editable:ref => EDITABLE.test(String(ref || "")), overridable:ref => OVERRIDABLE.test(String(ref || "")),
  override:(rec, ref) => overrideOf(rec, ref), extra:rec => extraOf(rec), setOverride, setExtra, overallWhy,
  // 🏅 My Performance as a block, for 📋 My Progress (js/ft-batch-sheet.js): one page for the trainee's grades and progress
  performanceHtml(){ if(!isTrainee()) return ""; loadMine(SC.id !== state.traineeId || Date.now() - SC.at > 60000); return renderScorecard(); },
  scorecard(){ if(adminOn()){ state.adminTab = CFG.adminScorecardsTab || "scorecards"; goto("admin"); } else goto("scorecard"); },
  batch(b){ AS.batch = b; render(); },
  refresh(){ AS.rows = null; AS.fresh = true; render(); },
  toggle(id){ AS.open[id] = !AS.open[id]; render(); }
};

const st = document.createElement("style"); st.id = "lsh-program"; st.textContent = `
/* the sections in the top bar */
.topbar .nav button.lp-sec{font-weight:700;}
/* 🎓 Training Directory ends the bar, so js/portal-link.js's own ← Training Directory button isn't shown */
.topbar .nav .nav-portal{display:none !important;}
/* the Admin screen's tabs, grouped: the sections, then the open section's tabs */
.admin-tabs.lp-admin-tabs{display:block !important;border-bottom:1px solid var(--line);margin-bottom:20px;white-space:normal;overflow:visible;}
.lp-admin-secs{display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;margin-bottom:6px;padding-bottom:2px;}   /* (one line, as the trainer asked; it scrolls sideways when the screen is narrower) */
.lp-admin-sec{font:inherit;font-size:13px;font-weight:800;border:1px solid #DDE1EC;background:#fff;color:var(--navy);border-radius:999px;padding:6px 11px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;flex:0 0 auto;}
.lp-admin-sec span{font-size:11px;font-weight:800;background:#ECEEF5;color:#4A5070;border-radius:999px;padding:1px 7px;}
.lp-admin-sec:hover{border-color:#353B57;} .lp-admin-sec.active{background:var(--navy);border-color:var(--navy);color:#fff;} .lp-admin-sec.active span{background:rgba(255,255,255,.2);color:#fff;}
.lp-admin-row{display:flex;gap:8px;flex-wrap:wrap;} .lp-admin-row[hidden]{display:none !important;}
@media(max-width:760px){
  /* a phone: the four sections in a 2 × 2 grid, the open section's tabs as buttons that wrap, so all of them show */
  .lp-admin-secs{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
  .lp-admin-sec{font-size:12.5px;padding:7px 8px;justify-content:center;white-space:normal;text-align:center;line-height:1.2;}
  .lp-admin-row{gap:6px;padding:4px 0 10px;}
  .lp-admin-row .admin-tab-btn{font-size:13px;padding:6px 11px;border:1px solid #DDE1EC !important;border-radius:999px;background:#fff;}
  .lp-admin-row .admin-tab-btn.active{background:#FFF3E6;border-color:var(--orange) !important;color:var(--navy);}
}
/* 🛡 Admin Master Control, 🔓 Open Lessons and 🏅 Scorecard: bigger, bolder text */
body.lp-sec-admin main summary{font-size:16.5px;}
body.lp-sec-admin main .lp-admin-sec{font-size:13px;font-weight:800;}
body.lp-sec-admin main .lp-admin-row .admin-tab-btn{font-size:16.5px;font-weight:800;}
/* (max(…, 1em): never smaller than the text around it, so nothing that was already bigger shrinks) */
body.lp-sec-admin main p, body.lp-sec-admin main li, body.lp-sec-admin main label{font-size:max(16px, 1em);line-height:1.6;}
body.lp-sec-admin main p, body.lp-sec-admin main li{font-weight:500;}
body.lp-sec-admin main td{font-size:max(16px, 1em);font-weight:600;}
body.lp-sec-admin main th{font-size:max(15px, 1em);font-weight:900;}
body.lp-sec-admin main input, body.lp-sec-admin main select, body.lp-sec-admin main textarea{font-size:16px;}
body.lp-sec-admin main button:not(.lp-admin-sec):not(.admin-tab-btn), body.lp-sec-admin main a.btn{font-size:15px;font-weight:800;}
body.lp-sec-admin main h3{font-size:24px;} body.lp-sec-admin main h4{font-size:18px;}
body.lp-sec-admin main p[style*="font-size"]{font-size:max(16px, 1em) !important;}
body.lp-sec-admin main .batch-folder .bf-name{font-size:18px;} body.lp-sec-admin main .batch-folder .bf-meta, body.lp-sec-admin main .bf-count{font-size:14.5px;font-weight:600;}
body.lp-sec-admin main .batch-folder .bf-actions button{font-size:14px;} body.lp-sec-admin main .bf-search input{font-size:16px;}
body.lp-sec-admin main .bf-shelf h2{font-size:19px;} body.lp-sec-admin main .empty-note, body.lp-sec-admin main .ops-empty{font-size:15.5px;}
/* 🏅 Scorecard → 📋 Batch Sheet: its small print (its tables are already large and keep their size) */
body.lp-sec-admin main .bs-at, body.lp-sec-admin main :is(.bs-card,.bs-ctl) .bs-batchmenu .bs-at, body.lp-sec-admin main .gs-menu .bs-pager span{font-size:14.5px !important;font-weight:700;}
body.lp-sec-admin main .bs-sbox{font-size:14px;} body.lp-sec-admin main .bs-omini .bs-sbox{font-size:12.5px;}
body.lp-sec-admin main .bs-note, body.lp-sec-admin main .bs-how, body.lp-sec-admin main .bs-view, body.lp-sec-admin main .bs-day, body.lp-sec-admin main .bs-ds-day{font-size:15.5px;}
body.lp-sec-admin main .bs-h span, body.lp-sec-admin main .bs-day-h span, body.lp-sec-admin main .bs-ctx b, body.lp-sec-admin main .bs-ctx-none{font-size:14.5px;}
body.lp-sec-admin main .gs td.bs-ocell{font-size:14px;} body.lp-sec-admin main .bs-oday span, body.lp-sec-admin main .bs-oacts li b, body.lp-sec-admin main .bs-otools small{font-size:13px;}
/* the Dashboard and Scorecard pages */
main.main-lp{max-width:1180px;margin:0 auto;padding:24px 16px 40px;}
.lp-eyebrow{font-size:11px !important;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--orange-deep) !important;margin:0 0 4px !important;}
/* .dash-hero-ribbon has order:-1 to sit in the grid's narrow first column (140px); without it (a plain admin,
   not previewing, gets no completion ribbon) the lone .dash-hero-text falls into that 140px column instead
   and wraps one word per line. Pin it to the wide column explicitly, ribbon or not — on both the Scorecard's
   main-lp and the Dashboard page's main-dash. */
main.main-lp .dash-hero-text,main.main-dash .dash-hero-text{grid-column:2;}
/* compact lesson cards (compactCard): the title, then the icon beside Start, then the small buttons on one row
   that wrap their words rather than cut them off */
main.main-dash .module-grid:has(.mc-compact){grid-auto-rows:minmax(0,1fr) !important;align-content:stretch !important;gap:12px !important;}
@media(min-width:1001px){main.main-dash .module-grid:has(> :nth-child(11)):not(:has(> .ftdd-daycell)){grid-template-columns:repeat(6,minmax(0,1fr)) !important;}}
main.main-dash .module-card.mc-compact{display:flex;flex-direction:column;height:100% !important;min-height:0 !important;}
main.main-dash .module-card.mc-compact > .module-head{padding:6px 8px 5px !important;min-height:0 !important;flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;overflow:hidden;}
main.main-dash .module-card.mc-compact .mh-title{font-size:14px !important;line-height:1.2 !important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
main.main-dash .module-card.mc-compact .mh-day{font-size:10px !important;line-height:1.15 !important;margin:0 0 1px !important;}
main.main-dash .module-card.mc-compact .mh-day:empty, main.main-dash .module-card.mc-compact .mh-day:not(:has(*)):is(:empty){display:none;}
main.main-dash .module-card.mc-compact > .mc-startrow{display:flex;align-items:stretch;gap:0;border-top:1px solid #9CA3B8;}
main.main-dash .module-card.mc-compact > .mc-startrow > .module-icon{flex:0 0 auto;width:46px;display:grid;place-items:center;font-size:22px !important;margin:0 !important;background:#F6F7FB;border-right:1px solid #9CA3B8;}
main.main-dash .module-card.mc-compact > .mc-startrow > .module-start-btn{flex:1 1 auto;min-height:0 !important;padding:5px 10px !important;font-size:14px !important;border-radius:0 !important;margin:0 !important;}
main.main-dash .module-card.mc-compact > .mc-grid{display:flex !important;grid-template-columns:none !important;border-top:1px solid #9CA3B8;margin-top:0 !important;}
main.main-dash .module-card.mc-compact > .mc-grid > button{flex:1 1 0;min-width:0;white-space:normal !important;line-height:1.2 !important;padding:5px 4px !important;font-size:12px !important;min-height:0 !important;overflow:visible !important;text-overflow:clip !important;grid-column:auto !important;}
main.main-dash .module-card.mc-compact > .mc-grid > button:not(:last-child){border-right:1px solid #9CA3B8 !important;}
/* 📚 Dashboard's top row, kept short: the pinned orientation card first, the next-step band (and any live task) beside it */
.dash-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);gap:12px;align-items:stretch;margin-bottom:10px;flex:0 0 auto;}
.dash-pair > div{min-width:0;display:flex;flex-direction:column;gap:8px;}
.dash-pair > div > *{margin:0 !important;}
.dash-pair > div > :last-child{flex:1 1 auto;}
.dash-pair-pin .module-card{width:100%;height:100%;display:flex;flex-direction:column;}
/* …and it takes the look of the stat tiles beside it, rather than reading as a white card on the navy band
   (js/lsh-dashboard.js paints .dash-main .module-card.mc-clean light, so these match its weight) */
.dash-main .dash-pair-pin .module-card.mc-clean{background:linear-gradient(135deg, var(--navy) 0%, var(--navy-soft) 100%) !important;border:1px solid rgba(255,255,255,.14) !important;box-shadow:var(--shadow) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;color:#fff;}
.dash-main .dash-pair-pin .module-card.mc-clean .module-head{background:none !important;color:#fff !important;border-top:0 !important;border-bottom:1px solid rgba(255,255,255,.12) !important;}
.dash-main .dash-pair-pin .module-card.mc-clean .mh-title,.dash-main .dash-pair-pin .module-card.mc-clean .mh-day{color:#fff !important;}
.dash-main .dash-pair-pin .module-card.mc-clean .module-start-btn{background:#D9DCE5 !important;border-color:#D9DCE5 !important;color:#1E2340 !important;}
.dash-main .dash-pair-pin .module-card.mc-clean .module-start-btn:hover{background:#B9BECC !important;border-color:#B9BECC !important;color:#1E2340 !important;}
.dash-main .dash-pair-pin .module-card.mc-clean .mc-grid,.dash-main .dash-pair-pin .module-card.mc-clean .mc-row{border-top:1px solid rgba(255,255,255,.12) !important;}
.dash-main .dash-pair-pin .module-card.mc-clean .mc-grid a,.dash-main .dash-pair-pin .module-card.mc-clean .mc-grid button:not(.module-start-btn),
.dash-main .dash-pair-pin .module-card.mc-clean .mc-row .module-finish-btn,.dash-main .dash-pair-pin .module-card.mc-clean .module-finish-btn{background:transparent !important;border-color:rgba(255,255,255,.18) !important;color:#E7EAF4 !important;}
.dash-main .dash-pair-pin .module-card.mc-clean .mc-grid a:hover,.dash-main .dash-pair-pin .module-card.mc-clean .mc-grid button:not(.module-start-btn):hover,
.dash-main .dash-pair-pin .module-card.mc-clean .mc-row .module-finish-btn:hover{background:rgba(255,255,255,.12) !important;color:#fff !important;}
.dash-pair .ftn{padding:9px 14px;}
.dash-pair .ftn-head{margin-bottom:4px;}
.dash-pair .ftn h3{font-size:16px;}
.dash-pair .ftn-now{padding:6px 10px;margin-bottom:4px;}
.dash-pair .ftn-now .btn{padding:4px 12px;font-size:12.5px;}
.dash-pair .ftn-then{margin:-2px 0 4px;}
.dash-pair .ftn-more > summary{padding:2px 0;font-size:12px;}
.dash-pair .ftn-after{margin-top:2px;font-size:12.5px;}
@media(max-width:1000px){.dash-pair{grid-template-columns:minmax(0,1fr);}}
/* 8 lessons read as a balanced 4x2 block, not the shared five-across default (js/lsh-dashboard.js) — narrower
   screens keep its existing responsive auto-fill/stacked behavior. */
@media(min-width:1001px){main.main-dash .module-grid{grid-template-columns:repeat(4,minmax(0,1fr)) !important;}}
/* 9 or 10 lessons (Lesson 9 is the Days 17–18 deck) take two rows of five, so none drops to a third row below the fold */
@media(min-width:1001px){main.main-dash .module-grid:has(> :nth-child(9)):not(:has(> :nth-child(11))){grid-template-columns:repeat(5,minmax(0,1fr)) !important;}}
/* The scores band is one slim row under the lesson cards — the cards are the page's focus, so the band
   takes as little of the screen's height as it can: every box on one line, number + label only (the
   feedback stars, the "Rate <lesson>" button and the ranking's list and formula stay off the band). */
@media(min-width:1001px){
  main.main-dash .dash-main > .dash-side{padding:6px 8px !important;margin-top:8px !important;}
  main.main-dash .dash-side-inner{display:flex !important;flex-wrap:nowrap !important;gap:6px !important;align-items:stretch !important;}
  main.main-dash .dash-side-inner > *{flex:1 1 0 !important;min-width:0 !important;margin:0 !important;padding:6px 10px !important;display:flex !important;flex-direction:column !important;justify-content:center !important;overflow:hidden !important;}
  main.main-dash .dash-side-inner .num{font-size:15px !important;line-height:1.15 !important;}
  main.main-dash .dash-side-inner .lbl{font-size:9px !important;line-height:1.3 !important;margin-top:2px !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  main.main-dash .dash-side-inner .tfb-dash-stars, main.main-dash .dash-side-inner .tfb-dash .sub, main.main-dash .dash-side-inner .tfb-dash .btn-ghost,
  main.main-dash .dash-side-inner .rank-list, main.main-dash .dash-side-inner .rank-card .sub{display:none !important;}
  main.main-dash .dash-side-inner .tfb-dash-actions{margin-top:3px;}
  main.main-dash .dash-side-inner .tfb-dash .btn{padding:2px 9px !important;font-size:10.5px !important;white-space:nowrap;}
  /* Resume and the certificate ride in the band as its last box, not on a line of their own under it */
  main.main-dash .dash-side-inner > .lp-home-acts{flex-direction:row !important;align-items:center !important;gap:6px;padding:4px 6px !important;}
  main.main-dash .dash-side-inner > .lp-home-acts > *{min-width:0;max-width:100%;flex:0 1 auto;padding:4px 9px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  /* ▶ Resume where you left off carries the lesson's name: in the band it has to give way, so the name is cut
     with an ellipsis inside the button rather than running past the tile it sits in */
  main.main-dash .dash-side-inner > .lp-home-acts > .resume-btn{display:inline-flex;align-items:center;gap:6px;overflow:hidden;}
  main.main-dash .dash-side-inner > .lp-home-acts > .resume-btn > span{min-width:0;flex:0 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  /* An open lesson's card has three small buttons (☰ Topics, ✓ Finish Training, ▶ Video Presentation): one row
     of three under Start, not three stacked rows, so both rows of lessons fit on the screen with the band */
  main.main-dash .dash-main .module-card.mc-clean > .mc-grid.mc-n3{grid-template-columns:auto 1fr 1fr;}
  main.main-dash .dash-main .module-card.mc-clean > .mc-grid.mc-n3 > .module-start-btn{grid-column:1 / -1;}
  main.main-dash .dash-main .module-card.mc-clean > .mc-grid.mc-n3 > button:not(.module-start-btn){grid-column:span 1;padding-left:10px;padding-right:10px;}
  main.main-dash .dash-main .module-card.mc-clean > .mc-grid.mc-n3 > button:not(.module-start-btn):not(:last-child){border-right:1px solid #9CA3B8 !important;}
}
/* …and on a laptop or desktop the scores sit in the top row, beside the orientation card (where the next-step
   band was): a block of tiles, two rows of four, so the lesson cards below get the whole width and height. */
@media(min-width:1001px){
  main.main-dash .dash-main{display:grid !important;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;align-items:stretch;}
  main.main-dash .dash-main > .module-grid{grid-row:2;min-height:0;}
  main.main-dash .dash-main > .lsh-below{grid-row:3;min-width:0;}
  main.main-dash .dash-pair-now > .dash-side{margin:0 !important;padding:6px !important;min-height:0;}
  main.main-dash .dash-pair-now .dash-side-inner{display:grid !important;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:6px !important;height:100%;}
  main.main-dash .dash-pair-now .dash-side-inner > *{min-height:0;}
  main.main-dash .dash-pair-now .dash-side-inner .num{font-size:17px !important;}
  main.main-dash .dash-pair-now .dash-side-inner .lbl{font-size:9.5px !important;}
  main.main-dash .dash-pair-now .dash-side-inner > .lp-home-acts{flex-direction:column !important;align-items:stretch !important;justify-content:center !important;}
  main.main-dash .dash-pair-now .dash-side-inner > .lp-home-acts > *{text-align:center;justify-content:center;}
}
/* a laptop-height screen: the banner gives up some height so the lesson cards keep theirs */
@media(min-width:1001px) and (max-height:820px){
  main.main-dash .dash-top{padding-top:10px !important;padding-bottom:6px !important;}
  main.main-dash .dash-hero{margin-bottom:2px !important;}
  main.main-dash .dash-hero-ribbon svg{max-height:66px;width:auto;}
  main.main-dash .dash-hero-ribbon{max-height:66px;}
  main.main-dash .step-timeline{padding-top:4px !important;padding-bottom:0 !important;}
  main.main-dash .module-grid:has(> :nth-child(11)){gap:8px !important;}
  main.main-dash .module-grid:has(> :nth-child(11)) > .module-card.mc-compact > .module-head{padding:3px 8px 2px !important;}
  main.main-dash .module-grid:has(> :nth-child(11)) > .module-card.mc-compact .mh-title{font-size:12.5px !important;}
  main.main-dash .module-grid:has(> :nth-child(11)) > .module-card.mc-compact > .mc-startrow > .module-start-btn{padding:3px 8px !important;}
  main.main-dash .module-grid:has(> :nth-child(11)) > .module-card.mc-compact > .mc-grid > button{padding:2px 4px !important;}
}
.lp-home-acts{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0 0;}
.dash-side-inner > .lp-home-acts{margin:0;}
/* 📚 Dashboard's own pages (Task Tracker, Monitoring Sheet, My Notes, My Performance; an admin's Orientation) */
.lp-pages{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:22px 0 0;}
.lp-pages .lp-page{display:inline-flex;align-items:center;gap:7px;}
.lp-pages .lp-page.active{border-color:var(--orange);color:var(--navy);background:#FFF3E6;}
/* the compact stat-card row under the lessons (the sibling courses' dashboard side band, here a plain row of
   cards instead of its own dark panel; also used by js/ft-admin-ops.js) */
.lp-home-stats{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0 0;}
.lp-home-stats .card.stat{flex:1 1 128px;padding:10px 12px;min-width:0;}
.lp-home-stats .card.stat .num{font-size:21px;font-weight:800;color:var(--navy);line-height:1.1;}
.lp-home-stats .card.stat .lbl{font-size:11.5px;color:var(--ink-soft);}
.lp-home-stats .tfb-dash, .lp-home-stats .rank-card{flex:1.6 1 190px;}
/* the feedback and ranking cards were built for the dashboard's dark side band: here they sit on white cards */
.lp-home-stats .tfb-dash .lbl{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--orange-deep);}
.lp-home-stats .tfb-dash .sub{font-size:13.5px;color:var(--ink-soft);line-height:1.45;}
.lp-home-stats .tfb-dash-stars button{color:#D9DEEA;}
.lp-home-stats .tfb-dash-stars:hover button{color:#E3A35F;}
.lp-home-stats .tfb-dash-stars button:hover ~ button{color:#D9DEEA;}
.lp-home-stats .rank-card .lbl{color:var(--navy);font-weight:700;}
.lp-home-stats .rank-card .num span{font-size:13px;color:var(--ink-soft);font-family:inherit;font-weight:400;}
.lp-home-stats .rank-card .sub{font-size:11px;color:var(--ink-soft);margin-top:6px;}
.lp-home-stats .rank-list li{color:var(--ink);}
.lp-home-stats .rank-list li .sc{color:var(--orange-deep);}
.lp-home-stats .rank-list li.me{background:#FFF3E6;color:var(--navy);}
.lp-home-stats .rank-list li.gap{color:var(--ink-soft);}
.lp-kc{font-weight:700;}
.sc-src-ic{width:32px;height:32px;border-radius:10px;background:#FFF3E6;border:1px solid #F7DEC6;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}
/* score colours: 85% and up, 70% (passing) and up, under 70%, nothing yet */
.t-top{color:#1E7F4F !important;} .t-ok{color:#2F5BA8 !important;} .t-low{color:#B5531A !important;} .t-none{color:#8A90A6 !important;}
.sc-hero{display:flex;gap:22px;align-items:center;padding:20px 24px;margin-bottom:18px;flex-wrap:wrap;}
.sc-hero-t{flex:1 1 320px;min-width:0;} .sc-hero-t h1{margin:0 0 6px;color:var(--navy);font-size:27px;} .sc-hero-t p{margin:0;color:var(--ink-soft);font-size:14px;}
.sc-facts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;} .sc-facts span{font-size:12.5px;background:#F3F4F8;border-radius:999px;padding:4px 11px;color:#4A5070;} .sc-facts b{color:var(--navy);}
.sc-hero-acts{display:flex;gap:8px;flex-wrap:wrap;}
.sc-ring{--p:0;width:118px;height:118px;border-radius:50%;flex-shrink:0;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:radial-gradient(closest-side,#fff 78%,transparent 79%),conic-gradient(currentColor calc(var(--p)*1%),#ECEEF5 0);}
.sc-ring span{font-size:28px;font-weight:800;line-height:1;} .sc-ring small{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A90A6;margin-top:3px;}
.sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:16px;}
.sc-src{padding:16px 18px;display:flex;flex-direction:column;gap:8px;}
.sc-src-h{display:flex;align-items:center;gap:9px;} .sc-src-h b{flex:1;color:var(--navy);font-size:16px;}
.sc-pill{font-weight:800;font-size:15px;}
.sc-about{margin:0;font-size:13px;color:var(--ink-soft);line-height:1.45;}
.sc-tbl{width:100%;border-collapse:collapse;font-size:13.5px;}
.sc-tbl td, .sc-tbl th{padding:7px 8px;border-top:1px solid #ECEEF4;text-align:left;vertical-align:top;}
.sc-tbl td span{display:block;font-size:12px;color:#8A90A6;margin-top:1px;}
.sc-tbl .sc-n{text-align:right;font-weight:800;white-space:nowrap;cursor:help;}
.sc-why{margin-top:2px;font-size:12px;color:#5A6078;} .sc-why summary{cursor:pointer;color:#8A90A6;font-weight:700;}
.sc-empty{margin:0;font-size:13px;color:#8A90A6;}
.sc-how{margin:16px 2px 0;font-size:12.5px;color:#8A90A6;}
.sc-admin{padding:18px 20px;} .sc-admin-bar{display:flex;gap:12px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;margin-bottom:10px;}
.sc-admin-bar h2{margin:0 0 4px;color:var(--navy);font-size:20px;} .sc-admin-bar > span{display:flex;gap:8px;align-items:center;}
.sc-admin-bar select{font:inherit;font-size:13px;padding:5px 8px;border-radius:8px;border:1px solid #DDE1EC;}
.sc-scroll{overflow-x:auto;}
.sc-admin-tbl th{font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#6B7088;background:#F7F8FB;white-space:nowrap;}
.sc-admin-tbl th:nth-child(n+3){text-align:right;} .sc-admin-tbl td:nth-child(3){text-align:right;white-space:nowrap;}
.sc-row{cursor:pointer;} .sc-row:hover td{background:#F7F8FB;}
/* 🏅 Scorecards is a wide table: give its page the window, not the 1180px the reading pages use. */
body:has(.sc-admin) main{max-width:min(1800px, calc(100vw - 32px)) !important;}
.sc-admin-tbl .sc-who, .sc-admin-tbl .sc-batch{white-space:nowrap;}
.sc-admin-tbl .sc-batch{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:12.5px;color:#4A5070;}
.sc-admin-tbl th:first-child, .sc-admin-tbl th:nth-child(2){white-space:nowrap;}
.sc-scroll{overflow-x:auto;}
.sc-open > td{background:#FBFBFD;padding:14px;}
@media print{ .topbar, .footer-note, .sc-hero-acts{display:none !important;} main.main-lp{padding:0;} .sc-src{break-inside:avoid;} }
`; document.head.appendChild(st);
if(typeof render === "function" && typeof state !== "undefined" && state.view && state.view !== "login"){ try{ render(); }catch(err){} }
})();
