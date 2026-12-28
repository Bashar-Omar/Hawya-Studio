import { localizedValue } from "@/domain/guide/page-content";
import { type Canvas, ink, muted, paper, readable, wrap } from "./canvas";

export function logoPage(c: Canvas) {
  const { page, brand, block, text, image, width: w, inset: x, editorial, tr } = c;
  const logo = brand.logos.variants.find((v) => v.id === brand.logos.primaryLogoId);
  const meta = c.snapshot.assets.find((a) => a.id === logo?.assetId);
  const introduction = page.semanticType === "logo-system-intro";
  const primary = page.semanticType === "primary-logo";
  const back =
    brand.colors.tokens.find((t) => t.id === logo?.preferredBackground)?.srgbHex ?? paper;
  if (introduction) {
    const panel = w * 0.58;
    const left = editorial ? 1200 - x - panel : x;
    const right = editorial ? x : x + panel + 42;
    block("logo-panel", [left, 186, panel, 370], back);
    image("brand.logo.primary", [left + 52, 232, panel - 104, 278]);
    const measure = w - panel - 42;
    text("logo-name", localizedValue(logo?.name, c.language), [right, 223, measure, 92], 60, 660);
    text("logo-source", meta?.originalFilename ?? "", [right, 340, measure, 42], 26, 510, ink);
    text(
      "logo-file",
      (meta?.extension?.toUpperCase() ?? meta?.mime ?? "") +
        "   /   " +
        String(Math.ceil((meta?.byteLength ?? 0) / 1024)) +
        " KB",
      [right, 392, measure, 34],
      19,
      490,
      muted,
    );
    const names = brand.logos.variants.map((v) => localizedValue(v.name, c.language));
    c.footer(`${tr("Logo variants", "نسخ الشعار")}    /    ${names.join("    ·    ")}`);
    return;
  }
  if (primary) {
    block("logo-panel", [x, 185, w, 372], back);
    image("brand.logo.primary", [x + 46, 232, w - 92, 278]);
    text(
      "signature-name",
      localizedValue(logo?.name, c.language),
      [x + 24, 204, w - 48, 36],
      19,
      540,
      readable(back),
    );
    c.footer(localizedValue(logo?.usage, c.language) || c.content("page.introduction"));
    return;
  }
  const rule = c.slots[2];
  block("bounds", [x, 190, w * 0.45, 350], paper);
  image("brand.logo.primary", [x + 72, 250, w * 0.45 - 144, 230]);
  const details = rule?.type === "text" ? rule.text : "";
  text(rule?.name ?? "ruleInfo", wrap(details, 36), [x + w * 0.5, 236, w * 0.5, 280], 27, 540);
  c.footer();
}

export function typePage(c: Canvas) {
  const { page, brand, text, block, width: w, inset: x, tr, ar, accent } = c;
  const { fonts, styles } = brand.typography;
  const font =
    fonts.find((f) => f.id === styles.find((s) => s.role === "body")?.fontRefId) ?? fonts[0];
  const name = font?.familyName ?? "";
  const fg = readable(accent);
  if (page.semanticType === "type-hierarchy") {
    const entries = [...styles].sort((a, b) => b.fontSize - a.fontSize);
    const row = 370 / entries.length;
    for (const [i, style] of entries.entries()) {
      const y = 186 + i * row;
      const id = style.id;
      block(`type-rule-${id}`, [x, y, w, 1], "#DDDFE4");
      const label =
        style.name +
        "    /    " +
        style.fontSize +
        " px    ·    " +
        Number(style.lineHeight.toFixed(1)) +
        " px";
      const specimen = ar ? "حروف وهوية" : "Shape and space";
      text(`metric-${id}`, label, [x, y + row * 0.34, w * 0.38, row * 0.36], 18, 480, muted);
      const size = Math.min(style.fontSize, row * 0.62);
      text(
        `style-${id}`,
        specimen,
        [x + w * 0.41, y + (row - size * 1.23) / 2, w * 0.59, row * 0.81],
        size,
        style.fontWeight ?? 400,
        ink,
        "right",
        style.fontRefId,
      );
    }
    c.footer(tr("Style, size and line height", "النمط وحجم الخط وارتفاع السطر"));
    return;
  }
  if (page.semanticType === "arabic-latin-pairing") {
    const arabic = fonts.find(
      (f) => Number((f.coverage?.arabic as { ratio?: number })?.ratio) > 0.7,
    );
    const latin = fonts.find((f) => f.id !== arabic?.id) ?? font;
    block("latin-field", [x, 188, w / 2 - 4, 364], paper);
    block("arabic-field", [x + w / 2 + 4, 188, w / 2 - 4, 364], accent);
    text("latin", "Aa", [x + 12, 208, w / 2 - 28, 248], 172, 590, ink, "center", latin?.id);
    text(
      "arabic",
      "أب",
      [x + w / 2 + 12, 196, w / 2 - 28, 248],
      153,
      590,
      fg,
      "center",
      arabic?.id,
    );
    text(
      "latinName",
      latin?.familyName ?? "",
      [x + 12, 476, w / 2 - 28, 52],
      22,
      520,
      ink,
      "center",
      latin?.id,
    );
    text(
      "arabicName",
      arabic?.familyName ?? tr("Check Arabic coverage", "راجع دعم العربية"),
      [x + w / 2 + 12, 476, w / 2 - 28, 52],
      22,
      520,
      fg,
      "center",
      arabic?.id,
    );
    c.footer();
    return;
  }
  if (page.semanticType === "primary-typeface") {
    text(
      "brand.typography.fonts",
      name,
      [x, 182, w, 125],
      95,
      640,
      ink,
      ar ? "right" : "left",
      font?.id,
    );
    block("alphabet-rule", [x, 341, w, 1], "#DADCE2");
    text(
      "alphabet",
      tr("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "أ ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي"),
      [x, 365, w, 74],
      ar ? 29 : 48,
      490,
      ink,
      ar ? "right" : "left",
      font?.id,
    );
    text(
      "digits",
      "0123456789   &   +   #   %   @   ?",
      [x, 458, w, 82],
      54,
      450,
      muted,
      ar ? "right" : "left",
      font?.id,
    );
    c.footer(font?.subfamilyName ?? c.content("page.introduction"));
    return;
  }
  block("type-panel", [x, 184, w, 374], accent);
  text(
    "headline",
    tr("Form follows type.", "للحروف شخصيّة."),
    [x + 40, 239, w - 80, 167],
    110,
    600,
    fg,
  );
  text(
    "brand.typography.fonts",
    fonts.map((f) => f.familyName).join("   /   "),
    [x + 42, 474, w - 84, 52],
    26,
    460,
    fg,
  );
  c.footer();
}
