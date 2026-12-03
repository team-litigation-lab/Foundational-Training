/* ============================================================
   📅 HOLIDAYS (🛡 Admin Master Control → 📅 Holidays)
   ------------------------------------------------------------
   The training runs Monday to Friday. A holiday is not a training day: the training days are counted without it — Week 1 is
   the first 5 training days, Week 2 the next 5, Week 3 the rest (index.html ftWeeks, worker.js weekRange) — each training day's
   date moves past it, and the nightly compliance check skips it.
     · The US federal holidays, and the day after Thanksgiving, are holidays by themselves (js/ft-tracker-rules.js usHolidays: as observed — one on a Saturday is
       taken the Friday before, one on a Sunday the Monday after). One the training is held on is switched off here.
     · ➕ Add holiday: any other no-training day of the training schedule (the day after Thanksgiving, a company day), named.
   settings:holidays = {add: {<YYYY-MM-DD>: <name>}, off: {<YYYY-MM-DD>: true}, by, at} — written by trainers, read by every page
   (here, at load) and by the Worker (worker.js loadHolidays).
   ============================================================ */
(function(){
"use strict";
const KEY = "settings:holidays";
const TR = () => window.FTTrackerRules;
const H = {v: {add: {}, off: {}}, loaded: false, busy: false};
const e = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const fmt = d => { const t = Date.parse(d + "T12:00:00Z"); return isFinite(t) ? new Date(t).toLocaleDateString("en-US", {timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric"}) : d; };
const today = () => (TR() ? TR().ptDate() : new Date().toISOString().slice(0, 10));
function apply(v){ H.v = {add: (v && v.add) || {}, off: (v && v.off) || {}}; if(TR()) TR().setHolidays(H.v); }
async function load(){
  try{ apply(typeof sharedGet === "function" ? await sharedGet(KEY) : null); }catch(err){}
  // (📅 the days each batch's trainees were active: a past weekday none was active on is no training day for that batch)
  try{ const a = typeof sharedGet === "function" ? await sharedGet("settings:activity") : null; if(TR() && TR().setActivity) TR().setActivity(a); }catch(err){}
  H.loaded = true;
  if(typeof state === "object" && state.view === "admin" && state.adminTab === "holidays" && typeof render === "function") render();
}
async function save(){
  H.busy = true; redraw();
  const v = Object.assign({}, H.v, {by: (typeof state === "object" && (state.adminName || state.adminEmail)) || "trainer", at: new Date().toISOString()});
  const ok = typeof sharedSet === "function" ? await sharedSet(KEY, v) : false;
  H.busy = false; apply(H.v);
  if(ok === false){ toast("Couldn’t save the holidays. Check your connection and try again."); }
  else toast("✓ Saved. Training days, weeks and the nightly check now skip these holidays.");
  redraw();
}
const redraw = () => { if(typeof state === "object" && state.view === "admin" && state.adminTab === "holidays" && typeof render === "function") render(); };

function html(){
  if(!H.loaded){ load(); return `<div class="card" style="padding:24px;">Loading the holidays…</div>`; }
  const y = Number(today().slice(0, 4)), T = TR();
  const fed = T ? Object.entries(Object.assign({}, T.usHolidays(y), T.usHolidays(y + 1))).filter(([d]) => d >= today()).sort().slice(0, 12) : [];
  const added = Object.entries(H.v.add || {}).sort();
  return `<div class="card fh" style="padding:20px 24px;">
    <h3>📅 Holidays</h3>
    <p class="fh-lead">The training runs <b>Monday to Friday</b>. A past weekday <b>no trainee of a batch was active on</b> (no login, deck, assessment or activity) is skipped for that batch by itself. A holiday is <b>not a training day</b>: Week 1 is the first 5 training days, Week 2 the next 5 and Week 3 the rest, each day’s date moves past the holiday, and the nightly compliance check skips it.</p>
    <div class="fh-add"><label>Date<input type="date" id="fhDate" value=""></label><label>Name<input type="text" id="fhName" placeholder="e.g. Day after Thanksgiving" maxlength="60"></label>
      <button type="button" class="btn btn-navy" ${H.busy ? "disabled" : ""} onclick="FTHolidays.add()">➕ Add holiday</button></div>
    <h4>Added by the trainers</h4>
    ${added.length ? `<ul class="fh-list">${added.map(([d, n]) => `<li><b>${e(fmt(d))}</b> · ${e(n)} <button type="button" class="btn btn-ghost btn-sm" ${H.busy ? "disabled" : ""} onclick="FTHolidays.remove('${e(d)}')">✕ Remove</button></li>`).join("")}</ul>` : `<p class="fh-none">None yet.</p>`}
    <h4>US federal holidays (coming up)</h4>
    <ul class="fh-list">${fed.map(([d, n]) => { const on = !(H.v.off || {})[d];
      return `<li class="${on ? "" : "fh-off"}"><b>${e(fmt(d))}</b> · ${e(n)} <span class="fh-tag">${on ? "No training" : "Training is held"}</span>
        <button type="button" class="btn btn-ghost btn-sm" ${H.busy ? "disabled" : ""} onclick="FTHolidays.toggle('${e(d)}')">${on ? "We train this day" : "Make it a holiday again"}</button></li>`; }).join("")}</ul>
  </div>`;
}
window.FTHolidays = {
  add(){
    const d = String((document.getElementById("fhDate") || {}).value || "").trim(), n = String((document.getElementById("fhName") || {}).value || "").trim().slice(0, 60);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){ toast("Pick the holiday’s date."); return; }
    const wd = new Date(d + "T12:00:00Z").getUTCDay(); if(wd === 0 || wd === 6){ toast("That’s a weekend: the training is already off."); return; }
    H.v.add = Object.assign({}, H.v.add, {[d]: n || "Holiday"}); if(H.v.off) delete H.v.off[d]; save();
  },
  remove(d){ H.v.add = Object.assign({}, H.v.add); delete H.v.add[d]; save(); },
  toggle(d){ H.v.off = Object.assign({}, H.v.off); if(H.v.off[d]) delete H.v.off[d]; else H.v.off[d] = true; save(); },
  load
};
load();
if(typeof window.ftAdminTab === "function") ftAdminTab("holidays", "📅 Holidays", html);
(function(){ const s = document.createElement("style"); s.id = "ft-holidays"; s.textContent = `
.fh h3{margin:0 0 6px;color:#1E2340;} .fh h4{margin:18px 0 6px;color:#1E2340;} .fh-lead{margin:0 0 12px;font-size:15px;color:#2E3450;}
.fh-add{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;} .fh-add label{display:flex;flex-direction:column;gap:3px;font-weight:700;color:#1E2340;font-size:14px;}
.fh-add input{padding:7px 10px;border:1.5px solid #AEB6C6;border-radius:8px;font-size:15px;}
.fh-list{list-style:none;margin:0;padding:0;display:grid;gap:6px;} .fh-list li{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;border:1px solid #E1E5EE;border-radius:10px;background:#F8FAFD;font-size:15px;}
.fh-list li button{margin-left:auto;} .fh-tag{font-size:12.5px;font-weight:800;padding:2px 9px;border-radius:999px;background:#FDECEC;color:#B42318;}
.fh-off .fh-tag{background:#E6F6EC;color:#1F6B3F;} .fh-off{opacity:.8;} .fh-none{color:#5A6080;}`; document.head.appendChild(s); })();
})();
