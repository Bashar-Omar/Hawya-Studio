import { createCanvas, type Canvas, muted, paper, readable, wrap } from "./canvas";
import { colorPage } from "./colors";
import { typePage, logoPage } from "./specimens";

function cover(c: Canvas) {
  const { width: w, inset: x, editorial, grid, name, content, image, text, block, accent, tr } = c;
  const hasLogo = c.slots.some((s) => s.type === "image" && s.visible);
  const side = editorial ? x : x + w - 378;
  const start = editorial && hasLogo ? x + 417 : x;
  const measure = hasLogo ? w - 421 : w;
  if (hasLogo) {
    block("cover-field", [side, 137, 378, 378], paper, grid ? 0 : 189);
    image("brand.logo.primary", [side + 52, 189, 274, 274]);
  }
  text("brand.name", content("brand.name") || name, [start, 206, measure, 156], 102, 680);
  text(
    "brand.descriptor",
    wrap(content("brand.descriptor") || tr("Brand guidelines", "دليل الهوية"), 42),
    [start, 379, measure, 116],
    28,
    430,
    muted,
  );
  if (c.colors.length)
    c.strip("brand.colors.palette", [grid ? 0 : x, 577, grid ? 1200 : w, grid ? 98 : 42]);
  else block("base", [x, 579, w, 5], accent);
}
function overview(c: Canvas) {
  const { block, text, inset: x, width: w, accent, content } = c;
  const quote = content("brand.story");
  const story = wrap(quote, 32);
  block("overview-panel", [x, 183, w, 374], accent);
  text(
    "brand.story",
    story,
    [x + 52, 370 - Math.min(129, story.split("\n").length * 39), w - 104, 258],
    57,
    570,
    readable(accent),
  );
  c.footer(content("brand.values") || c.name);
}
function delivery(c: Canvas) {
  const { page, brand, block, text, inset: x, width: w, tr, snapshot, accent } = c;
  if (page.semanticType === "delivery-summary") {
    const names = [
      tr("Logos", "الشعارات"),
      tr("Colors", "الألوان"),
      tr("Typefaces", "الخطوط"),
      tr("Text styles", "أنماط النص"),
      tr("Files", "الملفات"),
    ];
    const counts = [
      brand.logos.variants.length,
      c.colors.length,
      brand.typography.fonts.length,
      brand.typography.styles.length,
      snapshot.assets.length,
    ];
    const width = w / names.length;
    names.forEach((label, i) => {
      const px = x + i * width;
      block(`bar-${i}`, [px, 228, width - 10, 8], i === 0 ? accent : "#DADCE2");
      text(`count-${i}`, String(counts[i]).padStart(2, "0"), [px, 261, width - 15, 141], 94, 630);
      text(`stat-${i}`, label, [px, 429, width - 15, 68], 22, 520, muted);
    });
    c.footer();
    return;
  }
  const files = page.semanticType === "asset-library";
  const entries = files
    ? snapshot.assets.map((a) => [
        a.originalFilename || a.name,
        (a.extension ?? a.kind).toUpperCase() +
          "    /    " +
          Math.ceil(a.byteLength / 1024) +
          " KB",
      ])
    : c
        .content("delivery.checklist")
        .split(/(?:^|\n)• /)
        .filter(Boolean)
        .map((item, i) => [item, String(i + 1).padStart(2, "0")]);
  const h = 368 / Math.max(entries.length, 4);
  entries.forEach(([label, value], i) => {
    const top = 188 + i * h;
    const id = files ? snapshot.assets[i]?.id : i;
    block(`row-${id}`, [x, top, w, 1.4], "#DADCE2");
    text(`step-${id}`, value ?? "", [x, top + h * 0.23, w * 0.22, h * 0.6], 22, 520, muted);
    text(
      `item-${id}`,
      label ?? "",
      [x + w * 0.25, top + h * 0.17, w * 0.75, h * 0.78],
      files ? 28 : 26,
      560,
      "#15171C",
    );
  });
  c.footer(
    files
      ? tr(
          "Source files included in the project backup",
          "الملفات الأصلية ضمن النسخة الاحتياطية للمشروع",
        )
      : c.content("page.introduction"),
  );
}

export function composeFolio(...args: Parameters<typeof createCanvas>) {
  const c = createCanvas(...args);
  const { page, slots } = c;
  if (
    slots.some(
      (slot) =>
        slot.type === "text" && (slot.text === "Needs input" || slot.text === "بيانات ناقصة"),
    )
  )
    return slots;
  c.heading();
  const key = page.semanticType;
  if (key === "cover") cover(c);
  else if (key === "brand-overview") overview(c);
  else if (key.startsWith("logo-") || key === "primary-logo") logoPage(c);
  else if (key.startsWith("color-") || key === "digital-tokens" || key === "developer-handoff")
    colorPage(c);
  else if (
    ["typography-intro", "primary-typeface", "type-hierarchy", "arabic-latin-pairing"].includes(key)
  )
    typePage(c);
  else delivery(c);
  return c.layers;
}
