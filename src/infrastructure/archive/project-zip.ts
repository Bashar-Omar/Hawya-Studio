import { zipSync, unzipSync } from "fflate";
import { ProjectArchiveError, type ProjectArchiveErrorCode } from "@/domain/project/errors";
import { normalizeArchivePath, isIgnorableOsMetadataPath } from "./archive-path";
import type { ProjectArchivePolicy } from "./project-archive-policy";

export type ProjectZipJob =
  | { op: "pack"; files: Record<string, Uint8Array> }
  | { op: "unpack"; bytes: Uint8Array; policy: ProjectArchivePolicy };
export type ProjectZipResult =
  | { op: "pack"; bytes: Uint8Array }
  | { op: "unpack"; entries: Map<string, Uint8Array> }
  | { op: "error"; code: ProjectArchiveErrorCode; message: string };

const ZIP_LOCAL_FILE_SIGNATURE = 0x04034b50;
const ZIP_EMPTY_ARCHIVE_SIGNATURE = 0x06054b50;
const ZIP_EPOCH = new Date("1980-01-01T00:00:00.000Z");
function hasZipSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 4) {
    return false;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = view.getUint32(0, true);
  return signature === ZIP_LOCAL_FILE_SIGNATURE || signature === ZIP_EMPTY_ARCHIVE_SIGNATURE;
}

// Run the synchronous codec inside a single same-origin module worker. fflate's
// async helpers otherwise create blob workers for large entries.
export function processProjectZip(job: ProjectZipJob): ProjectZipResult {
  try {
    if (job.op === "pack")
      return { op: "pack", bytes: zipSync(job.files, { level: 6, mtime: ZIP_EPOCH }) };
    const { bytes, policy } = job;
    if (bytes.byteLength > policy.maxCompressedBytes) {
      throw new ProjectArchiveError(
        "archive-too-large",
        `Compressed archive exceeds ${policy.maxCompressedBytes} bytes`,
      );
    }
    if (!hasZipSignature(bytes)) {
      throw new ProjectArchiveError("invalid-signature", "File does not have a ZIP signature");
    }

    const seen = new Set<string>();
    let count = 0;
    let totalUncompressed = 0;
    const files = unzipSync(bytes, {
      filter(file) {
        const path = normalizeArchivePath(file.name);
        if (isIgnorableOsMetadataPath(path)) {
          return false;
        }
        if (seen.has(path)) {
          throw new ProjectArchiveError(
            "duplicate-entry",
            `Archive contains duplicate entry ${path}`,
          );
        }
        seen.add(path);
        count += 1;
        if (count > policy.maxEntries) {
          throw new ProjectArchiveError(
            "too-many-entries",
            `Archive contains more than ${policy.maxEntries} entries`,
          );
        }
        if (file.originalSize > policy.maxEntryUncompressedBytes) {
          throw new ProjectArchiveError(
            "entry-too-large",
            `Archive entry ${path} exceeds the per-entry safety limit`,
          );
        }
        totalUncompressed += file.originalSize;
        if (totalUncompressed > policy.maxTotalUncompressedBytes) {
          throw new ProjectArchiveError(
            "archive-too-large",
            "Archive exceeds the cumulative uncompressed safety limit",
          );
        }
        return true;
      },
    });
    const entries = new Map<string, Uint8Array>();
    for (const [path, data] of Object.entries(files)) entries.set(normalizeArchivePath(path), data);
    return { op: "unpack", entries };
  } catch (error) {
    if (error instanceof ProjectArchiveError)
      return { op: "error", code: error.code, message: error.message };
    return {
      op: "error",
      code: "decompression-failed",
      message: job.op === "pack" ? "Archive compression failed" : "Archive decompression failed",
    };
  }
}
