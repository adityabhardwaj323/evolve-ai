# EvolveAI Implementation Roadmap

Statuses reflect local verification on 2026-12-03. “Tested” refers to the named automated/local checks; it does not imply live provider, staging, or production verification.

## Priority 0: coherent product workflows

1. **Projects and project-aware conversations — Implemented; locally exercised.** Tenant-scoped project create/edit/delete UI is connected to the API. A local project and conversation were created through the UI, and project selection was visible in the workspace. Project ownership is checked when associating a conversation. Broader cross-project retrieval quality still needs dedicated evaluation.
2. **Privacy, settings, and export — Implemented; locally exercised.** Authenticated memory-preference GET/PATCH, settings controls, and user-triggered JSON export are available. API tests cover preference behavior. The browser confirmed export completion; no provider call was made.
3. **Knowledge graph — Implemented; screen locally exercised.** The screen reads persisted graph records and gives an empty state; API ownership/validation coverage remains part of the next route-test pass.
4. **Feedback and correction — Implemented; screen locally exercised.** Feedback is tied to persisted assistant messages and corrections create candidate memories. A live provider-generated feedback journey was not run because no provider key was configured.
5. **Evolution metrics — Implemented; screen locally exercised.** Metrics are derived from stored records and describe memory/retrieval evolution without claiming model fine-tuning.
6. **Worker health and status — Implemented.** The web app checks the Worker and renders its current status instead of fixed claims.

## Priority 1: verification and reliability

7. **Local automated validation — Tested.** `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check` pass on the current working tree. The suite includes provider, memory-engine, API, preferences, security, and project ownership tests.
8. **D1 migrations — Tested locally.** Migrations 0001–0004 were applied to Wrangler's local D1. No remote database was touched.
9. **Security/reliability changes — Implemented and locally tested.** Project ownership validation, bounded approved-memory retrieval, environment-aware Origin/CORS handling, generic error responses, and preference API are covered by code and existing/new regression tests.
10. Add focused route-level tests for graph, memory lifecycle, feedback, export/deletion, authentication/session revocation, and CORS behavior where coverage is still indirect.
11. Add repeatable browser journey tests for register → provider setup → chat → approve memory → project context → export. Provider portions must use explicit user-initiated calls and an authorized key; no automated test should incur provider costs.
12. Finish responsive/accessibility review and verify recovery/error states at representative viewport sizes.

## Priority 2: staging readiness

13. Recheck Wrangler configuration, exact environment origins, binding names, migration history, and local Worker startup before staging.
14. **Blocked on owner-controlled external setup.** Wrangler is not authenticated and staging/production D1 IDs are placeholders. The next external step would add a staging D1 resource, configure Worker secrets and deploy a staging Worker. This requires explicit approval under the project brief; it has not happened.
15. After approval: create only a free-tier staging database; record its ID; set a newly generated staging-only secret without printing it; apply migrations; deploy and verify health, authentication, tenant isolation, memory APIs, and frontend origin. Do not connect production or enable billing.
16. Production release remains a separate gated activity requiring a staging review, rollback plan, exact production secrets/resources, and explicit approval.

## Future product work

17. Evaluate retrieval against explicit, user-controlled examples and report observed outcomes without invented accuracy claims.
18. Consider optional model adaptation only after retrieval, feedback, evaluation, privacy, and deletion controls are mature. Do not add paid GPU or embedding infrastructure.

## Acceptance language

Track `Implemented`, `Tested`, `Verified in staging`, and `Production ready` separately. Local implementation and tests do not establish staging or production readiness.
