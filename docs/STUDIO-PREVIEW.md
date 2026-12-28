# Studio walkthrough

Changes based on `db1240fefd66160d03d8f699818169b57affbbc9`. Existing v0.1 release records document the previous build.

## A two-minute tour

1. Choose Vermilion on the opening swatch book. Click the stack to fold it. Enter a project name below the first screen, compare dark and light text and download the CSS pair.
2. Open the sample. It creates a normal local project with an editable mark, five colors, two typefaces and three text styles. Creating another sample makes another project.
3. Edit a guide page, add a shape and return to the guide. Reload to check selection and the saved composition. On a phone, use the page picker and switch between Layers and Inspector.
4. Select **Present guide**. Use the arrows, swipe, or jump to the first or last page with Home and End. Escape returns you to the page you were reviewing.
5. Switch the interface language. Document language is a separate setting. Export editable SVG or save a full backup. Backups carry original assets, including font files. Only share them with people licensed to receive those files.
6. In a fresh browser profile, open Studio and import the backup. Check the mark, name and page edits.

## Guide editions

New documents use page-specific layouts. The color pages use live HEX, RGB, roles and sRGB contrast values. Print suggestions, verified numbers and entries needing review are labeled separately. A missing value stays unassigned. The type pages use the imported fonts. The delivery pages display file names, sizes, counts and a checklist.

Saved templates keep their original IDs. Switch a single page with the page template selector to compare a current layout with a Classic layout. Check local overrides when switching families. Large asset collections or long text can require manual pagination or editing before handoff.

## Design and engineering notes

- Native CSS perspective and transforms give the color book distinct leaves and a rotating hinge. The interaction also supports click, keyboard and reduced motion. No new runtime dependency is required. The example generator is loaded on demand.
- The new setup path accepts real logos and typefaces and checks HEX values. Search matches projects and clients.
- The guide uses the SVG renderer with a local font preview. Existing two-slot cover IDs preserve their geometry. New covers have independent IDs and optional logo and palette slots. Rebuilding a guide asks for confirmation.
- The editor fits its available canvas. Palette order is physical across both interface directions. Native SVG text stays editable and may require the recipient to install matching fonts.
- A bundled same-origin module worker handles .hawya compression and extraction. The archive policy and integrity validation remain in place. A font cannot be selected as the illustration for an asset-library page.
- The sample is an editing starting point. Review content, type coverage and brand-specific rules before client delivery. An RGB print export does not certify press readiness.

## Reproduction

Use Node 24 and pnpm 12.31.0. Install the pinned dependencies and a Playwright Chromium binary, then run the following from the source directory.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm check
pnpm build
pnpm check:performance
pnpm check:app-icons
pnpm check:security-policy
pnpm check:release-docs
pnpm exec playwright test --project=chromium --workers=3
```

The separate static fallback test uses a different base URL and replaces dist. Run it in a separate checkout or rebuild the root deployment afterward.

```sh
pnpm build:static-fallback
pnpm check:static-fallback
pnpm test:static-fallback
```

Browser checks in this pass use headless Chromium on Linux. Viewport checks cover widths 320, 390, 768, 1024 and 1440 CSS pixels. Physical touch devices, Firefox, Safari and the Windows shell still need separate checks before a cross-browser release.
