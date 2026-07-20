# Flux — frontend

React + Vite + Tailwind + React Flow. See the repo root
[`README.md`](../README.md) for the full picture and
[`docs/PROJECT.md`](../docs/PROJECT.md) for design rationale.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the Vite dev server on `http://localhost:3000` |
| `npm run build` | Production build to `build/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run tests (Vitest) |

## Env vars

Vite only inlines vars prefixed `VITE_`. See `.env.example` at the repo
root. Copy to `frontend/.env.local` for local overrides (git-ignored).

## Notes for contributors

- Several files use a `.js` extension but contain JSX (`App.js`,
  `ui.js`, `toolbar.js`, etc.) — a holdover from before the Vite
  migration. `vite.config.js` tells esbuild to parse `.js` as JSX, so
  this works, but new files should use `.jsx` going forward.
- `reactflow/dist/style.css` is imported before `index.css` in
  `main.jsx` — that order matters, see the comment there.
