import type { ColorToken } from "@/domain/brand/brand-system";
import { contrastRatio } from "@/domain/brand/contrast";
import { localizedValue } from "@/domain/guide/page-content";
import { type Canvas, ink, muted, readable, wrap } from "./canvas";

const roleNames = {
  primary: "أساسي",
  secondary: "ثانوي",
  accent: "إبراز",
  neutral: "محايد",
  supporting: "مساند",
  semantic: "دلالي",
  custom: "مخصّص",
};
function printData(t: ColorToken, c: Canvas) {
  const p = t.print;
  const value = p?.verifiedCmyk ?? p?.suggestedCmyk;
  const status = p?.verifiedCmyk
    ? p.verifiedCmykNeedsReview
      ? c.tr("Review", "للمراجعة")
      : c.tr("Verified", "معتمد")
    : value
      ? c.tr("Estimate", "مقترح")
      : c.tr("Not supplied", "غير متاح");
  return [
    status,
    value ? [value.c, value.m, value.y, value.k].map((n) => Number(n.toFixed(1))).join(" / ") : "—",
  ];
}
export function colorPage(c: Canvas) {
  const { page, inset: x, width: w, accent, block, text, colors, ar, tr } = c;
  const type = page.semanticType;
  if (!colors.length) return;
  if (type === "color-system-intro") {
    const main = colors.find((t) => t.role === "primary") ?? colors[0];
    if (!main) return;
    const sw = c.grid ? w / 2 : w * 0.69;
    const left = c.editorial ? x + w - sw : x;
    const fg = readable(accent);
    block("field", [left, 190, sw, 362], accent);
    text(
      "primaryName",
      localizedValue(main.name, c.language),
      [left + 35, 207, sw - 70, 92],
      64,
      620,
      fg,
    );
    text("primaryHex", main.srgbHex, [left + 35, 462, sw - 70, 50], 32, 520, fg);
    const others = colors.filter((t) => t !== main);
    const sx = c.editorial ? x : left + sw + 8;
    if (others.length)
      others.forEach((t, i) => {
        const h = 362 / others.length;
        block(`band-${t.id}`, [sx, 190 + i * h, w - sw - 8, h - Math.min(h * 0.06, 5)], t.srgbHex);
      });
    else
      text(
        "rgb",
        [`R  ${main.rgb.r}`, `G  ${main.rgb.g}`, `B  ${main.rgb.b}`].join("\n"),
        [sx + 25, 280, w - sw - 60, 200],
        42,
        500,
      );
    c.footer(tr("Primary color and supporting palette", "اللون الأساسي ومجموعة الألوان المساندة"));
    return;
  }
  const contrast = type === "color-contrast",
    print = type === "color-print-values",
    roles = type === "color-roles";
  if ((roles || print) && colors.length <= 9) {
    const step = 372 / Math.max(4, colors.length);
    colors.forEach((t, i) => {
      const top = 188 + step * i;
      const title = localizedValue(t.name, c.language);
      const role = ar ? roleNames[t.role] : t.role.toUpperCase();
      const [status, values] = printData(t, c);
      const rowBox = (pos: number, size: number): [number, number, number, number] => [
        x + w * pos,
        top + step * 0.19,
        w * size,
        step * 0.56,
      ];
      block(`swatch-${t.id}`, [x, top, w * 0.24, step * 0.9], t.srgbHex, c.grid ? 0 : 4);
      text(`hex-${t.id}`, t.srgbHex, rowBox(0.023, 0.19), 21, 580, readable(t.srgbHex));
      text(`name-${t.id}`, title, rowBox(0.275, 0.22), 23, 580);
      text(`value-${t.id}`, print ? (values ?? "—") : role, rowBox(0.51, 0.3), 19, 540);
      text(
        `note-${t.id}`,
        print
          ? (status ?? "")
          : localizedValue(t.usage, c.language) || String(i + 1).padStart(2, "0"),
        rowBox(0.82, 0.18),
        17,
        490,
        muted,
        "right",
      );
      block(`hairline-${t.id}`, [x + w * 0.275, top + step * 0.94, w * 0.725, 1], "#DDDFE4");
    });
    c.footer(
      print
        ? tr(
            "Percentages in C / M / Y / K order. Confirm estimates with your printer.",
            "نسب CMYK بترتيب C / M / Y / K. راجع القيم المقترحة مع المطبعة.",
          )
        : tr("Color roles and usage in this identity", "دور كل لون واستخدامه في الهوية"),
    );
    return;
  }
  const columns = Math.min(
    colors.length,
    Math.max(c.grid ? 6 : 5, Math.ceil(Math.sqrt(colors.length * 2))),
  );
  const rows = Math.ceil(colors.length / columns);
  const gap = Math.min(c.grid ? 3 : 12, (w / columns) * 0.1);
  const cell = (w + gap) / columns;
  const h = 380 / rows;
  const compact = rows > 1;
  for (const [i, t] of colors.entries()) {
    const id = t.id;
    const px = x + (i % columns) * cell,
      y = 187 + Math.floor(i / columns) * h;
    const width = cell - gap;
    const hex = t.srgbHex;
    const rgb = [t.rgb.r, t.rgb.g, t.rgb.b].join("  ");
    const align = ar ? "right" : "left";
    const row = compact ? h * 0.176 : 34;
    const band = h - 3 * row - (compact ? Math.min(18, h * 0.1) : 37);
    const ty = y + band + (compact ? 3 : 13);
    block(`chip-${id}`, [px, y, width, band], hex, c.grid ? 0 : 5);
    if (contrast) {
      const fg = readable(hex);
      text(
        `spec-${id}`,
        ar ? "أب" : "Aa",
        [px + 3, y + band * 0.12, width - 6, band * 0.67],
        95,
        620,
        fg,
        "center",
      );
    } else if (!compact) {
      text(
        `serial-${id}`,
        String(i + 1).padStart(2, "0"),
        [px + 14, y + 12, width - 28, 29],
        16,
        510,
        readable(hex),
        "left",
      );
    }
    const name = localizedValue(t.name, c.language);
    const [status, values] = printData(t, c);
    const wc = (color: string) => `${contrastRatio(hex, color).toFixed(2)} : 1`;
    const lines = print
      ? [hex, status, values]
      : contrast
        ? [hex, tr("White  ", "أبيض  ") + wc("#FFFFFF"), tr("Black  ", "أسود  ") + wc("#000000")]
        : roles
          ? [
              ar ? roleNames[t.role] : t.role.toUpperCase(),
              hex,
              localizedValue(t.usage, c.language) || name,
            ]
          : [name, hex, `RGB   ${rgb}`];
    lines.forEach(
      (value, index) =>
        void text(
          `data-${index}-${id}`,
          value ?? "",
          [px, ty + index * row, width, row],
          index === 0 ? 23 : 17,
          index === 0 ? 650 : 480,
          index === 2 ? muted : ink,
          align,
        ),
    );
  }
  if (type === "digital-tokens" || type === "developer-handoff") {
    c.footer(
      wrap(
        c.brand.typography.styles.map((s) => `${s.name}  ${s.fontSize} px`).join("     /     "),
        95,
      ) || tr("Screen colors in sRGB", "ألوان الشاشة بنظام sRGB"),
    );
  } else
    c.footer(
      contrast
        ? tr(
            "White and black text on opaque sRGB. AA for regular text requires 4.5 to 1.",
            "نسبة تباين النص الأبيض والأسود على لون معتم. الحد الأدنى للنص العادي وفق AA هو 4.5 إلى 1.",
          )
        : print
          ? tr(
              "CMYK percentages in C / M / Y / K order. Confirm estimates with your printer.",
              "قيم CMYK بالنسب المئوية بترتيب C / M / Y / K. راجع القيم المقترحة مع المطبعة.",
            )
          : roles
            ? tr("Color roles and usage in this identity", "دور كل لون واستخدامه في الهوية")
            : tr("Screen values in sRGB", "قيم الألوان للشاشات بنظام sRGB"),
    );
}
