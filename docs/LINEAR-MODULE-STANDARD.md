# LSH Linear Module Standard

**The standard setup for every linear training module.** Foundational Training (this repo) is the reference implementation: when a module is built or next worked on, it is brought onto this setup, copying from here.

Modules it covers:

- **Active:** EA-PA-TRAINING, Case-Management-Training (and CaseManagementTraining), medsumanddemandtraining, propertydamageclaimstraining, LienNegotiatorTraining, LienVerificationTraining, HealthSubroTraining, closingspecialisttraining, immigrationlawtraining
- **Older:** litigationtraining, familylawtraining, estateplanningtraining, realestatelawtraining, medsumanddemand

Rule of thumb: files named `lsh-*.js` are **shared** and copied verbatim (change one, copy to all). Files named `ft-*.js` hold **Foundational's own** content: copy the mechanism, then set the module's own days, lessons, activities and sources.

---

## 1. Buttons, linking and all progress

### Buttons
- **Top bar:** the sections are set by `js/lsh-program.js` and `js/lsh-topbar.js` (shared). Nothing else goes in the bar: no search box, no full screen, no log out.
  - Trainee: 📚 Dashboard · 📁 Client Profile · 🎯 Focus · 🎓 Training Directory.
  - Trainer: 📚 Dashboard · 📁 Client Profile · 🛠 Practice Lab · ✍️ Knowledge Check · 🏅 Scorecards · 👁 Switch View · 🛡 Admin · 🎓 Training Directory.
- **Dashboard and cards:** `js/lsh-dashboard.js`, `js/lsh-card-frame.js`, `js/lsh-one-screen.js` and `js/lsh-hero-logo.js` (shared). Every page fits one screen.
- **Day steps:** every day runs in order, one step at a time, opened by the facilitator or by the day's time blocks (`js/ft-day-locks.js`, `js/ft-day1-flow.js`; `settings:daysteps`). Practice Lab activities stay locked until their day is unlocked.
- **Decks:**
  - One deck per training day (`js/ft-day-decks.js`; data built by `node build/day-decks.cjs`).
  - Activities are done in the 🛠 Practice Lab, not on the deck (`js/ft-lab-route.js`).
  - Embedded worksheets submit from the slide.
- **Trainer actions:** every trainer action has its button where the work is shown: ✅ Check now, 💾 Save grade, ⤓ Fill, 🔄 Update, ✓ Approve, 📤 Share. Nothing is saved silently over a trainer's entry.

### Linking
- **Sign-in:** trainees sign in on the LSH Training Portal only (`js/portal-gate.js`, `js/portal-link.js`, shared). Tools open already signed in (`js/lsh-tool-links.js`, shared).
- **Trainee Drive links:** 📁 My Drive links are saved once in `drive:<id>`: the Assessments/Activities folder, the Task Tracker and the Monitoring Sheet. Each day's output links are added per day (`js/ft-drive.js`).
  - Files are shared as "Anyone with the link can view".
  - A wrong link pops up with the reason when the trainee signs in.
- **Ring Channel and CMS on the mock call scorecards:** `js/ft-mockcall-links.js`.

### Progress
- **Lesson progress:** `trainee:<id>.dayProgress` holds each lesson's done flag, score, Reading Task score and attempts.
- **Graded attempts:** kept in `process:<id>` (kc / kcRead). The Scorecard reads both (§3), so a grade given on the facilitator's side counts at once.
- **Daily check:** the Worker's end-of-shift check (cron) writes each training day's compliance to `trackerreview:<id>.compliance[<date>]`: tracker, monitoring sheet, tests, EOD and outputs.
- **Trainee's own page:** 🏅 My Performance shows the trainee their own grades (`#/scorecard`).
- **⚠ Missed marker:** on a trainee's 📋 Batch Sheet page, each past training day where something wasn't handed in, taken or linked, or scored 0%, shows a red "⚠ N missed" chip (`js/ft-batch-sheet.js` `missedOf`).

## 2. Training days and weeks
- **Which days are training days:** Monday to Friday, less the holidays (`js/ft-tracker-rules.js` `isTrainingDay`). The holidays are:
  - the US federal holidays (observed);
  - the day after Thanksgiving;
  - the days added in 🛡 Admin Master Control → 📅 Holidays (`js/ft-holidays.js`, `settings:holidays`), where a federal holiday can also be switched off.
- **Days with no activity:** a past weekday no trainee of the batch was active on is skipped for that batch automatically (`isTrainingDayFor` / `idleFor`).
  - The Worker logs activity per batch in `settings:activity` (`worker.js` `noteActivity`).
  - Today is never skipped while it's running. The end-of-shift check skips a batch with no activity today.
- **Weeks:** Week 1 is the first 5 training days, Week 2 the next 5, Week 3 the rest.
  - In the pages: `index.html` `ftWeeks`. In the Worker: `worker.js` `weekRange` (via `trainingDate`).
  - Nobody keeps week dates by hand.
- **Batch start:** the Batch ID (`B` + MMDDYY) is the batch's first day (`batchStartDate`).
- **Readable by trainee pages:** `settings:holidays` and `settings:activity`, so a trainee's weeks match the facilitator's.

## 3. Scoring and reports
- **Scorecard sources:** every grade comes from one source in `LSH_PROGRAM.sources` (`js/ft-program.js`, each with a record key). Each source is either scored or a 📎 reference that isn't counted (`js/ft-reference.js`).
  - Knowledge Checks, including the breakout Process Questions, are scored.
  - Hidden sources (no card, not in the overall) can feed other sources, e.g. `process:` for the graded attempts.
- **Scores out of 5:** shown in points (`js/ft-points.js`). Each score's ⓘ pop-up says what it covers.
- **Weekly Ranking report** (`js/ft-ranking.js`):
  - When a week is over, its report drafts itself. Score columns fill from the scorecards (⤓ Fill) and refresh in the background.
  - A report must be approved before it is shared, and each trainee sees only their own row.
  - **📤 Send updates to all** sends every approved report of every batch and week, filled again from the scorecards, to all its trainees in one click (`FTRanking.shareAll`). Drafts not approved yet are skipped.
  - Professional Development & Progress is its own section under the table, filled in right there (`/api/pdp/set`). It counts in that week's Daily Compliance.
  - A week that has ended shows as final (`js/ft-ranking-summary.js`).
- **No early marks:** a week not begun yet has no marks in 📈 Overall Performance or 🏅 Scores (`begunReps`).
- **Batch Sheet:** one page per batch, with one page per trainee: Score Card, 📤 Daily Outputs and Day Scores, and Knowledge Checks & Assessments (`js/ft-batch-sheet.js`).

## 4. Autograding (a facilitator's grade always replaces it)
- **Knowledge Checks and Reading Tasks:**
  - AI-graded on submit, out of 100; 70% passes. Taken once; the facilitator can grant a retry.
  - A sheet submitted but never graded is graded on the facilitator's side when the Batch Sheet opens (`ftKcGradeFor`).
- **Worksheets with no answer sheet** (e.g. the Intake Worksheet):
  - AI-graded on understanding and critical thinking for each item (`js/ft-intake.js` `ftIntakeWsAutoGrade`) and marked "🤖 Autograded".
  - 💾 Save grade puts the facilitator's grade in its place. A grade the facilitator saved first is never overwritten.
- **Drive deliverables** (tracker, Monitoring Sheet, EOD): checked automatically at the end of every shift; a facilitator's score or comment always wins.
- **Feedback voice:** every AI review uses the facilitator's feedback style (`js/ft-facilitator-dna.js`, `js/ft-dna-learn.js`).

## 5. Facilitator wording
- **The word:** everything a person reads says **Facilitator / facilitator(s)**, never Trainer / trainer(s). That covers page text, decks, buttons, tooltips, placeholders, aria-labels, dropdown options, toasts, and alert/confirm/prompt dialogs.
- **How:** `js/ft-facilitator.js` changes the words as they're drawn, so every page and any future text is covered without editing strings. Copy it as is; it has no Foundational content.
- **Not changed:** the code, stored keys and roles (`labreview:`, `settings:trainer-acts`, the trainer role), and "trainee".
- **Typed text:** while it's being typed in an input, textarea or editable area, it stays as typed. Once saved and shown on a page, it reads Facilitator too; the saved text itself isn't changed.
- **Tests:** browser tests that read page text should accept either word, e.g. `/(?:trainer|facilitator)/`.

---

## Bringing a module onto the standard (checklist)
1. Copy the shared `lsh-*.js` files from here, and check the module's repo still loads each one.
2. Copy `js/ft-tracker-rules.js` training-day core (holidays, activity, `trainingDate`), `js/ft-holidays.js`, and the Worker's `loadHolidays` / `noteActivity` / `weekRange` / `isTrainingDayFor` uses.
3. Set the module's own `LSH_PROGRAM` (modules, sources, Practice Lab views), its days and its decks.
4. Wire the Drive links, the end-of-shift check, the Weekly Ranking (with PD&P and 📤 Send updates to all) and the Batch Sheet.
5. Turn on autograding for the module's Knowledge Checks, Reading Tasks and no-answer-sheet worksheets.
6. Add `js/ft-facilitator.js` (script tag with `?v=0`, then `node build/script-versions.cjs`), and let the browser tests accept either word.
7. Push. CI ("Syntax, files and build" and "Server requests in a browser") must be green before merging.
