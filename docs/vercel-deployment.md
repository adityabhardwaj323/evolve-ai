# Deploy EvolveAI with Vercel

EvolveAI is deployed as two services: the React/Vite web app runs on Vercel, and the API stays on Cloudflare Workers because it depends on Cloudflare D1. Deploy each service separately and point the web app at the public Worker URL.

## Deploy the web app

1. Import this repository into Vercel and keep the project root at the repository root. The root `vercel.json` builds the npm workspaces and publishes `apps/web/dist`; it also routes client-side paths to the Vite entry point.
2. Add the `VITE_API_URL` environment variable to the Vercel project. Set it to the deployed API origin, for example `https://evolve-ai-api-production.<your-worker-subdomain>.workers.dev` (no trailing slash).
3. Deploy. Set the same variable for Preview and Production, or use a separate API origin for Preview if you have a staging Worker.

`VITE_API_URL` is embedded in the client bundle at build time. Redeploy after changing it.

## Configure the API

In the Cloudflare Worker production environment, set `CLIENT_ORIGIN` to the exact Vercel origin, such as `https://your-project.vercel.app` or your custom domain. The API uses this value for CORS, CSRF origin checks, and its Content Security Policy. If Preview deployments need API access, configure an appropriate separate staging Worker and set its `CLIENT_ORIGIN` to the exact Preview hostname; the API currently accepts one configured client origin per environment.

Keep the production D1 database binding and `ENCRYPTION_SECRET` configured on the Worker. Set secrets with Wrangler, not in Vercel or committed files. Existing Cloudflare production placeholders in `workers/api/wrangler.toml` must be replaced with your actual resource identifiers before deploying that Worker.

## Local development

Keep using `npm run dev:web` and `npm run dev:api`. Leave `VITE_API_URL` unset during local development: the frontend uses the hostname from its browser address for the API, which supports both localhost and LAN access. The development Worker listens on all interfaces; development CORS and CSRF checks allow localhost and private LAN origins on port 5173 only. Production still requires an explicit `VITE_API_URL` and exact `CLIENT_ORIGIN`.
