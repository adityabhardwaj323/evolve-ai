# EvolveAI Deployment Status

Last checked: 2026-12-03 (Asia/Calcutta)

## Current state

- Worker configuration: `workers/api/wrangler.toml`.
- Wrangler version: 3.114.17; authenticated to the Cloudflare account with account read, user read, Worker write, D1 write, Pages write, and background access scopes.
- Compatibility date: 2024-12-01; `nodejs_compat` enabled.
- D1 binding: `DB`; migrations `0001`–`0006` are under `workers/api/migrations`.
- Staging D1 database `evolve-ai-db-staging` is created in APAC and migrations 0001–0006 are applied. Production database remains uncreated.
- Staging Worker: `https://evolve-ai-api-staging.adityabhardwaj785099.workers.dev`.
- Staging Pages app: `https://evolve-ai-staging.pages.dev` (deployment preview: `https://328d50fe.evolve-ai-staging.pages.dev`).
- CORS/CSRF use configured origins in deployed environments; development origins are permitted only under development/test. CSP varies by environment.
- Worker secrets required: `ENCRYPTION_SECRET` and `SESSION_SECRET`. Values must be configured via Wrangler secrets and must never appear in source/docs/logs. The local-only development secret is ignored by Git.
- Owner-only admin page access is configured with `ADMIN_USER_IDS`, a comma-separated list of authenticated account IDs. Do not use an email address as the authorization identity.
- `ENCRYPTION_SECRET` is set as a staging Worker secret. No provider key has been configured.
- `ADMIN_USER_IDS` is not yet set in staging. The owner must register at the staging site first; then their authenticated account ID can be allowlisted so the owner-only Admin console appears.
- No production Worker, database, Pages site, or secrets were created.

## Checks completed

- `npm test`: passed (provider 15; memory engine 8; Worker security 27 assertions; Worker API 22).
- `npm run typecheck`: passed.
- `npm run build`: passed.
- Local Wrangler D1 migrations 0001–0006 applied successfully; remote staging migrations 0001–0006 also passed.
- Staging Worker `/health` returned `healthy`; staging Pages root returned HTTP 200.
- Staging frontend was built with the staging Worker API URL. Platform and BYOK provider calls were not tested because no provider key was configured.
- Local browser workflows inspected; no live provider request was made.
- `wrangler whoami`: unauthenticated. No login attempted.
- No remote resources, secrets, migrations, or deployments were created or changed.

## Blockers and sequence

1. Owner action: register/sign in at `https://evolve-ai-staging.pages.dev` using the admin email. Do not send the password in chat.
2. After registration, add that authenticated account ID to the staging Worker `ADMIN_USER_IDS` variable; verify the Admin console and user listing.
3. Add platform provider keys in Admin if shared chat should be enabled. These requests are billed to the owner's provider account.
4. Continue route/auth/tenant-isolation verification on staging. No live provider request has been made.
5. Treat production as a separate release requiring its own database/secrets, staging sign-off, and rollback plan.

No paid services or billing were enabled.
