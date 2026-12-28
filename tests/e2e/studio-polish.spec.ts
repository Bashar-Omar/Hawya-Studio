import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";

declare global {
  interface Window {
    previews: Map<string, Blob>;
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.previews = new Map();
    const original = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      const url = original(blob);
      if (blob instanceof Blob && blob.type === "image/svg+xml") window.previews.set(url, blob);
      return url;
    };
  });
});

async function preview(page: Page) {
  const image = page.locator(".guide-canvas img");
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  return image.evaluate((el) => window.previews.get((el as HTMLImageElement).src)?.text());
}
test("English sample carries palette and name through offline creation, mobile editing and saved preview", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Vermilion" }).click();
  await page.getByLabel("Project name").fill("Signal Works");
  await page.locator(".proof .sample-button").click();
  const svg = await preview(page);
  expect(svg).toContain("Signal Works");
  expect(svg).toContain("#FF6036");
  expect(svg).toContain("<image");
  await page.setViewportSize({ width: 390, height: 844 });
  const picker = page.locator(".page-picker select");
  await picker.selectOption({ index: 2 });
  const id = await picker.inputValue();
  await page.getByRole("button", { name: "Edit page" }).click();
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  await expect(page.locator(".editor-layer-tree")).toBeVisible();
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  await page.getByRole("button", { name: "Add rectangle (R)" }).click();
  const layer = page.locator('.editor-scene-layer[data-source="extra"]');
  await expect(layer).toBeVisible();
  const layerId = await layer.getAttribute("data-layer-id");
  await page.getByRole("button", { name: "Inspector", exact: true }).click();
  await expect(page.locator(".editor-inspector")).toBeVisible();
  await page.getByRole("button", { name: "Back to guide", exact: true }).click();
  await expect(picker).toHaveValue(id);
  expect(await preview(page)).toContain(`data-layer-id="${layerId}"`);
  await page.locator("summary").click();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Regenerate guide", exact: true }).click();
  await page.reload();
  expect(await preview(page)).toContain(`data-layer-id="${layerId}"`);
});
test("Arabic sample exports a readable, multi-page SVG archive with no embedded font binaries", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Interface language" }).click();
  await page.locator(".proof-copy input").fill("مدار القاهرة");
  await page.locator(".sample-button").first().click();
  const cover = await preview(page);
  expect(cover).toContain("مدار القاهرة");
  const colors = await page.locator(".palette-legend code").allTextContents();
  expect(colors).toHaveLength(5);
  const fills = Array.from(
    cover?.matchAll(/<rect [^>]*fill="(#[a-fA-F0-9]{6})"/g) ?? [],
    (m) => m[1],
  );
  expect(fills.slice(-colors.length)).toEqual(colors);
  await page.getByRole("button", { name: "تحرير الصفحة", exact: true }).click();
  const bands = page.locator(".editor-palette-layer span");
  await expect(bands).toHaveCount(colors.length);
  const visibleBands = await bands.evaluateAll((elements) =>
    elements
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
      .map((e) => getComputedStyle(e).backgroundColor),
  );
  expect(visibleBands).toEqual(
    colors.map(
      (hex) =>
        `rgb(${hex
          .slice(1)
          .match(/../g)
          ?.map((x) => Number.parseInt(x, 16))
          .join(", ")})`,
    ),
  );
  await page.getByRole("button", { name: "العودة إلى الدليل", exact: true }).click();
  await page.getByRole("button", { name: "تصدير", exact: true }).click();
  await page.getByRole("button", { name: /SVG قابل للتحرير/ }).click();
  const count = await page.locator(".export-pages__grid input:checked").count();
  expect(count).toBeGreaterThan(3);
  const warn = page.locator(".export-warning-ack input");
  if (await warn.isVisible()) await warn.check();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "إنشاء وتنزيل" }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("مدار-القاهرة-svg-editable.zip");
  const pages = Object.values(unzipSync(await readFile(await download.path()))).map((bytes) =>
    strFromU8(bytes),
  );
  expect(pages.length).toBe(count);
  expect(pages[5]).toContain("RGB");
  expect(pages[5]).toContain("#244BEE");
  expect(pages[7]).toContain("6.33");
  expect(pages[8]).toContain("مقترح");
  expect(pages[12]).toContain("Instrument Sans");
  expect(pages[12]).toContain("Noto Sans Arabic");
  expect(pages[0]).toContain("مدار القاهرة");
  for (const svg of pages) {
    expect(svg).toContain("<svg");
    expect(svg).not.toContain("@font-face");
    expect(svg).not.toContain("data:font/");
    expect(svg).not.toMatch(/<image[^>]*href="data:(?!image\/)/);
  }
});
test("setup accepts a logo and typeface, validates HEX and filters projects by client", async ({
  page,
}) => {
  await page.goto("/studio/new");
  await page.getByLabel("Project name").fill("North");
  await page.getByLabel("Client name").fill("Alexandria");
  const next = page.getByRole("button", { name: "Continue" });
  await next.click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "north.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/></svg>',
    ),
  });
  await next.click();
  const hex = page.locator(".color-input-row .text-input");
  await hex.fill("xyz");
  await expect(next).toBeDisabled();
  await hex.fill("aabbcc");
  await next.click();
  await page
    .locator('input[type="file"]')
    .setInputFiles("public/assets/instrument/InstrumentSans.woff2");
  await next.click();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await page.getByRole("button", { name: "Finish setup" }).click();
  await page.getByRole("button", { name: "Generate guide" }).click();
  const svg = await preview(page);
  expect(svg).toContain("#AABBCC");
  expect(svg).toContain("<image");
  await expect(
    page.locator(".guide-page-link").filter({ hasText: "Primary Typeface" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to projects" }).click();
  await page.getByRole("searchbox").fill("unknown");
  await expect(page.getByText("No matching projects")).toBeVisible();
  await page.getByRole("searchbox").fill("alex");
  await expect(page.getByRole("heading", { name: "North" })).toBeVisible();
});

test("a project carrying a large Arabic typeface survives backup and import under production CSP", async ({
  browser,
  page,
}) => {
  const issues: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") issues.push(msg.text());
  });
  await page.goto("/");
  await page.getByLabel("Project name").fill("مدار القاهرة");
  await page.locator(".sample-button").first().click();
  await expect(page.locator(".guide-canvas img")).toBeVisible();
  await page.getByRole("button", { name: "Back to projects" }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Backup", exact: true }).click();
  const backup = await pending;
  expect(backup.suggestedFilename()).toBe("مدار-القاهرة.hawya");
  const contents = unzipSync(await readFile(await backup.path()));
  expect(
    Object.entries(contents).some(
      ([name, data]) => name.startsWith("fonts/") && data.length > 400000,
    ),
  ).toBeTruthy();
  const clean = await browser.newContext();
  try {
    const target = await clean.newPage();
    target.on("console", (msg) => {
      if (msg.type() === "error") issues.push(msg.text());
    });
    await target.goto("/studio");
    await target.locator('input[type="file"]').setInputFiles(await backup.path());
    await expect(target.locator(".guide-canvas img")).toBeVisible();
    await expect(target.getByText("مدار القاهرة", { exact: true }).first()).toBeVisible();
    expect(issues).toEqual([]);
  } finally {
    await clean.close();
  }
});

test("client presentation follows RTL navigation and preserves the current page on exit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Interface language" }).click();
  await page.locator(".proof-copy input").fill("مدار القاهرة");
  await page.locator(".sample-button").first().click();
  await page.getByRole("button", { name: "عرض الدليل", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toBeVisible();
  await expect(dialog.locator("output")).toHaveText("1 / 16");
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.locator("output")).toHaveText("2 / 16");
  await page.keyboard.press("End");
  await expect(dialog.locator("output")).toHaveText("16 / 16");
  await expect(dialog.getByRole("button", { name: "الصفحة التالية" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("#guide-preview-title")).toHaveText("ملخص التسليم");
  await page.reload();
  await expect(page.locator("#guide-preview-title")).toHaveText("ملخص التسليم");
});
