# Changelog

## 2026-12-03

- Added authenticated memory-preference APIs and Settings controls.
- Added Projects CRUD workflows, project-aware conversation selection, and ownership validation when linking projects to conversations.
- Connected knowledge graph, feedback/correction, and evolution views to persisted records and made metrics record-based.
- Added a Worker health status check and removed misleading fixed UI claims.
- Bounded memory retrieval to approved, active, non-expired records with project scope; tightened environment-specific Origin/CORS behavior and error/log handling.
- Added preferences and cross-tenant project-link regression tests; included memory-engine tests in the root `npm test` command.
- Updated setup, audit, security, roadmap, and deployment documentation to match current implementation and verification limits.
- Local verification passed: `npm test`, `npm run typecheck`, `npm run build`, `git diff --check`, local D1 migrations 0001–0004, and selected browser workflows.
- No live provider calls or remote Cloudflare resources/migrations/deployments were performed.
