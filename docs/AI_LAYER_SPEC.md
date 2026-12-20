# AI layer spec — Gemini primary, Groq fallback (CP-35, 36, 44–50)
## Problem today
`workspace.html run()` → per-module regex `parse()`; AI is not called for commands. `/api/extract` calls Gemini directly with a hardcoded model, no timeout/retry/validation, and nothing for fallback. Fix both with one provider router.
## Architecture
```
src/ai/router.js      tryProviders(order, task) → {result, provider, latencyMs, attempts[]}  (timeout 20s, 1 retry on 429/5xx with backoff, circuit-breaker 60s after 3 failures)
src/ai/gemini.js      generateContent REST; supports text + inline_data images + JSON mime/schema
src/ai/groq.js        OpenAI-compatible chat.completions at https://api.groq.com/openai/v1 ; image_url data URIs; response_format json_object
src/ai/schemas.js     Zod/Ajv schemas: per-module Command schema and Extraction schema
src/ai/safety.js      pseudonymize(records)→{safe, map}; rehydrate(); delimit untrusted text; strip secrets; size caps
```
Provider order from env: `AI_PROVIDER_ORDER=gemini,groq`. Keys: `GEMINI_API_KEY`, `GROQ_API_KEY` (env only; deprecate the in-app key setter or encrypt it). **Models are env-configurable and verified at runtime**, never hardcoded: `GEMINI_MODEL`, `GROQ_TEXT_MODEL`, `GROQ_VISION_MODEL`; add `GET /api/ai/health` (admin) that lists reachable models (Gemini ListModels, Groq `/openai/v1/models`) and reports which provider is currently healthy. Research notes (Dec 2026): Groq's vision docs list image-capable models with JSON mode (e.g. `qwen/qwen3.x-27b`; older guides cite `meta-llama/llama-4-scout-17b-16e-instruct`) and each image costs thousands of input tokens; Gemini free-tier limits are per project and vary by model (see AI Studio) — **re-verify IDs and limits when implementing**.
## Endpoints (all authenticated; rate-limited per user and per IP; payload caps)
1. `POST /api/ai/parse-command` `{module, text, lang?, context}` → `{proposals:[{rule:{type,params}, hard:boolean, confidence, plain:"Keep Friday afternoon free"}], provider, tier:"llm"|"regex", needsConfirmation:true}`. `context` = *summary only* (module state counts, allowed rule types, room/slot vocab) — no names/rolls.
2. `POST /api/ai/extract` `{module, mime, data}` → `{records:[{...fields, confidence:0..1, source:{page?,hint?}}], warnings[], provider}`; schema-validated with one repair retry that feeds validation errors back; unknown fields dropped.
3. (later) `POST /api/ai/explain` `{module, state, query}` → contrastive "why not X?" text generated from **solver facts** (LLM only rephrases; see USP #2).
## Tiers (CP-48)
Tier 1 Gemini → Tier 2 Groq → Tier 3 deterministic regex parsers (keep the existing `parse()` functions, move to a shared module) → Tier 4 "couldn't understand; here are example commands". UI always shows which tier answered ("Interpreted by Gemini / Groq / built-in rules").
## Command schema (typed constraints, per module)
cbcs: `target_credits`, `avoid_hour{hour,types?}`, `free{day,part}`, `lock{course}`, `prefer_day{...}` · teams: `team_size`, `min_attr{attr,count}`, `skill_balance` · exam: `alternate{attr}`, `pin{roll,zone}`, `block_seat{room,row,col}`, `buffer{n}` · tch: `window{from,to}`, `max_consecutive`, `only_days{prof,days}`, `move{lecture,to}`. Each carries `hard:boolean` (default hard for "must/never", soft for "prefer/try"). Unknown intent → empty proposals + message, never a guess.
## Hard requirements
- AI output is **untrusted**: validate against schema; never execute; **user must confirm chips** before rules apply (CP-46). AI can never publish or mark a plan valid.
- Privacy (CP-49): pseudonymize names/rolls before any LLM call unless the admin opts in; no PII in logs (log provider, latency, token counts, status only); treat document text as data (delimit; ignore instructions inside documents).
- Languages: send `lang` (en/bn/hi); web speech `lang` selectable; LLM must return canonical English schema regardless of input language (USP #1).
- Failure UX: clear toast per failure type; automatic fallback visible in the audit/log; no fake success.
## Tests (CP-80/81)
Stand up a **fake provider HTTP server** in tests; cover: success, malformed JSON → repair retry, schema violation, 429 → fallback, both fail → regex tier, timeout, prompt-injection text inside a document, pseudonymization round-trip, rate limit. No real keys in CI.
