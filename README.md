<div align="center">

# ZeroForm AI — Campus Reimagined

**Zero forms. Zero dropdowns. Scan, speak, drag & verify.**

*A multimodal campus-operations workspace where students, faculty, and exam cells turn printed sheets, PDFs, and spoken rules into clash-free, versioned, tamper-evident campus plans.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-zeroform--api.onrender.com-7c3aed?style=for-the-badge)](https://zeroform-api.onrender.com/)
[![Campus Magazine](https://img.shields.io/badge/Open%20Access-Campus%20Magazine-10b981?style=for-the-badge)](https://zeroform-api.onrender.com/magazine.html)
[![Tests](https://img.shields.io/badge/Tests-282%20Passing-0f7a55?style=for-the-badge)](#-testing--verification)
[![Node](https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=for-the-badge&logo=node.js&logoColor=white)](#-quick-start)

**Built by Team Underrated Coders** — Debarun Banerjee · Sayantan Dutta · Soumo Roy · Rimi Mondal  
*Hack Sangram (Kernel 1.0), Jadavpur University*

[Try Live App](https://zeroform-api.onrender.com/) · [Read Campus Magazine](https://zeroform-api.onrender.com/magazine.html) · [Verify a Certificate](https://zeroform-api.onrender.com/verify.html) · [Quick Start](#-quick-start) · [Architecture](#-architecture--ai-proposes-rules-decide)

</div>

---

## Why ZeroForm AI?

Campus life shouldn't mean wrestling with 40-field ERP forms and nested dropdowns. ZeroForm AI starts where real campus work actually happens — **paper sheets, PDFs, WhatsApp photos, and plain human sentences** — and combines **AI speed** with **deterministic correctness**:

> **AI proposes. Deterministic rules decide.**  
> AI reads messy documents and translates spoken commands into typed rule chips. It **never** publishes a plan and **never** decides whether a schedule is clash-free.

---

## For Students — Start Here!

Want to jump in right away? Here is everything you can explore **with or without an account**:

| What you want to do | Where to go | Sign-in needed? |
|---|---|---|
| **Read the Monthly Campus Magazine** | [`/magazine.html`](https://zeroform-api.onrender.com/magazine.html) | No — open access |
| **Verify a published plan or badge hash** | [`/verify.html`](https://zeroform-api.onrender.com/verify.html) | No — zero PII |
| **Plan your clash-free CBCS timetable** | [`/signin.html?role=student`](https://zeroform-api.onrender.com/signin.html?role=student) → Workspace | Yes (`student` / `stud123`) |
| **Check exam seat, team, attendance & fees** | Student Portal (`/student.html`) | Yes (`student` / `stud123`) |
| **Upload research papers, certificates & CGPA** | Student Portal → **My Achievements** | Yes (`student` / `stud123`) |
| **Subscribe to your live calendar (`.ics`)** | `GET /api/my/calendar.ics` | Yes (Bearer or `?token=`) |
| **Submit anonymous faculty feedback** | Student Portal → **Feedback** | Yes (`student` / `stud123`) |
| **Claim ≥75% attendance Soulbound proof badge** | Student Portal → **Soulbound Badges** | Yes (`student` / `stud123`) |

<details>
<summary><b>Interactive Challenge — Try Your First Command in 60 Seconds!</b></summary>

1. Sign in with the demo student login: **`student` / `stud123`** (or click **Try Admin / Teacher** below).
2. Open **Workspace → CBCS Course Planner**.
3. Click the language pill (`EN → বাংলা → हिन्दी`) if you want to test multilingual commands.
4. Type or speak:
   ```text
   Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free
   ```
5. Toggle any proposed chip between **HARD** and **SOFT**, then click **Apply**.
6. Drag a course card (or press `Tab` → `Enter` to pick up, `Enter` to drop, `Esc` to cancel).
7. Click **`? Why`** to inspect deterministic conflict facts, or **`⇄ Diff`** to preview changes against the latest published version.
8. Hit **Save** — and refresh your Student Portal to see your updated schedule!

</details>

---

## Four Workflows, One Canvas

The same **Scan → Speak → Drag → Validate → Publish** loop powers all four core academic modules:

| Workflow | What you bring | Example rule you can say | Deterministic guarantees |
|---|---|---|---|
| **1. CBCS Course Planner** | Course catalog (CSV, PDF, photo, manual) | *"Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free"* | Zero slot clashes, locked cards stay put, credit target checked |
| **2. Student Arrangement** | Student roster with skills | *"Arrange students into teams of 4 with at least one female member"* | No duplicate students, team size limits, live `✓ / ✗` pod status |
| **3. Exam Seating** | Admit-card list & rooms | *"Alternate IT and ECE across rooms 101–104; put roll IT-042 on ground floor front row"* | One candidate per seat, zero broken-desk assignments, one-click reflow |
| **4. Faculty Schedule** | Teaching workload sheet | *"Lectures 10 AM to 5 PM, max 2 consecutive, Prof. Sen only Mon and Wed"* | No teacher/room double-booking, live **Load Fairness & Gap Score (%)** |

---

## Track E — Unique Capabilities

- **Multilingual Commands (`EN` / `বাংলা` / `हिन्दी`):** Speak or type naturally; responses always map to canonical typed rule chips.
- **Import Review Staging (`#import-review`):** RFC-4180 CSV parser + AI document extraction with **confidence dots**, row provenance, inline editing (preserving originals + `edited` badge), **Accept all ≥ 90%**, and full undo.
- **“Why Can’t I?” Explainer (`? Why`):** Fact-backed, deterministic explanations for refused drops, unplaced items, and rule conflicts — never hallucinated.
- **What-If Draft Diffs (`⇄ Diff`):** Side-by-side summary comparing your working draft against the latest published version before committing.
- **Live Calendar Feed (`.ics`):** Always-current RFC-5545 feed from saved CBCS plans or published faculty timetables.
- **Accessibility & Fairness:** Ground-floor accessible seating summary, broken-desk reflow, keyboard drag-and-drop (`Tab`/`Enter`/`Esc`), and teacher **Load Fairness & Gap Score**.
- **Campus Companion Hub:** Attendance bars, anonymous teacher feedback, circulars, fee ledger, library title search & reserve, placement drives, and deduplicated event voting.
- **Student Achievements & Public Monthly Magazine (`/magazine.html`):** Students upload research publications, earned certificates, awards, and CGPA milestones (with optional proof link/file). Entries appear on both **Teacher** and **Admin** dashboards; admins approve/feature them and publish immutable monthly magazine snapshots readable **without signing in** (with 5 built-in demo entries for instant preview).
- **Tamper-Evident Verification (`/verify.html`):** Canonical **SHA-256** content hashes for every published version, zero PII exposed, plus optional on-chain anchoring (`contracts/ZeroFormRegistry.sol`, `contracts/ZeroFormSBT.sol`).
- **Offline-Ready PWA:** Network-first Service Worker (`public/sw.js`), `manifest.json`, CSV Mapper (`/imports.html`), and schema-driven Manual Entry (`/manual.html`).

---

## Architecture — AI Proposes. Rules Decide.

```mermaid
flowchart LR
    In["PDF / Photo / CSV / Webcam"] --> AI["AI Router (src/ai/router.js)"]
    Voice["Voice / Text (EN · বাংলা · हिन्दी)"] --> AI
    AI -->|"Tier 1: Gemini (header key)"| Schema["Strict Schema Validator + 1 Repair Retry"]
    AI -->|"Tier 2: Groq (text / CSV)"| Schema
    AI -->|"Tier 3: Built-in Regex"| Chips["Confirmable Chips + Import Review"]
    Schema --> Chips
    Chips --> Canvas["Drag / Keyboard Canvas (workspace.html)"]
    Canvas --> Rules["Deterministic Validator (src/publish.js)"]
    Rules -->|"422 on hard clash"| Canvas
    Rules -->|"Valid"| DB["Immutable Version + Audit Log + SHA-256"]
    DB --> Portals["Role Portals · Public Verify · Live .ics"]
```

### AI Safety & Privacy Built In
- **Multi-provider fallback:** Both `POST /api/ai/parse-command` and `POST /api/extract` share `src/ai/router.js` — Gemini → Groq (text/CSV) → built-in regex → clear offline examples — with timeouts, retries on `429`/`5xx`, a circuit breaker, and **1 schema-repair retry**.
- **Pseudonymization:** Roll numbers and professor names are masked (`PSD-1`, `PROFA`) before free-text LLM calls and restored safely after validation.
- **Prompt-injection defense:** User text and decoded document content are strictly wrapped in `<user_text>` / `<document_text>` delimiters; unknown/hallucinated fields are stripped.
- **Zero key leaks:** API keys stay exclusively in server headers (`x-goog-api-key`, `Authorization: Bearer`) and are never logged or returned.
- **SQL-enforced privacy:** Students never read raw publications — `/api/my` returns only their own seat, team, and timetable.

---

## Demo Logins

> Available whenever `SEED_DEMO` is not `'false'`.

| Role | Username | Password | Access |
|---|---|---|---|
| **Admin** | `admin` | `admin123` | All 4 modules, users, version history/restore, approve achievements, publish magazine, AI health, backup/restore |
| **Teacher** | `teacher` | `teach123` | Own lectures, Teams module, mark attendance, anonymous feedback, view student achievements, post notices |
| **Student** | `student` | `stud123` | Own seat/team/timetable, CBCS planner, attendance, fees, library, event voting, badges, upload achievements |

---

## Quick Start

```bash
git clone https://github.com/Debarun1205/zeroform-app.git
cd zeroform-app
npm install
npm run test:all     # runs test.js + test-ui.js + test-ai.js on embedded PGlite
npm start            # opens http://localhost:8000
```

> **Windows PowerShell tip:** If `npm` is blocked by execution policy, use `npm.cmd` (e.g. `npm.cmd install`, `npm.cmd run test:all`).

<details>
<summary><b>Environment Variables (optional for local dev, recommended for production)</b></summary>

| Variable | Required? | Purpose |
|---|---|---|
| `DATABASE_URL` | Prod only | Neon/Postgres connection string (defaults to embedded PGlite in `./data`) |
| `SESSION_SECRET` | Prod | Secret for stateless HMAC session tokens |
| `ADMIN_PASSWORD` | Optional | Initial admin password (defaults to `admin123` on fresh DB) |
| `SEED_DEMO` | Optional | Set `false` to disable demo users and sample records |
| `GEMINI_API_KEY` | Optional | Primary AI provider for document extraction & commands |
| `GEMINI_MODEL` | Optional | Override default Gemini model (`gemini-flash-latest`) |
| `GROQ_API_KEY` + `GROQ_TEXT_MODEL` | Optional | Fallback AI provider for text commands & text/CSV extraction |
| `AI_PROVIDER_ORDER` | Optional | Default `gemini,groq` |
| `AI_RATE_PER_MIN` | Optional | Per-user AI rate limit (default `20`/min) |
| `CORS_ORIGIN` | Optional | Default `*` |

</details>

<details>
<summary><b>Repository Structure</b></summary>

```text
zeroform-app/
├── server.js                  # Node HTTP API + static server + security headers
├── src/
│   ├── db.js                  # Postgres (Neon) + embedded PGlite adapter & demo seeds
│   ├── schema.sql             # Idempotent schema (publications, workspaces, campus, web3, achievements, magazines)
│   ├── auth.js                # scrypt password hashing + stateless HMAC tokens
│   ├── publish.js             # Deterministic report() & check() publish gate
│   ├── backup.js              # Full JSON backup export & idempotent restore
│   ├── web3.js                # Canonical SHA-256 hashes, nonces & validators (zero extra deps)
│   └── ai/                    # index, router, gemini, groq, schemas, safety, regex-tier
├── public/                    # Zero-build HTML/CSS/JS portals, workspace, magazine, verify, PWA shell
├── contracts/                 # ZeroFormRegistry.sol, ZeroFormSBT.sol & Remix deploy guide
├── scripts/                   # build-site.js, backup.js, restore.js
├── sample-data/               # Ready-to-upload CSVs for all 4 modules
├── web/                       # Isolated React 18 + Vite + TypeScript Phase 2 shell
├── docs/                      # AGENTS, CHECKPOINTS (91), USP, AI_LAYER_SPEC, SESSION_LOG, NEXT_PC_HANDOFF
├── test.js                    # 130 API & SQL integration checks
├── test-ui.js                 # 94 jsdom page, UX & XSS checks
└── test-ai.js                 # 58 mock-provider AI router & safety checks
```

</details>

<details>
<summary><b>Key API Endpoints</b></summary>

| Method & Path | Role | Purpose |
|---|---|---|
| `GET /api/health` | Public | Server health check |
| `POST /api/login` | Public | Sign in and receive stateless HMAC token |
| `GET /api/my` | Any | Student's own seat/team or teacher's own lectures (SQL-scoped) |
| `GET /api/my/calendar.ics` | Any | Live RFC-5545 calendar feed (`Authorization` or `?token=`) |
| `POST /api/validate/:mod` | Role-scoped | Read-only deterministic validation report |
| `POST /api/publish/:mod` | Role-scoped | Re-validate (422 on hard clash) & publish immutable version |
| `GET /api/publications/:mod` / `.../restore` | Admin | Version history & one-click restore (creates new version) |
| `POST /api/ai/parse-command` | Role-scoped | Multi-provider NL → typed confirmable rule chips |
| `POST /api/extract` | Role-scoped | Multi-provider document extraction with schema repair |
| `GET /api/ai/health` | Admin | Provider config probe (no key leaks) |
| `GET/POST/PUT/DELETE /api/workspaces` | Role-scoped | Saved planning workspace CRUD |
| `GET/POST /api/achievements` | Student/Teacher/Admin | Submit & review research, certificates, awards & CGPA |
| `POST /api/magazines` | Admin | Publish immutable monthly magazine issue |
| `GET /api/magazines` | Public | Read published monthly magazines without sign-in |
| `GET /api/verify/:hash` | Public | Verify plan/badge SHA-256 hash with zero PII |
| `GET /api/backup` / `POST /api/restore` | Admin | Disaster recovery export/import |

</details>

---

## Testing & Verification

Every change is verified against **embedded PGlite** (never touches production Neon):

```bash
npm run test:all      # Run all 3 suites (282 checks)
npm run build:site    # Regenerate public marketing site (16 root + 4 workflow pages)
```

| Suite | Passing | Coverage |
|---|---|---|
| `test.js` | **130 / 130** | Auth, SQL, ACLs, 422 validation gates, backup/restore, Web3 hashes, workspaces, live `.ics`, achievements & magazines |
| `test-ui.js` | **94 / 94** | Real pages in jsdom, XSS attack tests, AI chips, import review, undo/redo, keyboard move, `? Why`, `⇄ Diff`, hero & magazine |
| `test-ai.js` | **58 / 58** | Mock HTTP providers, Gemini → Groq fallback, schema-repair retry, circuit breaker, pseudonymization, prompt injection, extraction |

---

## Deployment

- **Backend API:** Render free web service (`render.yaml`, Singapore region, health `/api/health`).
- **Database:** Neon Postgres (`DATABASE_URL`), strictly additive & idempotent `src/schema.sql`.
- **Frontend:** Vercel static deploy from repo root (`vercel.json` proxies `/api/:path*` → Render).
- **Keepalive:** `.github/workflows/keepalive.yml`.
- **Full guide:** see [`DEPLOY.md`](DEPLOY.md) and [`docs/NEXT_PC_HANDOFF.md`](docs/NEXT_PC_HANDOFF.md).

---

## Honest Scope & Roadmap

ZeroForm AI is a working hackathon prototype — **we do not claim independent time-saving benchmarks, "100% accuracy," or audited production security.** Deterministic checks guarantee only the rules explicitly modeled in `src/publish.js`. Do not load real student personal data until MFA/password reset, retention policies, and institutional terms are in place.

**Next on the roadmap:**
- Port the 4 drag-and-drop canvas modules into the isolated React 18 + Vite + TypeScript shell (`web/`).
- Add ESLint/Prettier, Playwright E2E, password reset/MFA, and cryptographic `ecrecover` SIWE (`ethers`/`viem`).
- Optional live Base Sepolia / Polygon Amoy deployment of `contracts/ZeroFormRegistry.sol`.

---

## Further Reading

- [`AGENTS.md`](AGENTS.md) — Architecture invariants & session protocol
- [`docs/CHECKPOINTS.md`](docs/CHECKPOINTS.md) — 91-checkpoint tracker (`✅ 23 · 🟡 51 · ⬜ 17`)
- [`docs/USP.md`](docs/USP.md) — Market research, Track E backlog & pitch kit
- [`docs/AI_LAYER_SPEC.md`](docs/AI_LAYER_SPEC.md) — Multi-provider AI specification
- [`docs/SESSION_LOG.md`](docs/SESSION_LOG.md) — Chronological engineering log
- [`contracts/README.md`](contracts/README.md) — Web3 smart-contract deploy guide

---

<div align="center">

Made with focus by **Team Underrated Coders**  
*Debarun Banerjee · Sayantan Dutta · Soumo Roy · Rimi Mondal*

</div>
