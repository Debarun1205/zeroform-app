# ZeroForm AI — Next-PC / Next-Account Handoff
Written **20 Dec 2026**. Everything below reflects the exact state pushed to `origin/main` at the end of Session 8.

## 1. Live Deployments & Repo
| Piece | Value |
|---|---|
| **GitHub repo** | https://github.com/Debarun1205/zeroform-app (branch `main`, public — **never commit secrets**) |
| **Backend API (Render)** | https://zeroform-api.onrender.com/ (free web service `zeroform-api`, health `/api/health`) |
| **Frontend (Vercel)** | Deploy from repo root (`./`), Preset `Other`, Output Directory `public`, Build Command blank, **no env vars needed**. `vercel.json` rewrites `/api/:path*` → `https://zeroform-api.onrender.com/api/:path*`. |
| **Database (Neon Postgres)** | Connected only via Render env `DATABASE_URL` (region Singapore). All schema changes in `src/schema.sql` are **additive & idempotent** — do not drop/rename columns. |
| **Render env vars** | `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_PASSWORD`, `SEED_DEMO=true`, `CORS_ORIGIN=*`, `GEMINI_API_KEY`. Optional AI vars: `GROQ_API_KEY`, `GROQ_TEXT_MODEL`, `GEMINI_MODEL`, `AI_PROVIDER_ORDER=gemini,groq`. |
| **Demo logins** | Admin: `admin`/`admin123` · Teacher: `teacher`/`teach123` · Student: `student`/`stud123` (when `SEED_DEMO != 'false'`) |

**Preserved production files (do not overwrite blindly):** `render.yaml` (`plan: singapore`, `SEED_DEMO: "true"`) and `.github/workflows/keepalive.yml`.

---

## 2. Quick Setup on a New PC
```bash
git clone https://github.com/Debarun1205/zeroform-app.git
cd zeroform-app
npm install
npm run test:all     # runs test.js + test-ui.js + test-ai.js (uses embedded PGlite, never touches Neon)
npm start            # http://localhost:8000
```
- **Zero new runtime npm dependencies** were added (`pg`, optional `@electric-sql/pglite`, dev `jsdom`). Render build `npm install --omit=optional --omit=dev` works unchanged.
- **Note on PowerShell:** if `npm` is blocked by execution policy on Windows, use `npm.cmd`.

---

## 3. Everything Built & Pushed So Far (Session 8 Summary)
1. **Merged AI Command Router (Claude A1 + Antigravity A1):**
   - `src/ai/{index,router,gemini,groq,schemas,safety,regex-tier}.js`
   - `POST /api/ai/parse-command` (Gemini → Groq → built-in regex → example; schema repair retry; roll/prof pseudonymization; prompt-injection guard; rate limit; audit without command text)
   - `GET /api/ai/health` (admin-only, header-auth probe, zero key leaks)
   - Confirmation chips (`#prop`) with `role="switch"`, **`HARD`/`SOFT` toggle**, cycling language pill **`EN`/`বাংলা`/`हिन्दी`** (`#langBtn`)
   - Teams removal/clearing via AI, regex, and direct buttons (`clear_teams`, `unassign_member`, `remove_member`, `Empty all teams`, card `✕`)
2. **Validation Report Panel (`CP-63`):**
   - `src/publish.js` (`report(m,d)` + `FIX` map; `check()` is a strict view of `report()`), `POST /api/validate/:mod`, debounced `#vr` panel (built with `textContent`, `aria-expanded`, offline `"Validation unavailable"`).
3. **Import Review & RFC-4180 CSV (`CP-42`, `CP-50`):**
   - `parseCSV()` (UTF-8 BOM, quoted fields, embedded commas) + `#import-review` staging table (confidence dots, row provenance, inline edit preserving `original` + `edited` badge, Accept all ≥ 90%, undoable).
4. **Reference-Site Parity Features (`CP-41`, `CP-43`, Panel Bar):**
   - `public/imports.html` — canonical CSV template download, upload/paste, alternate-header sample, synonym auto-mapping with exclusive locking, duplicate/error counts, inline edits, Export Mapped CSV, one-click workspace creation.
   - `public/manual.html` — per-workflow schema-driven manual entry builder → saved workspace.
   - `public/create-workspace.html` — 3-step guided creation wizard (`1. Select Workflow` → `2. Workspace Details` → `3. Input Method`).
   - `.ws-pbar` panel filter bar in `public/workspace.html` (`All Panels`, `Inputs & Rules`, `Validation`, `Canvas` + quick links to CSV Mapper & Manual Entry).
5. **Visual Overhaul & UX Polish (Track C Phase 1 + Phase 2 Scaffold + A4):**
   - Refined `public/tokens.css`, `site.css`, `portal.css`, `workspace-theme.css`; SEO (`canonical`, OG, Twitter, JSON-LD `SoftwareApplication` + `BreadcrumbList`) rebuilt via `npm run build:site`.
   - Split-card `public/signin.html` (`?role=`, password toggle), active nav (`aria-current="page"`), KPI cards, status pills.
   - Dark/light theme toggle (`localStorage.zf_theme`), toast notifications (`ZF.toast`), 4-step onboarding tour (`ZF.tour` via `?`), dashboard search bars (`ZF.filterRows`).
   - Keyboard card move (`Tab` → `Enter`/`Space` pick up → `Enter`/`Space` drop, `Esc` cancel), **Redo** (`Ctrl+Y`/`Ctrl+Shift+Z`).
   - Refined **Export Modal** (`PDF/Print`, `Excel .xls`, `CSV`, `Calendar .ics`, `AI Smart Summary .txt`).
   - Isolated Phase 2 React 18 + Vite + TypeScript shell in `web/` (synced theme, onboarding banner, workflow search).
6. **Multiple Saved Workspaces (`CP-15`, `CP-33`):**
   - `workspaces` table (4 seeded samples) + `GET/POST/PUT/DELETE /api/workspaces` + `ZF.mountWorkspaces()` panel on Admin/Teacher/Student dashboards + `?ws=<id>` & `Save draft` in `workspace.html`.
7. **Campus Companion Hub (JIS Companion-inspired):**
   - Additive Neon tables: `attendance`, `feedback` (anonymous to faculty), `notices`, `fees`, `library_books`, `campus_events`, `placements`.
   - Upgraded `student.html`, `teacher.html`, and `admin.html` with attendance progress bars, attendance marking, anonymous teacher feedback, circulars, fee ledger, placement drives, library title search & reserve, and event voting.
8. **Web3 Suite (zero new npm deps; zero PII on-chain):**
   - `src/web3.js` (canonical SHA-256 hashes, nonces, validators, explorer URLs).
   - `contracts/ZeroFormRegistry.sol`, `contracts/ZeroFormSBT.sol`, `contracts/README.md` (Remix deploy guide for Base Sepolia / Polygon Amoy).
   - Additive Neon schema: `users.wallet_address`, `publications.{content_hash,anchor_tx,anchor_chain,anchored_by}`, `web3_nonces`, `web3_badges`, `event_votes`.
   - Public `public/verify.html` + `GET /api/verify/:hash`, `POST /api/publications/:mod/:v/anchor`, `POST /api/web3/nonce`, `POST /api/web3/link`, `GET /api/web3/status`, `GET /api/web3/badges`, `POST /api/web3/badges/claim` (≥75% attendance), `POST /api/web3/badges/issue`, and deduplicated event voting with SHA-256 receipts.

---

## 4. Checkpoints & Remaining Work
**Checkpoint tally (`docs/CHECKPOINTS.md`):** `✅ 17 · 🟡 56 · ⬜ 18` (total 91).

**Highest-value work left:**
1. **Migrate `POST /api/extract` onto `src/ai/router.js`** (`CP-45`, `CP-48`, `CP-49`) — replaces legacy hardcoded Gemini fetch with Gemini → Groq fallback, schema validation/repair retry, and pseudonymization.
2. **Real-device QA** (phone `360px`, tablet `768px`, desktop `1280px`) on Vercel + Render: sign-in, voice mic, camera scan, dark mode, attendance, feedback, workspaces, CSV Mapper, Manual Entry, `/verify.html`.
3. **Optional live Web3 testnet demo:** deploy `ZeroFormRegistry.sol` via Remix to Base Sepolia / Polygon Amoy (`contracts/README.md`) and anchor a published version hash in Admin → Version history.
4. **Optional live AI keys on Render:** add `GROQ_API_KEY` + `GROQ_TEXT_MODEL` (and verify `GEMINI_MODEL` via `GET /api/ai/health` as admin).
5. **Phase 2 React migration (`web/`):** port the 4 drag-and-drop canvas modules into `web/` (using `@dnd-kit`, Zustand, Zod) when moving past the prototype.
6. **Hardening backlog (Phase 08–09):** ESLint/Prettier, Playwright E2E, upload size/MIME checks, cryptographic `ecrecover` SIWE (`ethers`/`viem`), password reset/MFA, server-side PDF/QR generation.

---

## 5. Paste-Ready Kickoff Prompt for the Next Antigravity Account
> You are continuing **ZeroForm AI** from `https://github.com/Debarun1205/zeroform-app` (`main`). Read `docs/NEXT_PC_HANDOFF.md`, `AGENTS.md`, and `docs/CHECKPOINTS.md`. Clone/open the repo, run `npm install && npm run test:all` (on Windows PowerShell use `npm.cmd`), and confirm all suites pass (242+ checks). Do **not** overwrite `render.yaml` or `.github/workflows/keepalive.yml`, do **not** make destructive DB changes, and never commit secrets. Start by proposing a file-scoped plan to migrate **`POST /api/extract` onto `src/ai/router.js`** (`CP-45`, `CP-48`, `CP-49`) with mock provider tests, schema repair, and confidence/source output for `#import-review`.
