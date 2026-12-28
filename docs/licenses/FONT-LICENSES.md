# Bundled UI Font Licenses

Hawya Studio self-hosts its interface fonts from version-locked Fontsource packages. This keeps the core UI independent from runtime font CDNs.

| UI font | Package | Version | License | Canonical license |
| --- | --- | ---: | --- | --- |
| Inter Variable | `@fontsource-variable/inter` | 5.3.0 | SIL Open Font License 1.1 | https://openfontlicense.org/open-font-license-official-text/ |
| Noto Sans Arabic Variable | `@fontsource-variable/noto-sans-arabic` | 5.3.0 | SIL Open Font License 1.1 | https://openfontlicense.org/open-font-license-official-text/ |

The installed package is the canonical redistribution unit during development and includes its license metadata. Production builds emit font binaries from those pinned packages. Keep this record beside the source, preserve the package license metadata in dependency/release audits, and do not replace these font files with unlicensed binaries.

Hawya user-project font licensing is a separate product concern defined by the typography/export specifications; these UI-font licenses do not grant rights to user-uploaded brand fonts.

## Additional self-hosted fonts in the studio

| Path | Origin | Use | License copy |
| --- | --- | --- | --- |
| `public/assets/instrument/InstrumentSans.woff2` | [Instrument Sans](https://github.com/Instrument/instrument-sans), Latin file from [Taste's font assets](https://github.com/Leonxlnx/taste-skill/tree/main/skills/taste-skill/assets/fonts/instrument-sans) | Landing page and Latin sample | [OFL 1.1](../../public/assets/instrument/OFL.txt) |
| `public/assets/noto/NotoSansArabic.ttf` | [Noto Sans Arabic](https://github.com/google/fonts/tree/main/ofl/notosansarabic) | Arabic text, pairing examples and backup round trip | [OFL 1.1](../../public/assets/noto/OFL.txt) |

Both fonts are served by the app's own origin. Preserve the accompanying license files if redistributing the fonts or example project.
