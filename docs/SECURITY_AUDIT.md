# EvolveAI Security Audit

Audit date: 2026-12-03. This is a source review plus local automated checks, not a penetration test or staging assessment.

## Findings and status

| Severity | Finding | Status |
|---|---|---|
| High | Staging and production D1 identifiers are placeholders, with no authenticated Cloudflare session. | Open deployment blocker. No remote resources or deployment were touched. |
| Medium | The browser API helper retains the opaque session bearer in `sessionStorage` as well as using the HttpOnly cookie. | Open hardening item: assess cookie-only auth and cross-origin behavior while preserving CSRF protections. |
| Medium | Coverage is incomplete for graph, memory lifecycle, feedback, export/deletion, session revocation, and browser journeys. | Open verification work; existing routes/security controls remain covered only in part. |
| Low | Large `App.tsx` and some broad API/D1 types increase maintenance risk. | Technical debt, not a currently demonstrated exploit. |
| Low | Retrieval relevance has no evaluation corpus or measured quality. | Open product evaluation task; no accuracy claims are made. |

## Controls observed

- Password hashing uses PBKDF2/HMAC-SHA-256 with per-user salt and stored algorithm/iteration metadata.
- Opaque sessions are stored as token hashes; authenticated routes derive user identity from middleware.
- BYOK credentials are encrypted server-side with AES-GCM and HKDF-derived keys, per-record IVs, and user/credential-bound additional authenticated data.
- Provider credentials are selected for the authenticated user and decrypted server-side.
- Reviewed SQL uses parameter binding and ownership predicates on user-owned data.
- CSRF middleware validates Origin/Referer for state-changing requests and blocks cookie-authenticated writes with no origin metadata.
- CORS/CSRF allow development origins only in development/test; configured application origins are environment-specific. Streaming response CORS uses the same allowlist.
- Retrieved memory is bounded, limited to approved active non-expired records and scoped to user/project. It is serialized as untrusted context; prompt-injection boundary tests exist.
- Project IDs are ownership-checked when attaching conversations. Feedback corrections are filtered for secrets and create candidates rather than approving memories.
- Client errors are generic while server diagnostics are redacted. Security headers and environment-conditioned CSP are configured.
- Admin routes expose user emails only to authenticated account IDs explicitly listed in `ADMIN_USER_IDS`; overview responses are `private, no-store`. Email-only authorization is intentionally not used because the app does not verify email ownership.
- Platform provider credentials are encrypted with the existing AES-GCM/HKDF helper using a platform-specific AAD identity; admin list responses contain masks only. Authenticated users can use enabled platform keys as a fallback; their own provider key takes priority.

## Test evidence

`npm test` passed locally: 15 provider SDK tests, 8 memory-engine tests, 27 security assertions, and 22 Worker API tests. `npm run typecheck`, `npm run build`, and `git diff --check` also passed. These checks do not establish live provider correctness, remote D1 behavior, browser penetration resistance, or staging/production configuration.

## Follow-up

1. Add route-specific cross-tenant tests for graph, lifecycle, feedback, export/deletion, and session revocation.
2. Review whether the frontend bearer token can be removed from `sessionStorage` without breaking supported deployment origins.
3. Complete a responsive/accessibility and browser journey pass.
4. Review exact deployed origins and secrets only after staging resources are explicitly approved and provisioned.
