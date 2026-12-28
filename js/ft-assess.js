/* ============================================================
   📄 The assessments answered on the platform: Day 2's Common Terms Used and Auto Liability Insurance, and Day 11's Policy
   Disclosure, Claim & Liability Evaluation
   Loaded after js/ft-process.js. Each opens from its video's Next on Day 2's deck (js/ft-day-decks.js ASSESS_NEXT), on a
   Knowledge Check page of its own (js/ft-process.js assessPage), where the assessment is drawn here, to answer in place
   of the Word document: the answers save as the trainee types (assess:<id> = {v, docs: {"<doc id>": {answers,
   updatedAt}}}), and 📝 Submit for Grading has worker.js grade them (/api/assess/grade, its keys in assess-keys.js,
   never on a page): the matching items exactly, the short answers and identification by the AI against the key (else
   by the key's words), the essays by the AI out of 5 (else by the trainer). The result goes to trackerreview:<id>.assess,
   which only the Worker and trainers write: what is right, what to look at again, and the score on 🏅 My Performance.
   ============================================================ */
(function(){
const root = window;
const e = v => esc(String(v == null ? "" : v));
const L = "ABCDEFGHIJKLMNOPQRST".split("");
// the assessments: their parts, as the documents have them (the items' ids are assess-keys.js's)
const FORMS = {
  "14sz5f3HTQKmryc7Upvlc6qua008rPnmw": {title: "Common Terms Used – Assessment", file: "Common_Terms_Used_Assessment", max: 27, parts: [
    {kind: "match", h: "Part I. Matching Type", lead: "Listed are the common terms and abbreviations that you may encounter in VLF. Match the terms in Column A to the correct definition in Column B: pick the letter of the correct definition for each term.",
      terms: ["1P", "HIPAA", "PI", "3P", "HITECH", "SOL", "PIP", "MVC Primary", "Tort", "Minor’s Comp", "BI", "MVC Secondary", "PL", "Lit", "DOL", "UM/UIM", "HCFA", "Totaled", "Worker’s Comp", "Intake"],
      defs: ["A federal act that seeks to protect patient information from being disclosed without the patient’s approval.",
        "The time elapsed that is allowed for a case to be brought to court for a civil suit.",
        "The driver of the car in the case we are handling.",
        "This process happens when an adult signs on behalf of a child so the child can receive money. The law doesn’t allow the child to sign for him or herself until s/he becomes an adult.",
        "This is the date of the accident.",
        "This is a form of insurance providing wage replacement and medical benefits to employees injured in the course of employment in exchange for mandatory relinquishment of the employee's right to sue his or her employer for the tort of negligence.",
        "This is an extension of car insurance that covers medical expenses and, in many cases, lost wages. It is often called “no-fault” coverage because its inherent comprehensiveness pays out claims agnostic of who is at fault in the accident.",
        "This refers to the passenger of the car.",
        "This refers to our client; the plaintiff; the claimant of the settlement case.",
        "This is a phase of a settlement case where proceedings are already dealt in court.",
        "This is a type of coverage that serves as protection from drivers who may not have an insurance or a policy limit that is too low to cover your expenses.",
        "This refers to any form of physical damage to a person’s body.",
        "This is a legal term for an injury to the body, mind or emotions, as opposed to an injury to property.",
        "This is the term used when a car is no longer drivable or repair would cost higher than the totaled value of the vehicle.",
        "The maximum amount of money that a claimant can get from an insured.",
        "This act was created to encourage healthcare providers to adopt electronic health records and improve privacy and security protections for healthcare data.",
        "This is the French word for “fault”.",
        "This is the phase in the PI Workflow after attracting a potential client: establishing rapport and building a relationship.",
        "This is the party at fault; the defendant.",
        "It is a form that shows the total charges of medical services given to a client by a health care provider usually used in the case of policy claims from insurance companies."]},
    {kind: "short", h: "Part II. Short Answer", id: "s",
      lead: "Read the following scenario and answer the questions thereafter.",
      scenario: "Jordan was driving along Baker’s Street on June 16, 2021 together with his girlfriend when he crossed an intersection and was T-boned by a speeding car which cut off a red light. The driver of the other car was a certain Mr. Sam Martin.",
      qs: ["Who is the 3P in the accident?", "Who is the 1P in the accident?", "Who is the Primary?", "Is there a Secondary? If yes, who?", "When was the DOL?",
        "When would be the SOL for this case if this happened in Nevada?", "If this happened in Washington, when would be the SOL for this case?"]}]},
  "11K7q6M8-mbtOU9OYA6wGe-vAKU6HKq6C": {title: "Auto Liability Insurance – Assessment", file: "Auto_Liability_Insurance_Assessment", max: 45, parts: [
    {kind: "short", h: "Part I. Identification", id: "i", lead: "Write the correct answer that is being asked for the following questions or statements.",
      qs: ["This is the maximum amount that an insurance company is willing to pay to a covered insured depending on the type of insurance coverage the person holds.",
        "What is the minimum liability insurance coverage required by the state of Nevada?",
        "Differentiate Bodily Injury Coverage from Property Damage Coverage.",
        "This is the name of the document given by insurance companies where the declared insurance policy of the insured party would be indicated.",
        "While reading the insurance policy coverage of the 3P, you encountered the term 50-100-50. The first 50 in this statement refers to what?",
        "On the same track, what does 100 indicate?",
        "This type of coverage will help the insured pay for damages to the car brought about by causes other than a vehicular collision.",
        "What do you call the amount that an insured must first pay before an insurance company will help him or her in paying the expenses incurred in cases such as a vehicular accident?",
        "In Nevada, when an accident occurs, the person who caused the accident must be responsible in paying for the injuries and damages acquired by the victim. This type of state is referred to as ___________.",
        "A type of coverage that can help an insured in paying expenses when the tortfeasor has no insurance coverage or has a coverage that may not be significantly enough to cover medical or property damage costs.",
        "During a bad snowstorm, your car was damaged due to the extreme cold and blizzard. Which coverage should help you in paying repair expenses?",
        "The primary goal of buying this type of insurance is to protect drivers from the burden of paying the costs for medical and property damages in the case he or she is involved in a vehicular accident.",
        "This coverage is an optional item that is primarily used in paying for medical expenses, no matter who is at fault in an accident.",
        "This is an auto policy option that covers the cost of a car rental if your vehicle is being repaired as part of a claim.",
        "What type of policy limit is referred to when auto companies such as Uber, Grab, and Lyft are involved?"]},
    {kind: "essay", h: "Part II. Short Essay", id: "e", lead: "Provide the best answer for the following situations and give the rationale/reason of your answer. Each is worth 5 points.",
      // (the two Declaration Pages the questions refer to, the pictures in the assessment's document, shown above their
      // questions so nobody switches tabs: ft/day2/img)
      groups: [
        {note: "For questions no. 1–3, refer to this Declaration Page.", img: "/ft/day2/img/auto-liability-dec-page-1.png", qs: [
          "Assuming that the above Declaration Page is of the 3P in a case you are handling. Looking at the coverage available, explain what the Bodily Injury Liability coverage limit of $25,000 each person/$50,000 each accident mean?",
          "Examining the UM/UIM of this coverage, what is the implication that the insured rejected this option? Explain your answer and give an example.",
          "Assuming that in the 1P vehicle, the driver’s wife and daughter were with him. Explain how the coverage will be in effect for the case of three people involved in one accident."]},
        {note: "For questions no. 4–6, refer to this Declaration Page.", img: "/ft/day2/img/auto-liability-dec-page-2.webp", qs: [
          "The above image is the insurance coverage of Mr. John Doe who was involved in an accident on July 17, 2019. He decided to use his collision coverage in paying the repair costs of his car but the insurance company said they cannot grant Mr. Doe his coverage for now since he has not shown evidence that he already reached the deductible required in his insurance. How would you explain this to Mr. Doe?",
          "Let’s say that the image above shows the 1P insurance, and the 3P has 25-50 policy limit. When computing the total medical expenses so far, you noticed that necessary treatment costs has already reached $27,000 and immediately informed the case manager. Anticipate the CM’s next instructions and explain why you think the CM would have you do those steps.",
          "Assume that the Dec Page above is of the 3P coverage. Our client is the primary in this case with two secondaries involved with the following medical treatment billed: Primary – $55,000; First Secondary – $25,000; Second Secondary – $31,000. Would the above expenses suit the 3P insurance coverage? Explain your answer."]}]}]},
  // 📝 Day 1's Breakout Session (Digital Handouts: US Legal System, LSH Services and VA Task List, LSH Clients and Clientele, Western Culture, US States and Time Zones): the worksheet each trainee answers on their own, 5
  // questions on what they understood and learned, each graded out of 5 (assess-keys.js "breakout-d1")
  "breakout-d1": {title: "Breakout Session Worksheet – Day 1: VA Essentials", file: "Breakout_Worksheet_Day_1", max: 25, parts: [
    {kind: "short", h: "VA Essentials · Breakout Session Worksheet", id: "q", long: [1, 2, 3, 4, 5],
      lead: "Answer each question in your own words from the digital handouts (US Legal System, LSH Services and VA Task List, LSH Clients and Clientele, Western Culture, US States and Time Zones). Each is worth 5 points.",
      qs: ["Explain the difference between state courts and federal courts, and give one example of a case that would go to each.", "Name three tasks a Legal VA handles for LSH's clients, and explain why each one matters to the law firm.", "Who are LSH's clients and their clientele, and what does that mean for how you communicate with them?", "Describe two parts of US (Western) workplace culture to keep in mind when working with US attorneys and clients, and how you will apply them.", "A client in Los Angeles asks for a call at 2:00 PM their time. What time is that in New York and in Manila? Show how you worked it out, and say why time zones matter in your work."]}]},
  // 📝 Day 2's Breakout Session (Digital Handouts: Softphones, Law Firm Call Guide, Call Handling, Attorney-Client Privilege): the worksheet each trainee answers on their own, 5
  // questions on what they understood and learned, each graded out of 5 (assess-keys.js "breakout-d2")
  "breakout-d2": {title: "Breakout Session Worksheet – Day 2: Law Firm Communication", file: "Breakout_Worksheet_Day_2", max: 25, parts: [
    {kind: "short", h: "Law Firm Communication · Breakout Session Worksheet", id: "q", long: [1, 2, 3, 4, 5],
      lead: "Answer each question in your own words from the digital handouts (Softphones, Law Firm Call Guide, Call Handling, Attorney-Client Privilege). Each is worth 5 points.",
      qs: ["What is a softphone, and what are two advantages it gives a remote Legal VA over a traditional phone?", "Following the Law Firm Call Guide, list the steps of a proper call opening and explain why each one matters.", "A caller is upset about a delay in their case. How would you handle the call, step by step?", "What is attorney-client privilege? Give one example of something you must never disclose on a call.", "A caller says they are the client's brother and asks for the status of the case. What do you do, and why?"]}]},
  // 📝 Day 7's Breakout Session (Digital Handouts: Intake Documents to Support the Claim, Intake Packet, Intake Specialist Best Practices): the worksheet each trainee answers on their own, 5
  // questions on what they understood and learned, each graded out of 5 (assess-keys.js "breakout-d7")
  "breakout-d7": {title: "Breakout Session Worksheet – Day 7: Intake Specialist", file: "Breakout_Worksheet_Day_7", max: 25, parts: [
    {kind: "short", h: "Intake · Breakout Session Worksheet", id: "q", long: [1, 2, 3, 4, 5],
      lead: "Answer each question in your own words from the digital handouts (Intake Documents to Support the Claim, Intake Packet, Intake Specialist Best Practices). Each is worth 5 points.",
      qs: ["List four documents that support a personal injury claim, and what each one proves.", "What is an intake packet, and what are its main parts?", "Why must the intake be complete and accurate before the case moves on? Give one consequence of a missed detail.", "Name three intake specialist best practices and how you would apply each on a call with a new client.", "A new client can't find the police report number. What do you do to still get what the case needs?"]}]},
  // 📝 Day 10's Breakout Session (Digital Handouts: Ridesharing Companies, Dropped Cases, Claims Specialist Best Practices): the worksheet each trainee answers on their own, 5
  // questions on what they understood and learned, each graded out of 5 (assess-keys.js "breakout-d10")
  "breakout-d10": {title: "Breakout Session Worksheet – Day 10: Claims Specialist", file: "Breakout_Worksheet_Day_10", max: 25, parts: [
    {kind: "short", h: "Insurance Communication · Breakout Session Worksheet", id: "q", long: [1, 2, 3, 4, 5],
      lead: "Answer each question in your own words from the digital handouts (Ridesharing Companies, Dropped Cases, Claims Specialist Best Practices). Each is worth 5 points.",
      qs: ["How does insurance coverage work when the at-fault driver was driving for a rideshare company (e.g. Uber or Lyft), and why does the app status matter?", "What information do you need to open a claim against a rideshare company's insurer?", "What is a dropped case? Give two reasons a case may be dropped.", "What must be done when a case is dropped (who is notified and what is sent)?", "Name three Claims Specialist best practices and explain why each helps the case."]}]},
  // 📝 Day 13's Breakout Session (Digital Handouts: Protected Health Information, E-Portals, Medical Liens, Medical Documents): the worksheet each trainee answers on their own, 5
  // questions on what they understood and learned, each graded out of 5 (assess-keys.js "breakout-d13")
  "breakout-d13": {title: "Breakout Session Worksheet – Day 13: Medical Records Specialist", file: "Breakout_Worksheet_Day_13", max: 25, parts: [
    {kind: "short", h: "Provider Communication · Breakout Session Worksheet", id: "q", long: [1, 2, 3, 4, 5],
      lead: "Answer each question in your own words from the digital handouts (Protected Health Information, E-Portals, Medical Liens, Medical Documents). Each is worth 5 points.",
      qs: ["What is Protected Health Information (PHI)? Give three examples and say how you must handle it.", "What is a provider e-portal, and how is it used to request or get records and bills?", "What is a medical lien, and how does it affect the client's settlement?", "Name the medical documents usually requested for a PI case and what each one shows.", "A provider asks you to send the client's records by regular email. What do you do, and why?"]}]},
  // 📄 Day 11's Policy Disclosure, Claim & Liability Evaluation (the guide's activity document, answered here): Part I on the
  // Dec Pages of the Assessment Activities folder's zipped file (ref), Part II from the training. Every item is graded as an
  // essay in the facilitator's voice (assess-keys.js "policy-disclosure"): an identification out of 1, an explanation
  // (long) out of 5
  // (intro: the guide's objective, its two components and its reminder, read at the head of the page: they are not on the
  // Day 11 deck, whose card row opens this page)
  "policy-disclosure": {title: "Policy Disclosure, Claim & Liability Evaluation", file: "Policy_Disclosure_Claims_Liability_Evaluation", max: 87,
    intro: `<p><b>Objective:</b> To assess your ability to accurately review, analyze, interpret, and extract relevant insurance policy information from Dec Pages (Declarations Pages), demonstrate an understanding of insurance coverages, fault, negligence, and liability, and apply this knowledge to the claim-handling process, including identifying the essential information and documentation required to open a claim.</p>
      <p>This evaluation consists of 2 components:</p>
      <ol class="fa-intro-parts"><li><b>Policy Disclosure</b> (Part I): use the <b>zipped file containing the Dec Page</b> in the <a href="https://drive.google.com/drive/folders/1LX_skojUHS2NbxKMd_lrJvfiXuFZI2bD?usp=sharing" target="_blank" rel="noopener noreferrer">📁 Assessment Activities folder</a> as your source material.</li>
      <li><b>Claim &amp; Liability Evaluation</b> (Part II): complete this component based on your understanding of the concepts and processes covered during training.</li></ol>
      <p class="fa-intro-note">💡 <b>Important:</b> Before starting the evaluation, <b>download all required files</b> and make sure you are referring to the correct Dec Page for each Policy Disclosure activity.</p>
      <p>As soon as you’re done with Activities 1 &amp; 2 of your Claim and Liability Evaluation, please proceed right away to drafting your LORs.</p>`,
    parts: [
    {kind: "short", h: "Part I – Policy Disclosure · Activity #1: Identification + Short Answer", id: "a", long: [8, 10],
      lead: "Answer each item from the Dec Page named below.", scenario: "Refer to the 3P Commercial Policy Dec Page.", ref: "https://drive.google.com/drive/folders/1LX_skojUHS2NbxKMd_lrJvfiXuFZI2bD?usp=sharing",
      qs: ["Name of the insurance carrier.", "Policy number.", "Policy period.", "Name of insured.", "Listed driver/s.", "Number of insured vehicle/s under this policy.",
        "Policy limit.", "What does CSL mean?", "What are the other coverage under this policy?", "Why do you think UM/UIM coverage was rejected?"]},
    {kind: "short", h: "Part I – Policy Disclosure · Activity #2: Identification", id: "b", long: [7, 8],
      lead: "Answer each item from the Dec Page named below.", scenario: "Refer to the 3P Esurance Dec Page.", ref: "https://drive.google.com/drive/folders/1LX_skojUHS2NbxKMd_lrJvfiXuFZI2bD?usp=sharing",
      qs: ["Name of the insurance carrier.", "Policy number.", "Policy period.", "Name of insured.", "Listed driver/s.", "Number of insured vehicle/s under this policy.",
        "What does 100/300/50 mean?", "What coverage should you take note of?"]},
    {kind: "short", h: "Part I – Policy Disclosure · Activity #3: Short Answer / Comprehension", id: "c", long: [1, 2],
      lead: "Answer each item from the Dec Page named below.", scenario: "Refer to the 1P Geico Dec Page.", ref: "https://drive.google.com/drive/folders/1LX_skojUHS2NbxKMd_lrJvfiXuFZI2bD?usp=sharing",
      qs: ["What coverage should you look for when reviewing dec page of the plaintiff?", "What does non-stacked mean?",
        "How much is the out-of-pocket of the client should be in order for his comprehensive coverage to kick in?",
        "What coverage will kick in when client bumps into a fence or tree?", "How much is his PIP deductible?"]},
    {kind: "short", h: "Part I – Policy Disclosure · Activity #4: Essay", id: "d", long: [1, 2, 3, 4],
      lead: "Write a brief explanation of how each pair of coverages differs from one another.",
      qs: ["Bodily Injury Liability and Property Damage Liability", "Medical Payments Coverage (MedPay) and Personal Injury Protection Coverage (PIP)",
        "Uninsured Motorist Coverage (UM) and Underinsured Motorist Coverage (UIM)", "Collision Coverage and Comprehensive Coverage"]},
    {kind: "short", h: "Part II – Claims & Liability · Activity #1: Essay", id: "e", long: [1, 2, 3],
      lead: "Write a brief explanation for each of the following questions.",
      qs: ["What is “fault” and why does proving fault matter after a car accident?", "What is negligence?", "What is “no-doubt” liability?"]},
    {kind: "short", h: "Part II – Claims & Liability · Activity #2: Enumeration", id: "f", long: [1],
      lead: "Make a list of the documents and information you will need to open a claim (at least five).",
      qs: ["The documents and information you need to open a claim."]}]}
};

const A = {rec: null, id: null, loading: false, t: null, sending: false, review: null, saving: false};
/* 📄 Save PDF to my Folder, as the Process Questions' answer sheets have it (js/ft-process.js): the answers as a PDF, named
   by the assessment's convention (shown beside the button: it lives here, not on the deck), written into the trainee's
   Assessment and Activities Folder by the Worker (/api/drive/save; saving again replaces it). Where the platform can't
   write to the folder, the PDF downloads under the same name and the folder opens, to drop it in. */
const {firstName, codeName, DRIVE_WHY} = window.FTPdfKit;   // (js/ft-process.js)
const fileName = doc => `${FORMS[doc].file} (${firstName() || "VA’s first name"})`;
async function answersPdf(doc){
  if(typeof ensureJsPdf !== "function" || !(await ensureJsPdf())) return null;
  const f = FORMS[doc], a = answers(doc), { jsPDF } = window.jspdf;
  const pdf = typeof safeDoc === "function" ? safeDoc(new jsPDF({unit: "pt", format: "letter"})) : new jsPDF({unit: "pt", format: "letter"});
  if(typeof drawPdfHeader === "function") drawPdfHeader(pdf, fileName(doc), "Assessment · Knowledge Check");
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), X = 54; let y = 118;
  const line = (t, bold, size, color) => { pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size); pdf.setTextColor(...color);
    pdf.splitTextToSize(String(t), W - X * 2).forEach(w => { if(y > H - 60){ pdf.addPage(); y = 60; } pdf.text(w, X, y); y += size + 4; }); };
  const ink = [27, 30, 46], navy = [38, 43, 69], ans = k => String(a[k] || "").trim() || "(no answer)";
  line(`Trainee: ${String(state.certName || state.traineeName || "").replace(/"/g, "")}`, false, 10, ink);
  line(`Date: ${new Date().toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric", year: "numeric"})}`, false, 10, ink); y += 8;
  f.parts.forEach(p => {
    y += 6; line(p.h, true, 13, navy); y += 2;
    if(p.kind === "match") p.terms.forEach((t, i) => line(`${i + 1}. ${t}: ${ans("m" + (i + 1))}`, false, 10.5, ink));
    else if(p.kind === "short"){ if(p.scenario) line(p.scenario, false, 10, ink);
      p.qs.forEach((q, i) => { line(`${i + 1}. ${q}`, true, 10.5, navy); line(ans(p.id + (i + 1)), false, 10, ink); y += 4; }); }
    else { let n = 0; p.groups.forEach(g => g.qs.forEach(q => { n++; line(`${n}. ${q}`, true, 10.5, navy); line(ans(p.id + n), false, 10, ink); y += 6; })); }
  });
  return pdf;
}
// (the trainee's Assessment and Activities Folder, from 📁 My Drive links: opened when the PDF has to be dropped in by hand)
async function folderUrl(){ try{ const d = await sharedGet("drive:" + state.traineeId); return (d && d.folder) || ""; }catch(err){ return ""; } }
const mineKey = () => "assess:" + state.traineeId;
// (🛡 a failed read isn't "nothing answered yet": sharedGet answers null when the server can't, so a null is checked with a strict
// read, which throws then. Until the record is read the form waits (and nothing typed is saved), so an answer typed before it came
// in, or after a failed read, can't be saved as the whole record over every other assessment's answers; it is read again in a few seconds)
function load(){
  if(!state.traineeId || A.id === state.traineeId) return Promise.resolve();
  if(A.loading) return A.loading;
  if(Date.now() - (A.failAt || 0) < 8000) return Promise.resolve();
  return A.loading = (async () => {
    try{ const rec = (await sharedGet(mineKey())) || (await sharedGetStrict(mineKey())) || {v: 1, docs: {}};
      A.review = (await sharedGet("trackerreview:" + state.traineeId)) || {}; A.rec = rec; A.id = state.traineeId; A.failAt = 0; }
    catch(err){ A.failAt = Date.now(); setTimeout(() => render(), 8500); }
    A.loading = null; render();
  })();
}
// (saves the answers, then has the Worker grade them: the result is read back into A.review)
async function post(doc){
  clearTimeout(A.t); if(await sharedSet(mineKey(), A.rec) === false) throw new Error("save");
  const r = await authFetch("/api/assess/grade", {id: state.traineeId, doc}), j = await r.json().catch(() => ({}));
  if(!r.ok) throw new Error(j.error || "send");
  A.review = (await sharedGet("trackerreview:" + state.traineeId)) || A.review;
  return j;
}
const answers = doc => ((((A.rec || {}).docs || {})[doc]) || {}).answers || {};
const graded = doc => ((A.review || {}).assess || {})[doc] || null;
function field(doc, id, kind, extra){
  const v = answers(doc)[id] || "", g = graded(doc), r = g && g.items ? g.items[id] : null;
  const mark = r ? `<span class="fa-mark ${r.ok ? "ok" : r.pts ? "part" : "no"}" title="${e(r.note || "")}">${r.ok ? "✓" : r.pts ? "◐" : "✗"}</span>` : "";
  const on = `oninput="FTAssess.set('${doc}','${id}',this.value)"`;
  if(kind === "match") return `<select class="fa-sel" ${on} aria-label="${e(extra)}"><option value=""></option>${L.slice(0, 20).map(x => `<option${v === x ? " selected" : ""}>${x}</option>`).join("")}</select>${mark}`;
  if(kind === "essay") return `<textarea class="fa-in fa-essay" rows="4" ${on} placeholder="Your answer and its rationale">${e(v)}</textarea>${mark}${r && r.note ? `<p class="fa-note">${e(r.note)}</p>` : ""}`;
  return `<input class="fa-in" type="text" value="${e(v)}" ${on} placeholder="Your answer">${mark}${r && r.note && !r.ok ? `<p class="fa-note">${e(r.note)}</p>` : ""}`;
}
function partHtml(doc, p){
  if(p.kind === "match") return `<section class="fa-part"><h3>${e(p.h)}</h3><p class="fa-lead">${e(p.lead)}</p>
    <div class="fa-match"><table class="fa-tbl"><thead><tr><th>Answer</th><th>Column A · Term</th></tr></thead><tbody>
      ${p.terms.map((t, i) => `<tr><td>${field(doc, "m" + (i + 1), "match", t)}</td><td><b>${i + 1}. ${e(t)}</b></td></tr>`).join("")}</tbody></table>
    <table class="fa-tbl fa-defs"><thead><tr><th colspan="2">Column B · Definition</th></tr></thead><tbody>
      ${p.defs.map((d, i) => `<tr><td class="fa-l">${L[i]}.</td><td>${e(d)}</td></tr>`).join("")}</tbody></table></div></section>`;
  // (long: the items answered in a few sentences, in a box; ref: the folder of the files the part is answered from)
  if(p.kind === "short") return `<section class="fa-part"><h3>${e(p.h)}</h3><p class="fa-lead">${e(p.lead)}</p>${p.scenario ? `<p class="fa-scn">${e(p.scenario)}${p.ref ? ` <a href="${e(p.ref)}" target="_blank" rel="noopener noreferrer">📁 Open the Assessment Activities folder ↗</a>` : ""}</p>` : ""}
    <ol class="fa-qs">${p.qs.map((q, i) => `<li><p>${e(q)}</p>${field(doc, p.id + (i + 1), (p.long || []).includes(i + 1) ? "essay" : "short")}</li>`).join("")}</ol></section>`;
  let n = 0;
  return `<section class="fa-part"><h3>${e(p.h)}</h3><p class="fa-lead">${e(p.lead)}</p>
    ${p.groups.map(g => `<div class="fa-grp"><p class="fa-scn">${e(g.note)}${g.img ? "" : ` <a href="https://docs.google.com/document/d/${doc}/preview" target="_blank" rel="noopener noreferrer">Open the document ↗</a>`}</p>
      ${g.img ? `<figure class="fa-dec"><img src="${e(g.img)}" alt="The Declaration Page for these questions" loading="lazy"></figure>` : ""}
      <ol class="fa-qs" start="${n + 1}">${g.qs.map(q => { n++; return `<li><p>${e(q)}</p>${field(doc, p.id + n, "essay")}</li>`; }).join("")}</ol></div>`).join("")}</section>`;
}
root.FTAssess = {
  has: doc => !!FORMS[doc],
  // 🏷 each assessment's naming convention (js/ft-trainee-log.js)
  conventions: () => Object.values(FORMS).filter(f => f.file).map(f => ({name: f.file + " (VA’s first name)", what: "📄 " + (f.title || "Assessment")})),
  // the assessment, to answer on the page, and 📝 Submit for Grading
  html(doc){
    const f = FORMS[doc]; if(!f) return "";
    if(!A.rec || A.id !== state.traineeId) load();
    if(state.traineeId && A.id !== state.traineeId) return `<div class="card fp-set fa-form"><p class="fa-muted">${A.failAt ? "Couldn’t load your answers just now. Trying again…" : "Loading your answers…"}</p></div>`;
    const g = graded(doc);
    return `<div class="card fp-set fa-form">${f.intro ? `<section class="fa-part fa-intro">${f.intro}</section>` : ""}${f.parts.map(p => partHtml(doc, p)).join("")}
      <div class="fa-foot">${g ? `<p class="fa-done">✓ Graded ${e(g.when || "")}${g.pending ? " · your trainer grades the essays" : ""}. Your score is on 🏅 My Performance. You can correct your answers and submit again.</p>` : `<p class="fa-muted">Your answers save as you type.</p>`}
        <button type="button" class="btn btn-primary fa-submit" onclick="FTAssess.submit('${doc}')"${A.sending ? " disabled" : ""}>${A.sending ? "Grading…" : "📝 Submit for Grading"}</button></div>
      <div class="fp-pdf"><p class="fp-pdf-rule"><span>Naming convention:</span> <code>${codeName(fileName(doc))}</code></p>
        <button class="btn btn-ghost btn-sm fa-drive" type="button" onclick="FTAssess.savePdf('${doc}')"${A.saving ? " disabled" : ""}>${A.saving ? "Saving the PDF…" : "📄 Save PDF to my Folder"}</button>
        <button class="btn btn-ghost btn-sm fa-dl" type="button" onclick="FTAssess.downloadPdf('${doc}')" title="The same PDF, downloaded to this computer: upload it to your Assessment and Activities Folder if saving to the folder doesn’t work">⬇ Download PDF</button></div></div>`;
  },
  set(doc, id, v){
    if(!state.traineeId || A.id !== state.traineeId) return;   // (not read yet: see load)
    A.rec = A.rec || {v: 1, docs: {}}; A.rec.docs = A.rec.docs || {};
    const d = A.rec.docs[doc] = A.rec.docs[doc] || {answers: {}};
    d.answers[id] = String(v).slice(0, 4000); d.updatedAt = new Date().toISOString();
    clearTimeout(A.t); A.t = ftSaveLater(() => { sharedSet(mineKey(), A.rec); }, 800);
  },
  async submit(doc){
    if(!FORMS[doc] || A.sending) return;
    if(!state.traineeId || state.isAdmin || state.adminPreview){ toast("Trainees submit their own assessment for grading."); return; }
    const f = FORMS[doc], a = answers(doc), want = f.parts.reduce((t, p) => t + (p.kind === "match" ? p.terms.length : p.kind === "short" ? p.qs.length : p.groups.reduce((u, g) => u + g.qs.length, 0)), 0);
    const left = want - Object.values(a).filter(x => String(x).trim()).length;
    if(left > 0 && !confirm(`${left} of ${want} items are still blank. Submit for grading anyway?`)) return;
    A.sending = true; render();
    try{
      await post(doc);
      toast("✓ Submitted for grading. Your score is on 🏅 My Performance.");
    }catch(err){ toast(err.message && !/^(save|send)$/.test(err.message) ? err.message : "Couldn’t submit. Check your connection and try again."); }
    A.sending = false; render();
  },
  // ⬇ Download PDF: the same PDF under the same name, downloaded here (for when saving to the folder doesn't work)
  async downloadPdf(doc){
    if(!FORMS[doc]) return;
    if(!Object.values(answers(doc)).some(x => String(x).trim())){ toast("Answer the assessment first, then ⬇ Download PDF."); return; }
    const pdf = await answersPdf(doc), name = fileName(doc) + ".pdf";
    if(!pdf){ toast("Couldn't load the PDF tools — try again."); return; }
    pdf.save(name); toast(`⬇ Downloaded: ${name}. Upload it to your Assessment and Activities Folder.`);
  },
  async savePdf(doc){
    if(!FORMS[doc] || A.saving) return;
    if(!state.traineeId || state.isAdmin || state.adminPreview){ toast("👁 Trainee view — a trainee saves their own assessment to their folder."); return; }
    if(!Object.values(answers(doc)).some(x => String(x).trim())){ toast("Answer the assessment first, then 📄 Save PDF to my Folder."); return; }
    A.saving = true; render();
    const pdf = await answersPdf(doc), name = fileName(doc) + ".pdf";
    if(!pdf){ A.saving = false; render(); toast("Couldn't load the PDF tools — try again."); return; }
    let j = {};
    try{ const r = await authFetch("/api/drive/save", {name, pdf: pdf.output("datauristring").split(",")[1]}); j = await r.json().catch(() => ({})); }catch(err){ j = {error: "offline"}; }
    if(j.ok) toast(`✓ Saved to your Assessment and Activities Folder: ${name}`);
    else { pdf.save(name); const f = await folderUrl(); if(f) window.open(f, "_blank", "noopener");
      toast(`${j.share && j.sub === false ? `The platform can’t save into your folder right now (your trainer is fixing the Google Drive connection). Share your Assessment and Activities Folder with ${j.share} as Editor so it can be checked, and upload the PDF that just downloaded.` : j.share ? `The platform can’t write to your folder yet: share your Assessment and Activities Folder with ${j.share} as Editor, then save again.` : DRIVE_WHY[j.error] || "Couldn’t reach Google Drive."} Your PDF downloaded as “${name}”: upload it to your Assessment and Activities Folder${f ? " (it just opened)" : ""}.`); }
    A.saving = false; render();
  },
  // another page's graded activity kept in the same record (js/ft-claims-email.js): one copy of assess:<id> on the page,
  // so neither overwrites the other's answers
  ready: () => load(),
  answers: doc => answers(doc),
  graded: doc => graded(doc),
  grade: doc => post(doc),
  // the result, for 🏅 My Performance (js/ft-drive.js ftDriveItems)
  title: doc => (FORMS[doc] || {}).title || "Assessment",
  // every assessment, and each one's questions in order with their item ids (the 📋 Batch Sheet's breakdown, js/ft-batch-sheet.js)
  docs: () => Object.keys(FORMS),
  questions(doc){ const f = FORMS[doc]; if(!f) return [];
    return f.parts.flatMap(p => p.kind === "match" ? p.terms.map((t, i) => ({id: "m" + (i + 1), q: `${i + 1}. ${t}`, part: p.h}))
      : p.kind === "short" ? p.qs.map((q, i) => ({id: p.id + (i + 1), q: `${i + 1}. ${q}`, part: p.h}))
      : (() => { let n = 0; return p.groups.flatMap(g => g.qs.map(q => { n++; return {id: p.id + n, q: `${n}. ${q}`, part: p.h}; })); })()); }
};

(function(){ const s = document.createElement("style"); s.id = "ft-assess"; s.textContent = `
.fa-form{padding:18px 20px;} .fa-part{margin:0 0 22px;} .fa-part h3{margin:0 0 6px;color:var(--navy);font-size:19px;}
.fa-intro{padding:14px 16px;background:#F4F6FB;border:1px solid #DCE0EA;border-left:5px solid #1E2340;border-radius:10px;} .fa-intro p,.fa-intro li{margin:0 0 8px;color:var(--ink);font-size:16px;font-weight:700;line-height:1.5;} .fa-intro ol{margin:0 0 8px 22px;padding:0;} .fa-intro p:last-child{margin-bottom:0;}
.fa-intro .fa-intro-note{padding:8px 12px;border-left:4px solid var(--orange);background:#FFF7ED;border-radius:8px;}
.fa-lead{margin:0 0 10px;color:var(--ink);font-size:15px;line-height:1.5;} .fa-scn{margin:0 0 10px;padding:10px 12px;border-left:4px solid var(--orange);background:#FFF7ED;border-radius:8px;font-size:15px;line-height:1.5;}
.fa-dec{margin:0 0 14px;padding:10px;background:#fff;border:2px solid #343C66;border-radius:10px;text-align:center;} .fa-dec img{display:block;max-width:100%;height:auto;margin:0 auto;}
.fa-match{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:14px;align-items:start;}
@media(max-width:900px){ .fa-match{grid-template-columns:minmax(0,1fr);} }
.fa-tbl{width:100%;border-collapse:collapse;font-size:14.5px;} .fa-tbl th{background:#1E2340;color:#fff;text-align:left;padding:8px 10px;font-size:13.5px;}
.fa-tbl td{border-bottom:1px solid var(--line);padding:6px 10px;vertical-align:middle;} .fa-defs td{vertical-align:top;line-height:1.45;} .fa-l{font-weight:800;color:var(--orange-deep);width:38px;white-space:nowrap;}
.fa-sel{font:inherit;font-weight:700;padding:5px 8px;border:1px solid var(--line);border-radius:8px;min-width:64px;}
.fa-qs{margin:0;padding-left:22px;} .fa-qs li{margin:0 0 14px;} .fa-qs li p{margin:0 0 6px;font-size:15px;line-height:1.45;}
.fa-in{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;} .fa-essay{resize:vertical;}
.fa-mark{display:inline-block;margin-left:8px;font-weight:800;} .fa-mark.ok{color:var(--success);} .fa-mark.no{color:var(--danger);} .fa-mark.part{color:#B7791F;}
.fa-note{margin:4px 0 0;font-size:13.5px;color:var(--ink-soft);}
.fa-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:14px;}
.fa-done{margin:0;color:var(--success);font-weight:700;} .fa-muted{margin:0;color:var(--ink-soft);}
.fa-form .fp-pdf{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:12px 0 0;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:#F6F8FC;}
.fa-form .fp-pdf-rule{margin:0;flex:1 1 320px;font-size:14px;} .fa-form .fp-pdf-rule > span{font-weight:800;color:var(--orange-deep);}
.fa-form .fp-pdf-rule code{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:13.5px;background:#fff;border:1px solid var(--line);border-radius:6px;padding:2px 8px;word-break:break-word;}
`; document.head.appendChild(s); })();
})();
