---
name: chord-maker
description: Guides work in the chord-maker Nx monorepo covering architecture, local startup, Nx commands, frontend and backend conventions, and Song/ChordPro domain behavior. Use when developing, debugging, adding features, running Nx tasks, migrations, or e2e, or handling songs and ChordPro in this repository.
---

# chord-maker

Nx 22.7.2 + npm monorepo for a ChordPro songbook. Read the matching reference before changing code.

## Read next

- Architecture, routes, APIs, domain types: [architecture.md](architecture.md)
- Startup, migrations, tests, adding features: [workflows.md](workflows.md)
- Backend, frontend, and test conventions: [conventions.md](conventions.md)

## Project map

| Project | Path | Role |
|---|---|---|
| `frontend` | `apps/frontend` | React 19 + Vite, port 4200, `/api` → `localhost:3000` |
| `backend` | `apps/backend` | NestJS 11 + TypeORM + PostgreSQL, global prefix `/api` |
| `backend-e2e` | `apps/backend-e2e` | Jest e2e against a running backend |
| `shared` | `libs/shared` | Shared types, import from `shared` |
| `ui` | `libs/ui` | `ChordProPreview`, `ChordDiagram`, import from `@chord-maker/ui` |

Dependencies: `frontend → shared, ui`; `ui → shared`; `backend → shared`.

Songs store raw ChordPro. Preview always goes through `POST /api/chordpro/parse`. Do not import `chordsheetjs` in the frontend.

## Local startup

```bash
docker compose up -d postgres
cp .env.example .env
# Local nx serve: change DATABASE_URL host from postgres to localhost
npm run migration:run
npm run dev
```

- Frontend: `http://localhost:4200`
- Backend: `http://localhost:3000/api`
- `.env.example` uses host `postgres` for Docker. Local `nx serve backend` needs `localhost`.
- Backend does **not** run migrations on boot. Keep `synchronize: false`.

## Commands

Prefix Nx with the package manager. Do not call Jest, Vite, or webpack directly.

```bash
npm exec nx serve frontend
npm exec nx serve backend
npm exec nx build frontend
npm exec nx build backend
npm exec nx run backend:test
npm exec nx test ui
npm exec nx typecheck frontend
npm exec nx run backend-e2e:e2e
```

Root scripts: `npm run dev`, `npm run build`, `npm run test`, `npm run migration:run`, `npm run migration:generate --name=Name`.

If Nx MCP fails, inspect `project.json` or run `npm exec nx show project <name>`.

## Hard rules

- Shared API types live in `libs/shared`. Backend DTO classes `implements` those interfaces.
- Reusable preview UI lives in `libs/ui`. Song editor and preview modal use `ChordProPreview`.
- HTTP from the frontend goes through `apiClient` in `apps/frontend/src/api/client.ts`.
- Schema changes go through TypeORM migrations in `apps/backend/src/database/migrations/`.
- New entities must be added to `DatabaseModule` `entities` and exist for `data-source.ts`.
- Keep webpack-visible `import 'pg'` in `database.module.ts`.
- List endpoint returns `SongSummary` without `content`. Detail returns full `Song`.

## Pitfalls

- No root README. Follow this skill and the reference files.
- No project has a `lint` target. `npm run lint` is currently a no-op.
- `backend-e2e` does not start Postgres or the backend. Teardown kills port 3000.
- i18n is initialized (`zh-TW` / `en`) but pages still hardcode Traditional Chinese.
- `/chordpro` is an isolated page and does not use `ChordProPreview`.
- `.chord-sheet .lyrics` is white; FlyonUI default theme is light.
- Nx MCP project graph may fail in this workspace.
