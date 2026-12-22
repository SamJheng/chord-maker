# Conventions

Match existing files. Comments and many error messages are Traditional Chinese.

## Formatting

- Prettier: `singleQuote: true` (`.prettierrc`)
- TypeScript `strict: true`
- Named exports for pages, hooks, and API helpers. `App` also has a default export.

## Shared types

- Import API types with `import type { ... } from 'shared'`
- Import preview UI with `import { ChordProPreview } from '@chord-maker/ui'`
- Backend aliases shared interfaces: `CreateSongDto as ICreateSongDto`, `Song as ISong`
- API dates are ISO strings. Entity dates are `Date`. Services convert with `toISOString()`.

## Backend

Feature folders contain `*.module.ts`, `*.controller.ts`, `*.service.ts`, `dto/`, `*.entity.ts` as needed.

```ts
import type { CreateSongDto as ICreateSongDto } from 'shared';

export class CreateSongDto implements ICreateSongDto {
  @IsString()
  @IsNotEmpty()
  title!: string;
}
```

- Validate with `class-validator`. Update DTOs use `PartialType`.
- UUID route params use `ParseUUIDPipe`.
- Missing songs: `NotFoundException(\`找不到歌譜 id=${id}\`)`
- Invalid ChordPro: `BadRequestException('Invalid ChordPro format')`
- Do not hand-build error JSON. `AllExceptionsFilter` owns the response shape.
- `GET /songs` returns summaries without `content`.
- Controller JSDoc uses `/** GET /api/songs — 列出所有歌譜 */`
- Keep `synchronize: false`
- Keep explicit `import 'pg'` in `database.module.ts`
- `ParseChordProDto` currently lives in `chordpro.controller.ts`. New DTOs should follow the songs `dto/` folder unless matching that file.

## Frontend

Layers:

- `src/api/*.api.ts` + `client.ts`
- `src/hooks/`
- `src/pages/`
- `src/components/` for app-only UI
- `libs/ui` for reusable ChordPro display

HTTP:

- Use `apiClient` with `baseURL: '/api'`
- Interceptor turns backend errors into `Error`. UI reads `err.message`
- Do not call axios directly from pages

State: local React state and hooks. No React Query, Zustand, or Redux.

Styling: Tailwind CSS v4 + FlyonUI classes (`btn`, `card`, `badge`, `alert`, `fieldset`, `input`, `textarea`, `loading`). Main pages use `min-h-screen bg-base-200`.

ChordPro HTML depends on global `.chord-sheet` rules. Changing preview markup requires checking `styles.css`.

`useSongEditor` debounces parse by 400ms and ignores preview errors.

## Tests

Backend unit specs sit next to source as `*.spec.ts`.

- `Test.createTestingModule`
- Mock repository with `getRepositoryToken(Song)`
- Factory helpers such as `makeSong()`
- `it('...')` titles are Traditional Chinese

Existing unit specs:

- `apps/backend/src/songs/songs.service.spec.ts`
- `apps/backend/src/logger/all-exceptions.filter.spec.ts`

E2E specs live in `apps/backend-e2e/src/backend/` and call real `/api` with axios. Create and clean up their own rows.

Jest mapper for `shared` exists in `apps/backend/jest.config.ts`. `backend-e2e` has no equivalent mapper.

## What not to assume

- No ESLint and no Nx module-boundary tags
- No frontend unit tests
- `libs/ui` Vitest is configured but unused
- Form fields `title` / `artist` / `key` / `bpm` are not synced with ChordPro directives
- `ChordDefinition.frets` may not cover every ChordSheetJS fret token such as `-1`
