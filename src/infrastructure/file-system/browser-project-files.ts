import { ProjectArchiveError } from "@/domain/project/errors";
import { DEFAULT_PROJECT_ARCHIVE_POLICY } from "@/infrastructure/archive/project-archive-policy";

export class BrowserProjectFiles {
  async read(file: File): Promise<Uint8Array> {
    // Enforce the same limit as the ZIP decoder before allocating the input buffer.
    const limit = DEFAULT_PROJECT_ARCHIVE_POLICY.maxCompressedBytes;
    if (file.size > limit) {
      throw new ProjectArchiveError(
        "archive-too-large",
        `Project backups must be at most ${limit / 1024 ** 2} MiB.`,
      );
    }
    return new Uint8Array(await file.arrayBuffer());
  }

  download(bytes: Uint8Array, filename: string): void {
    const blob = new Blob([Uint8Array.from(bytes)], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    queueMicrotask(() => URL.revokeObjectURL(url));
  }
}

export function projectArchiveFilename(projectName: string): string {
  const safe = projectName
    .normalize("NFC")
    .replace(/[^\p{Letter}\p{Number}\p{Mark}._-]+/gu, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80);
  return `${safe || "hawya-project"}.hawya`;
}
