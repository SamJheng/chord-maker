# Workflows

Run commands from the repo root. Prefer `npm exec nx ...` over raw Jest, Vite, or webpack.

## First-time local setup

1. `docker compose up -d postgres`
2. `cp .env.example .env`
3. Edit `.env`: set `DATABASE_URL` host to `localhost` for local backend. Keep `postgres` only inside Compose.
4. `npm run migration:run`
5. `npm run dev`  
   Or separately: `npm exec nx serve backend` and `npm exec nx serve frontend`

Check DB: `docker compose exec postgres pg_isready -U chordmaker`

`.env` is gitignored. There is no env schema validation.

## Migrations

CLI uses `apps/backend/src/database/data-source.ts` and reads `.env` from `process.cwd()`.

```bash
npm run migration:show
npm run migration:run
npm run migration:revert
npm run migration:generate --name=AddFooToSongs
```

- Put files in `apps/backend/src/database/migrations/`
- Filename: `{timestamp}-{Name}.ts`
- Class name: `{Name}{timestamp}`
- Runtime `DatabaseModule` registers migrations but does not set `migrationsRun`
- After adding an entity, update `entities` in `database.module.ts`

## Tests

Backend unit:

```bash
npm exec nx run backend:test
npm exec nx run backend:test --testFile=apps/backend/src/songs/songs.service.spec.ts
npm run test:backend:watch
npm run test:backend:cov
```

UI unit (Vitest, currently no spec files):

```bash
npm exec nx test ui
```

E2E:

1. Postgres up and migrated
2. `npm exec nx serve backend` in another terminal
3. `npm exec nx run backend-e2e:e2e`

`global-setup` waits for port 3000. `global-teardown` kills port 3000, including a backend you started yourself.

Frontend has no test target.

## Build and typecheck

```bash
npm exec nx build backend
npm exec nx build frontend
npm exec nx build shared
npm exec nx typecheck frontend
npm exec nx typecheck ui
npm run build
```

## Docker full stack

```bash
docker compose --profile full up -d
```

Frontend container serves on `4200:80`. Nginx proxies `/api/` to `backend:3000`. Compose injects `DATABASE_URL` with host `postgres`. Backend container does not run migrations.

Backup helper: `backup.sh` dumps container `chord-maker-postgres` into `backups/`.

## Add a backend feature module

1. Create `apps/backend/src/<feature>/` with module, controller, service, dto, entity as needed.
2. Import the module in `apps/backend/src/app/app.module.ts`.
3. Put shared request/response types in `libs/shared` and export them from `libs/shared/src/index.ts`.
4. DTO class `implements` the shared interface.
5. If there is a new entity: add it to `DatabaseModule`, generate and run a migration.
6. Add frontend API helpers under `apps/frontend/src/api/` and use `apiClient`.
7. Verify with `npm exec nx run backend:test` and, if the HTTP contract changed, e2e.

## Add a frontend page

1. Add the page under `apps/frontend/src/pages/` and export it from `pages/index.ts`.
2. Register the route in `apps/frontend/src/router/routes.tsx`.
3. Keep data fetching in `apps/frontend/src/hooks/` or the page, calling `src/api`.
4. Reuse `@chord-maker/ui` for ChordPro preview.
5. Put new user-facing strings in `apps/frontend/src/i18n/locales/zh-TW.json` and `en.json` when touching copy. Existing pages still hardcode Traditional Chinese.
6. Verify with `npm exec nx typecheck frontend` and `npm exec nx serve frontend`. Browser-check the route.

## Add or change a shared type

1. Edit `libs/shared/src/lib/models/`.
2. Update backend DTO / entity / service mapping.
3. Update frontend API types and UI that consume the field.
4. If persistence changed, add a migration.
5. Run backend tests and frontend typecheck.

## Change ChordPro preview

1. Parser behavior: `apps/backend/src/chordpro/chordpro.service.ts`
2. Shared result shape: `libs/shared/src/lib/models/chordpro.model.ts`
3. Diagram / preview UI: `libs/ui/src/lib/`
4. HTML styles: `apps/frontend/src/styles.css` (`.chord-sheet`)
5. Keep parsing on the backend unless the architecture is intentionally changed.
