[![Hawya Studio · ستديو هوية — Brand guides in Arabic and English](public/hawya-studio.jpg)](https://hawya-studio.vercel.app/)

<p align="center">
  <strong><a href="https://hawya-studio.vercel.app/">Open studio</a></strong> &nbsp; · &nbsp;
  <a href="docs/showcase/madar.pdf">View a 16-page guide</a> &nbsp; · &nbsp;
  <a href="docs/ENGINEERING.md">Engineering tour</a> &nbsp; · &nbsp;
  <a href="README.ar.md" lang="ar">العربية</a>
</p>

# Hawya Studio

Turn a logo, a palette and a pair of typefaces into a brand guide you can edit, present and hand to a client. Hawya runs in your browser. Your projects stay on the device, and you can use the studio offline after the first load.

[![CI](https://github.com/Bashar-Omar/Hawya-Studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Bashar-Omar/Hawya-Studio/actions/workflows/ci.yml) &nbsp; [MIT license](LICENSE) &nbsp; · &nbsp; [Changelog](CHANGELOG.md) &nbsp; · &nbsp; [Contribute](CONTRIBUTING.md)

## Try it with Orbit

Open the [live demo](https://hawya-studio.vercel.app/), pick a swatch and choose **Try a sample project**. The sample is a real project saved in your browser. Open **Color Palette** to see your selection next to the other four colors.

![Orbit's color palette in the studio, with page navigation, HEX and RGB values and the layout selector](docs/showcase/studio.jpg)

Change a color in **Open Brand System** and revisit the linked pages. Use **Edit page** for a change that belongs to one composition. In **Present guide**, use the arrow keys or swipe between pages. Escape returns to the page you were reviewing.

### Two scripts, one identity

The interface language and the guide language are independent. Design an Arabic document with English controls, or build a bilingual guide and compare how Arabic and Latin type sit together.

![Arabic interface showing Noto Sans Arabic and Instrument Sans in a guide for Madar Cairo](docs/showcase/arabic.jpg)

[Read the Arabic sample PDF](docs/showcase/madar.pdf) · [Follow the walkthrough](docs/STUDIO-PREVIEW.md)

## Choose the handoff

| Who needs it? | What to send | What to check |
| --- | --- | --- |
| Client | Web guide or PDF from the print view | Review line breaks and confirm print colors with the printer. |
| Designer | Editable or outlined SVG | Live text needs matching fonts. Outlines preserve shapes but lose editable text. |
| Developer | CSS variables or JSON tokens | Review token names and roles before integration. |
| Content team | PNG, JPEG or WebP | Check dimensions and background at the intended size. |
| You, on another device | A portable `.hawya` backup | Check font and asset licenses before sharing the archive. |

> [!IMPORTANT]
> Each browser profile and site address has its own project library. Download a backup before clearing site data or switching devices. Use **Open .hawya** to import it as a separate project.

## How a page becomes a file

The brand model owns reusable values. Templates bind those values to a page, and the scene resolver applies local edits. Preview and export share that resolution step so a change to a color can reach multiple pages without copying its value into each one.

```mermaid
flowchart TD
  brand[Brand system] --> bindings[Page bindings]
  bindings --> scene[Resolved scene]
  edits[Page edits] --> scene
  scene --> preview[Studio and presentation]
  scene --> artwork[SVG and raster output]
  brand --> tokens[CSS and JSON tokens]
```

| Engineering decision | Where to look |
| --- | --- |
| Validate project data at the boundary and migrate older snapshots. | [Zod schemas](src/domain/project/hawya-project.ts) · [Migrations](src/domain/project/migrations.ts) |
| Keep editing rules independent of React. | [Scene resolver](src/editor/scene/scene-resolver.ts) · [Page compositions](src/editor/scene/folio/) |
| Browse projects without loading every page, logo or font. | [Library query](src/application/queries/project-library-query.ts) · [Dexie adapter](src/infrastructure/db/dexie-project-repository.ts) |
| Detect missing assets and incompatible templates before export. | [Preflight](src/domain/export/export-preflight.ts) · [Format contracts](src/domain/export/export-contract.ts) |
| Keep heavy features off the initial route and move expensive work off the UI thread. | [Workers](src/workers/) · [Startup budget](scripts/check-performance-budgets.mjs) |

Read the [engineering tour](docs/ENGINEERING.md) for the backup race, the project archive and tests that reproduce the trade-offs. See the [architecture decisions](docs/architecture/adrs/) for the reasoning behind the boundaries.

## Run locally

Use Node.js 24 and pnpm 12.31.0. The app needs no account, API key or backend service.

```sh
git clone https://github.com/Bashar-Omar/Hawya-Studio.git
cd Hawya-Studio
pnpm install --frozen-lockfile
pnpm dev
```

<details>
<summary><strong>Build, test and deploy</strong></summary>

```sh
pnpm check
pnpm build
pnpm check:performance
pnpm check:security-policy
pnpm check:security
pnpm check:release-docs
pnpm check:app-icons
pnpm exec playwright install chromium
pnpm test:browser
```

The quality checks cover Biome, strict TypeScript and Vitest. [CI](.github/workflows/ci.yml) also runs the Chromium regression suite, Firefox and WebKit compatibility checks, and a separate build under a subpath.

Serve the production build with `pnpm preview`. Deploy the contents of `dist/` to a static host with a fallback to `index.html` for direct project URLs. See the [deployment guide](docs/release/DEPLOYMENT.md) for host configuration and offline checks.

</details>

## Help improve Hawya

[Report a bug](https://github.com/Bashar-Omar/Hawya-Studio/issues/new?template=bug_report.yml) · [Suggest a feature](https://github.com/Bashar-Omar/Hawya-Studio/issues/new?template=feature_request.yml) · [Contributor guide](CONTRIBUTING.md) · [Security policy](SECURITY.md)

Use a synthetic project when reporting a bug. A backup can include original logos, typefaces and client information.

Created by [Bashar Omar](https://github.com/Bashar-Omar). Code is available under the [MIT license](LICENSE). [Font licenses](docs/licenses/FONT-LICENSES.md) · [Third-party notices](docs/licenses/THIRD-PARTY-NOTICES.md) · [Asset credits](docs/licenses/ASSET-PROVENANCE.md)
