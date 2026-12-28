/* 🛡 lsh-no-copy-wire.js — tells js/lsh-no-copy.js who is signed in, so its watermark and copy / print / screenshot
   limits are on for a trainee and off for everyone else. The same file in every course repo on this engine
   (Foundational, EA/PA, PD Claims); change it in all of them.

   On the course page it reads the page's own state after every render() (and once a second, for a change made without
   one): a trainer or admin (state.isAdmin), and a trainer in 👁 Trainee view (state.adminPreview), are unrestricted; a
   signed-in trainee (state.traineeId, past the sign-in screen) gets the limits with their name (state.traineeName) on the
   watermark; nobody signed in, or the sign-in / pending-approval screens, are unrestricted.
   On a page of its own (a sample document opened in a new tab or a frame) there is no state: it reads the session the
   course page keeps in this browser (lsh_admin_token: a trainer; lsh_auth_token or lsh_trainee-id: a trainee, named by
   lsh_trainee-name; signing out clears them).
   A lesson shown full screen (#lessonStage, #orStage) hides the rest of the page, so the watermark is put inside it too. */
(function(){
  "use strict";
  if(!window.lshNoCopy) return;
  var OUT = ["login", "pendingApproval", "registrationDenied"];
  var last = null;
  function pageState(){ try{ return typeof state === "object" && state ? state : null; }catch(e){ return null; } }
  function live(store, key, role){
    var t = ""; try{ t = String((store && store.getItem(key)) || ""); }catch(e){}
    var p = t.split(".");
    return p.length === 4 && p[0] === role && Number(p[2]) > Date.now();
  }
  function fromStorage(){
    var ls = null, ss = null; try{ ls = window.localStorage; ss = window.sessionStorage; }catch(e){}
    if(live(ls, "lsh_admin_token", "a") || live(ss, "lsh_admin_token", "a")) return {role: "trainer"};
    var id = "", n = "";
    try{ id = JSON.parse(ls.getItem("lsh_trainee-id") || '""') || ""; n = JSON.parse(ls.getItem("lsh_trainee-name") || '""') || ""; }catch(e){}
    if(live(ls, "lsh_auth_token", "t") || id) return {role: "trainee", name: String(n)};
    return null;
  }
  function who(){
    var s = pageState();
    if(!s) return fromStorage();
    if(s.isAdmin || s.adminPreview) return {role: "trainer"};
    if(s.traineeId && OUT.indexOf(s.view) < 0) return {role: "trainee", name: String(s.traineeName || "")};
    return null;
  }
  function fullScreenMark(){
    var fs = document.fullscreenElement || document.webkitFullscreenElement || null;
    var base = document.getElementById("lsh-no-copy-mark"), m = document.getElementById("lsh-no-copy-mark-fs");
    if(!fs || fs === document.documentElement || fs === document.body || !window.lshNoCopy.active || !base){ if(m && m.parentNode) m.parentNode.removeChild(m); return; }
    if(!m){ m = document.createElement("div"); m.id = "lsh-no-copy-mark-fs"; m.setAttribute("aria-hidden", "true"); }
    if(m.style.cssText !== base.style.cssText) m.style.cssText = base.style.cssText;
    if(m.parentNode !== fs) fs.appendChild(m);
  }
  function sync(){
    var u = who(), key = u ? u.role + ":" + (u.name || "") : "";
    if(key !== last){ last = key; window.lshNoCopy.setUser(u); }
    fullScreenMark();
  }
  window.lshNoCopyWire = {sync: sync};

  if(typeof window.render === "function" && !window.render.__lshNoCopy){
    var render0 = window.render;
    window.render = function(){
      var r = render0.apply(this, arguments);
      try{ sync(); }catch(e){}
      return r;
    };
    window.render.__lshNoCopy = true;
  }
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
  window.addEventListener("storage", sync);
  setInterval(sync, 1000);
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync, {once: true}); else sync();
})();
