# ZeroForm AI — Transition file (Claude track ⇄ Antigravity track)
Written 20 Dec 2026. Read after `docs/HANDOFF.md`. Purpose: one place that says **what each tool changed, which checkpoints that covers, and how to merge safely.**
Status of the two tracks: **Claude track = complete and documented below (A1 + A2). Antigravity track = NOT YET RECORDED** — Claude had no access to it when this was written. Section 3 is a template to fill; do not guess its contents.

## 1. Baseline both tracks started from
The uploaded `zeroform-app__1_.zip` (Session 7 state): Node API + static `public/`, Neon/PGlite, tests 60 (`npm test`) + 36 (`npm run test:ui`). Claude worked on a local branch `feat/ai-command-router` created from that zip (no git history existed in the zip; baseline commit = "baseline (uploaded zip)"). **Nothing was committed to the real repo, pushed, or deployed.** Live Render/Neon was not touched.

## 2. Claude track (A1 + A2) — summary
### A1 — AI command parsing with provider fallback + confirmation chips (CP-35, 44, 46, 48, 49 → all 🟡 partial)
- **Flow:** typed/spoken command → `POST /api/ai/parse-command` → typed rule **proposals** → user confirms chips in the workspace → rules applied → existing client solver re-runs. AI never applies, validates or publishes anything.
- **Tiers:** Gemini → Groq → built-in regex rules → "couldn't understand" + example. The UI states which tier answered and which providers were down. If the server is unreachable, `workspace.html` falls back to the old on-device `run()`.
- **New files:** `src/ai/index.js` (orchestrator, prompt, providers from env), `router.js` (timeout, 1 retry on 429/5xx, circuit breaker after 3 failures, 1 schema-repair retry), `gemini.js`, `groq.js` (key in header, errors carry only HTTP status), `schemas.js` (hand-written validator, rule types per module, chip text generated from validated params), `safety.js` (masks roll numbers and "Prof <name>" before any LLM call, restores after; user text delimited as data), `regex-tier.js` (pure port of the old client `parse()`), `test-ai.js`.
- **Rule types per module:** cbcs `target_credits, avoid_hour, free, solve` · teams `team_size, min_attr, solve` · exam `pin, solve` · tch `window, max_consecutive, only_days, solve`. Only what the solvers support (no fake rule types).
- **Endpoint contract:** request `{module, text (≤400), lang?, context?}` → `{proposals:[{type, params, hard, confidence, plain}], message, provider, tier:"llm"|"regex", needsConfirmation:true, attempts[], latencyMs, examples[]}`. Role limits: admin any module, teacher `teams`, student `cbcs`. Rate limit 20/min/user. Audited as `AI command · <module> · <provider>` (no command text). Server log line has provider/tier/ms only.
- **Safety properties tested:** prompt injection can't create a `publish` rule; rolls/profs not present in the user's text are rejected; masked text is what providers see; no secrets in responses.
- **Not done in A1:** `/api/extract` (document scans) still calls Gemini directly with the hardcoded model; no `/api/ai/health`; hard/soft flag returned but solvers treat all rules as hard; no contradiction detection; confidence/source text not shown in the UI; Bengali/Hindi voice selector.
### A2 — Validation report panel (CP-63 → 🟡)
- **`src/publish.js`:** new `report(m,d)` → `{module, items:[{severity:"error"|"warning", code, message, affected[], fix}], counts:{errors,warnings}, stats:{placed,total,unit}, publishable}` for all four workflows. `check()` is now a strict view of `report()` — **publish gate and its 422 messages are unchanged** (all 60 original API tests pass untouched).
- **New advisory warnings (never block publish):** CBCS credit target / avoided lab hour / free window; exam unseated; teams unassigned; timetable outside working window / professor-day / unplaced lectures. Publish responses may now list more warnings than before.
- **`POST /api/validate/:module`:** read-only, same role limits, shape-checked (400, never 500), rate limit `VALIDATE_RATE_PER_MIN` (default 120).
- **`workspace.html`:** panel under the command bar, debounced after every `render()`; summary button (`aria-expanded`), Error/Warning text labels, affected records, fix; built with `textContent`; shows "Validation unavailable" (never green) when offline.
- **Not done in A2:** click-to-highlight affected cards, right-docked/responsive layout, per-institution severity, real-browser review.

### Files changed by the Claude track (18)
New: `src/ai/{index,router,gemini,groq,schemas,safety,regex-tier}.js`, `test-ai.js`, `docs/TRANSITION.md`.
Modified: `server.js` (two route blocks inserted before `const body=`; `require` line for `report`), `src/publish.js` (check() replaced by report()+check()), `public/workspace.html` (CSS, `#prop` and `#vr` markup, `render()` hook, `ask()/applyProp()/drawVR()` blocks, input/mic/chip entry points → `ask()`, `go()` calls `clearProp()`), `test.js`, `test-ui.js`, `package.json` (`test:ai`, `test:all`), `.env.example`, `docs/{CHECKPOINTS,HANDOFF,SESSION_LOG}.md`.
### Tests (all green at handoff): `npm test` 85 · `npm run test:ui` 58 · `npm run test:ai` 41 · `npm run test:all` runs all three. Test harnesses blank `GEMINI_API_KEY/GROQ_API_KEY` so real keys are never used; `test.js` sets `VALIDATE_RATE_PER_MIN=30`.
### New env vars (all optional; existing names untouched; **no DB change**)
`AI_PROVIDER_ORDER, GEMINI_MODEL (default gemini-flash-latest, UNVERIFIED against a live key), GEMINI_BASE_URL, GROQ_API_KEY, GROQ_TEXT_MODEL (Groq stays off until set), GROQ_BASE_URL, AI_TIMEOUT_MS, AI_RETRY_DELAY_MS, AI_BREAKER_MS, AI_RATE_PER_MIN, VALIDATE_RATE_PER_MIN`. If you want AI live in production, add keys in the Render dashboard.

## 3. Antigravity track — completed & merged
- **Starting point:** Uploaded `zeroform-app_(1).zip` (Session 7 state); merged onto `origin/main` while preserving remote's `render.yaml` (`plan: singapore`, `SEED_DEMO: "true"`) and `.github/workflows/keepalive.yml`.
- **Branch / location of its work:** `C:\Users\debar\.gemini\antigravity\scratch\zeroform-app` (synced to `zeroform-remote` `main`).
- **Checkpoints it worked on (merged with Claude A1+A2):**
  - `CP-35, CP-44, CP-46, CP-48, CP-49`: merged onto Claude's stricter `src/ai/*` pipeline; added admin `GET /api/ai/health`, cycling `#langBtn` (`EN`/`বাংলা`/`हिन्दी`), and per-chip `HARD`/`SOFT` toggle.
  - `CP-63`: kept Claude's richer `report()` + `FIX` map + debounced server-authoritative `#vr` panel (offline `"Validation unavailable"`, `aria-expanded`).
  - `CP-42` (✅): RFC-4180 `parseCSV()` (BOM, quoted fields, escaped quotes, embedded commas, CRLF/LF).
  - `CP-50` (✅): `#import-review` staging panel (source/row provenance, confidence dots, inline edit keeping `original` + `edited` badge, delete row, **Accept all ≥ 90%**, **Import N accepted**, undoable).
- **Files created:** `src/ai/*` (replaced by Claude's versions on merge, keeping no duplicates), `test-ai.js` (replaced by Claude's 41-check suite).
- **Files modified:** `server.js` (added `GET /api/ai/health`), `public/workspace.html` (`#langBtn`, `HARD`/`SOFT` chip toggle, `parseCSV()`, `#import-review`), `public/workspace-theme.css` (`.pwrap`, `.ht`, `#import-review`), `test.js` (`GET /api/ai/health` checks), `test-ui.js` (language pill, HARD/SOFT toggle, CSV + import review + XSS checks), `docs/{CHECKPOINTS,SESSION_LOG,TRANSITION}.md`.
- **New endpoints / contracts / env vars / DB changes:** `GET /api/ai/health` (admin-only, probes configured providers with headers only, never exposes keys). **No DB/schema changes.** All env vars optional and existing names untouched.
- **Unverified / known gaps:** Real Gemini/Groq API calls (verify live model ID), `/api/extract` still direct Gemini call (next checkpoint), real-browser + mobile visual QA, webcam/mic, live Render/Neon deploy.

## 4. Checkpoint coverage matrix (merged)
| CP | Topic | Claude track | Antigravity track | Merged Status |
|---|---|---|---|---|
| CP-35 | Rule interpretation API | 🟡 A1 | ✅ A1 | 🟡 (gaps: source text, contradictions) |
| CP-42 | CSV parser and normalization | — | ✅ A3 | ✅ RFC-4180 `parseCSV()` |
| CP-44 | AI provider adapter | 🟡 A1 | ✅ A1 (`GET /api/ai/health`) | 🟡 (`/api/extract` not yet migrated) |
| CP-46 | Rule interpretation + confirmation | 🟡 A1 | ✅ A1 (`HARD`/`SOFT` toggle) | 🟡 (confidence/source text not shown) |
| CP-48 | AI fallback / degradation | 🟡 A1 | ✅ A1 | 🟡 (extraction has no fallback tier) |
| CP-49 | Prompt safety / data minimisation | 🟡 A1 | ✅ A1 | 🟡 (commands only; documents not covered) |
| CP-50 | Import provenance & user correction | — | ✅ A3 (`#import-review`) | ✅ staging table, confidence, inline edit, undo |
| CP-63 | Cross-workflow validation report | 🟡 A2 | ✅ A2 | 🟡 (no click-to-highlight, not responsive) |
Tally before the Claude track: ✅5 🟡57 ⬜29. After: ✅5 🟡62 ⬜24 (the five A1 rows moved ⬜→🟡; CP-63 was already 🟡). **If Antigravity touched other CPs, recount.**

## 5. How to merge the two tracks (do this in order)
1. **Get both on one base.** Both tracks started from the same Session-7 zip/repo. Create branches from the real repo's `main` (not `main` itself — pushing to `main` redeploys production): `git switch -c merge/claude-a1-a2`, apply the Claude patch: `git apply --index A1-A2-cumulative.patch` (or copy the zip's files). Then `git switch -c merge/antigravity` from the same base and apply/cherry-pick Antigravity's work. Merge one into the other on a third branch `merge/combined`.
2. **Expect conflicts only in these files** (everything else is new files): `server.js` (both likely add routes before `const body=`; keep both blocks, keep `require` lines unified), `public/workspace.html` (single dense file: re-check `render()`, `go()`, input handlers, `<div id=log>` markup region), `src/publish.js` (if Antigravity changed `check()`, port its rules into `report()` as items with a code + fix — `check()` must stay a view of `report()`), `test.js`/`test-ui.js` (append-only blocks; keep both), `package.json` scripts, and `docs/CHECKPOINTS.md` / `SESSION_LOG.md` (append both sessions; recount the tally).
3. **Rule for overlapping behaviour:** if both tracks implemented the same thing (e.g. AI command parsing or a validation panel), keep the one with tests and the stricter invariants (AI only proposes; hard errors only from `report()`/`check()`), port anything unique from the other, and delete the duplicate route/UI — don't ship two.
4. **After merging, all must be green:** `npm install && npm run test:all` — expected at least 85 + 58 + 41 plus whatever Antigravity added. Then start the app (`npm start`) and click through: scan/upload → type a command → confirm chips → drag → validation panel → publish → student view.
5. **Never:** rename/remove existing env vars, make destructive DB changes (additive + idempotent only), commit secrets, point tests at the production DB, or push to `main` without the owner's approval.
6. **Update docs last:** one combined `docs/SESSION_LOG.md` entry, `docs/CHECKPOINTS.md` statuses + tally, and the test counts in `docs/HANDOFF.md` §3 and §10.

## 6. What's next (either tool)
- **A3 (recommended):** move `/api/extract` onto `src/ai/router.js` (schema-validated extraction with repair retry, confidence, pseudonymisation) + import review screen (CP-45/50) — closes the remaining CP-45/48/49 gaps.
- **A4:** keyboard alternative to drag-and-drop + a11y basics (CP-18/64/69).
- Manual verification nobody has done: real Gemini/Groq calls (confirm the model ID), real browser + phone layout, webcam/mic, live Render/Neon.
