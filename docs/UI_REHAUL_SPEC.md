# Visual rehaul & UX spec (CP-08…20, 69–71)
**Goal:** a modern, calm, high-contrast product UI (navy/cyan system already started in `tokens.css`) that makes the scan→speak→drag→validate→publish loop obvious, accessible and demo-friendly.
## Phase 1 — polish without rewriting (hours; do before the pitch)
1. Workspace layout: left rail = module + inputs (Scan/Upload/Voice/Type), center = canvas, right panel = **Validation report** (hard ✓/✗ with plain-language reasons, soft warnings, counts: placed/unplaced, conflicts), bottom bar = Undo/Redo/Version/Publish/Export. Current theme override is `public/workspace-theme.css`; `#vr` styles already exist.
2. **Parsed-rule chips** after every command ("Keep Friday afternoon free · soft/hard toggle · ✕") with Apply/Undo; show tier badge (Gemini/Groq/built-in).
3. **Import review** step: table of extracted cards with confidence dots, source hint, inline edit/delete, "Accept all above 90%".
4. Keyboard move: Tab to a card → Enter to pick up → arrows/Tab to a slot → Enter to drop; Esc cancels; `aria-live` announcements. Visible focus rings. "Why can't I drop here?" popover on a refused drop (reason from validator).
5. Empty/loading/error states everywhere; skeleton on cold start ("Server waking up…"); toasts instead of the single log line.
6. Responsive: ≥360px; workspace collapses panels into tabs; tables scroll in containers; touch drag via pointer events (or tap-to-move).
## Phase 2 — React/Vite/TypeScript migration (`web/`)
Stack: React 18 + Vite + TypeScript(strict) + Tailwind (tokens mapped to existing CSS variables) + `@dnd-kit` (pointer + keyboard sensors) + Zustand + react-hook-form/Zod + Vitest/RTL + Playwright. Build → `web/dist`, served by `server.js` at `/app/*` (Render) and deployable to Vercel (rewrite `/api/*` → Render). Strangler order: shared shell + auth → student portal → teacher portal → admin portal → workspace modules (CBCS, exam, teams, timetable). Keep `public/` marketing pages static (SEO). Remove legacy page only when parity + tests pass.
Shared packages to extract first: `shared/rules/*` (TypeScript constraint taxonomy + validators, used by server `check()` and client), `shared/schemas/*` (Zod). This also satisfies CP-22/23/51/62.
## Design system
Tokens: navy `#0b1b3a`, navy-2 `#13294f`, cyan `#12b5d6` (accent-dark `#0a7f9c` for text/buttons on white), canvas `#f4f7fb`, ink `#0f1b33`, ok `#0f7a55`, bad `#c62839`, warn `#a85a05`; radius 12; type system-ui scale 13/15/17/22/31/42; spacing 4-8-12-16-24-40. Components (CP-11): Button, IconButton, Card, Badge, Chip, Tabs, Dialog, Popover, Toast, Table, EmptyState, Skeleton, Stepper, Field, Switch, Tooltip, Kbd. Motion: ≤150ms, respects `prefers-reduced-motion`. Dark mode optional later.
## Screens
Public: Home, Product, 4 workflow pages, Security, Privacy, Contact (done, generated). Auth: Sign in (+ reset later). App: Dashboard (recent publications, pending requests, quick actions), Workspace per module (above), Version history with **diff view** (what moved between v2→v3), Audit log, Users, Settings (AI providers/health, backups, retention), Student "My week" (timetable, seat card with QR, team), Teacher "My routine" + change requests.
## Acceptance (CP-17/18/84)
Lighthouse a11y ≥ 95 on public pages; axe: 0 serious issues on app pages; keyboard-only completion of each workflow; screenshots at 360/768/1280 attached to the PR; works in Chrome, Edge, Firefox, Safari.
