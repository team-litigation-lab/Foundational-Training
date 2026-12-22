/* ============================================================
   ❓ TRAINEE QUESTIONS (Admin → ❓ Trainee Questions) — facilitators only
   ------------------------------------------------------------
   Every question a trainee writes in their Training Progress Monitoring Sheet (each entry's "questions you still have") is
   copied by the Worker into the trainers' own log (worker.js logQuestions, questions:log) as soon as the sheet is read: on every
   check, and every 30 minutes on weekdays. Here:
     • 🔔 a new question pops up on any facilitator's screen at once (polled every 2 minutes while the platform is open), with a
       browser notification when allowed, and the ❓ Trainee Questions button shows how many are still open;
     • the log, one row per question: when it was found, the trainee and batch, the discussion, the question; a Status dropdown —
       ⏳ Not yet addressed / ✅ Addressed / ↪ Needs follow-up — and 📝 Notes, where the trainers paste their answer for future
       reference; filters by batch, status and words; ⬇ CSV; 🔄 Scan now.
   ============================================================ */
(function(){
"use strict";
const ST = [["open", "⏳ Not yet addressed"], ["addressed", "✅ Addressed"], ["followup", "↪ Needs follow-up"]];
const Q = {items: [], loaded: false, busy: false, f: {batch: "", status: "", q: ""}, open: {}, at: 0};
const e = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const isAdmin = () => typeof state === "object" && !!state.isAdmin && !state.adminPreview;
const here = () => typeof state === "object" && state.view === "admin" && state.adminTab === "questions";
const redraw = () => { if(here() && typeof render === "function") render(); badge(); };
const say = m => { if(typeof toast === "function") toast(m); };
const me = () => (typeof state === "object" && (state.adminName || state.adminEmail)) || "facilitator";
const when = s => { const t = Date.parse(s || ""); return isFinite(t) ? new Date(t).toLocaleString("en-US", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) : ""; };
const SEEN = "ft-q-seen";
const seen = () => { try{ return JSON.parse(localStorage.getItem(SEEN) || "null"); }catch(err){ return null; } };
const markSeen = keys => { try{ localStorage.setItem(SEEN, JSON.stringify(keys.slice(-4000))); }catch(err){} };

async function call(path, body){
  try{ const r = await authFetch(path, body || {}); const j = await r.json().catch(() => null); return r.ok && j ? j : Object.assign({error: (j && j.error) || "The server didn’t answer."}, j || {}); }
  catch(err){ return {error: "Couldn’t reach the server. Check your connection."}; }
}
async function load(quiet){
  const j = await call("/api/questions/list");
  if(j.error){ if(!quiet) say(j.error); Q.loaded = true; redraw(); return; }
  Q.items = (j.items || []).sort((a, b) => String(b.found).localeCompare(String(a.found)) || String(a.name).localeCompare(String(b.name)));
  Q.loaded = true; Q.at = Date.now(); announce(); redraw();
}
// 🔔 the questions not seen on this browser yet: a pop-up, and a browser notification when the facilitator allowed them
function announce(){
  const s = seen(), keys = Q.items.map(x => x.key);
  if(!s){ markSeen(keys); return; }   // (the first time: what is there is already known, nothing pops up)
  const fresh = Q.items.filter(x => !s.includes(x.key) && x.status !== "addressed");
  markSeen([...new Set(s.concat(keys))]);
  if(!fresh.length) return;
  pop(fresh);
  try{ if(window.Notification && Notification.permission === "granted"){ const x = fresh[0];
    new Notification(`❓ ${fresh.length === 1 ? "A trainee question" : fresh.length + " trainee questions"}`, {body: `${x.name}: ${x.q}`.slice(0, 180), tag: "ft-q"}); } }catch(err){}
}
function pop(fresh){
  let m = document.getElementById("ftqPop"); if(m) m.remove();
  m = document.createElement("div"); m.id = "ftqPop"; m.className = "ftq-pop"; m.setAttribute("role", "alert");
  m.innerHTML = `<b>❓ ${fresh.length === 1 ? "New trainee question" : fresh.length + " new trainee questions"}</b>
    <ul>${fresh.slice(0, 3).map(x => `<li><b>${e(x.name)}</b>${x.batch ? ` <small>${e(x.batch)}</small>` : ""}: ${e(x.q.length > 160 ? x.q.slice(0, 157) + "…" : x.q)}</li>`).join("")}</ul>
    ${fresh.length > 3 ? `<small>and ${fresh.length - 3} more</small>` : ""}
    <div class="ftq-pop-f"><button type="button" class="btn btn-navy btn-sm" onclick="FTQuestions.go()">❓ Open Trainee Questions</button>
    <button type="button" class="btn btn-ghost btn-sm" onclick="FTQuestions.closePop()">Later</button></div>`;
  document.body.appendChild(m);
}
// (the ❓ Trainee Questions button: how many are still to address)
function badge(){
  const n = Q.items.filter(x => x.status !== "addressed").length;
  document.querySelectorAll("button, a").forEach(b => { if(!/❓ Trainee Questions/.test(b.textContent || "") || b.closest(".ftq") || b.closest("#ftqPop")) return;
    let s = b.querySelector(".ftq-badge"); if(!n){ if(s) s.remove(); return; }
    if(!s){ s = document.createElement("span"); s.className = "ftq-badge"; b.appendChild(s); } s.textContent = String(n); });
}

function rows(){
  const f = Q.f, w = f.q.trim().toLowerCase();
  return Q.items.filter(x => (!f.batch || x.batch === f.batch) && (!f.status || x.status === f.status)
    && (!w || [x.name, x.batch, x.topic, x.q, x.notes].join(" ").toLowerCase().includes(w)));
}
function html(){
  if(!isAdmin()) return `<div class="card" style="padding:24px;">❓ Trainee Questions are for facilitators only.</div>`;
  if(!Q.loaded){ load(); return `<div class="card" style="padding:24px;">Loading the trainees’ questions…</div>`; }
  const batches = [...new Set(Q.items.map(x => x.batch).filter(Boolean))].sort().reverse(), list = rows();
  const cnt = k => Q.items.filter(x => x.status === k).length;
  const notif = window.Notification && Notification.permission === "default" ? `<button type="button" class="btn btn-ghost btn-sm" onclick="FTQuestions.allow()">🔔 Notify me on this computer</button>` : "";
  return `<div class="card ftq" style="padding:20px 24px;">
    <div class="ftq-head"><div><h3>❓ Trainee Questions</h3>
      <p class="ftq-lead">Every question a trainee writes in their <b>Monitoring Sheet</b>, copied here as soon as the platform reads the sheet (every 30 minutes on training days, and on every check). A new one pops up on your screen. Mark each one, and paste your answer in 📝 Notes for future reference.</p></div>
      <div class="ftq-act"><button type="button" class="btn btn-navy btn-sm" ${Q.busy ? "disabled" : ""} onclick="FTQuestions.scan(this)">🔄 Scan now</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="FTQuestions.csv()">⬇ CSV</button>${notif}</div></div>
    <div class="ftq-sum">${ST.map(([k, l]) => `<button type="button" class="ftq-chip${Q.f.status === k ? " on" : ""}" onclick="FTQuestions.filter('status','${k}')">${l} <b>${cnt(k)}</b></button>`).join("")}
      <button type="button" class="ftq-chip${!Q.f.status ? " on" : ""}" onclick="FTQuestions.filter('status','')">All <b>${Q.items.length}</b></button></div>
    <div class="ftq-filters"><select aria-label="Batch" onchange="FTQuestions.filter('batch',this.value)"><option value="">Every batch</option>${batches.map(b => `<option value="${e(b)}"${b === Q.f.batch ? " selected" : ""}>${e(b)}</option>`).join("")}</select>
      <input type="search" placeholder="🔎 Search a trainee, a topic, a word…" value="${e(Q.f.q)}" oninput="FTQuestions.search(this.value)" aria-label="Search"></div>
    ${!Q.items.length ? `<p class="ftq-none">No questions yet. They appear here as soon as a trainee writes one in their Monitoring Sheet.</p>` : !list.length ? `<p class="ftq-none">No question matches.</p>` : `
    <div class="ftq-wrap"><table class="ftq-t"><thead><tr><th>Found</th><th>Trainee</th><th>Discussion</th><th>Question</th><th>Status</th><th>Notes</th></tr></thead><tbody>
    ${list.map(x => { const k = e(x.key), open = !!Q.open[x.key];
      return `<tr class="ftq-${e(x.status)}" data-key="${k}"><td class="ftq-when">${e(when(x.found))}${x.date ? `<small>Entry ${e(x.date)}</small>` : ""}</td>
        <td><b>${e(x.name)}</b>${x.batch ? `<small>${e(x.batch)}</small>` : ""}</td><td class="ftq-topic">${e(x.topic)}</td><td class="ftq-q">${e(x.q)}</td>
        <td><select class="ftq-st" aria-label="Status" onchange="FTQuestions.status('${k}',this.value)">${ST.map(([v, l]) => `<option value="${v}"${x.status === v ? " selected" : ""}>${l}</option>`).join("")}</select>
          ${x.at ? `<small>${e(x.by)} · ${e(when(x.at))}</small>` : ""}</td>
        <td class="ftq-nc"><button type="button" class="btn btn-ghost btn-sm" onclick="FTQuestions.notes('${k}')">📝 Notes${x.notes ? " ✓" : ""}</button>
          ${open ? `<div class="ftq-notes"><textarea rows="4" id="ftqN-${k}" placeholder="Paste your answer here for future reference">${e(x.notes)}</textarea>
            <div><button type="button" class="btn btn-navy btn-sm" onclick="FTQuestions.saveNotes('${k}',this)">💾 Save</button> <button type="button" class="btn btn-ghost btn-sm" onclick="FTQuestions.notes('${k}')">Close</button></div></div>`
            : x.notes ? `<div class="ftq-note-prev">${e(x.notes.length > 140 ? x.notes.slice(0, 137) + "…" : x.notes)}</div>` : ""}</td></tr>`; }).join("")}
    </tbody></table></div>`}
  </div>`;
}
const item = k => Q.items.find(x => x.key === k);
window.FTQuestions = {
  load, html,
  filter(k, v){ Q.f[k] = v; redraw(); },
  search(v){ Q.f.q = v; clearTimeout(Q.st); Q.st = setTimeout(() => { const a = document.activeElement, pos = a && a.selectionStart; redraw();
    const i = document.querySelector('.ftq-filters input[type="search"]'); if(i){ i.focus(); try{ i.setSelectionRange(pos, pos); }catch(err){} } }, 250); },
  async status(k, v){ const x = item(k); if(!x) return; const was = x.status; x.status = v;
    const j = await call("/api/questions/update", {key: k, status: v, by: me()});
    if(j.error){ x.status = was; say(j.error); } else { Object.assign(x, j.item || {}); say(v === "addressed" ? "✓ Marked as addressed." : "✓ Status saved."); } redraw(); },
  notes(k){ Q.open[k] = !Q.open[k]; redraw(); setTimeout(() => { const t = document.getElementById("ftqN-" + k); if(t) t.focus(); }, 0); },
  async saveNotes(k, btn){ const x = item(k), t = document.getElementById("ftqN-" + k); if(!x || !t) return; if(btn) btn.disabled = true;
    const j = await call("/api/questions/update", {key: k, notes: t.value, by: me()});
    if(btn) btn.disabled = false;
    if(j.error){ say(j.error); return; } Object.assign(x, j.item || {notes: t.value}); Q.open[k] = false; say("✓ Notes saved."); redraw(); },
  async scan(btn){ Q.busy = true; redraw(); say("Reading the trainees’ Monitoring Sheets…");
    const j = await call("/api/questions/scan", {}); Q.busy = false;
    if(j.error) say(j.error); else say(`✓ ${j.scanned} Monitoring Sheet${j.scanned === 1 ? "" : "s"} read · ${j.added} new question${j.added === 1 ? "" : "s"}.`);
    await load(true); },
  // (a cell that starts like a formula — =, +, -, @, a tab or CR — is kept as text: a trainee's question can't run in Excel or Sheets)
  csv(){ const list = rows(), q = v => { const t = String(v == null ? "" : v); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
    const out = [["Found", "Trainee", "Batch", "Discussion", "Entry date", "Question", "Status", "Notes", "Updated by", "Updated"].map(q).join(",")]
      .concat(list.map(x => [when(x.found), x.name, x.batch, x.topic, x.date, x.q, (ST.find(s => s[0] === x.status) || [, x.status])[1], x.notes, x.by, when(x.at)].map(q).join(",")));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + out.join("\r\n")], {type: "text/csv"})); a.download = `Trainee Questions ${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); },
  allow(){ try{ Notification.requestPermission().then(() => redraw()); }catch(err){} },
  go(){ FTQuestions.closePop(); state.adminTab = "questions"; if(typeof goto === "function") goto("admin"); },
  closePop(){ const m = document.getElementById("ftqPop"); if(m) m.remove(); }
};
if(typeof window.ftAdminTab === "function") ftAdminTab("questions", "❓ Trainee Questions", html);
// (🔔 every 2 minutes while a facilitator has the platform open, and when the tab comes back into view)
const tick = () => { if(isAdmin() && !document.hidden) load(true); };
setInterval(tick, 120000); document.addEventListener("visibilitychange", () => { if(!document.hidden && Date.now() - Q.at > 60000) tick(); });
setTimeout(tick, 4000);
const _r = window.render; if(typeof _r === "function" && !_r.__ftq){ window.render = function(){ const out = _r.apply(this, arguments); setTimeout(badge, 0); return out; }; window.render.__ftq = true; }
(function(){ const s = document.createElement("style"); s.id = "ft-questions"; s.textContent = `
.ftq h3{margin:0 0 4px;color:#1E2340;} .ftq-head{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:flex-start;}
.ftq-lead{margin:0;max-width:760px;font-size:15px;color:#2E3450;} .ftq-act{display:flex;flex-wrap:wrap;gap:8px;}
.ftq-sum{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 8px;} .ftq-chip{border:1.5px solid #C9CFDD;background:#F6F8FC;color:#1E2340;border-radius:999px;padding:5px 12px;font-size:14px;font-weight:700;cursor:pointer;}
.ftq-chip.on{background:#343A5C;color:#fff;border-color:#343A5C;} .ftq-chip.on b{color:#fff;} .ftq-filters{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;}
.ftq-filters select,.ftq-filters input{padding:7px 10px;border:1.5px solid #AEB6C6;border-radius:8px;font-size:14px;} .ftq-filters input{flex:1;min-width:220px;}
.ftq-wrap{overflow-x:auto;} .ftq-t{width:100%;border-collapse:collapse;font-size:14.5px;} .ftq-t th{background:#EEF1F7;color:#1E2340;text-align:left;padding:8px;border-bottom:2px solid #D5DAE6;white-space:nowrap;}
.ftq-t td{padding:8px;border-bottom:1px solid #E6E9F0;vertical-align:top;} .ftq-t small{display:block;color:#5A6080;font-size:12px;margin-top:2px;}
.ftq-q{min-width:260px;max-width:460px;color:#1B1E2E;} .ftq-topic{color:#343A5C;font-size:13.5px;max-width:180px;} .ftq-when{white-space:nowrap;}
.ftq-open td:first-child{box-shadow:inset 4px 0 0 #E8A33D;} .ftq-followup td:first-child{box-shadow:inset 4px 0 0 #B42318;} .ftq-addressed td:first-child{box-shadow:inset 4px 0 0 #1F8A4C;}
.ftq-addressed .ftq-q{color:#4A5070;} .ftq-st{padding:5px 8px;border:1.5px solid #AEB6C6;border-radius:8px;font-size:13.5px;}
.ftq-nc{min-width:170px;} .ftq-notes textarea{width:100%;min-width:240px;margin:6px 0;padding:7px;border:1.5px solid #AEB6C6;border-radius:8px;font:inherit;font-size:14px;}
.ftq-note-prev{margin-top:4px;font-size:13px;color:#2E3450;background:#F6F8FC;border-radius:6px;padding:5px 7px;white-space:pre-wrap;}
.ftq-none{color:#5A6080;padding:10px 0;} .ftq-badge{display:inline-block;margin-left:6px;min-width:20px;padding:0 6px;border-radius:999px;background:#B42318;color:#fff;font-size:12px;font-weight:800;line-height:20px;text-align:center;}
.ftq-pop{position:fixed;right:18px;bottom:18px;z-index:9500;width:min(420px,calc(100vw - 36px));background:#fff;border:2px solid #343A5C;border-radius:14px;padding:14px 16px;box-shadow:0 12px 36px rgba(15,18,40,.3);font-size:14.5px;color:#1B1E2E;}
.ftq-pop ul{margin:8px 0;padding-left:18px;} .ftq-pop li{margin:4px 0;} .ftq-pop small{color:#5A6080;} .ftq-pop-f{display:flex;gap:8px;margin-top:8px;}`; document.head.appendChild(s); })();
})();
