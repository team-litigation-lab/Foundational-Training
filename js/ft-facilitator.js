/* ============================================================
   🧑‍🏫 "TRAINER" IS "FACILITATOR" — everywhere a person reads it
   ------------------------------------------------------------
   The training's trainers are called facilitators. Every word the pages show — text, a button's tooltip, a box's placeholder,
   an aria-label, a pop-up, a toast, a confirm — reads Facilitator / facilitator(s) for Trainer / trainer(s), whatever drew it:
   the text is changed as it lands on the page (a MutationObserver), and window.alert / confirm / prompt say it the same way.
   What is NOT changed: what a person types (inputs, textareas, anything editable), the code and its stored keys (the
   "trainer" role, labreview:, settings:trainer-acts … stay as they are), and "trainee".
   ============================================================ */
(function(){
"use strict";
const RX = /\b(TRAINERS?|Trainers?|trainers?)\b/g;
const swap = s => s.replace(RX, w => w === w.toUpperCase() ? "FACILITATOR" + (w.length > 7 ? "S" : "") : (w[0] === "T" ? "F" : "f") + "acilitator" + (w.length > 7 ? "s" : ""));
const has = s => typeof s === "string" && /rainer|RAINER/.test(s) && (RX.lastIndex = 0, RX.test(s));
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "NOSCRIPT", "CODE", "PRE"]);
const ATTRS = ["title", "placeholder", "aria-label", "alt", "data-tip"];
const skipEl = el => { for(let x = el; x && x.nodeType === 1; x = x.parentElement){ if(SKIP.has(x.tagName) || x.isContentEditable || (x.dataset && x.dataset.keepTrainer != null)) return true; } return false; };
function text(n){ if(n.nodeValue && has(n.nodeValue) && !skipEl(n.parentElement)){ const v = swap(n.nodeValue); if(v !== n.nodeValue) n.nodeValue = v; } }
function attrs(el){ if(el.nodeType !== 1 || skipEl(el.tagName === "INPUT" || el.tagName === "TEXTAREA" ? el.parentElement : el)) return;
  ATTRS.forEach(a => { const v = el.getAttribute(a); if(has(v)) el.setAttribute(a, swap(v)); });
  // (a button made of an <input type="button|submit">: its value is its label)
  if(el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type) && has(el.value)) el.value = swap(el.value);
  if(el.tagName === "OPTION" && has(el.textContent)) el.textContent = swap(el.textContent); }
function walk(root){
  if(!root) return;
  if(root.nodeType === 3){ text(root); return; }
  if(root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if(root.nodeType === 1){ if(SKIP.has(root.tagName) && root.tagName !== "INPUT") return; attrs(root); }
  // (only a subtree that says it somewhere is walked)
  if(!has(root.textContent || "") && !(root.querySelector && root.querySelector(ATTRS.map(a => `[${a}]`).join(",") + ",input[type=button],input[type=submit]"))) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for(let n = tw.nextNode(); n; n = tw.nextNode()){ if(n.nodeType === 3) text(n); else attrs(n); }
}
let busy = false;
const mo = new MutationObserver(list => {
  if(busy) return; busy = true;
  try{ for(const m of list){
    if(m.type === "characterData") text(m.target);
    else if(m.type === "attributes") attrs(m.target);
    else m.addedNodes.forEach(walk);
  } }catch(err){}
  busy = false;
});
function start(){
  walk(document.body); if(document.title && has(document.title)) document.title = swap(document.title);
  mo.observe(document.documentElement, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(["value"])});
}
["alert", "confirm", "prompt"].forEach(k => { const f = window[k]; if(typeof f !== "function") return;
  window[k] = function(msg, ...rest){ return f.call(window, typeof msg === "string" ? swap(msg) : msg, ...rest); }; });
window.ftFacilitator = {swap, walk};
if(document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
