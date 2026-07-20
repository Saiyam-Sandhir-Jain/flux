# Contributing to Flux

This is a solo pre-release project right now, but it's structured to
take outside contributions cleanly. If you're picking this up — future
me, another person, or another AI session — start here.

## Before touching code

Read [`docs/PROJECT.md`](docs/PROJECT.md) first. It explains *why* the
node catalog, connection rules, and executor are shaped the way they
are — several things that look like they could be simplified are that
way on purpose, and the doc says why.

## Local setup

See the root [`README.md`](README.md#running-locally).

## Branch & commit conventions

- Branch off `main`: `feature/<short-name>`, `fix/<short-name>`.
- Commit messages: short imperative subject line, wrapped body if the
  *why* isn't obvious from the diff. `type: subject` prefixes used so
  far — `feat`, `fix`, `chore`, `docs`, `refactor` — matching
  `git log` on this repo.
- Keep commits scoped to one logical change. A commit that touches the
  node catalog and unrelated CI config at once makes `git blame` less
  useful for both.

## Adding a node

Covered in [`docs/PROJECT.md`](docs/PROJECT.md#8-how-to-add-a-node) and
the header comment in `frontend/src/nodes/definitions/index.js` — that
comment is the source of truth since it can't drift from the code next
to it.

## Pull requests

1. `npm run build` (frontend) must pass — CI checks this.
2. Describe *why*, not just *what*, especially for anything touching
   `utils/executor.js`, `ui.js`'s `isValidConnection`, or the
   cardinality rules in `nodes/definitions/shared.js` — those three
   are where a subtle bug becomes silent data corruption instead of a
   visible error (see `docs/PROJECT.md` §4).
3. One reviewer approval before merge (once there's more than one
   contributor — currently self-merged after CI is green).

## Reporting bugs / requesting features

Open a GitHub issue. Use the existing labels (`bug`, `enhancement`,
`docs`, `good-first-issue`) if one fits.
