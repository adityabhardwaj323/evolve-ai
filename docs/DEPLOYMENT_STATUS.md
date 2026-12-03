# EvolveAI Deployment Status

Last checked: 2026-12-03 (Asia/Calcutta)

## Current state

- Worker configuration: `workers/api/wrangler.toml`.
- Wrangler version: 3.114.17; current Cloudflare CLI session is not authenticated.
- Compatibility date: 2024-12-01; `nodejs_compat` enabled.
- D1 binding: `DB`; migrations `0001`–`0006` are under `workers/api/migrations`.
- Staging and production IDs remain placeholders. Their intended names differ, but real remote isolation cannot be verified until separate databases are created.
- CORS/CSRF use configured origins in deployed environments; development origins are permitted only under development/test. CSP varies by environment.
- Worker secrets required: `ENCRYPTION_SECRET` and `SESSION_SECRET`. Values must be configured via Wrangler secrets and must never appear in source/docs/logs. The local-only development secret is ignored by Git.
- Owner-only admin page access is configured with `ADMIN_USER_IDS`, a comma-separated list of authenticated account IDs. Do not use an email address as the authorization identity.
- No platform provider key has been configured. The owner console can store keys and chat now uses enabled platform keys as a fallback when users have no key for the provider. There is no EvolveAI token cap; provider billing and provider-side limits apply. No live provider request was made.
- No frontend hosting configuration or deployed origin was verified.

## Checks completed

- `npm test`: passed (provider 15; memory engine 8; Worker security 27 assertions; Worker API 22).
- `npm run typecheck`: passed.
- `npm run build`: passed.
- Local Wrangler D1 migrations 0001–0006 applied successfully; 0005 adds throttled recent activity and 0006 adds encrypted platform-key storage.
- Local browser workflows inspected; no live provider request was made.
- `wrangler whoami`: unauthenticated. No login attempted.
- No remote resources, secrets, migrations, or deployments were created or changed.

## Blockers and sequence

1. Sign in to the intended Cloudflare account. This step only establishes account access; it does not create project resources.
2. Review the final staging configuration and confirm free-tier use and separate staging/production databases.
3. **Owner approval is required before the next add/attach step:** create the staging D1 database, attach its ID to staging config, configure staging-only Worker secrets, and deploy the staging Worker. No such change has been made.
4. Apply migrations to staging and verify health, auth, tenant isolation, memory APIs, exact origins, and logs.
5. Configure a free frontend host and its exact origin only after staging is verified.
6. Treat production as a separate release requiring explicit approval, its own resources/secrets, staging sign-off, and a rollback plan.

No paid services or billing were enabled.
