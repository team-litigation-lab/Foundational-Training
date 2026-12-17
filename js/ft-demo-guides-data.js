/* ============================================================
   📘 THE DEMO PROCESS GUIDES' CONTENT (js/ft-demo-guides.js shows them)
   ------------------------------------------------------------
   One guide per demo the facilitators grade in 🧑‍🏫 Graders. Each: id, title, group (the dropdown's heading),
   acts (the Graders activities it opens beside), mins (the demo's ideal time, the grading timer's default) and html.
   Built from each day's deck (the Demo Preparation, Notes for Your Work Guide and Gentle Reminders slides), the
   Sample SOP, the drills' conventions (js/ft-drills.js) and the demo's scorecard (js/ft-rubrics.js). The MedLOR
   guide is the training team's own (the "Sending MEDLOR Demo" document, with its screenshots), with the deck's
   reminders added. A facilitator edits any of them in 🛡 Admin Master Control → 📘 Demo Process Guides; the saved
   copy (settings:demoguides) replaces the one here.
   ============================================================ */
(function(){
"use strict";
const scored = list => `<h2>✅ What the scorecard looks for</h2><ul>${list.map(x => `<li>${x}</li>`).join("")}</ul>`;

const INTAKE = `<h1>Saving the Intake Packet and Extracted Intake Documents to SA (Demo)</h1>
<p><b>Day 8 · Intake Training.</b> A role-reversal demo: the trainee acts as the trainer and shows, on a shared screen in Smart Advocate (SA), how a completed Intake Packet and every document extracted from it are saved, reported and verified. Full SA access is given only during the live demonstration; only one user can be in SA at a time, and the trainee gets 10–15 minutes to explore it first.</p>
<h2>🧰 Before the demo</h2>
<ul><li>Tools: <b>Smart Advocate</b>, <b>Notepad</b>, a <b>PDF editor</b> that can split/extract pages, and the trainee's own <b>process guide</b>.</li>
<li>The assigned Intake Packet is downloaded and renamed, and every intake document is already extracted as a PDF of its own and renamed under the naming convention (📦 Intake Packet activity sheet).</li>
<li>The client subfolder (named after the assigned client) holds the renamed packet and all its extracted documents.</li></ul>
<h2>Step 1: Verify the client's case in SA</h2>
<ol><li>Open the client's case and confirm the full name, the case number and the Date of Loss (DOL). If the client has more than one matter, use the DOL to pick the right one.</li>
<li>Narrate the verification out loud, even on the training account.</li></ol>
<h2>Step 2: Find the task</h2>
<ol start="3"><li>Open the case's <b>Tasks</b> tab and find <b>Intake Packet and Intake Documents Saving Tasks</b>.</li>
<li>Double-click the task to read its description: it names the Intake Packet(s) to save. Copy the details into Notepad.</li></ol>
<h2>Step 3: Extract, rename and organize the documents</h2>
<ol start="5"><li>Extract every intake document from the packet as its own PDF (police report, MVA questionnaire, HIPAA, contingency fee agreement, IDs, etc.).</li>
<li>Rename every file, the packet included, under the firm's naming convention <b>INTAKE - Document Name (VA's name)</b>:
<ul><li>INTAKE - Intake Packet (VA's name)</li><li>INTAKE - Police Report (VA's name)</li><li>INTAKE - MVA Questionnaire (VA's name)</li><li>INTAKE - HIPAA (VA's name) · INTAKE - HITECH (VA's name)</li><li>INTAKE - Signed Contingency Fee Agreement (VA's name)</li><li>INTAKE - 1P DL Complete Name of the Owner (VA's name) · INTAKE - 3P DL Complete Name of the Owner (VA's name)</li><li>INTAKE - Signed Medicare Form (VA's name), or INTAKE - Signed Medicare Form (Not a Medicare Recipient) (VA's name)</li><li>INTAKE - Limited Power of Attorney · Conflict of Interest Waiver · Consent For Disclosure of Information · Attorney's Lien · NPIM Referral Form · PD Claims (each with the VA's name)</li></ul></li>
<li>Check every file opens and holds only its own pages.</li></ol>
<h2>Step 4: Upload the files to SA and set their properties</h2>
<ol start="8"><li>Go to the case's <b>Documents</b> tab and upload the renamed Intake Packet.</li>
<li>Set the document properties to match the document: direction (incoming, from the client), category/subcategory and folder (intake), and the From/To fields. Check the file name shows exactly as renamed.</li>
<li>Repeat for every extracted intake document until all available files are uploaded and verified.</li></ol>
<h2>Step 5: Report the task and the notes</h2>
<ol start="11"><li><b>Notes tab:</b> <code>Received [the file's whole name without your name]. Saved in Docs Tab. Thank you. (VA's name)</code>. Highlight the file name, right-click and paste the document's internal link (Email/Share Link).</li>
<li><b>Tasks tab:</b> <code>mm/dd/yyyy – Received completed Intake Packet from [Client's Name]. Saved in Docs Tab. Thank you. (VA's name)</code>.</li></ol>
<h2>Step 6: Verify before you finish</h2>
<ol start="13"><li>Re-open the Documents tab: every file is there, named and filed right, with the right properties.</li>
<li>The note's link opens the document; the task report is dated and signed.</li></ol>
${scored(["Task Preparation &amp; Familiarity: the files are ready, the task is found without searching around", "Smart Advocate Navigation", "Document Handling (Extraction, Renaming &amp; Organization)", "Document Properties Accuracy", "Uploading Files to SA", "Task Reporting &amp; Notes Documentation", "Attention to Detail", "Time Management &amp; Efficiency"])}`;

const LOR = `<h1>Saving LORs to SA and Sending to the 1P &amp; 3P Insurance Companies (Demo)</h1>
<p><b>Day 12 · Insurance Training.</b> The trainee saves the 1P LOR and the 3P LOR (with affidavit) in Smart Advocate, adds the insurance information, reports the task and sends the letters.</p>
<h2>🧰 Before the demo</h2>
<ul><li>Tools: <b>Smart Advocate</b>, <b>Notepad</b>, a <b>PDF editor</b>, the trainee's <b>process guide</b>.</li>
<li>Both LORs drafted (Day 11), every highlight removed (Ctrl+A → no highlight), saved as PDF and as DOC.</li></ul>
<h2>Step 1: Verify the case and the task</h2>
<ol><li>Open the client's case; confirm the name, case number and DOL.</li>
<li>Open the assigned task in the <b>Tasks</b> tab, double-click it and copy its description into Notepad.</li></ol>
<h2>Step 2: Review the insurance and add the information</h2>
<ol start="3"><li>Go to the <b>Insurance</b> tab. For both 1P and 3P entries, complete the <b>Policy Number</b> and the <b>Claim Number</b>.</li>
<li><b>1P:</b> in the <b>Plaintiff Insurance Owner</b> field select <b>Plaintiff's Training Acct</b>. In Comments: the actual insurance name of the owner and the assigned adjuster's details (or "No adjuster assigned yet."), plus every other insurance detail available.</li>
<li><b>3P:</b> in the <b>Defendant Insurance Owner</b> field select <b>OWNER, FAKE</b>. In Comments: the actual insurance name of the owner, the driver's name if different from the owner, the assigned adjuster's details (or "No adjuster assigned yet."), plus every other 3P detail available.</li>
<li>Adjuster details: name, phone, fax, e-mail and mailing address. The letter is addressed to the adjuster's last name.</li></ol>
<h2>Step 3: Name and upload the letters</h2>
<ol start="7"><li>Naming convention:
<ul><li><b>INS – 1P/3P Insurance Provider - LOR mm.dd.yy (VA's name)</b> — e.g. INS – 1P State Farm – LOR 02.17.26 (Michelle)</li>
<li>3P LOR with an affidavit: <b>INS – 3P Insurance Provider - LOR with Affidavit mm.dd.yy (VA's name)</b> — e.g. INS – 3P Geico – LOR with Affidavit 02.17.26 (Michelle)</li></ul></li>
<li>Upload each LOR (PDF and DOC) to the case's Documents/Insurance tab and set the document properties (outgoing, from OUR FIRM, to the insurance company; the insurance category/folder).</li></ol>
<h2>Step 4: Report, link and attach</h2>
<ol start="9"><li><b>Notes tab:</b> <code>Sent [the file's whole name without your name]. Saved in Docs Tab. Thank you. (VA's name)</code>; hyperlink the file name with the document's internal link.</li>
<li><b>Tasks tab:</b> <code>Sent LORs to the following insurance providers. Saved in Docs tab. Thank you. (VA's name)</code>, then one line per letter; attach the uploaded documents to the task.</li>
<li>Don't complete the task yet: move it out 2 days to follow up that the LOR was received.</li></ol>
<h2>Step 5: Send the letters</h2>
<ol start="12"><li><b>By fax e-mail:</b> copy the fax number, remove the dashes, add 1 and <b>@metrofax.com</b> (702-355-8660 → 17023558660@metrofax.com). Subject: <code>Claim # [claim number] - [client's name]</code>. Attach the letter (open it to check) and wait for MetroFax's confirmation.</li>
<li><b>By e-mail:</b> subject <code>Client Name - Insurance Company - Letter of Representation</code>.</li>
<li><b>The training send-out:</b> one real e-mail from the LSH work account to the three trainers, both PDFs attached, subject <code>Client Name - 1P &amp; 3P Letters of Representation</code>, body "Good day! Please see the attached 1P and 3P LORs regarding our client's claim. Kindly confirm receipt of this email. Thank you.", signed as <b>Insurance Claims Specialist</b> with the work e-mail and 702-690-4044.</li>
<li>Before Send: all recipients spelled right (fill them in last), both PDFs attached and final, file names exact, subject and body with no typos.</li></ol>
<h2>After the LOR</h2>
<ul><li>Once received, check the liability status. Not established within 30 days: send the 3P adjuster a "Whether Liability is Accepted" letter, and follow up every 3–5 days until it is answered.</li></ul>
${scored(["Task Preparation &amp; Familiarity", "Smart Advocate Navigation", "Insurance Review, Adjuster Information &amp; Claim/Policy Number Accuracy", "Document Uploading &amp; File Handling in SA", "Document Properties &amp; Naming Convention Accuracy", "Task Reporting, Hyperlinking &amp; Task Attachment", "Email/Fax Sending Accuracy &amp; SOP Compliance", "Attention to Detail, Verification &amp; Efficiency"])}`;

const MEDLOR_ADD = `<h2>💡 Reminders &amp; SA updates (Day 14 deck)</h2>
<ul><li><b>Time:</b> the ideal time is <b>1 hour 45 minutes</b>; anything beyond it is a deduction under Time Management &amp; Efficiency.</li>
<li><b>Tools:</b> Smart Advocate, Notepad, Microsoft Word for the MedLOR (avoids formatting issues), a PDF editor that can merge files, add and edit text (Nitro Pro or similar), the process guide. Tool problems are fixed before the demo, not during it.</li>
<li><b>MEDS tab:</b> it is now under the <b>GENERAL</b> section, not PLAINTIFF: every tab used in this demo is under GENERAL. The PLAINTIFF section is still the way to the client's contact card (the hyperlinked name).</li>
<li><b>Client details:</b> in the DOCGEN DUMMY ACCOUNT, keep the client name <b>John Test Doe</b> in the MedLOR and HIPAA, but use the current contact card's index details (address, phone, DOB…), not the ones in the tutorial video. Edit the documents wherever the template filled in old information.</li>
<li><b>HIPAA:</b> Validity of Authorization = the date the client signed (below the document); Relationship to Patient = <b>Self</b>. <b>MedLOR:</b> tick the boxes for exactly what is requested (bills and/or records).</li>
<li><b>Naming:</b> <code>MED - Lien Holder(Medical Provider) - MedLOR with Unsworn COR and HIPAA mm.dd.yy (va's first name)</code>, e.g. MED - JML(Lyons Physical Therapy) - MedLOR with Unsworn COR and HIPAA 08.11.22 (John). For an NPIM doctor the doctor's name goes after the provider, inside the brackets: MED - JML(Fabito Anesthesia Pain Center Dr. Fabito) - MedLOR with Unsworn COR and HIPAA 08.11.22 (John).</li>
<li><b>E-mail subject:</b> <code>Name of the client - Lien holder(medical provider) - Request for Medical Bills and Records</code>.</li>
<li><b>NPIM doctors:</b> Dr. Brian Le, Dr. Thomas Yee, Dr. Daniel Fabito, Dr. Anthony Ruggeroli, Dr. Quan Haduong, Dr. Sudhir Khemka, Dr. Virginia Hardie, Dr. Arlyn Valencia (Neurologist), Dr. George Tsao, Dr. Alexander Lee, Dr. Steven Olenchak, Dr. Dana Clark, Dr. Ruben Alexander.</li>
<li>A demo missed for being unprepared is a missed performance and isn't rescheduled; only a Training Team factor reschedules it.</li></ul>
${scored(["Task Preparation &amp; Familiarity", "Contact Card Navigation", "Document Drafting &amp; Editing", "Uploading Files to SA", "Task Reporting &amp; Notes Documentation", "Email Drafting", "Time Management &amp; Efficiency (ideal: 1 h 45 min)"])}`;

const LV = `<h1>Sending a Lien Balance Verification (LV) Request (Demo)</h1>
<p><b>Day 16 · Provider Training.</b> The trainee drafts the Lien Balance Verification request for the lien holder named in the task, saves it in Smart Advocate, reports it and sends it. <b>Ideal time: 45 minutes</b>; going beyond it is a significant deduction under Time Management &amp; Efficiency.</p>
<h2>🧰 Before the demo</h2>
<ul><li>Tools: <b>Smart Advocate</b>, <b>Notepad</b>, Microsoft Word, a <b>PDF editor</b>, the trainee's <b>process guide</b>.</li></ul>
<h2>Step 1: Verify the case and read the task</h2>
<ol><li>Confirm the client's name, case number and DOL (the right matter when there are several).</li>
<li>Open the <b>Tasks</b> tab, double-click the LV task and copy its description into Notepad. Note the lien holder and the medical provider (and the doctor, for NPIM).</li></ol>
<h2>Step 2: Gather the client's and the provider's details</h2>
<ol start="3"><li>From the client's contact card (PLAINTIFF → the hyperlinked name): full name, DOB, primary phone and address, SSN; the DOL from the summary page.</li>
<li>Search the provider's contact card in Contacts: read the <b>Contact Comments</b> for special instructions (lien holder, where requests go), and note the request e-mail/fax.</li>
<li>Under <b>GENERAL → Meds</b>: find the provider under Medical Providers and check the Medical Bills (DOS, billed amounts, balances) and the lien holder's details.</li></ol>
<h2>Step 3: Draft the LV request</h2>
<ol start="6"><li>Generate/open the Lien Balance Verification template, fill in the client and provider details, the DOL and the dates of service, and check every field against SA (never trust auto-filled data).</li>
<li>Save it as PDF named <code>MED – Lien Holder(Provider) – Lien Balance Verification mm.dd.yyyy (va's first name)</code>, e.g. MED - RDG(NPIM Dr. Fabito) - Lien Balance Verification 08.17.2022 (Jane). For NPIM, always put the doctor's name after the provider's name.</li></ol>
<h2>Step 4: Upload and report</h2>
<ol start="8"><li>Upload the PDF to the <b>Documents</b> tab (outgoing, from OUR FIRM, to the medical provider; medical category, Meds folder) and add a copy to the <b>Meds</b> tab.</li>
<li><b>Notes tab:</b> <code>Sent [file name without va's name]. Saved in Meds and Docs tab. Thank you. (va's first name)</code> — highlight the file name, right-click and paste the internal link.</li>
<li><b>Tasks tab:</b> <code>mm/dd/yyyy Sent LV request to lien holder(medical provider). Saved in Meds and Docs tab. Thank you. (va's first name)</code>, with the document attached.</li></ol>
<h2>Step 5: Send the request</h2>
<ol start="11"><li>E-mail/e-filing subject: <code>Name of the client - Name of the lien holder(medical provider) - Request for Lien Verification</code>.</li>
<li>By fax: <code>+1[10-digit number]@metrofax.com</code>, no dashes; add the VA's signature block below the closing.</li></ol>
${scored(["Task Preparation &amp; Familiarity", "Contact Card Navigation", "Document Drafting &amp; Editing", "Uploading Files to SA", "Task Reporting &amp; Notes Documentation", "Email Drafting", "Time Management &amp; Efficiency (ideal: 45 min)"])}`;

const BILLS = `<h1>Saving Medical Bills &amp; Records (Demo)</h1>
<p><b>Day 16–17 · Provider &amp; Lien Training.</b> The provider's reply has come in: the trainee extracts the bill, the records and the lien, names them, saves them in the case and reports them. (Recorded demos: Saving Medical Bills &amp; Records, Sample Demo; Sending MedLOR (Filevine), recordings 1 and 2.)</p>
<h2>Step 1: Verify the case and the task</h2>
<ol><li>Confirm the client and the matter (name, case number, DOL), open the task and copy its details into Notepad.</li></ol>
<h2>Step 2: Review what came in</h2>
<ol start="2"><li>Open the provider's response: the bill (HCFA/HICF), the records with the signed Custodian of Records (COR) and the lien. Note the provider, the date(s) of service and the billed amount.</li></ol>
<h2>Step 3: Name the files</h2>
<ul><li>The whole set: <code>MED - Provider - HCFA $0.00 &amp; Records DOS mm.dd.yy with Signed COR and Unsigned Lien (va's first name)</code> — e.g. MED - Tsao Consultants Dr. Tsao - HCFA $1015.00 &amp; Records DOS 06.15.21 with Signed COR and Unsigned Lien (Michelle). HCFA or HICF: either is right for the bill.</li>
<li>Bill: <code>MED - Provider - HCFA $0.00 DOS mm.dd.yy (va's first name)</code></li>
<li>Records: <code>MED - Provider - Records DOS mm.dd.yy with Signed COR (va's first name)</code></li>
<li>Lien: <code>MED - Provider - Unsigned Lien (va's first name)</code></li></ul>
<h2>Step 4: Save in the case</h2>
<ol start="3"><li>Upload the files (incoming, from the medical provider) and save them in the <b>Meds</b> and <b>Docs</b> tabs; post the bill's DOS and amount on the provider's Medical Bills entry.</li></ol>
<h2>Step 5: Report</h2>
<ol start="4"><li><b>Notes tab:</b> <code>Received [filename w/o va's name]. Saved in Meds and Docs tab. Thank you. (va's first name)</code> — highlight the file name, right-click and paste the internal link.</li>
<li><b>Tasks tab:</b> <code>mm.dd.yyyy Received bills &amp; records from lien holder (medical provider). Saved in Meds and Docs tab. Thank you. (va's first name)</code></li></ol>`;

const SETTLE = `<h1>Reduction / Closing &amp; Settlement (Demo)</h1>
<p><b>Day 18 · Lien Training.</b> The trainee works out the reductions, drafts the reduction request, the closing statement and the e-mail, and explains the process as they go.</p>
<h2>Step 1: Prepare</h2>
<ol><li>Confirm the client and the matter, read the task and the settlement amount(s) (BI and/or UM), and list every medical provider with its billed amount and balance (verified LV balances).</li></ol>
<h2>Step 2: Calculate in Excel</h2>
<ol start="2"><li>Build the settlement breakdown: gross settlement, attorney's fees and costs, each provider's balance and the reduction asked, and the client's net. Check every formula and total.</li>
<li>Decide which bills to ask a reduction on and by how much, and be ready to explain why.</li></ol>
<h2>Step 3: Draft the reduction request</h2>
<ol start="4"><li>File name: <code>MED - Provider's name - Reduction Request (va's first name only)</code>.</li>
<li>E-mail subject: <code>Billing Reduction Request | LAST NAME, FIRST NAME</code> of the client.</li></ol>
<h2>Step 4: Draft the closing statement</h2>
<ol start="6"><li>Closing Statement and Instructions for Distribution, named <code>Client's Name – Closing Statement (VA's name)</code>.</li>
<li>Settlement release form(s): <code>Client's Name – Settlement Release Form BI / UM</code> (name the type when there are two).</li>
<li>E-mail subject: <code>LAST NAME, FIRST NAME - Closing Statement and Settlement Release Form/s</code>.</li></ol>
<h2>Step 5: Save, report and send</h2>
<ol start="9"><li>Upload the documents to the case, report them in the Notes and Tasks tabs, and send the e-mails after checking the attachments, names and amounts.</li></ol>
${scored(["Task Preparation, Independence &amp; Process Understanding", "Calculation &amp; Excel Proficiency", "Analytical &amp; Decision-Making Skills", "Attention to Detail &amp; Accuracy", "Adherence to Instructions", "Independent Execution &amp; Organization", "Communication &amp; Process Explanation", "Drafting (Reduction Letter, Closing Statement &amp; Email)"])}`;

window.FT_DEMO_GUIDES = {
  // (the order of the dropdown; group = its heading)
  list: [
    {id: "intake-packet", title: "Saving the Intake Packet & Intake Documents (Day 8)", group: "Intake Training", acts: ["intake-packet-demo"], html: INTAKE},
    {id: "lor", title: "Saving & Sending the 1P & 3P LORs (Day 12)", group: "Insurance Training", acts: ["lor-demo"], html: LOR},
    {id: "medlor", title: "Sending MEDLOR Demo (Days 14–15)", group: "Provider Training", acts: ["medlor-demo", "medlor-recorded-demo"], mins: 105},
    {id: "lv", title: "Lien Balance Verification Request (Day 16)", group: "Provider Training", acts: ["lv-demo"], mins: 45, html: LV},
    {id: "bills-records", title: "Saving Medical Bills & Records (Days 16–17)", group: "Lien Training", acts: [], html: BILLS},
    {id: "settlement", title: "Reduction / Closing & Settlement (Day 18)", group: "Lien Training", acts: ["settlement-demo"], html: SETTLE}
  ],
  medlorAdd: MEDLOR_ADD
};
})();
