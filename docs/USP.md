# Market research & unique selling points
*Researched 20 Dec 2026 via web search (sources at the bottom). Findings are from public vendor/marketing pages and papers — **vendor claims are not independently verified**. "I did not find X" means exactly that, not "X does not exist". Verify before saying "first" or "only" on stage; prefer "the only one we found that combines…".*

## 1. Who already does what
| Segment | Examples | What they do well | Gap relative to ZeroForm |
|---|---|---|---|
| AI-native university timetabling | **Celcat AI** (UK; vendor says 200+ institutions) | Drag-and-drop timetabling, AI automation from rules, exam scheduling, publishing to web/mobile, "assistive AI agents that recommend and explain changes without automatic overrides", what-if scenario modelling, graph database | Enterprise/UK-centred; input is structured data, not paper/voice; no student-side planner or scan-to-schedule described |
| Established timetable suites | aSc TimeTables / Untis / Prime Timetable (schools); Constructor Schedule; Coursedog, Schedule25, Ad Astra (US universities) | Mature solvers, integrations | School- or US-focused, paid, desktop/enterprise workflows, form/data-import driven |
| Open source | UniTime, FET | Powerful, free | Need technical staff; dated UX; no AI/voice/scan |
| Indian campus ERPs with CBCS/NEP modules | Linways, MasterSoft/IITMS, Camu, AskCampus, OpenEduCat | Validate elective choices (credit rules, **timetable-clash restrictions**, seat allocation) inside registration portals | Form/dashboard-driven — the exact "dashboard" problem; validation happens after data entry; paper/handwritten inputs not first-class |
| Exam seating | Many academic/student projects and small tools (IRJET-style papers, GitHub utilities, Berkeley's open-source seating tool); Celcat lists exam scheduling | Automatic seat allocation, invigilator duty, reports | Typically CSV+form tools; I did not find a scan/voice-first one |
| Research on LLM + solver | TRACE-CS (hybrid solver+LLM explanations: **100% explanation correctness vs 44% for zero-shot LLM** in the authors' test), U-Define (user-defined hard vs soft constraints with verification), MCP-Solver, MeetMate | Validates our architecture: *LLM translates, solver decides and explains* | Papers/prototypes, not campus products |

## 2. White space (what we did not find in these searches)
1. **Paper/photo/handwriting as a first-class input** that becomes editable cards (campus data often lives on printed sheets, PDFs, Excel, WhatsApp photos).
2. **Voice/natural-language constraints — in Indian languages** — turned into *typed, confirmable* rules.
3. **One canvas for four campus routines** (CBCS, teams, exam seating, faculty timetable) **plus a student-facing planner**.
4. **Deterministic proof + plain-language "why not?"** for non-experts (research supports it; products rarely expose it).
5. **Free, open, deployable on free tiers, demoable offline** (CSV + typed commands + embedded DB).
6. Version history + restore + audit per publication (Constructor's comparison blog says Celcat doesn't describe this — that's a competitor's claim; verify).

## 3. Positioning
**One line:** *"ZeroForm AI turns a photo of a sheet and a spoken rule into a verified campus plan — AI proposes, rules decide."*
**Why now / why us:** NEP-2020-style choice-based credits made timetables and registrations combinatorial; ERPs validate after you fill forms; we start from the paper and the human sentence, and guarantee correctness with deterministic checks.
**Do not claim:** "first", "only", "saves X%", "100% accurate", or anything about unaudited security. **Do claim (true today):** scan/upload→cards, server-side clash validation before publish, immutable versions + restore, audit log, role-based portals, student sees only own data, printable door charts/invigilator sheets/rosters/ICS, free-tier deployment, backup/restore.

## 4. Unique-feature backlog (the next agent should add as many as feasible; Pitch ★ = value on stage)
| # | Feature | Status | Effort | Pitch | Notes / checkpoint |
|---|---|---|---|---|---|
| 1 | **Multilingual commands (English/Bengali/Hindi)** — speak or type in your language; LLM returns canonical typed rules; Web Speech `lang` selector | To build | M | ★★★ | AI_LAYER_SPEC; CP-47. Jadavpur audience → Bengali demo lands |
| 2 | **"Why can't I?" explanations** — click a refused drop/unplaced card → plain-language reason + the exact conflicting item (facts from solver; LLM only rephrases) | Partial (refusal reasons exist for timetable) | M | ★★★ | CP-63/64; TRACE-CS pattern |
| 3 | **Scan-to-schedule** with review screen (confidence, source hint, fix inline) | Partial (extraction built; review missing) | S | ★★★ | CP-45/50 |
| 4 | **AI proposes, rules decide**: parsed-rule chips with hard/soft toggle before applying | To build | M | ★★★ | CP-46 |
| 5 | **Provider fallback** Gemini → Groq → built-in rules, tier shown in UI | To build | S–M | ★★ | CP-44/48 |
| 6 | **Change-impact preview** ("moving this affects 3 teachers, 42 students") | To build | M | ★★★ | needs student↔course data |
| 7 | **What-if drafts + diff vs published** (visual diff of moved items) | Partial (versions exist) | M | ★★★ | CP-30/70 |
| 8 | **Live calendar feed (ICS URL)** per student/teacher that updates on publish | To build | S | ★★★ | CP-39/71 |
| 9 | **QR on door charts / admit cards** → live seat lookup | To build | S | ★★★ | CP-66/71 |
| 10 | **Tamper-evident plan certificate** (SHA-256 of canonical plan + rule results, printed/QR) | To build | S | ★★ | CP-63/77 |
| 11 | **Elective clash heatmap + suggested slot swaps** from student choices | To build | M–L | ★★★ | CP-54/55; needs choice data |
| 12 | **NEP/CBCS rule packs** (basket/category credit rules; configurable) | To build | L | ★★ | verify category definitions with a domain source before coding |
| 13 | **Accessibility-aware seating** (ground floor, scribe/extra-time rooms) as first-class rules | Partial (pin rule) | S–M | ★★ | CP-57 |
| 14 | **Fair invigilator duty roster** (rotation, load balance) | To build | M | ★★ | extends CP-56/57 |
| 15 | **Teacher-load fairness & gap-minimization score** (soft objectives, shown as a score) | To build | M | ★★ | CP-61/62 |
| 16 | **Privacy-first AI** — pseudonymize names/rolls before any LLM call, no PII in logs, opt-in for raw | To build | S | ★★★ | CP-49 |
| 17 | **Offline-capable mode/PWA** (CSV + typed commands + local DB) | Partial | M | ★★ | FR-015 |
| 18 | **Versioned publications with one-click restore + audit** | **Built** | — | ★★ | already live |
| 19 | **Keyboard-accessible drag-and-drop** with screen-reader announcements | To build | S | ★★ | CP-18/69 |
| 20 | **Open API + CSV/ICS round-trip; free-tier deployable open source** | Partial | S | ★★ | CP-33/39/86 |
**Suggested order for maximum pitch value per hour:** 5+4 → 3 → 2 → 8 → 9 → 16 → 10 → 6 → 1 → 7 → 19 → then the rest.

## 5. Pitch kit
- **30-second pitch:** "Campus planning still lives on paper, PDFs and dashboards full of dropdowns. ZeroForm AI lets you photograph the sheet, say the rule — even in Bengali — and drag to adjust. AI proposes; a deterministic checker guarantees no clashes before anything is published, and every version is restorable."
- **If asked "Celcat/ERPs already do this":** "They're excellent at validating structured data inside their portals. We start earlier — from paper and a spoken sentence — add a student-side planner, explain refusals in plain language, and run free and offline-capable. (Be ready to name which parts you actually built.)"
- **Demo order:** scan → review → say a rule (Bengali) → chips → drag → refused drop with "why" → validation panel → publish → student scans QR for seat → restore a version.

## Sources (accessed Dec 2026)
celcat.com · marketplace.microsoft.com (Celcat AI listing) · applytosupply.digitalmarketplace.service.gov.uk (Celcat AI G-Cloud) · constructor.tech/blogs/constructor-schedule-vs-celcat (competitor-authored) · lilachbullock.com/best-academic-scheduling-software · sourceforge/cbinsights listings (aSc, UniTime) · linways.com/flexible-curriculum · engineerbabu.com (university ERP/CBCS) · askcampus.pages.dev · openeducat.org timetable page · iitms.co.in CBCS · IJERT timetable survey · IRJET/zenodo exam-seating papers · github.com/berkeley-cdss/seating · arXiv 2409.03671 (TRACE-CS) · arXiv 2605.02765 (U-Define) · MCP-Solver slides (CPML 2025) · console.groq.com/docs/vision · aistudio.google.com/docs/rate-limits.
