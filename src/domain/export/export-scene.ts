import type { TextStyleToken } from "@/domain/brand/brand-system";
import type { GuidePage } from "@/domain/guide/guide-document";
import type { ProjectSnapshot } from "@/domain/project/hawya-project";
import type { TemplateLocaleMode } from "@/domain/templates/template-definition";
import type { RenderedScene, RenderedTextLayer } from "@/editor/model/editor-types";
import { resolveRenderedScene } from "@/editor/scene/scene-resolver";

export interface ExportTextStyle {
  tokenId?: string;
  fontRefId?: string;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  fontWeight: number;
  fontStyle: "normal" | "italic" | "oblique";
  fill: string;
  features?: Readonly<Record<string, boolean>>;
}

export interface ExportScene {
  page: GuidePage;
  rendered: RenderedScene;
  textStyles: Readonly<Record<string, ExportTextStyle>>;
}

function tokenByRole(
  snapshot: ProjectSnapshot,
  layer: RenderedTextLayer,
): TextStyleToken | undefined {
  const styles = snapshot.project.brand.typography.styles;
  const fallback = styles.find((style) => style.role === "body") ?? styles[0];
  if (layer.source === "extra") {
    const source = layer.id;
    const extra = snapshot.project.guide.pageOrder
      .map((pageId) => snapshot.project.guide.pages[pageId])
      .flatMap((page) => page?.extras ?? [])
      .find((candidate) => candidate.id === source && candidate.type === "text");
    if (extra?.type === "text" && "tokenId" in extra.typography) {
      const tokenId = extra.typography.tokenId;
      if (typeof tokenId === "string") return styles.find((style) => style.id === tokenId);
    }
  }
  if (layer.name === "brand.name" || layer.name === "page.title") {
    return (
      styles.find((style) => style.role === (layer.name === "brand.name" ? "display" : "h1")) ??
      styles.find((style) => style.role === "display") ??
      styles.find((style) => style.role === "h1") ??
      fallback
    );
  }
  if (layer.name.includes("title") || layer.name.includes("heading")) {
    return (
      styles.find((style) => style.role === "h2") ??
      styles.find((style) => style.role === "h1") ??
      fallback
    );
  }
  return fallback;
}

function fitSpecimen(lines: string[], desired: number, width: number, height: number) {
  let max = 1;
  for (const line of lines) {
    let units = 0;
    for (const c of line)
      units += /[il .,:|]/.test(c)
        ? 0.33
        : /[MW@%]/.test(c)
          ? 0.98
          : /[A-Z0-9]/.test(c)
            ? 0.73
            : /[\u2e80-\u9fff]/.test(c)
              ? 1
              : 0.61;
    max = Math.max(max, units);
  }
  // Reserve the first line’s ascender and last line’s descender for tall Arabic fonts.
  return Math.max(1, Math.min(desired, width / max, height / (1.29 * lines.length + 0.48)));
}

function resolveStyle(snapshot: ProjectSnapshot, layer: RenderedTextLayer): ExportTextStyle {
  const token = tokenByRole(snapshot, layer);
  const layout = layer.typesetting;
  const fontId = layout?.fontId ?? token?.fontRefId;
  const font = snapshot.project.brand.typography.fonts.find((f) => f.id === fontId);
  const color = token?.colorTokenId
    ? snapshot.project.brand.colors.tokens.find((candidate) => candidate.id === token.colorTokenId)
        ?.srgbHex
    : undefined;
  const title = layer.name === "brand.name" || layer.name === "page.title";
  const lines = layer.text.split("\n");
  const longest = Math.max(1, ...lines.map((line) => Array.from(line).length));
  const defaultSize =
    layer.name === "brand.name" ? 96 : title ? 55 : layer.source === "template" ? 26 : 32;
  const fitted = Math.min(
    defaultSize,
    layer.transform.width / (longest * 0.62),
    layer.transform.height / (lines.length * 1.25),
  );
  const size = layout
    ? fitSpecimen(lines, layout.size, layer.transform.width, layer.transform.height)
    : token && (layer.source === "extra" || token.fontSize <= fitted)
      ? token.fontSize
      : Math.max(10, Math.floor(fitted));
  return {
    ...(token ? { tokenId: token.id, fontRefId: token.fontRefId } : {}),
    ...(font ? { fontRefId: font.id } : {}),
    fontFamily: font?.familyName ?? "sans-serif",
    fontSize: size,
    lineHeight: layout
      ? size * 1.29
      : token
        ? (token.lineHeight * size) / token.fontSize
        : size * 1.22,
    letterSpacing: layout ? 0 : (token?.letterSpacing ?? 0),
    fontWeight: layout?.weight ?? token?.fontWeight ?? font?.weight ?? (title ? 700 : 400),
    fontStyle: font?.style ?? "normal",
    fill: layout ? layer.fill : (color ?? layer.fill),
    ...(token?.features ? { features: token.features } : {}),
  };
}

export function resolveExportScene(
  snapshot: ProjectSnapshot,
  page: GuidePage,
  localeMode: TemplateLocaleMode,
): ExportScene {
  const rendered = resolveRenderedScene(snapshot, page, localeMode);
  const textStyles: Record<string, ExportTextStyle> = {};
  for (const layer of rendered.layers) {
    if (layer.type === "text") textStyles[layer.id] = resolveStyle(snapshot, layer);
  }
  return { page, rendered, textStyles };
}
