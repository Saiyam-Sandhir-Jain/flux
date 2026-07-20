# Changelog

Format loosely follows [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0-pre.1] — pre-release

### Added
- Visual pipeline editor: 11 node types across 5 categories (Input/Output,
  Organize, Transform, Annotate, Optimize) — full catalog in `docs/PROJECT.md` §3.
- Client-side execution engine (`utils/executor.js`) — topological run
  order, per-node parallel/sequential dispatch, warning/error policy
  that never fails a whole batch on one bad item.
- Connection-cardinality rules that make the original graph-corruption
  bug (two sources fanning into one 1:1 node) impossible to draw.
- Backend DAG/cycle validation endpoint (`POST /pipelines/parse`).
- Light/dark theme with a serif/sans title swap at the slider midpoint.

### Changed
- Rebranded from "Pipeline Builder" (technical-assessment working title)
  to **Flux**.
- Migrated the frontend build tool from Create React App (`react-scripts`)
  to **Vite** — removes every deprecated-package warning `react-scripts`
  was pulling in transitively (`stable`, several `@babel/plugin-proposal-*`
  packages, `rollup-plugin-terser`, `w3c-hr-time`, `sourcemap-codec`,
  `workbox-cacheable-response`, `svgo@1.x`).

### Planned
- Supabase-backed accounts and saved pipelines — see `docs/SUPABASE.md`.
- Deploy pipeline to Vercel via GitHub Actions — see `docs/DEPLOY.md`.
