# Starting a session in Google Antigravity
Open this folder as the workspace. Suggested first prompt for the agent:
> Read AGENTS.md, docs/ROADMAP.md and the last entry of docs/SESSION_LOG.md. Run `npm install && npm test` and confirm `npm test` (53) and `npm run test:ui` (28) pass. Then take the top unchecked item in the ROADMAP "Next" section, plan it, implement it with tests, and append a SESSION_LOG entry.
Tips: give the agent a throwaway Neon branch/DB via `DATABASE_URL` for tests; never point tests at production data. Keep the invariants in AGENTS.md as hard constraints in every task prompt.
