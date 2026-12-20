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
