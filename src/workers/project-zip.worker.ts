/// <reference lib="webworker" />
import { processProjectZip, type ProjectZipJob } from "@/infrastructure/archive/project-zip";
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = (event: MessageEvent<ProjectZipJob>) => {
  const result = processProjectZip(event.data);
  const transfers =
    result.op === "pack"
      ? [result.bytes.buffer]
      : result.op === "unpack"
        ? Array.from(result.entries.values(), (data) => data.buffer)
        : [];
  scope.postMessage(
    result,
    [...new Set(transfers)].filter((b): b is ArrayBuffer => b instanceof ArrayBuffer),
  );
};
