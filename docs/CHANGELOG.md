# Changelog

## 2026-12-03

- Added authenticated memory-preference APIs and Settings controls.
- Added Projects CRUD workflows, project-aware conversation selection, and ownership validation when linking projects to conversations.
- Connected knowledge graph, feedback/correction, and evolution views to persisted records and made metrics record-based.
- Added a Worker health status check and removed misleading fixed UI claims.
- Added an owner-only admin overview with registered-user emails, request/token totals, and 15-minute activity count, gated by authenticated user ID.
- Added local D1 migration 0005 for throttled last-seen tracking. The local owner allowlist remains in ignored Worker vars and is not committed.
- Replaced the sign-in-only screen with a public feature landing page containing account access, provider overview, product capabilities, privacy explanation, and setup steps.
- Added encrypted owner-managed platform keys (migration 0006) and shared chat routing as a fallback when a user has no key for a provider. Users' own keys take priority; provider usage is billed to the owner when shared keys are used.
- Moved user BYOK key management into Settings alongside memory privacy controls and export; removed the separate top-level key navigation item.
- Deployed the staging Worker and Pages frontend to the owner's Cloudflare account, created the APAC staging D1 database, applied migrations 0001–0006, and stored a generated staging-only `ENCRYPTION_SECRET`.
- Bounded memory retrieval to approved, active, non-expired records with project scope; tightened environment-specific Origin/CORS behavior and error/log handling.
- Added preferences and cross-tenant project-link regression tests; included memory-engine tests in the root `npm test` command.
- Updated setup, audit, security, roadmap, and deployment documentation to match current implementation and verification limits.
- Local verification passed: `npm test`, `npm run typecheck`, `npm run build`, `git diff --check`, local D1 migrations 0001–0006, and selected browser workflows.
- No live provider calls or remote Cloudflare resources/migrations/deployments were performed.
