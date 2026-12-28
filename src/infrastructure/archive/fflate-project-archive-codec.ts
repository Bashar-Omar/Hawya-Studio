import { strFromU8, strToU8 } from "fflate";

import type { BinaryPayload } from "@/application/ports/binary-store";
import type { Clock } from "@/application/ports/clock";
import type { ContentHasher } from "@/application/ports/content-hasher";
import type {
  ProjectArchiveBundle,
  ProjectArchiveCodec,
} from "@/application/ports/project-archive-codec";
import { contentHashSchema, type Asset, type ContentHash } from "@/domain/assets/asset";
import { ProjectArchiveError } from "@/domain/project/errors";
import { migrateProjectSnapshot } from "@/domain/project/migrations";
import { projectSnapshotSchema, type ProjectSnapshot } from "@/domain/project/hawya-project";
import { CURRENT_HAWYA_ARCHIVE_FORMAT_VERSION } from "@/domain/project/schema-version";
import { appMetadata } from "@/app/app-metadata";
import { err, ok, type Result } from "@/shared/types/result";
import { normalizeArchivePath } from "@/infrastructure/archive/archive-path";
import { canonicalJson } from "@/infrastructure/archive/canonical-json";
import {
  archiveChecksumsSchema,
  hawyaArchiveManifestSchema,
} from "@/infrastructure/archive/project-archive-schema";
import {
  DEFAULT_PROJECT_ARCHIVE_POLICY,
  type ProjectArchivePolicy,
} from "@/infrastructure/archive/project-archive-policy";

import type { ProjectZipJob, ProjectZipResult } from "./project-zip";

const BINARY_ENTRY_PATTERN = /^(assets|fonts)\/([a-f0-9]{64})\.([a-z0-9]+)$/;

function asArchiveError(error: unknown, fallback: ProjectArchiveError): ProjectArchiveError {
  return error instanceof ProjectArchiveError ? error : fallback;
}

function parseJson(bytes: Uint8Array, label: string): unknown {
  try {
    return JSON.parse(strFromU8(bytes));
  } catch (error) {
    throw new ProjectArchiveError("invalid-project", `${label} is not valid JSON`, error);
  }
}

function compareSemver(left: string, right: string): number {
  const leftParts = left.split(".").map(Number);
  const rightParts = right.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const delta = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (delta !== 0) {
      return delta;
    }
  }
  return 0;
}

function binaryArchivePath(assets: readonly Asset[]): string {
  const sorted = [...assets].sort((left, right) => {
    const leftFont = left.kind === "font" ? 0 : 1;
    const rightFont = right.kind === "font" ? 0 : 1;
    return leftFont - rightFont || left.id.localeCompare(right.id);
  });
  const representative = sorted[0];
  if (!representative) {
    throw new ProjectArchiveError("missing-binary", "A referenced binary has no asset metadata");
  }
  const directory = representative.kind === "font" ? "fonts" : "assets";
  const extension = representative.extension ?? "bin";
  return `${directory}/${representative.contentHash}.${extension}`;
}

async function runProjectZip(job: ProjectZipJob) {
  const result =
    typeof Worker === "undefined"
      ? (await import("./project-zip")).processProjectZip(job)
      : await new Promise<ProjectZipResult>((resolve, reject) => {
          const worker = new Worker(
            new URL("../../workers/project-zip.worker.ts", import.meta.url),
            { type: "module" },
          );
          const timer = setTimeout(() => {
            worker.terminate();
            reject(new Error("Project archive processing timed out"));
          }, 120000);
          const stop = () => {
            clearTimeout(timer);
            worker.terminate();
          };
          worker.onmessage = (event: MessageEvent<ProjectZipResult>) => {
            stop();
            resolve(event.data);
          };
          worker.onerror = worker.onmessageerror = () => {
            stop();
            reject(new Error("Project archive worker failed"));
          };
          try {
            worker.postMessage(job);
          } catch (error) {
            stop();
            reject(error);
          }
        });
  if (result.op === "error") throw new ProjectArchiveError(result.code, result.message);
  return result;
}

export class FflateProjectArchiveCodec implements ProjectArchiveCodec {
  constructor(
    private readonly hasher: ContentHasher,
    private readonly clock: Clock,
    private readonly policy: ProjectArchivePolicy = DEFAULT_PROJECT_ARCHIVE_POLICY,
  ) {}

  async encode(bundle: ProjectArchiveBundle): Promise<Result<Uint8Array, ProjectArchiveError>> {
    try {
      const snapshot = projectSnapshotSchema.parse(bundle.snapshot);
      const referencedIds = new Set(
        snapshot.project.assetRefs.map((reference) => reference.assetId),
      );
      const referencedAssets = snapshot.assets.filter((asset) => referencedIds.has(asset.id));
      const assetsByHash = new Map<ContentHash, Asset[]>();
      for (const asset of referencedAssets) {
        const group = assetsByHash.get(asset.contentHash) ?? [];
        group.push(asset);
        assetsByHash.set(asset.contentHash, group);
      }

      const binaries = new Map(bundle.binaries.map((binary) => [binary.contentHash, binary]));
      const projectBytes = strToU8(canonicalJson(snapshot));
      const files: Record<string, Uint8Array> = { "project.json": projectBytes };
      const checksumEntries: Record<string, string> = {
        "project.json": await this.hasher.hash(projectBytes),
      };

      for (const [contentHash, assets] of [...assetsByHash.entries()].sort(([left], [right]) =>
        left.localeCompare(right),
      )) {
        const binary = binaries.get(contentHash);
        if (!binary) {
          throw new ProjectArchiveError(
            "missing-binary",
            `Project references binary ${contentHash} but no bytes were supplied`,
          );
        }
        const actualHash = await this.hasher.hash(binary.bytes);
        if (actualHash !== contentHash) {
          throw new ProjectArchiveError(
            "checksum-mismatch",
            `Binary payload does not match declared hash ${contentHash}`,
          );
        }
        if (assets.some((asset) => asset.byteLength !== binary.bytes.byteLength)) {
          throw new ProjectArchiveError(
            "checksum-mismatch",
            `Asset metadata byte length disagrees with binary ${contentHash}`,
          );
        }

        const path = binaryArchivePath(assets);
        files[path] = binary.bytes;
        checksumEntries[path] = actualHash;
      }

      const exportedAt = this.clock.now();
      const manifest = hawyaArchiveManifestSchema.parse({
        format: "hawya-project",
        formatVersion: CURRENT_HAWYA_ARCHIVE_FORMAT_VERSION,
        appVersion: appMetadata.version,
        minReaderVersion: appMetadata.version,
        projectId: snapshot.project.id,
        projectName: snapshot.project.metadata.name,
        createdAt: snapshot.project.metadata.createdAt,
        exportedAt,
        hashAlgorithm: "SHA-256",
        entry: "project.json",
      });
      const checksums = archiveChecksumsSchema.parse({
        algorithm: "SHA-256",
        entries: checksumEntries,
      });

      files["manifest.json"] = strToU8(canonicalJson(manifest));
      files["checksums.json"] = strToU8(canonicalJson(checksums));
      files["README.txt"] = strToU8(
        `Hawya Studio project archive\nProject: ${snapshot.project.metadata.name}\nSchema: ${snapshot.project.schemaVersion}\nExported: ${exportedAt}\n`,
      );

      const result = await runProjectZip({ op: "pack", files });
      if (result.op !== "pack") throw new Error("Invalid worker response");
      return ok(result.bytes);
    } catch (error) {
      return err(
        asArchiveError(
          error,
          new ProjectArchiveError("invalid-project", "Project archive could not be created", error),
        ),
      );
    }
  }

  async decode(bytes: Uint8Array): Promise<Result<ProjectArchiveBundle, ProjectArchiveError>> {
    try {
      const result = await runProjectZip({ op: "unpack", bytes, policy: this.policy });
      if (result.op !== "unpack") throw new Error("Invalid worker response");
      const { entries } = result;
      const manifestBytes = entries.get("manifest.json");
      const projectBytes = entries.get("project.json");
      const checksumsBytes = entries.get("checksums.json");
      if (!manifestBytes || !projectBytes || !checksumsBytes) {
        throw new ProjectArchiveError(
          "missing-critical-entry",
          "Archive must contain manifest.json, project.json and checksums.json at the root",
        );
      }

      const manifestResult = hawyaArchiveManifestSchema.safeParse(
        parseJson(manifestBytes, "manifest.json"),
      );
      if (!manifestResult.success) {
        throw new ProjectArchiveError(
          "invalid-manifest",
          "manifest.json failed validation",
          manifestResult.error,
        );
      }
      const manifest = manifestResult.data;
      if (manifest.formatVersion !== CURRENT_HAWYA_ARCHIVE_FORMAT_VERSION) {
        throw new ProjectArchiveError(
          "unsupported-format-version",
          `Archive format ${manifest.formatVersion} is not supported`,
        );
      }
      if (compareSemver(manifest.minReaderVersion, appMetadata.version) > 0) {
        throw new ProjectArchiveError(
          "unsupported-reader-version",
          `Archive requires Hawya ${manifest.minReaderVersion} or newer`,
        );
      }

      const checksumsResult = archiveChecksumsSchema.safeParse(
        parseJson(checksumsBytes, "checksums.json"),
      );
      if (!checksumsResult.success) {
        throw new ProjectArchiveError(
          "checksum-mismatch",
          "checksums.json failed validation",
          checksumsResult.error,
        );
      }
      const checksums = checksumsResult.data;
      for (const [rawPath, expectedHash] of Object.entries(checksums.entries)) {
        const path = normalizeArchivePath(rawPath);
        const entry = entries.get(path);
        if (!entry) {
          throw new ProjectArchiveError(
            "checksum-mismatch",
            `Checksummed entry ${path} is missing`,
          );
        }
        const actualHash = await this.hasher.hash(entry);
        if (actualHash !== expectedHash) {
          throw new ProjectArchiveError("checksum-mismatch", `Checksum mismatch for ${path}`);
        }
      }

      const projectChecksum = checksums.entries[manifest.entry];
      if (!projectChecksum) {
        throw new ProjectArchiveError("checksum-mismatch", "project.json has no checksum entry");
      }

      let snapshot: ProjectSnapshot;
      try {
        snapshot = migrateProjectSnapshot(parseJson(projectBytes, "project.json"));
      } catch (error) {
        throw new ProjectArchiveError(
          "invalid-project",
          "project.json failed schema migration or validation",
          error,
        );
      }
      if (
        manifest.projectId !== snapshot.project.id ||
        manifest.projectName !== snapshot.project.metadata.name
      ) {
        throw new ProjectArchiveError(
          "invalid-manifest",
          "Manifest project identity does not match project.json",
        );
      }

      const binaryEntries = new Map<ContentHash, { path: string; bytes: Uint8Array }>();
      for (const [path, data] of entries) {
        if (!path.startsWith("assets/") && !path.startsWith("fonts/")) {
          continue;
        }
        const match = BINARY_ENTRY_PATTERN.exec(path);
        if (!match) {
          throw new ProjectArchiveError(
            "invalid-binary-path",
            `Invalid binary archive path ${path}`,
          );
        }
        const hash = contentHashSchema.parse(match[2]);
        if (binaryEntries.has(hash)) {
          throw new ProjectArchiveError(
            "duplicate-entry",
            `Binary hash ${hash} appears more than once`,
          );
        }
        binaryEntries.set(hash, { path, bytes: data });
      }

      const referencedIds = new Set(
        snapshot.project.assetRefs.map((reference) => reference.assetId),
      );
      const referencedAssets = snapshot.assets.filter((asset) => referencedIds.has(asset.id));
      const assetsByHash = new Map<ContentHash, Asset[]>();
      for (const asset of referencedAssets) {
        const group = assetsByHash.get(asset.contentHash) ?? [];
        group.push(asset);
        assetsByHash.set(asset.contentHash, group);
      }

      const binaries: BinaryPayload[] = [];
      for (const [contentHash, assets] of assetsByHash) {
        const entry = binaryEntries.get(contentHash);
        if (!entry) {
          throw new ProjectArchiveError(
            "missing-binary",
            `Referenced binary ${contentHash} is missing`,
          );
        }
        if (!checksums.entries[entry.path]) {
          throw new ProjectArchiveError(
            "checksum-mismatch",
            `Binary ${entry.path} is not checksummed`,
          );
        }
        const actualHash = await this.hasher.hash(entry.bytes);
        if (actualHash !== contentHash) {
          throw new ProjectArchiveError(
            "checksum-mismatch",
            `Binary filename/content mismatch for ${entry.path}`,
          );
        }
        if (assets.some((asset) => asset.byteLength !== entry.bytes.byteLength)) {
          throw new ProjectArchiveError(
            "checksum-mismatch",
            `Asset metadata byte length disagrees with ${entry.path}`,
          );
        }
        binaries.push({
          contentHash,
          mime: assets[0]?.mime ?? "application/octet-stream",
          bytes: entry.bytes,
        });
      }

      return ok({ snapshot, binaries });
    } catch (error) {
      return err(
        asArchiveError(
          error,
          new ProjectArchiveError(
            "decompression-failed",
            "Project archive could not be opened",
            error,
          ),
        ),
      );
    }
  }
}
