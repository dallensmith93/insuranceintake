# Autonomous Insurance Intake & Claims Triage (MVP)

Vertical AI workflow for **intake quality**, **structured extraction**, **smart follow-ups**, and **preparatory triage**. This is **not** claim approval or legal adjudication — human reviewers own final routing and decisions.

## Quick start

```bash
cd insuranceintake
pnpm install
pnpm --filter @aii/shared build
pnpm --filter @aii/api exec prisma db push
pnpm dev
```

- **App:** http://localhost:5173  
- **API:** http://localhost:3001 (Vite dev **and** `vite preview` proxy `/api` to the API)

### “Start a claim” does nothing / network error

1. Run **`pnpm dev` from the repo root** (starts **both** API and web). Running only the web app leaves nothing listening on port 3001, so intake cannot start.  
2. If you use **`vite preview`**, keep the API running on port 3001 (preview proxies `/api` the same way as dev).  
3. If you set **`VITE_API_BASE_URL`** so the browser calls the API directly, ensure that URL is reachable and allowed by API CORS (`localhost` / `127.0.0.1` are allowed automatically in dev).

### Environment (`apps/api/.env`)

Copy from `apps/api/.env.example` if needed. Defaults use SQLite at `apps/api/dev.db`.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Prisma connection (default `file:./dev.db`) |
| `PORT` | API port (default `3001`) |
| `CORS_ORIGIN` | Allowed browser origin (default `http://localhost:5173`) |
| `OPENAI_API_KEY` | Optional — enables GPT-backed extraction/triage |
| `UPLOAD_DIR` | Optional — file storage root (default `apps/api/uploads`) |

Without `OPENAI_API_KEY`, extraction and triage use **deterministic heuristics** so the app stays fully demoable.

### Web (`apps/web/.env`)

See `apps/web/.env.example`. Optional:

| Variable | Purpose |
|----------|---------|
| `VITE_INTERNAL_PIN` | If set, `/internal` asks for this PIN once per browser session (demo gate only; not secure for production). |

## Monorepo layout

| Package | Role |
|---------|------|
| `apps/web` | React + Vite + Tailwind claimant & reviewer UI |
| `apps/api` | Hono REST API, Prisma, uploads, extraction & triage |
| `packages/shared` | Shared Zod schemas and TypeScript types (`@aii/shared`) |

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Run API + web together |
| `pnpm build` | Build shared, API, and web for production |
| `pnpm db:push` | Apply Prisma schema to SQLite |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm test` | Run Vitest in `@aii/shared` and `@aii/api` |

## Automated tests

```bash
pnpm test
```

Covers **Zod contracts** in `@aii/shared` and **deterministic triage rules** in `@aii/api` (`ruleBasedTriage`). Add more suites as the product grows.

## What’s real vs mocked

| Area | MVP |
|------|-----|
| Claims, statuses, search | Stored in SQLite |
| File uploads | Written to disk under `uploads/<claimId>/` |
| Timeline & internal notes | Persisted |
| AI extraction / triage | OpenAI when key set; else rules |
| Email / SMS | **Mocked** — recorded as timeline events only |

## Production notes

After `pnpm build`, run the API from `apps/api` (or set paths accordingly):

```bash
node apps/api/dist/index.js
```

Serve `apps/web/dist` as static files. Point the SPA at your API origin (configure CORS and optionally `VITE_` public API URL if you stop using same-origin proxy).

## Trust & product stance

The UI emphasizes: assistance with **intake and triage preparation**; **no** final coverage or fault determination; extracted fields remain **editable** with **inferred vs direct** context where shown.
