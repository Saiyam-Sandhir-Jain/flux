# Deployment

## Frontend → Vercel

The frontend is a static Vite build (`frontend/`), deployed as its own
Vercel project rooted at that subfolder.

### One-time setup

1. `npm install --global vercel`
2. `cd frontend && vercel link` — creates the Vercel project, choose
   "Vite" as the framework preset (already pinned in `frontend/vercel.json`
   as a backstop).
3. `vercel env add VITE_API_URL production` (and any `VITE_SUPABASE_*`
   vars once those exist — see `docs/SUPABASE.md`).
4. Get the three CI secrets and add them under repo Settings → Secrets
   and variables → Actions:
   - `VERCEL_TOKEN` — https://vercel.com/account/tokens
   - `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` — written to
     `frontend/.vercel/project.json` after step 2.

### Ongoing

`.github/workflows/deploy.yml` runs after `.github/workflows/ci.yml`
succeeds on `main`, and deploys the prebuilt output with the Vercel CLI.
Every PR still gets Vercel's own preview-deployment comment if the
project is connected to the repo in the Vercel dashboard (Project
Settings → Git) — that path is independent of the Action and covers
preview URLs; the Action's job is the production deploy gated on CI.

## Backend

Not deployed yet. FastAPI + Uvicorn, so any container host works
(Render/Fly/Railway/a Vercel Python function). Deferred until the
Supabase-backed endpoints in `docs/SUPABASE.md` exist — no point
deploying a backend that only does DAG-validation the frontend could
also do.
