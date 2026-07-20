# Supabase — setup & plan

Current status: **not wired up yet.** This documents the target setup so
the pre-release ships with the right env vars and dependency already in
place, and so picking this up later (any session, human or AI) starts
from a plan instead of a blank page.

## Why Supabase

Postgres (so pipeline/run history has a real relational shape later) +
built-in auth (email/password + OAuth) without standing up a separate
auth service. `pdf-lib`/Canvas processing stays entirely client-side per
`docs/PROJECT.md` §1 — Supabase is for *accounts and saved pipelines*,
not file processing.

## 1. Create the project

1. https://supabase.com/dashboard → New project.
2. Note the project URL and the two API keys (Settings → API):
   `anon` (public) and `service_role` (secret, server-only).
3. Settings → Database → connection string → copy the pooled
   `DATABASE_URL` (use the pooler, not the direct connection, since the
   backend will run on a serverless-ish host).

## 2. Env vars

Fill `.env.example` → real `.env` files, never commit them:

| Var | Where | Used by |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `frontend/.env.local` | browser client, anon key only |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` | `backend/.env` | server-side client / ORM |

The service-role key bypasses Row Level Security — it must never reach
the frontend bundle. Only `VITE_`-prefixed vars are inlined into the
Vite build; that prefix boundary is the enforcement mechanism.

## 3. Planned schema (not yet created)

```sql
-- users are managed by Supabase Auth (auth.users) — no custom table needed
create table public.pipelines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  name text not null,
  graph jsonb not null,        -- { nodes, edges } as sent to /pipelines/parse today
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.pipelines enable row level security;

create policy "users manage their own pipelines"
  on public.pipelines for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

## 4. Planned integration points

- **Frontend**: `@supabase/supabase-js` client in a new `src/lib/supabaseClient.js`,
  a login/signup panel, and a "Save pipeline" action in `toolbar.js` next
  to the existing Run/Submit buttons in `App.js`.
- **Backend**: `backend/main.py` gains an auth dependency (verify the
  Supabase JWT from the `Authorization` header) and `GET/POST
  /pipelines` endpoints backed by the table above, using the
  `supabase-py` client already in `requirements.txt`.
- **CORS**: `main.py`'s `allow_origins=["*"]` gets scoped to
  `ALLOWED_ORIGINS` from env once there's a real deployed frontend origin
  to allow (see `.env.example`).

## 5. Why this isn't done yet

Auth/persistence is explicitly out of scope for this pre-release — see
`docs/PROJECT.md` §7 (deferred work) and `steps.md` Day 4. Landing it
half-finished (a login button that doesn't save anything) is worse than
documenting the plan and shipping the pipeline editor, which is the part
that's actually finished.
