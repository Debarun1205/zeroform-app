# 12-hour build & demo plan (Hack Sangram)
Team split (4 people): **A** backend/auth/API · **B** workspace UI + solvers · **C** vision/voice (Gemini, Web Speech, webcam) · **D** exports, sample data, demo script, DISCLOSURES.
| Hour | Goal | Done when |
|---|---|---|
| 0–1 | Unzip, `node test.js` green, everyone runs it locally, agree on `sample-data/` CSVs | 21/21 tests pass on all laptops |
| 1–3 | A: create the free Neon DB + deploy per DEPLOY.md (do this FIRST, it takes ~20 min). B: tune solvers on edge cases. C: get a Gemini key, test 5 real photos/PDFs per module | each module extracts ≥90% of rows |
| 3–5 | **Integration checkpoint 1:** scan → voice → drag → Publish → student/teacher portal shows result, on two devices over Wi-Fi | full loop works for all 4 modules |
| 5–8 | Polish: failure states, undo, print layouts, more voice phrasings, branding | no console errors; exports print cleanly |
| 8–10 | **Integration checkpoint 2:** rehearse demo on the venue network; run offline once (CSV + typed commands) | demo survives Wi-Fi off |
| 10–11 | Write DISCLOSURES.md (Gemini, Web Speech, Claude as dev assistant, no other libs), record backup video | file committed |
| 11–12 | Freeze code. Two timed run-throughs. Back up `data/db.json` + project zip to a pen drive | — |
## 5-minute demo script
1. Admin: scan/upload exam lists → say the seating rule → click a broken desk → seats re-flow → Publish → print door charts.
2. Student (2nd device): sees own room/row/seat instantly.
3. Teacher: sets schedule rules by voice, drags a lecture (blocked with reason), files a change request → admin approves.
4. Student: CBCS 20-credit plan by voice, lock + drag, save, download .ics.
## Fallbacks
No internet → upload `sample-data/*.csv`, type commands (💬 chips) · no mic → type · no webcam → upload photo · server crash → `node server.js` (state is in Postgres; for a fully offline fallback run locally with no DATABASE_URL (embedded DB in data/)).

## Pitch material
See `docs/USP.md` §3–5 for positioning, the 30-second pitch, objection handling and a demo order. Only claim what is built (the status column in the USP table).
