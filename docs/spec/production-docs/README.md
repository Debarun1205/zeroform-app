# ZeroForm AI — Engineering Documentation

**Product:** ZeroForm AI  
**Positioning:** Multimodal Academic & Campus Operations Workspace  
**Tagline:** Zero Forms. Zero Dropdowns. Scan, Speak, Drag & Done.  
**Documentation status:** Architecture proposal based on the hackathon idea; implementation has not been verified.

## What this repository contains
This documentation translates the seven-page ZeroForm AI ideation deck and the Universal Project Documentation Master Prompt into an implementation-ready specification. It preserves the four proposed workflows and the hybrid AI + deterministic solver model, while defining the production engineering required around them.

## Product summary
ZeroForm AI helps students, faculty, exam cells and institutional administrators turn documents, spoken constraints and direct manipulation into structured academic operations. Users can upload or scan documents, describe constraints in natural language, review extracted records as movable cards, arrange them on a spatial canvas, and validate the result with deterministic rules before publishing or exporting.

## Core modules
1. **CBCS Course Planner** — course catalogue ingestion, credit constraints, availability rules and weekly timetable canvas.
2. **Student Arrangement (Projects & Jobs)** — roster ingestion, team formation, skill distribution and user-approved group constraints.
3. **Exam Seating Arrangement** — candidate/admit-list ingestion, room/bench layout, blocked seats, allocation and duplicate/clash checks.
4. **Teacher Class Schedule** — faculty workload, availability, consecutive-class limits and timetable conflict checks.

## Non-negotiable architecture principle
AI is an interpretation and extraction layer, not the authority for final allocations. AI output is untrusted input. It must pass schema validation, normalization, human review where confidence is low, and a deterministic domain solver. Only the solver can mark a plan as validated. A plan is never labelled “zero clash” unless every applicable hard constraint has been checked by code and the validation report is persisted.

## Recommended repository layout
```text
zeroform-ai/
├── apps/
│   ├── web/                 # Next.js public site + authenticated workspace
│   └── api/                 # NestJS modular monolith
├── packages/
│   ├── contracts/           # Shared DTOs, schemas and API types
│   ├── solver/              # Pure deterministic scheduling/allocation logic
│   ├── ui/                  # Reusable UI primitives (optional)
│   └── config/              # Shared lint/TypeScript configuration
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── docs/
├── infra/
│   ├── docker/
│   └── ci/
├── .github/workflows/
├── .env.example
├── package.json
└── README.md
```

## Documentation navigation
- [Product requirements](01-product/PRD.md)
- [User journeys and acceptance criteria](01-product/USER_JOURNEYS.md)
- [UI/UX specification](02-design/UI_UX.md)
- [System architecture](03-architecture/ARCHITECTURE.md)
- [Technology decisions](03-architecture/TECH_STACK.md)
- [Frontend engineering](03-architecture/FRONTEND.md)
- [Backend engineering](03-architecture/BACKEND.md)
- [Database design](03-architecture/DATABASE.md)
- [API contracts](03-architecture/API.md)
- [AI and solver design](03-architecture/AI_AND_SOLVER.md)
- [SEO strategy](03-architecture/SEO.md)
- [Security](04-quality/SECURITY.md)
- [Testing and quality gates](04-quality/TESTING.md)
- [Deployment and operations](05-operations/DEPLOYMENT.md)
- [Phased implementation plan](06-execution/PLAN_AND_TASKS.md)
- [AI coding-agent rules](06-execution/AGENTS.md)
- [Assumptions and open decisions](ASSUMPTIONS_AND_OPEN_QUESTIONS.md)

## Important status distinction
This is a proposed design, not evidence of a completed or production-tested system. Performance targets, security controls and release gates below must be measured and verified during implementation.
