# Roadmap
The authoritative plan is now **`docs/HANDOFF.md` §7**, the **91-checkpoint table in `docs/CHECKPOINTS.md`**, and the **USP feature backlog in `docs/USP.md`**. The older list below is kept for history.

# Roadmap (tick items as they land)
## Next (highest value first)
- [x] (Session 6) Server-side validation of published data (`src/publish.js check()`); backup/restore; keep-alive workflow; jsdom UI tests.
- [ ] Real constraint solver for exam seating / timetables (backtracking or OR-tools CP-SAT service) replacing greedy; return *why* when infeasible.
- [ ] Academic terms: scope publications/plans by `term` (e.g. 2026-ODD) + admin term switcher.
- [ ] Master data tables: rooms (capacity, floor, accessibility), courses (credits, slots, prerequisites), teachers (availability), students (branch, CGPA) — replace per-upload blobs.
- [ ] Version diff view (what moved between v2 and v3) + compare in admin history.
- [ ] Teacher availability capture via voice/handwritten sheet → stored per teacher; solver honors it.
- [ ] Notifications (email/web push) when a new version publishes or a request is decided.
## Platform
- [ ] Migration tool (node-pg-migrate) instead of idempotent schema.sql.
- [ ] TypeScript + React/Next.js port of workspace (original hackathon doc stack); keep API contract.
- [ ] Persistent rate limiting + refresh tokens + password reset; SSO (Google Workspace for institutes).
- [ ] CI (GitHub Actions: `npm test` on Postgres service), Playwright UI tests, error monitoring.
- [ ] Server-side PDF generation (replace print windows); per-student admit cards with QR.
## Product
- [ ] Offline-capable PWA for invigilators; accessibility pass; i18n (Bengali/Hindi).
- [ ] Analytics: room utilisation, teacher load, clash near-misses.
- [ ] Additional modules: invigilator duty roster, lab batch allocation, placement panels.
## Known limitations (from Session 5)
Greedy solvers can leave items unplaced on tight inputs · voice uses regex parsing, not an LLM intent parser · Web Speech API needs internet in Chrome · Render free tier cold-starts ~1 min · server validates hard clashes but not *completeness* (e.g. unseated students are allowed) or solver optimality · UI tests cannot cover drag-and-drop/webcam/mic.
