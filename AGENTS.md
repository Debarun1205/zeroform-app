# AGENTS.md — ZeroForm AI (read this first)
> **New agent? Start with `docs/HANDOFF.md`** (deployment constraints, decisions, known issues, work plan, 91-checkpoint status, AI-layer and UI specs, USP backlog). The rules below still apply.
Multimodal campus-operations workspace: scan/upload a document → speak rules → drag to fine-tune → publish. Built for Hack Sangram (Problem #4 "Death to Dashboards"); intended to grow into a real product. **Design rule: zero forms, zero dropdowns** — interactions are scan, voice, mouse.

## Stack & layout
- `server.js` — dependency-light Node HTTP API (routes via `route(method, regex, roles, handler)`). `src/db.js` DB adapter (Postgres via `DATABASE_URL`, else embedded PGlite in `./data`). `src/auth.js` scrypt hashing + stateless HMAC tokens. `src/schema.sql` idempotent schema.
- `public/` — plain HTML/JS, no build step. `index.html` login · `admin.html` / `teacher.html` / `student.html` portals · `workspace.html` the 4-module canvas (CBCS, teams, exam seating, teacher schedule: parsers + greedy solvers + drag/drop + exports) · `auth.js` client API wrapper (`ZF.api/boot/get/set`) · `config.js` API base.
- Infra: Neon Postgres (free) + Render web service (API) + optional Vercel static front. See `DEPLOY.md`.

## Data model (Postgres)
`publications(module, version, data jsonb, label, summary, created_by)` are **immutable versions**; newest = current. On publish the server also fills query tables `seat_assignments`, `team_members`, `lectures` (derived; used by `/api/my`, `/api/search`, `/api/room`). `plans` = versioned per-student CBCS plans. `change_requests`, `audit_log`, `settings`, `users` (soft-delete via `active`).

## Invariants — do not break
1. Never overwrite or delete publications; restore = new version. 2. Students never read raw publications; they get only `/api/my`. 3. Every state-changing route writes `audit_log`. 4. Role checks live in the `route()` table + `canMod()`. 5. Tokens are stateless (must survive restarts). 6. Schema changes must be idempotent in `schema.sql` (until a migration tool is added — see ROADMAP). 7. Solvers must stay deterministic and never emit clashes; AI/voice only *propose*. 8. The server re-validates every publish/plan in `src/publish.js check()`: hard errors (double-booked teacher/room, slot clash, duplicate roll, student on broken desk, oversize team) reject with 422; soft rule violations return `warnings`. Extend `check()` whenever a module gains a rule.

## Commands
`npm install` · `npm start` (http://localhost:8000; demo logins admin/admin123, teacher/teach123, student/stud123 when SEED_DEMO!=false) · `npm test` (60 API/SQL checks) and `npm run test:ui` (36 checks: real pages in jsdom vs real server) — **both must pass before any commit**; they run on embedded PGlite, or on Postgres if DATABASE_URL set (use a throwaway DB). jsdom cannot test drag-and-drop, webcam, mic or layout — verify those manually. `npm run backup` / `npm run restore -- file.json` (add `node --env-file=.env` to target Neon).

## Conventions
Keep plain JS until ROADMAP item "TypeScript + React" is started deliberately. Small commits. Add a test in `test.js` for every new endpoint/permission. Client calls the API only through `ZF.api`. Voice phrase parsing lives in each module's `parse()` in `workspace.html` — extend regexes there and add chips (`CH`) for new phrasings.

## Session protocol (every working session)
1. Read this file, `docs/ROADMAP.md`, tail of `docs/SESSION_LOG.md`. 2. Do the work; run `npm test`. 3. **Append an entry to `docs/SESSION_LOG.md`** (what changed, decisions, gotchas, next steps) and tick/add items in `docs/ROADMAP.md`. 4. Update this file if architecture/invariants changed.
