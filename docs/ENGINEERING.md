# Inside Hawya Studio

[Studio](https://hawya-studio.vercel.app/) · [Project overview](../README.md) · [العربية](../README.ar.md)

## Trace a color from the model to the exported page

Pick a different primary color in the sample. Look at the palette, then the contrast page. One shows the color alongside its RGB values. The other compares foreground choices against the same swatch. Both start from the same token.

1. The [brand schema](../src/domain/brand/brand-system.ts) stores the token ID, role, name and color values. The [binding resolver](../src/domain/guide/guide-binding-resolver.ts) reads the content a template asks for.
2. [Folio](../src/editor/scene/folio/compose.ts) selects a composition for the page. [Color layouts](../src/editor/scene/folio/colors.ts) turn the data into text and shape layers. Existing projects can keep the earlier templates.
3. The [scene resolver](../src/editor/scene/scene-resolver.ts) merges template output with local edits. The [guide preview](../src/features/guide-studio/GuideTemplatePreview.tsx) uses the SVG renderer. Its temporary object URL is revoked on cleanup.
4. The [export checks](../src/domain/export/export-preflight.ts) consider the selected format. Missing assets can block artwork export. [CSS and JSON builders](../src/infrastructure/export/brand-artifact-builders.ts) read brand data directly.

Run the [template regression](../tests/e2e/stage05-guide-templates.spec.ts) to see how a color update crosses pages and how content survives a template switch.

## A backup race between two tabs

A designer starts an export in one tab, then edits the same project in another. If the first tab reloads the latest snapshot to mark it as backed up, the library can report the wrong revision as safe. Saving that entire snapshot can also overwrite a later edit.

```mermaid
sequenceDiagram
    participant A as Library
    participant DB as IndexedDB
    participant B as Second tab
    A->>DB: Read write token and load project
    DB-->>A: Token A and snapshot
    A->>A: Package the snapshot
    B->>DB: Save changes with token B
    A->>A: Start download
    A->>DB: Record backup only if token is A
    DB-->>A: Token changed, skip metadata update
```

The [backup use case](../src/application/use-cases/export-project-backup.ts) depends on a small [tracking interface](../src/application/ports/project-repository.ts). The [Dexie adapter](../src/infrastructure/db/dexie-project-repository.ts) compares the token and updates only the timestamps in one read/write transaction. A second write invalidates the token even if the wall clock has not ticked. A deleted row stays deleted.

A write between the initial token read and loading the snapshot can conservatively leave a backup reminder. A browser download request cannot confirm that the user kept the file. This check protects backup bookkeeping. It does not merge simultaneous edits.

[Run the four database cases](../src/infrastructure/db/backup-tracking.test.ts) with `pnpm exec vitest run src/infrastructure/db/backup-tracking.test.ts`.

## Keep the library small

The projects table holds a preview of up to six sRGB values. [Library queries](../src/application/queries/project-library-query.ts) read metadata and setup drafts without loading full page trees or font binaries. Older rows show an initial until the next save. The extra fields stay in IndexedDB and do not change the portable file format.

The [search function](../src/features/project-library/search.ts) normalizes names for matching. Original spelling, diacritics and project data are preserved. A [phone-width test](../tests/e2e/library.spec.ts) combines Arabic search, filters, backup and a direction change.

## Separate offline use from portability

- The [service worker generator](../scripts/generate-pwa-shell.mjs) builds a cache list from the app shell, icons and compiled assets. The cache version includes file contents so stable URLs can receive updates. The social cover is excluded.
- Project data lives in IndexedDB. A [portable archive](project-format/PROJECT-FILE-FORMAT.md) contains a manifest, project JSON, checksums and referenced files. The [decoder](../src/infrastructure/archive/fflate-project-archive-codec.ts) validates the archive and migrates supported data. Import assigns a new project ID.
- Opening a backup from disk checks the compressed size before reading it into memory. The ZIP reader also enforces [entry and expansion limits](../src/infrastructure/archive/project-archive-policy.ts). Checksums detect corruption. Keep a separate trusted copy of important client files.

## Check the build

```sh
pnpm check
pnpm build
pnpm check:performance
pnpm check:release-docs
pnpm exec playwright install chromium
pnpm test:browser
```

The [budget check](../scripts/check-performance-budgets.mjs) limits the initial JavaScript graph to 160 KiB compressed and each initial chunk to 128 KiB. It also checks for heavy feature modules on the startup route. These budgets measure transferred code, not interaction latency or the entire offline cache.

[Module boundaries](architecture/MODULE-BOUNDARIES.md) · [Decisions](architecture/adrs/) · [Project migrations](project-format/MIGRATIONS-AND-VERSIONING.md) · [Deployment](release/DEPLOYMENT.md)
