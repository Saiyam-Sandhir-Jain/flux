# Flux

> A visual, node-based pipeline editor for document & image processing —
> merge, split, compress, crop, watermark, convert — as a graph you wire
> together instead of a page of single-purpose buttons.

**Status:** pre-release (`v0.1.0-pre.1`). Core pipeline editor and
client-side processing are done; accounts/persistence are planned, not
built — see [`docs/SUPABASE.md`](docs/SUPABASE.md).

Made with ❤️ by [Saiyam Jain](https://portfolio-website-delta-lilac-49.vercel.app/).

---

## What it is

Drag nodes onto a canvas, wire them together, run the whole chain on one
file or a batch at once. Most processing runs entirely client-side
(`pdf-lib` + Canvas) — nothing is uploaded anywhere unless a node
explicitly needs a server, and none do yet.

Full design rationale, the node catalog, and the connection-validation
rules that make malformed pipelines impossible to draw live in
[`docs/PROJECT.md`](docs/PROJECT.md) — read that before making changes,
not just this file.

## Repo layout

```
frontend/   React + Vite + Tailwind + React Flow — the editor itself
backend/    FastAPI — pipeline shape validation (DAG / cycle check)
docs/       design doc, Supabase plan, deploy notes
```

## Running locally

### Frontend

```bash
cd frontend
npm install
cp ../.env.example .env.local   # then trim to just the VITE_ vars you need
npm run dev                      # http://localhost:3000
```

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Flow, Zustand, pdf-lib, JSZip
- **Backend:** FastAPI, Pydantic
- **Planned:** Supabase (Postgres + Auth) — see [`docs/SUPABASE.md`](docs/SUPABASE.md)
- **Deploy:** Vercel (frontend) via GitHub Actions — see [`docs/DEPLOY.md`](docs/DEPLOY.md)

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

MIT — see [`LICENSE`](LICENSE).
