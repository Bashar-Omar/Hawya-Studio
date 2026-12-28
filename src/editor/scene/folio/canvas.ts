import { localizedValue } from "@/domain/guide/page-content";
import type { GuidePage } from "@/domain/guide/guide-document";
import type { ProjectSnapshot } from "@/domain/project/hawya-project";
import type { PageTemplate, TemplateLocaleMode } from "@/domain/templates/template-definition";
import type { RenderedSceneLayer, RenderedTextLayer } from "@/editor/model/editor-types";
import { readEditorOverrides } from "@/editor/model/local-overrides";
import { contrastRatio } from "@/domain/brand/contrast";

export type Box = [number, number, number, number];
export const ink = "#15171C",
  muted = "#515661",
  paper = "#F1F2F5";
export function readable(bg: string) {
  return contrastRatio(bg, ink) >= contrastRatio(bg, "#FFFFFF") ? ink : "#FFFFFF";
}
export function wrap(text: string, limit: number) {
  return text
    .split("\n")
    .map((paragraph) => {
      const lines: string[] = [];
      for (const word of paragraph.split(/\s+/)) {
        const last = lines.length - 1;
        if (last >= 0 && (lines[last]?.length ?? 0) + word.length + 1 <= limit)
          lines[last] += ` ${word}`;
        else lines.push(word);
      }
      return lines.join("\n");
    })
    .join("\n");
}
export function createCanvas(
  snapshot: ProjectSnapshot,
  page: GuidePage,
  mode: TemplateLocaleMode,
  template: PageTemplate,
  slots: RenderedSceneLayer[],
) {
  const layers: RenderedSceneLayer[] = [];
  const overrides = new Map(readEditorOverrides(page).map((o) => [o.targetId, o]));
  const ar = mode === "ar";
  const both = mode === "bilingual";
  const language = ar ? "ar" : "en";
  const { brand } = snapshot.project;
  const colors = brand.colors.tokens;
  const accent = (colors.find((t) => t.role === "primary") ?? colors[0])?.srgbHex ?? ink;
  const family = template.familyId;
  const grid = family === "grid",
    editorial = family === "editorial";
  const inset = grid ? 40 : editorial ? 82 : 64;
  const width = 1200 - 2 * inset;
  const name = localizedValue(brand.identity.brandName, language);
  const tr = (en: string, arabic: string) => (ar ? arabic : en);
  const slot = (role: string) => slots.find((layer) => layer.name === role);
  const content = (role: string) => {
    const l = slot(role);
    return l?.type === "text" ? l.text : "";
  };
  function base(key: string, box: Box, role: string, locked = false) {
    const original = slot(key);
    const id = original?.id ?? `template:folio:${key}`;
    const patch = overrides.get(id);
    const [x, y, w, h] = box;
    const sx = page.canvas.width / 1200,
      sy = page.canvas.height / 675;
    const transform = patch?.transform ?? {
      x: x * sx,
      y: y * sy,
      width: w * sx,
      height: h * sy,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    };
    return {
      id,
      name: original?.name ?? role,
      transform,
      visible: patch?.visible ?? true,
      locked: patch?.locked ?? locked,
      opacity: 1,
      zIndex: layers.length,
      source: "template" as const,
    };
  }
  function block(key: string, box: Box, fill: string, radius = 0, opacity = 1) {
    layers.push({
      ...base(key, box, box[3] <= 2 ? "folio.rule" : "folio.surface", true),
      type: "shape",
      shape: "rect",
      fill,
      radius,
      opacity,
    });
  }
  const arabicFont = brand.typography.fonts.find(
    (f) => Number((f.coverage?.arabic as { ratio?: number })?.ratio) > 0.7,
  );
  function text(
    key: string,
    value: string,
    box: Box,
    size: number,
    weight = 450,
    fill = ink,
    align: "left" | "right" | "center" = ar ? "right" : "left",
    fontId?: string,
  ) {
    const common = base(
      key,
      box,
      size > 36 ? "folio.sample" : size > 18 ? "folio.data" : "folio.label",
    );
    const label = overrides.get(common.id)?.text ?? value;
    if (!label) return;
    const rtl =
      (ar && (key === "running" || slot(key)?.type === "text")) ||
      /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(label);
    const chosenFont = fontId ?? (/\p{Script=Arabic}/u.test(label) ? arabicFont?.id : undefined);
    const layer: RenderedTextLayer = {
      ...common,
      type: "text",
      text: label,
      fill,
      direction: rtl ? "rtl" : "ltr",
      alignment: align === "center" ? "center" : (align === "right") === rtl ? "start" : "end",
      typesetting: { size, weight, ...(chosenFont ? { fontId: chosenFont } : {}) },
    };
    layers.push(layer);
  }
  function image(role: string, box: Box) {
    const l = slot(role);
    if (l?.type !== "image") return false;
    layers.push({ ...l, ...base(role, box, role) });
    return true;
  }
  function strip(key: string, box: Box) {
    if (!colors.length) return;
    layers.push({
      ...base(key, box, "brand.colors.palette"),
      type: "shape",
      shape: "rect",
      fill: accent,
      palette: colors.map((t) => t.srgbHex),
    });
  }
  function heading() {
    const { pageOrder } = snapshot.project.guide;
    const num = String(pageOrder.indexOf(page.id) + 1).padStart(2, "0");
    const count = String(pageOrder.length).padStart(2, "0");
    const left = "left";
    block("marker", [inset, 38, 13, 13], accent, grid ? 0 : 7);
    text("running", name, [inset + 25, 28, 630, 32], 18, 620, ink, left);
    text(
      "number",
      `${num}   /   ${count}`,
      [1200 - inset - 172, 29, 172, 30],
      16,
      540,
      muted,
      "right",
    );
    block("rule", [inset, 76, width, 1.5], "#DADCE2");
    if (page.semanticType === "cover") return;
    const title =
      both && page.content.title && typeof page.content.title === "object"
        ? Object.values(page.content.title)
            .filter((v) => typeof v === "string")
            .join("\n")
        : content("page.title");
    if (both && title.includes("\n")) {
      const [en, arabic] = title.split("\n");
      const flipped = template.bilingualArrangement === "stacked-ar-en" || editorial;
      text(
        "page.title",
        flipped ? (arabic ?? "") : (en ?? ""),
        [inset, 94, width / 2 - 10, 70],
        45,
        660,
        ink,
        "left",
      );
      text(
        "secondTitle",
        flipped ? (en ?? "") : (arabic ?? ""),
        [610, 94, width / 2 - 10, 70],
        45,
        660,
        ink,
        "right",
      );
    } else
      text(
        "page.title",
        title,
        [inset, grid ? 85 : 93, width, 77],
        grid ? 46 : editorial ? 59 : 53,
        660,
      );
  }
  function footer(label = content("page.introduction")) {
    block("baseline", [inset, 584, width, 1.25], "#DADCE2");
    text("page.introduction", label, [inset, 600, width, 58], 17, 440, muted);
  }
  return {
    layers,
    slots,
    mode,
    page,
    snapshot,
    brand,
    colors,
    accent,
    grid,
    editorial,
    inset,
    width,
    name,
    ar,
    both,
    language: language as "ar" | "en",
    tr,
    content,
    block,
    text,
    image,
    strip,
    heading,
    footer,
  };
}
export type Canvas = ReturnType<typeof createCanvas>;
