# continuity.md

Read this first if you're an AI session (or a human) picking this
project back up without the context that was live during the last
session. Keep this file updated at the end of any session that changes
something non-trivial — it's the handoff note, not a changelog (that's
`CHANGELOG.md`) and not the design doc (that's `docs/PROJECT.md`).

---

## What this project is, in one paragraph

Flux: a visual, node-based editor for document/image processing
(merge, split, compress, crop, watermark, convert), built on React Flow
+ Zustand on the frontend and a small FastAPI backend that only
validates pipeline shape (DAG/cycle check) — it does not process any
files. Processing is entirely client-side via pdf-lib + Canvas. Read
`docs/PROJECT.md` before changing anything in `frontend/src/nodes/`,
`frontend/src/utils/executor.js`, or `frontend/src/ui.js`'s connection
validation — the shape of those files is load-bearing, not incidental.

## Where things actually stand (as of this session)

- **Core pipeline editor: done.** 11 node types, connection-cardinality
  guardrails, executor, theming. This is the part that works end to end.
- **Rebrand: done.** Was "Pipeline Builder" (technical-assessment
  working title), now "Flux" everywhere — header, manifest, README,
  package names.
- **Build tooling: migrated CRA → Vite.** This was the fix for the
  deprecated-package warnings on `npm install` (they were transitive
  from `react-scripts`, not from anything in the project's own
  `package.json`). Verified working: `npm install` (no more warnings
  from the original list), `npm run build` (produces a real bundle).
  One residual note: several source files keep a `.js` extension while
  containing JSX (`App.js`, `ui.js`, `toolbar.js`, etc.) — pre-existing
  from before the migration, handled via `vite.config.js`'s esbuild JSX
  loader override rather than a mass rename. New files should use `.jsx`.
- **Auth/persistence: planned, not built.** See `docs/SUPABASE.md` for
  the full plan — target schema, env vars, which files gain which code.
  Nothing in `backend/main.py` or the frontend imports Supabase yet;
  `supabase-py` is pinned in `requirements.txt` ahead of need only.
- **Issue/PR templates: done.** Four issue forms under
  `.github/ISSUE_TEMPLATE/` (bug report, feature request, feedback,
  review request) plus a chooser `config.yml` and
  `.github/PULL_REQUEST_TEMPLATE.md`. The Discussions link in
  `config.yml` has a placeholder username — fix it if/when Discussions
  gets enabled (repo Settings → Features).
- **CI/CD: workflow files exist, not yet activated.** `.github/workflows/
  ci.yml` and `deploy.yml` are written per `steps.md` Day 3, but the
  Vercel side (project link, three repo secrets) needs a human to run
  `vercel link` once — an AI session can't complete that step.
- **Git history: not created yet as of this handoff.** `steps.md` has
  the exact 4-day plan (commands, commit messages, file/line refs) for
  turning this working tree into a real, staged repo history. If you're
  continuing that plan, check which day's commits actually landed
  (`git log --oneline`) before assuming where it left off — update this
  file's "Where things actually stand" section once you know.

## Known rough edges (not bugs, just not done)

- No test suite yet. `vitest`/`@testing-library/*` are devDependencies,
  installed, unused. `backend/requirements.txt` has no `pytest` yet —
  add it when there's real logic (post-Supabase) worth testing; testing
  `/pipelines/parse`'s DAG check now would be reasonable low-effort
  first coverage if you want to start earlier.
- No Web Worker pool — large batches block the main thread during
  processing. Noted as deferred in `docs/PROJECT.md` §5/§7, not
  forgotten.
- `backend/main.py`'s CORS is wide open (`allow_origins=["*"]`) — fine
  for local dev, needs scoping to `ALLOWED_ORIGINS` (already in
  `.env.example`) before any real deploy of the backend, which itself
  hasn't happened yet (see `docs/DEPLOY.md` — "Backend" section).

## If you're an AI session continuing this work

- Don't re-derive the design rationale from the code — it's already
  written down in `docs/PROJECT.md`, and it explains several
  non-obvious choices (why 11 node types and not 21, why cardinality
  rules live on the connection instead of just in the node, why cycles
  are a run-time check instead of a drag-time one). Skimming the code
  without reading that doc first will make you propose "simplifications"
  that were already considered and rejected for a reason.
- Before adding a dependency, check whether it's already pinned-ahead-
  of-need in `requirements.txt` or `package.json` (Supabase is the
  current example of this pattern).
- Before touching `.js` files that contain JSX, know that's intentional
  legacy from the Vite migration, not an oversight — see
  `frontend/README.md`'s "Notes for contributors".
- Update this file before your session ends if you changed what's true
  in the "Where things actually stand" section above.
