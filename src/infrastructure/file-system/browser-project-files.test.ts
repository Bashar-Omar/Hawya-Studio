import { expect, it, vi } from "vitest";
import { DEFAULT_PROJECT_ARCHIVE_POLICY } from "@/infrastructure/archive/project-archive-policy";
import { BrowserProjectFiles } from "./browser-project-files";

it("rejects oversized project files before allocating their contents", async () => {
  const file = new File([], "oversize.hawya");
  Object.defineProperty(file, "size", {
    value: DEFAULT_PROJECT_ARCHIVE_POLICY.maxCompressedBytes + 1,
  });
  const read = vi.spyOn(file, "arrayBuffer");
  await expect(new BrowserProjectFiles().read(file)).rejects.toMatchObject({
    code: "archive-too-large",
  });
  expect(read).not.toHaveBeenCalled();
});
