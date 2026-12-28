import { test, expect } from "@playwright/test";

test("search, filters, backup and palette stay usable at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await page.locator(".proof-copy input").fill("مَــدَار الإسكندرية");
  await page.locator(".sample-button").first().click();
  await page.getByRole("button", { name: "Back to projects" }).click();
  await expect(page.locator(".library-palette i")).toHaveCount(5);
  await page.getByRole("searchbox").fill("مدار الاسكندرية");
  await expect(page.locator(".project-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Drafts", exact: true }).click();
  await expect(page.locator(".project-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByRole("button", { name: "Needs backup", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Backup", exact: true }).click();
  await download;
  await expect(page.getByText("No matching projects")).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByText("Backup current")).toBeVisible();
  await page.getByRole("button", { name: "Interface language" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator(".project-card")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
