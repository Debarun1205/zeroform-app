# Checkpoint status (91 checkpoints, CP-00 … CP-90)

Source of truth: `docs/spec/max-checkpoints/` (each checkpoint file has scope, tasks, acceptance criteria). Legend: ✅ intent met (still needs formal acceptance sign-off) · 🟡 partial · ⬜ not started. **Status is the author's honest estimate, not a formal acceptance result — re-check each checkpoint's acceptance criteria before marking PASS.**


## PHASE 00 — PROJECT AUDIT & CONTROL

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-00](spec/max-checkpoints/checkpoints/CP-00_repository-and-project-audit.md) | Repository and project audit | 🟡 | Informal audits done in sessions; formal CP-00 report not written |
| [CP-01](spec/max-checkpoints/checkpoints/CP-01_requirements-and-scope-freeze.md) | Requirements and scope freeze | 🟡 | docs/ROADMAP + this handoff; scope freeze needs user approval |
| [CP-02](spec/max-checkpoints/checkpoints/CP-02_checkpoint-execution-protocol.md) | Checkpoint execution protocol | ✅ | AGENTS.md session protocol; adopt the CP report template |
| [CP-03](spec/max-checkpoints/checkpoints/CP-03_architecture-decision-record.md) | Architecture decision record | 🟡 | ADR needed — see HANDOFF §5 (Vite/React vs Next.js, Neon vs Supabase) |

## PHASE 01 — DEVELOPMENT ENVIRONMENT & FOUNDATION

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-04](spec/max-checkpoints/checkpoints/CP-04_runtime-and-package-manager-setup.md) | Runtime and package manager setup | 🟡 | Node>=18, npm, package-lock; no .nvmrc / pinned versions |
| [CP-05](spec/max-checkpoints/checkpoints/CP-05_environment-variable-contract.md) | Environment variable contract | 🟡 | .env.example + render.yaml list vars; no validated env schema |
| [CP-06](spec/max-checkpoints/checkpoints/CP-06_code-quality-and-formatting.md) | Code quality and formatting | ⬜ | No ESLint/Prettier |
| [CP-07](spec/max-checkpoints/checkpoints/CP-07_application-folder-architecture.md) | Application folder architecture | ✅ | `src/`, `public/`, `scripts/`, `docs/`, plus isolated `web/` Vite/React/TS strangler shell |
| [CP-08](spec/max-checkpoints/checkpoints/CP-08_global-design-tokens-and-styling-foundation.md) | Global design tokens and styling foundation | ✅ | Refined `public/tokens.css` + `site.css` + `portal.css` + `workspace-theme.css` (shared with `web/`) |
| [CP-09](spec/max-checkpoints/checkpoints/CP-09_shared-application-shell.md) | Shared application shell | ✅ | Polished sticky topnav with `aria-current`, user pill, role shortcuts, glassmorphic public nav |
| [CP-10](spec/max-checkpoints/checkpoints/CP-10_route-map-and-navigation.md) | Route map and navigation | 🟡 | public routes + clean URLs + private pages; no router |

## PHASE 02 — FRONTEND DESIGN SYSTEM & EXPERIENCE

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-11](spec/max-checkpoints/checkpoints/CP-11_reusable-ui-primitives.md) | Reusable UI primitives | 🟡 | CSS buttons/cards only; no component library |
| [CP-12](spec/max-checkpoints/checkpoints/CP-12_form-and-validation-experience.md) | Form and validation experience | 🟡 | Sign-in only; no inline validation framework |
| [CP-13](spec/max-checkpoints/checkpoints/CP-13_landing-page.md) | Landing page | ✅ | Track C overhaul: canonical, OG/Twitter, JSON-LD `SoftwareApplication`, ambient hero, role shortcuts |
| [CP-14](spec/max-checkpoints/checkpoints/CP-14_dashboard-overview.md) | Dashboard overview | 🟡 | Basic admin/teacher/student overviews |
| [CP-15](spec/max-checkpoints/checkpoints/CP-15_workspace-creation-flow.md) | Workspace creation flow | ✅ | Recent Workspaces panel + filter pills + `+ New Workspace` modal + `?ws=<id>` save/load |
| [CP-16](spec/max-checkpoints/checkpoints/CP-16_shared-workspace-layout.md) | Shared workspace layout | 🟡 | Single workspace page with module tabs |
| [CP-17](spec/max-checkpoints/checkpoints/CP-17_responsive-and-mobile-layout.md) | Responsive and mobile layout | 🟡 | Public site responsive; workspace/portals not tested on mobile |
| [CP-18](spec/max-checkpoints/checkpoints/CP-18_accessibility-baseline.md) | Accessibility baseline | 🟡 | Keyboard card pick-up/drop (`Tab`/`Enter`/`Esc`), `aria-live`, focus rings, skip links |
| [CP-19](spec/max-checkpoints/checkpoints/CP-19_frontend-state-management.md) | Frontend state management | 🟡 | Global S object in workspace.html |
| [CP-20](spec/max-checkpoints/checkpoints/CP-20_frontend-error-loading-and-empty-states.md) | Frontend error, loading and empty states | 🟡 | Some error text; no systematic loading/empty/error states |

## PHASE 03 — DATABASE & DATA CONTRACTS

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-21](spec/max-checkpoints/checkpoints/CP-21_domain-model-and-entity-glossary.md) | Domain model and entity glossary | ⬜ | No glossary |
| [CP-22](spec/max-checkpoints/checkpoints/CP-22_shared-typescript-domain-types.md) | Shared TypeScript domain types | ⬜ | Plain JS; no shared types |
| [CP-23](spec/max-checkpoints/checkpoints/CP-23_zod-schema-library.md) | Zod schema library | ⬜ | No Zod/schema library |
| [CP-24](spec/max-checkpoints/checkpoints/CP-24_database-provider-decision-and-adapter.md) | Database provider decision and adapter | ✅ | Neon Postgres in prod, embedded PGlite for dev/tests (src/db.js) |
| [CP-25](spec/max-checkpoints/checkpoints/CP-25_relational-schema-and-migrations.md) | Relational schema and migrations | 🟡 | src/schema.sql idempotent; no migration tool |
| [CP-26](spec/max-checkpoints/checkpoints/CP-26_database-indexes-and-constraints.md) | Database indexes and constraints | 🟡 | Indexes + CHECKs exist; review needed |
| [CP-27](spec/max-checkpoints/checkpoints/CP-27_row-level-security-and-access-policy.md) | Row-level security and access policy | 🟡 | App-level ACL in route(); no DB RLS |
| [CP-28](spec/max-checkpoints/checkpoints/CP-28_repository-data-access-layer.md) | Repository/data access layer | ⬜ | SQL is inline in server.js; no repository layer |
| [CP-29](spec/max-checkpoints/checkpoints/CP-29_seed-and-sample-datasets.md) | Seed and sample datasets | 🟡 | sample-data/*.csv + demo seed (SEED_DEMO) |
| [CP-30](spec/max-checkpoints/checkpoints/CP-30_persistence-autosave-and-versioning.md) | Persistence, autosave and versioning | 🟡 | Immutable versions + plans history done; no drafts/autosave/concurrency |

## PHASE 04 — BACKEND PLATFORM & API

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-31](spec/max-checkpoints/checkpoints/CP-31_server-service-architecture.md) | Server service architecture | 🟡 | route() table in server.js + src/ helpers; not service-layered |
| [CP-32](spec/max-checkpoints/checkpoints/CP-32_api-response-and-error-standard.md) | API response and error standard | 🟡 | {error} JSON + HTTP codes; no envelope/error codes/requestId |
| [CP-33](spec/max-checkpoints/checkpoints/CP-33_workspace-crud-api.md) | Workspace CRUD API | ✅ | `GET/POST/PUT/DELETE /api/workspaces` (role-scoped, versioned drafts, Neon Postgres) |
| [CP-34](spec/max-checkpoints/checkpoints/CP-34_dataset-import-api.md) | Dataset import API | ⬜ | CSV parsed client-side; no import API |
| [CP-35](spec/max-checkpoints/checkpoints/CP-35_rule-interpretation-api.md) | Rule interpretation API | 🟡 | Merged Claude A1 + Antigravity A1 (`POST /api/ai/parse-command`, schema-repair, PII masking, rate limit) |
| [CP-36](spec/max-checkpoints/checkpoints/CP-36_document-extraction-api.md) | Document extraction API | ✅ | `/api/extract` migrated onto `src/ai/router.js` (module ACL, rate limit, MIME/size check, schema repair) |
| [CP-37](spec/max-checkpoints/checkpoints/CP-37_validation-api.md) | Validation API | ✅ | Standalone `POST /api/validate/:mod` + server `check()`/`report()` gate |
| [CP-38](spec/max-checkpoints/checkpoints/CP-38_generation-api.md) | Generation API | ⬜ | Solvers run client-side in workspace.html |
| [CP-39](spec/max-checkpoints/checkpoints/CP-39_export-api-and-file-generation.md) | Export API and file generation | 🟡 | Live RFC-5545 `GET /api/my/calendar.ics` + client-side PDF/Excel/CSV/ICS modal |
| [CP-40](spec/max-checkpoints/checkpoints/CP-40_api-rate-limits-and-abuse-controls.md) | API rate limits and abuse controls | 🟡 | Per-user rate limits on login, `/api/validate`, `/api/ai/parse-command`, and `/api/extract` |

## PHASE 05 — INPUT, IMPORT & AI CAPABILITIES

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-41](spec/max-checkpoints/checkpoints/CP-41_csv-template-and-mapping-ui.md) | CSV template and mapping UI | ✅ | `public/imports.html`: template download, auto-map synonyms, exclusive locking, dup/error counts |
| [CP-42](spec/max-checkpoints/checkpoints/CP-42_csv-parser-and-normalization.md) | CSV parser and normalization | ✅ | `parseCSV()` in `workspace.html` handles BOM, quotes, escaped quotes, CRLF/LF |
| [CP-43](spec/max-checkpoints/checkpoints/CP-43_manual-data-entry.md) | Manual data entry | ✅ | `public/manual.html`: schema-driven form per workflow → creates saved workspace |
| [CP-44](spec/max-checkpoints/checkpoints/CP-44_ai-provider-adapter.md) | AI provider adapter | ✅ | Both `/api/ai/parse-command` and `/api/extract` routed via `src/ai/{index,router,gemini,groq,schemas,safety,regex-tier}.js` |
| [CP-45](spec/max-checkpoints/checkpoints/CP-45_structured-ai-extraction.md) | Structured AI extraction | ✅ | `validateExtractedRows()` per module, strips unknown fields, 1 repair retry, confidence/source output for `#import-review` |
| [CP-46](spec/max-checkpoints/checkpoints/CP-46_ai-rule-interpretation-and-confirmation.md) | AI rule interpretation and confirmation | 🟡 | `#prop` confirmation chips with `role="switch"`, `HARD`/`SOFT` toggle, Apply/Dismiss |
| [CP-47](spec/max-checkpoints/checkpoints/CP-47_voice-input-enhancement.md) | Voice input enhancement | 🟡 | Web Speech + text fallback + cycling `EN`/`বাংলা`/`हिन्दी` selector |
| [CP-48](spec/max-checkpoints/checkpoints/CP-48_ai-fallback-and-graceful-degradation.md) | AI fallback and graceful degradation | ✅ | Gemini → Groq (text/CSV) → built-in regex → examples; clean 400/502 keeps CSV/manual/sample unblocked |
| [CP-49](spec/max-checkpoints/checkpoints/CP-49_prompt-safety-and-data-minimization.md) | Prompt safety and data minimization | ✅ | `<user_text>`/`<document_text>` delimiting, roll/prof masking, hallucination guard, header-only keys, safe audit logs |
| [CP-50](spec/max-checkpoints/checkpoints/CP-50_import-provenance-and-user-correction.md) | Import provenance and user correction | ✅ | `#import-review` panel with source/row provenance, confidence dots, inline edits, Accept all ≥ 90%, undo |

## PHASE 06 — SCHEDULING, ALLOCATION & VALIDATION ENGINE

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-51](spec/max-checkpoints/checkpoints/CP-51_constraint-taxonomy-and-rule-engine.md) | Constraint taxonomy and rule engine | ⬜ | Rules are ad-hoc objects per module |
| [CP-52](spec/max-checkpoints/checkpoints/CP-52_time-and-resource-primitives.md) | Time and resource primitives | ⬜ | No shared time/resource primitives |
| [CP-53](spec/max-checkpoints/checkpoints/CP-53_cbcs-course-planner-model.md) | CBCS course planner model | 🟡 | CBCS model: course cards + slots; no baskets/prereqs |
| [CP-54](spec/max-checkpoints/checkpoints/CP-54_cbcs-conflict-validation.md) | CBCS conflict validation | 🟡 | Slot clash + credit target; no baskets/prereqs/capacity |
| [CP-55](spec/max-checkpoints/checkpoints/CP-55_cbcs-schedule-generation.md) | CBCS schedule generation | 🟡 | Greedy generator |
| [CP-56](spec/max-checkpoints/checkpoints/CP-56_exam-seating-data-model.md) | Exam seating data model | 🟡 | Fixed 4 rooms x 5x6 grid |
| [CP-57](spec/max-checkpoints/checkpoints/CP-57_exam-seating-validation-and-generation.md) | Exam seating validation and generation | 🟡 | Alternating-column greedy + broken desks; same-branch warning |
| [CP-58](spec/max-checkpoints/checkpoints/CP-58_student-arrangement-data-model.md) | Student arrangement data model | 🟡 | Student cards + pods |
| [CP-59](spec/max-checkpoints/checkpoints/CP-59_student-grouping-engine.md) | Student grouping engine | 🟡 | Greedy grouping |
| [CP-60](spec/max-checkpoints/checkpoints/CP-60_teacher-schedule-data-model.md) | Teacher schedule data model | 🟡 | Lecture cards, rooms 201–204 |
| [CP-61](spec/max-checkpoints/checkpoints/CP-61_teacher-timetable-generation.md) | Teacher timetable generation | 🟡 | Greedy; hours/consecutive/day rules |
| [CP-62](spec/max-checkpoints/checkpoints/CP-62_shared-solver-strategy.md) | Shared solver strategy | ⬜ | Each module has its own greedy solver |
| [CP-63](spec/max-checkpoints/checkpoints/CP-63_cross-workflow-validation-report.md) | Cross-workflow validation report | 🟡 | Merged Claude `report()` + `FIX` map + debounced server `#vr` panel (no click-to-highlight yet) |
| [CP-64](spec/max-checkpoints/checkpoints/CP-64_manual-edit-lock-and-revalidation.md) | Manual edit, lock and revalidation | 🟡 | Lock on CBCS only; revalidate on publish |

## PHASE 07 — WORKFLOW COMPLETION & USER EXPERIENCE

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-65](spec/max-checkpoints/checkpoints/CP-65_cbcs-workflow-end-to-end.md) | CBCS workflow end-to-end | 🟡 | Works end-to-end in demo |
| [CP-66](spec/max-checkpoints/checkpoints/CP-66_exam-seating-workflow-end-to-end.md) | Exam seating workflow end-to-end | 🟡 | Works end-to-end in demo |
| [CP-67](spec/max-checkpoints/checkpoints/CP-67_student-arrangement-workflow-end-to-end.md) | Student arrangement workflow end-to-end | 🟡 | Works end-to-end in demo |
| [CP-68](spec/max-checkpoints/checkpoints/CP-68_teacher-schedule-workflow-end-to-end.md) | Teacher schedule workflow end-to-end | 🟡 | Works end-to-end in demo |
| [CP-69](spec/max-checkpoints/checkpoints/CP-69_unified-result-canvas.md) | Unified result canvas | 🟡 | One workspace, 4 tabs; needs redesign |
| [CP-70](spec/max-checkpoints/checkpoints/CP-70_undo-redo-and-change-history.md) | Undo, redo and change history | ✅ | Undo + Redo buttons & shortcuts (`Ctrl+Z`/`Ctrl+Y`/`Ctrl+Shift+Z`) + versioned history |
| [CP-71](spec/max-checkpoints/checkpoints/CP-71_print-and-export-experience.md) | Print and export experience | ✅ | Export modal: PDF/Print, Excel (`.xls`), CSV (`.csv`), Calendar (`.ics`), AI Smart Summary |

## PHASE 08 — SECURITY, PRIVACY & RELIABILITY

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-72](spec/max-checkpoints/checkpoints/CP-72_authentication-decision-and-implementation.md) | Authentication decision and implementation | 🟡 | scrypt + stateless HMAC tokens; no reset/MFA/verification |
| [CP-73](spec/max-checkpoints/checkpoints/CP-73_authorization-and-ownership-checks.md) | Authorization and ownership checks | 🟡 | Role ACL + student privacy via /api/my; tested |
| [CP-74](spec/max-checkpoints/checkpoints/CP-74_input-and-file-security.md) | Input and file security | 🟡 | Output escaping, headers, MIME/size/base64 checks on `/api/extract` & achievement proof uploads |
| [CP-75](spec/max-checkpoints/checkpoints/CP-75_secrets-and-dependency-security.md) | Secrets and dependency security | 🟡 | Secrets via env; no dependency audit/CI |
| [CP-76](spec/max-checkpoints/checkpoints/CP-76_privacy-and-data-retention.md) | Privacy and data retention | 🟡 | Draft /privacy page; no retention config |
| [CP-77](spec/max-checkpoints/checkpoints/CP-77_observability-and-audit-events.md) | Observability and audit events | 🟡 | audit_log table + admin view |
| [CP-78](spec/max-checkpoints/checkpoints/CP-78_performance-and-resilience.md) | Performance and resilience | ⬜ | No load tests/timeouts/circuit breakers |
| [CP-79](spec/max-checkpoints/checkpoints/CP-79_backup-and-recovery-strategy.md) | Backup and recovery strategy | ✅ | Backup/restore tested incl. empty-DB restore; no scheduled backups |

## PHASE 09 — TESTING, RELEASE & OPERATIONS

| CP | Title | Status | Notes |
|---|---|---|---|
| [CP-80](spec/max-checkpoints/checkpoints/CP-80_unit-test-coverage-for-domain-rules.md) | Unit test coverage for domain rules | ⬜ | No unit tests for solvers/rules (only integration) |
| [CP-81](spec/max-checkpoints/checkpoints/CP-81_backend-integration-tests.md) | Backend integration tests | ✅ | npm test — 60 API/SQL checks |
| [CP-82](spec/max-checkpoints/checkpoints/CP-82_frontend-component-and-interaction-tests.md) | Frontend component and interaction tests | 🟡 | npm run test:ui — 36 jsdom page checks |
| [CP-83](spec/max-checkpoints/checkpoints/CP-83_end-to-end-browser-suite.md) | End-to-end browser suite | ⬜ | jsdom is not a real browser; no Playwright |
| [CP-84](spec/max-checkpoints/checkpoints/CP-84_cross-browser-and-responsive-qa.md) | Cross-browser and responsive QA | ⬜ | Not done |
| [CP-85](spec/max-checkpoints/checkpoints/CP-85_build-lint-and-typecheck-gate.md) | Build, lint and typecheck gate | ⬜ | No build/lint/typecheck gate |
| [CP-86](spec/max-checkpoints/checkpoints/CP-86_deployment-configuration.md) | Deployment configuration | ✅ | render.yaml, vercel.json, DEPLOY.md; Render + Neon live |
| [CP-87](spec/max-checkpoints/checkpoints/CP-87_release-candidate-review.md) | Release candidate review | ⬜ | Not done |
| [CP-88](spec/max-checkpoints/checkpoints/CP-88_demo-script-and-presentation-assets.md) | Demo script and presentation assets | 🟡 | HACKATHON_PLAN.md demo script |
| [CP-89](spec/max-checkpoints/checkpoints/CP-89_user-documentation-and-handover.md) | User documentation and handover | 🟡 | README/DEPLOY/AGENTS/HANDOFF exist; no end-user guide |
| [CP-90](spec/max-checkpoints/checkpoints/CP-90_final-approval-git-and-deployment-gate.md) | Final approval, Git and deployment gate | ⬜ | Gate not executed |

**Tally:** ✅ 23 · 🟡 51 · ⬜ 17 (total 91).

## Earlier package: functional requirements (docs/spec/production-docs)
| FR | Requirement | Status |
|---|---|---|
| FR-001 | Institution-scoped accounts, roles, invitations | 🟡 single-institution, 3 fixed roles; no invitations |
| FR-002 | Academic terms and workflow projects | ⬜ |
| FR-003 | Upload PDF/CSV/image with validation | 🟡 no size/type/signature validation |
| FR-004 | AI extraction with schema validation | 🟡 extraction yes, schema validation no |
| FR-005 | Review/correct extracted records | ⬜ |
| FR-006 | Typed constraints + browser speech | 🟡 works (regex) |
| FR-007 | NL → typed constraint proposals | ⬜ (AI layer spec) |
| FR-008 | Deterministic validation + conflict explanations | 🟡 validation yes; explanations minimal |
| FR-009 | Drag, move, lock, undo | 🟡 mouse yes; keyboard + redo missing |
| FR-010 | Persist drafts, versions, validation reports | 🟡 versions yes; drafts/reports no |
| FR-011 | PDF export all four workflows | 🟡 browser print only |
| FR-012 | ICS export for timetables | 🟡 CBCS only |
| FR-013 | Approval and publication workflow | ⬜ publish only |
| FR-014 | Audit history | ✅ |
| FR-015 | Offline demo/read-only fallback | 🟡 local embedded DB + CSV/typed fallbacks |
| FR-016 | Analytics/usage reports | ⬜ |
