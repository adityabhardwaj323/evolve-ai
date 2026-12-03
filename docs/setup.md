# EvolveAI Setup & Local Development Guide

## Prerequisites
- Node.js v20+ (tested on v22)
- npm v10+

## 1. Installation
Clone the repository and install dependencies across workspaces:
```bash
npm install
```

## 2. Environment Setup
For the frontend, copy the sample variable into the Vite app's env file:
```bash
cp .env.example apps/web/.env.local
```

For local Worker secrets, create `workers/api/.dev.vars` (ignored by Git) and set `ENCRYPTION_SECRET` to 32 random bytes encoded as 64 hexadecimal characters. Generate one locally; never reuse a key from another environment. The app uses opaque random sessions and does not require `SESSION_SECRET`.

To enable the owner-only Admin console in a local environment, set `ADMIN_USER_IDS` to the authenticated account ID(s), comma-separated, in `workers/api/.dev.vars`. Do not use an email address as the authorization identity. Provider keys for BYOK are added by each user under **Settings → Bring your own API key**. Owner-managed platform keys can be stored in **Admin console** and are used for signed-in users who have not connected their own key for that provider. Platform requests are billed to the owner's provider account with no EvolveAI token cap.

## 3. Running Locally
Run the web application:
```bash
npm run dev:web
```

Run the Cloudflare Workers API locally (requires local D1 SQLite emulation):
```bash
npm run dev:api
```
Apply local D1 migrations with Wrangler before first use:
```bash
npx wrangler d1 migrations apply DB --local --config workers/api/wrangler.toml
```

## 4. Verification
Run typechecks and builds across all workspaces:
```bash
npm run typecheck
npm run build
```
