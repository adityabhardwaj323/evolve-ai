# EvolveAI Implementation Roadmap

Statuses reflect local verification on 2026-12-03. “Tested” refers to the named automated/local checks; it does not imply live provider, staging, or production verification.

## Priority 0: coherent product workflows

1. **Projects and project-aware conversations — Implemented; locally exercised.** Tenant-scoped project create/edit/delete UI is connected to the API. A local project and conversation were created through the UI, and project selection was visible in the workspace. Project ownership is checked when associating a conversation. Broader cross-project retrieval quality still needs dedicated evaluation.
2. **Privacy, settings, and export — Implemented; locally exercised.** Authenticated memory-preference GET/PATCH, settings controls, and user-triggered JSON export are available. API tests cover preference behavior. The browser confirmed export completion; no provider call was made.
3. **Knowledge graph — Implemented; screen locally exercised.** The screen reads persisted graph records and gives an empty state; API ownership/validation coverage remains part of the next route-test pass.
4. **Feedback and correction — Implemented; screen locally exercised.** Feedback is tied to persisted assistant messages and corrections create candidate memories. A live provider-generated feedback journey was not run because no provider key was configured.
5. **Evolution metrics — Implemented; screen locally exercised.** Metrics are derived from stored records and describe memory/retrieval evolution without claiming model fine-tuning.
6. **Worker health and status — Implemented.** The web app checks the Worker and renders its current status instead of fixed claims.
7. **Admin overview — Implemented; locally tested.** The allowlisted owner can see registered users, emails, request/token totals, and the count active in the last 15 minutes. Access is bound to authenticated user IDs, not unverified email strings. Set `ADMIN_USER_IDS` in Worker configuration before use in another environment.
8. **Public landing and Settings — Implemented; locally inspected.** Signed-out visitors see a feature overview with account access. Authenticated users manage BYOK keys, memory preferences, and exports from Settings; the main navigation no longer dedicates a top-level item to key setup.
9. **Platform provider access — Implemented locally.** The owner can store encrypted provider keys in Admin. Authenticated chat requests use an enabled platform key when that user has no key for the selected provider; a user's own key takes priority. There is no EvolveAI token cap, and provider charges/limits apply to the owner's account. No live provider request was made because no platform key was configured.

## Priority 1: verification and reliability

10. **Local automated validation — Tested.** `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check` pass on the current working tree. The suite includes provider, memory-engine, API, preferences, admin authorization, security, and project ownership tests.
11. **D1 migrations — Tested locally.** Migrations 0001–0006 were applied to Wrangler's local D1. No remote database was touched.
12. **Security/reliability changes — Implemented and locally tested.** Project ownership validation, bounded approved-memory retrieval, environment-aware Origin/CORS handling, generic error responses, preferences, and owner-only admin data are covered by code and regression tests.
13. Add focused route-level tests for graph, memory lifecycle, feedback, export/deletion, session revocation, and CORS behavior where coverage is still indirect.
14. Add repeatable browser journey tests for register → provider setup → chat → approve memory → project context → export. Provider portions must use explicit user-initiated calls and an authorized key; no automated test should incur provider costs.
15. Finish responsive/accessibility review and verify recovery/error states at representative viewport sizes.

## Priority 2: staging readiness

16. Recheck Wrangler configuration, exact environment origins, binding names, migration history, and local Worker startup before staging.
17. **Staging deployment — Deployed; partially verified.** Wrangler is authorized with scoped access. A free-tier D1 database, staging Worker, and Pages app are live; migrations 0001–0006 are applied, Worker health is healthy, and the Pages root returns HTTP 200. No provider key or production resource was added.
18. **Owner setup pending.** Register at the staging URL, then configure the account ID in `ADMIN_USER_IDS` so the owner-only Admin console is available. Add platform provider keys in Admin only when ready to pay for shared provider usage.
19. Finish route/auth/tenant-isolation checks and responsive review on staging. No live provider call has been made.
20. Production release remains a separate gated activity requiring staging sign-off, production-only resources/secrets, and a rollback plan.

## Future product work

17. Evaluate retrieval against explicit, user-controlled examples and report observed outcomes without invented accuracy claims.
18. Consider optional model adaptation only after retrieval, feedback, evaluation, privacy, and deletion controls are mature. Do not add paid GPU or embedding infrastructure.

## Acceptance language

Track `Implemented`, `Tested`, `Verified in staging`, and `Production ready` separately. Local implementation and tests do not establish staging or production readiness.
