# Session log (append newest at the bottom)
## Sessions 1–4 (Claude, pre-hackathon)
Built from the ZeroForm AI PDF: single-file workspace (4 modules, voice/webcam/upload, greedy solvers) → multi-page portal with roles → Node backend with JSON store → exports (door charts, invigilator sheets, per-teacher routines, .ics), undo, example-command chips, sample CSVs, integration tests, 12-hour plan.
## Session 5 (Claude) — Postgres, history, deploy, handoff
- Replaced JSON store with Postgres (Neon in prod; embedded PGlite for local/tests). Versioned immutable `publications` + derived query tables; versioned student plans; soft-deleted users; audit log in DB.
- Stateless HMAC session tokens (Render free tier restarts/sleeps). Student privacy enforced by SQL (`/api/my`). New endpoints: publications history/restore, search, room list, stats, password change.
- Admin UI: version history (open/restore) + roll/room lookup. Workspace: version labels, `?v=` to open an old version.
- Added render.yaml, vercel.json, DEPLOY.md, AGENTS.md, ROADMAP. 42 integration checks pass (API level). **Not yet verified:** the UI in a real browser end-to-end, a real Neon connection, a real Gemini scan, Vercel rewrite — do these first next session.
- Next: top of ROADMAP "Next"; first verify the "not yet verified" list.
## Session 6 (Claude) — hardening + verification
- Fixed: server now re-validates every publication and student plan (`src/publish.js check()`): hard clashes → HTTP 422, soft-rule violations → `warnings` shown in the workspace log.
- Added backup/restore: `GET /api/backup`, `POST /api/restore` (idempotent, rebuilds derived tables), admin "Download backup" button, `scripts/backup.js`, `scripts/restore.js`. Gemini key is excluded from backups.
- Added `.github/workflows/keepalive.yml` (pings Render every 10 min; needs repo variable `API_URL`). Render build now `--omit=dev`.
- Verified: `npm test` 53/53 (incl. restore into an EMPTY database, restart persistence, stateless tokens); `npm run test:ui` 28/28 (real pages + real server in jsdom: login, all four modules via voice-command text → solver → publish, undo, `?v=` version load, student/teacher/admin portals, history restore, lookups).
- **Still unverified (do manually):** drag-and-drop feel, webcam capture, microphone, a real Gemini scan, a real Neon connection (only embedded PGlite was used), Render deploy, Vercel `/api` rewrite, visual layout on a phone/projector.
- Next: deploy, then do the manual verification list above; then ROADMAP "Next".
## Session 7 (Claude) — XSS fix, public site, design system, handoff
- Security: all untrusted text now escaped (`ZF.esc`) and ids sanitized for inline handlers (`ZF.id`); attack tests added to `test-ui.js` (hostile names/ids in every page). Added security headers, robots.txt, sitemap.xml (dynamic), clean URLs, branded 404.
- Visual/IA: new design system (`tokens.css`, `site.css`, `portal.css`, `workspace-theme.css`); generated multi-page public site (`scripts/build-site.js` → index, product, 4 workflow pages, security, privacy, contact, 404); new `signin.html`; private pages `noindex`; nav with Workspace link.
- Robustness: workspace merges published data over sample defaults (fixes crash on partial publications); lock handler guarded.
- Tests: `npm test` 60/60, `npm run test:ui` 36/36 (API + jsdom pages incl. XSS).
- Research & planning: market research and USP backlog (`docs/USP.md`), AI layer spec with Gemini→Groq fallback (`docs/AI_LAYER_SPEC.md`), UI rehaul spec (`docs/UI_REHAUL_SPEC.md`), 91-checkpoint status table (`docs/CHECKPOINTS.md`), both spec packages copied to `docs/spec/`, master `docs/HANDOFF.md`.
- **Not done / unverified:** AI command parsing still regex-only (top bug); Groq fallback not built; validation panel, import review, keyboard move not built; no browser/device visual QA of the new theme or public site; live Render/Neon deployment not verifiable from the authoring environment.
- Next: Track A1 in HANDOFF §7.
## Session 8 (Antigravity) — Track A1 (CP-35, CP-44, CP-46, CP-48)
- Added multi-provider AI command parsing layer under `src/ai/`:
  - `src/ai/safety.js` (size caps, prompt-injection delimiting, secret scrubbing, pseudonymize/rehydrate, context summary sanitization).
  - `src/ai/schemas.js` (strict runtime validation for `cbcs`/`teams`/`exam`/`tch` command proposals; rejects unknown rule types and out-of-range integers; strips extra fields).
  - `src/ai/regex.js` (shared deterministic Tier 3 regex fallback with soft/hard detection).
  - `src/ai/gemini.js` & `src/ai/groq.js` (isolated REST adapters with env-configurable model IDs and base URLs, `listModels()` health checks).
  - `src/ai/router.js` (`tryProviders()` with 20s timeout, 1 retry on 429/5xx, 60s circuit breaker after 3 failures, Gemini → Groq → regex → none tiers).
- Added API endpoints in `server.js`: `POST /api/ai/parse-command` (authenticated, role-checked, rate-limited, audited) and `GET /api/ai/health` (admin-only, no key leaks). Existing `POST /api/extract` and `POST /api/key` preserved untouched.
- Updated `public/workspace.html` & `public/workspace-theme.css`: added `#proposals` confirmation chips panel (tier badge, hard/soft toggle, remove `✕`, Apply & run, Dismiss) and cycling `#langBtn` (`EN`/`বাংলা`/`हिन्दी`) with zero dropdowns. All proposal text escaped with `ZF.esc`.
- Tests: `test.js` **65/65**, `test-ai.js` **21/21** (mock HTTP provider server), `test-ui.js` **41/41**.
- Next: Track A2 (validation report panel, CP-63) or A3 (import review screen, CP-50).
## Session 8 (cont.) — Track A2 (CP-63)
- Extended `src/publish.js` with structured `report(m, d)` returning `{ module, ok, counts: { pass, fail, warn, placed, total }, items: [{ severity, code, message, affected, suggestion }] }` while keeping `check(m, d)` backwards-compatible.
- Added read-only `POST /api/validate/:mod` endpoint in `server.js` (authenticated, role-checked).
- Added live `#vr` validation report panel in `public/workspace.html` (reusing `#vr` styles in `public/workspace-theme.css`) updating on every render with severity badges, rule codes, affected items, and remediation suggestions (all escaped with `ZF.esc`).
- Tests: `test.js` **69/69**, `test-ai.js` **21/21**, `test-ui.js` **43/43**.
- Next: Track A3 (import review screen with confidence, CP-50) or Track A4 (keyboard move + a11y basics, CP-18/64/69).
## Session 8 (cont.) — Track A3 (CP-50, CP-42)
- Replaced naive `split(',')` CSV parsing in `public/workspace.html` with RFC-4180-aware `parseCSV()` (handles UTF-8 BOM, quoted fields, escaped quotes, CRLF/LF).
- Added `#import-review` staging panel in `public/workspace.html` & `public/workspace-theme.css`: shows source filename, row provenance, confidence dots (`hi`/`mid`/`lo`), inline editable fields (preserves original snapshot + `edited` badge), include/exclude checkboxes, delete row, **Accept all ≥ 90%**, **Import N accepted** (undoable via `snap0()`), and **Cancel**. All untrusted values escaped via `ZF.esc`.
- Tests: `test.js` **69/69**, `test-ai.js` **21/21**, `test-ui.js` **49/49**.
- Next: Track A4 (keyboard move + a11y basics, CP-18/64/69).
## Session 8 (combined merge) — Claude A1+A2 + Antigravity A1+A2+A3
- Merged Claude's `zeroform-app-A1-A2.zip` with Antigravity's Track A1+A2+A3 (`CP-35, 42, 44, 46, 48, 49, 50, 63`):
  - **AI layer (`src/ai/`):** adopted Claude's stricter pipeline (`index, router, gemini, groq, schemas, safety, regex-tier`) with header-only `x-goog-api-key`, 1 schema-repair retry, free-text roll/prof masking + hallucination guard; removed duplicate `src/ai/regex.js`; kept Antigravity's admin `GET /api/ai/health`.
  - **Validation (`src/publish.js`):** adopted Claude's `report(m,d)` + `FIX` map + debounced server `#vr` panel (offline `"Validation unavailable"`, `aria-expanded`).
  - **Workspace UX (`public/workspace.html`, `public/workspace-theme.css`):** kept Claude's `textContent`-built `#prop` + `#vr` panels, layered in Antigravity's cycling `#langBtn` (`EN`/`বাংলা`/`हिन्दी`), per-chip `HARD`/`SOFT` toggle, RFC-4180 `parseCSV()`, and `#import-review` staging panel (provenance, confidence dots, inline edit, Accept all ≥ 90%, undoable).
- Updated `docs/TRANSITION.md` (§3–§4) and `docs/CHECKPOINTS.md` (tally `✅ 7 · 🟡 61 · ⬜ 23`).
- Verified `npm run test:all`: `test.js` **87/87**, `test-ui.js` **66/66**, `test-ai.js` **41/41** (**194 passed, 0 failed**).
- Next: migrate `/api/extract` onto `src/ai/router.js` (CP-45/48/49) or Track A4 (keyboard move + a11y, CP-18/64/69).
## Session 8 (cont.) — Track C Visual Overhaul (Phase 1 + Phase 2 `web/` scaffold)
- **SEO & public site (`scripts/build-site.js`, `public/tokens.css`, `public/site.css`):** added canonical URLs, OpenGraph `og:site_name`/`og:url`, Twitter Card meta tags, JSON-LD (`SoftwareApplication` on `/`, `BreadcrumbList` on workflow pages), hero trust pills, ambient grid hero, glassmorphic sticky nav, scrollable `.table-wrap`, and role login shortcuts (`/signin.html?role=admin|teacher|student`). Rebuilt via `npm run build:site`.
- **Sign-in & portals (`public/signin.html`, `public/portal.css`, `public/auth.js`, `public/admin.html`, `public/teacher.html`, `public/student.html`):** split-card desktop login with role pre-highlight (`?role=`) + password visibility toggle, `aria-current="page"` shared topnav with user pill badge, KPI cards, pill status badges, horizontal table scrolling, mobile breakpoints down to `360px`, and cleaner print CSS.
- **Workspace Phase 1 (`public/workspace-theme.css`):** responsive header wrapping, scrollable grid container, mobile room/pod layout, print hiding preserved.
- **Phase 2 SPA foundation (`web/`):** added isolated React 18 + Vite + TypeScript strict strangler-migration shell (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/api/client.ts`, `src/App.tsx`, `src/main.tsx`, `README.md`) sharing `public/tokens.css` and `/api/*` types without altering root `package.json` or Render's build.
- Next: install & build `web/` locally when ready, or migrate `/api/extract` onto `src/ai/router.js` / Track A4 (keyboard move + a11y).
## Session 8 (cont.) — Track A4 + UX Polish + Phase 2 `web/` Shell
- **Accessibility & keyboard move (`CP-18/64/69`):** `Tab → Enter/Space` pick up (`kbPick`, `.sel`), `Enter/Space` drop on grid slot / team pod / tray / exam seat, `Esc` cancel, `aria-live` status announcements in `public/workspace.html`.
- **Undo/Redo (`CP-70`):** added `redo()` button + `Ctrl+Y` / `Ctrl+Shift+Z`.
- **Theme switcher, toasts & onboarding (`public/tokens.css`, `public/portal.css`, `public/auth.js`, `public/workspace-theme.css`):** dark/light theme persisted via `localStorage.zf_theme`, toast notification system (`ZF.toast`), 4-step onboarding modal (`ZF.tour`), shared nav buttons (`◐`/`?`).
- **Dashboard search bars (`public/admin.html`, `public/teacher.html`, `public/student.html`):** live `ZF.filterRows()` search across users, requests, activity, versions, routines, and student timetable/team.
- **Refined Export modal (`CP-71`):** choose **PDF / Print**, **Excel (`.xls`)**, **CSV (`.csv`)**, **Calendar (`.ics`)**, or **AI Smart Summary (`.txt`)** with format recommendation.
- **Phase 2 React shell (`web/src/App.tsx`):** synced theme switcher, dismissible onboarding banner, and workflow search bar.
- Next: verify `web/` build locally or migrate `/api/extract` onto `src/ai/router.js`.
## Session 8 (cont.) — Web3 Integration (Tamper-Evident Certificates, Wallet Linking, Soulbound Badges, Deduplicated Event Voting)
- Added pure Node `crypto` helper `src/web3.js` (zero new npm dependencies): canonical SHA-256 plan hashes, badge proof hashes, vote receipt hashes, nonce generation, address/sig/tx validators, Base Sepolia / Polygon Amoy explorer links.
- Added Solidity contracts + deploy guide: `contracts/ZeroFormRegistry.sol`, `contracts/ZeroFormSBT.sol`, `contracts/README.md`.
- Extended `src/schema.sql` (strictly additive & idempotent for live Neon Postgres): `users.wallet_address`, `publications.{content_hash,anchor_tx,anchor_chain,anchored_by}`, `web3_nonces`, `web3_badges`, `event_votes`.
- Added API endpoints in `server.js`: public `GET /api/verify/:hash` (zero PII), admin `POST /api/publications/:mod/:v/anchor`, `POST /api/web3/nonce`, `POST /api/web3/link`, `GET /api/web3/status`, `GET /api/web3/badges`, `POST /api/web3/badges/claim`, `POST /api/web3/badges/issue`, and upgraded `POST /api/events/:id/vote` with deduplication + receipt hash.
- Added `public/verify.html` (public certificate verifier) and wired Web3 sections into `public/admin.html` and `public/student.html`.
- Next: deploy contracts via Remix to Base Sepolia / Polygon Amoy if live on-chain anchoring is desired; optionally add `ethers`/`viem` ecrecover for passwordless SIWE.
## Session 8 (cont.) — Multiple Saved Workspaces (`CP-15`, `CP-33`)
- Added additive, idempotent `workspaces` table in `src/schema.sql` + 4 sample workspaces seeded in `src/db.js` when empty (`SEED_DEMO!='false'`).
- Added role-scoped CRUD endpoints in `server.js`: `GET /api/workspaces`, `POST /api/workspaces`, `GET /api/workspaces/:id`, `PUT /api/workspaces/:id`, `DELETE /api/workspaces/:id`.
- Added shared `ZF.mountWorkspaces()` component in `public/auth.js` + `.ws-*` pill styles in `public/portal.css` (mounted on `admin.html`, `teacher.html`, `student.html`) with filter pills, `+ New Workspace` modal, lifecycle/data-state pills, `Open`, and `Delete`.
- Wired `?ws=<id>` loading and `Save draft` button (`saveWs()`) into `public/workspace.html`.
- Updated `docs/CHECKPOINTS.md` (`CP-15`, `CP-33` → ✅; tally `✅ 15 · 🟡 56 · ⬜ 20`).
## Session 8 (cont.) — Guided 3-Step Workspace Creation Wizard (`CP-15`)
- Added `public/create-workspace.html`: 3-step guided flow (`1. Select Workflow` → `2. Workspace Details` → `3. Input Method`) with breadcrumb, stepper pills (`Active`/`Done`/`Pending`), radio cards showing module outputs, term/label input, input-method badges (`Recommended` / `Upload` / `Blank Draft`), summary strip (`Ready to Create`), and `Create & Open Workspace →`.
- Wired `#ws-new-btn` in `public/auth.js` to open `/create-workspace.html` (replacing the inline modal) and handled `?input=upload|sample|blank` in `public/workspace.html`.
## Session 8 (cont.) — Reference Site Parity (`CP-41`, `CP-43`, Panel Filters) & Next-PC Handoff
- Added `public/imports.html` (`CP-41`): canonical CSV template download, `.csv` upload or paste, alternate-header sample, synonym auto-mapping with exclusive column locking, duplicate-key & error counts, inline editing, mapped CSV export, and one-click `Create Workspace with Valid Rows →`.
- Added `public/manual.html` (`CP-43`): per-workflow schema-driven form to add/remove courses, students, exam candidates, or lectures and save straight into a workspace.
- Added segmented panel filter bar (`.ws-pbar`: `All Panels`, `Inputs & Rules`, `Validation`, `Canvas` + quick links to CSV Mapper & Manual Entry) in `public/workspace.html` & `public/workspace-theme.css`.
- Wired `create-workspace.html` Step 3 (`upload` → `/imports.html`, `blank` → `/manual.html`) and topnav links in `public/auth.js`.
- Wrote `docs/NEXT_PC_HANDOFF.md` for seamless handoff to a new Antigravity account/PC.
- Updated `docs/CHECKPOINTS.md` (`CP-41`, `CP-43` → ✅; tally `✅ 17 · 🟡 56 · ⬜ 18`).

## Session 9 (Antigravity) — Landing Page Aurora Redesign & Remaining Track E USP Features
- **Landing page (`scripts/build-site.js`, `public/site.css`, `public/hero-dashboard.jpg`):** redesigned hero into emerald-green + electric-violet atmospheric aurora with subtle grain overlay, lavender botanical SVG accent, `Playfair Display` serif `Campus` / lavender `Reimagined` headline, generated photorealistic dark-mode dashboard monitor preview (`public/hero-dashboard.jpg`), `Explore Platform →` / `Learn more` pill CTAs, glassmorphic `AI Campus Platform` header pill, and a dark **Track E · Unique Capabilities** showcase section. Rebuilt via `npm run build:site`.
- **Track E USP #8 (`server.js`):** added live RFC-5545 calendar feed `GET /api/my/calendar.ics` (supports `Authorization` header and `?token=` stateless HMAC verification) returning published lectures or student's saved CBCS plan. Added static MIME types (`.png`, `.jpg`, `.jpeg`, `.svg`, `.json`, `.ico`, `.ics`) and `_raw` response support.
- **Track E USP #2, #7, #13, #15 (`public/workspace.html`, `public/workspace-theme.css`):** added deterministic `? Why` conflict explainer (`explainWhy()` / `#why-panel`), `⇄ Diff` what-if draft vs published modal (`openDiff()` / `#diff-modal`), Exam Seating ground-floor accessibility & broken-desk summary pill, and Teacher Schedule live Load Fairness & Gap Score badge.
- **Track E USP #17 (`public/manifest.json`, `public/sw.js`):** added installable PWA web app manifest and lightweight cache-first static shell service worker (never caches `/api/*`).
- **Tests (`test.js`, `test-ui.js`):** added checks for `/api/my/calendar.ics`, `/manifest.json`, `/hero-dashboard.jpg`, landing hero/USP section, `? Why` panel, `⇄ Diff` modal, and Exam/Teacher USP pills.
## Session 9 (cont.) — Student Achievements & Public Monthly Magazine
- **Schema (`src/schema.sql`):** added additive, idempotent `achievements` and `magazines` tables (immutable `snapshot` JSONB per published issue).
- **API (`server.js`):** added `GET/POST /api/achievements`, `PATCH/DELETE /api/achievements/:id`, `GET /api/achievements/:id/proof`, `POST /api/magazines`, public `GET /api/magazines`, and public `GET /api/magazines/:magId/proof/:achId` (binary `_buf` response support). Role-checked, `http(s)`-only proof links, size/MIME-capped base64 uploads, audited.
- **Dashboards (`public/student.html`, `public/teacher.html`, `public/admin.html`):** added student submission panel (research publications, certificates, CGPA, awards, optional proof link/file), teacher view of student achievements, and admin approve/feature/reject + **Publish Monthly Magazine** form.
- **Public Magazine (`public/magazine.html`, `scripts/build-site.js`):** aurora-styled open-access monthly magazine readable without signing in (issue switcher, category filters, featured cards, proof previews), linked directly from the landing page nav, banner, and footer.
- **Tests (`test.js`, `test-ui.js`):** added 12 API & UI checks covering submission, validation, ACLs, magazine publish, public access, landing page link, and student portal UI.
## Session 10 (Antigravity) — Migrate `POST /api/extract` onto `src/ai/router.js` (CP-36, CP-45, CP-48, CP-49, CP-74)
- **Schemas (`src/ai/schemas.js`):** added `EXTRACT_SCHEMAS`, `EXTRACT_ALLOWED_MIMES`, `MAX_EXTRACT_BYTES` (6 MB), `MAX_EXTRACT_ROWS` (200), and `validateExtractedRows(module, obj)` (accepts `{rows:[...]}` or bare array, strips unknown/hallucinated fields, clamps `confidence` `0..1`, emits low-confidence warnings, sanitizes `source.hint`).
- **Multimodal providers (`src/ai/gemini.js`, `src/ai/groq.js`, `src/ai/router.js`):** added optional `inlineData` support on user messages for Gemini (`inline_data`), text/CSV fallback decoding for Groq inside `<document_text>`, and `supportsInline()` skipping in `router.js` so binary PDFs/images never crash text-only Groq.
- **Orchestrator (`src/ai/index.js`):** added `extractDocument({module, mime, data, prompt}, deps)` with MIME/base64/size validation, `<user_text>` delimiting, strict extraction system prompt, 1 schema-repair retry, and ordered fallback.
- **Route & Client (`server.js`, `public/workspace.html`):** replaced raw Gemini `fetch` in `POST /api/extract` with `AI.extractDocument(...)` (module ACL, per-user rate limit `aiHits`/`AI_RATE`, safe logging/audit). Updated `ingest()` to pass `module: mod` and unwrap `{rows, provider}` for `#import-review`.
- **Tests (`test-ai.js`, `test.js`):** added 16 mock-provider/schema tests for extraction + 2 API security/ACL checks on `/api/extract`.
- **Checkpoints (`docs/CHECKPOINTS.md`):** marked `CP-36, CP-37, CP-44, CP-45, CP-48, CP-49` ✅ (tally `✅ 23 · 🟡 51 · ⬜ 17`).
