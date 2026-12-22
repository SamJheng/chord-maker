# Architecture

## Nx projects

| Name | Type | Targets |
|---|---|---|
| `frontend` | app | Inferred by `@nx/vite/plugin`: `build`, `serve`, `dev`, `preview`, `typecheck`. No `test` or `lint`. |
| `backend` | app | `build`, `serve`, `test`. No `lint`. Webpack bundle to `dist/apps/backend`. |
| `backend-e2e` | e2e | `e2e` only. `dependsOn: ["backend:build"]`. Does not serve the API. |
| `shared` | lib | `build` via `@nx/js:tsc`. No test. |
| `ui` | lib | Vite library. Vitest `test`. No spec files yet. |

Path aliases in `tsconfig.base.json`:

- `shared` → `libs/shared/src/index.ts`
- `@chord-maker/ui` → `libs/ui/src/index.ts`

Package manager is npm (`package-lock.json`). `.nvmrc` is `24`. Docker images use `node:22-alpine`.

## Runtime

```
Browser :4200  →  Vite proxy /api  →  NestJS :3000/api  →  PostgreSQL
```

- Vite config: `apps/frontend/vite.config.mts`
- Nest bootstrap: `apps/backend/src/main.ts` (`setGlobalPrefix('api')`, `ValidationPipe({ whitelist: true, transform: true })`, pino logger)
- Docker local DB: `docker compose up -d postgres`
- Docker full stack: `docker compose --profile full up -d` (frontend `:4200`, backend `:3000`)

## Frontend routes

Defined in `apps/frontend/src/router/routes.tsx`. No layout, nav, or 404.

| Path | Page | Notes |
|---|---|---|
| `/` | `SongsPage` | Song list |
| `/songs` | `SongsPage` | Same list |
| `/songs/new` | `SongEditorPage` | Create |
| `/songs/:id/edit` | `SongEditorPage` | Edit when `useParams().id` is set |
| `/chordpro` | `ChordProPage` | Isolated parser page, not linked from the list |

List preview uses `SongPreviewModal`. Editor preview uses `useSongEditor` with 400ms debounce.

## HTTP API

Success: GET/PATCH 200, POST 201, DELETE 204.

Errors from `AllExceptionsFilter`:

```json
{ "statusCode": 0, "message": "string or object", "timestamp": "ISO", "path": "/api/..." }
```

| Method | Path | Result |
|---|---|---|
| GET | `/api` | `{ "message": "Hello API" }` |
| GET | `/api/songs` | `SongSummary[]`, `createdAt DESC`, no `content` |
| GET | `/api/songs/:id` | `Song`. Invalid UUID → 400. Missing → 404 `找不到歌譜 id=${id}` |
| POST | `/api/songs` | Create. `title` and `content` required. `bpm` optional number `>= 1` |
| PATCH | `/api/songs/:id` | Partial update |
| DELETE | `/api/songs/:id` | 204 |
| POST | `/api/chordpro/parse` | Body `{ content }`. Returns `ParseResult`. Invalid ChordPro → 400 `Invalid ChordPro format` |

No auth, CORS, pagination, or search.

## Domain types

Source of truth: `libs/shared/src/lib/models/`.

**`CreateSongDto`**: `title`, `content` required; `artist?`, `key?`, `bpm?`

**`UpdateSongDto`**: `Partial<CreateSongDto>` on the shared side. Backend uses Nest `PartialType(CreateSongDto)`.

**`Song`**: `CreateSongDto` + `id` + `createdAt` / `updatedAt` as ISO strings on the API.

**`SongSummary`**: `Omit<Song, 'content'>`

**`ChordDefinition`**: `name`, `baseFret`, `frets: (number | 'x')[]` from low-E to high-e, optional `fingers`

**`ParseResult`**: `title`, `artist`, `key` (`string | null`), `text`, `html`, `definitions`

**`ParseChordProDto`**: `{ content: string }`

Entity `apps/backend/src/songs/song.entity.ts` implements `CreateSongDto` and `Timestamps<Date>`. Table `songs`, UUID PK. `content` is nullable in DB and required in DTOs.

## ChordPro pipeline

1. Frontend sends raw text to `POST /api/chordpro/parse`.
2. `ChordProService` uses `chordsheetjs` `ChordProParser`, `TextFormatter`, `HtmlDivFormatter`.
3. `{define}` entries become `definitions`. Built-in chord dictionaries are not applied.
4. `ChordProPreview` renders diagrams when `definitions.length > 0`, then injects `html`.
5. `.chord-sheet` styles live in `apps/frontend/src/styles.css`, not in `libs/ui`.

Songs CRUD stores the original ChordPro string and does not parse on save.

## Key files

**Shared**

- `libs/shared/src/lib/models/song.model.ts`
- `libs/shared/src/lib/models/chordpro.model.ts`
- `libs/ui/src/lib/ChordProPreview.tsx`
- `libs/ui/src/lib/ChordDiagram.tsx`

**Backend**

- `apps/backend/src/main.ts`
- `apps/backend/src/app/app.module.ts`
- `apps/backend/src/songs/`
- `apps/backend/src/chordpro/`
- `apps/backend/src/database/database.module.ts`
- `apps/backend/src/database/data-source.ts`
- `apps/backend/src/database/migrations/`

**Frontend**

- `apps/frontend/src/api/`
- `apps/frontend/src/hooks/useSongs.ts`
- `apps/frontend/src/hooks/useSongEditor.ts`
- `apps/frontend/src/pages/`
- `apps/frontend/src/components/SongPreviewModal.tsx`
- `apps/frontend/src/styles.css`

**Workspace**

- `package.json`, `nx.json`, `tsconfig.base.json`
- `.env.example`, `docker-compose.yml`
- `CLAUDE.md` (Nx guidelines only)
