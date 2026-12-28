import { it, expect, vi, afterEach } from "vitest";
import { createPersistenceRuntime } from "@/infrastructure/runtime/create-persistence-runtime";

const stores: ReturnType<typeof createPersistenceRuntime>[] = [];
async function project() {
  const db = createPersistenceRuntime(`library-${crypto.randomUUID()}`);
  stores.push(db);
  const { project } = await db.createProject.execute({
    name: "North",
    defaultContentLocale: "en",
    enabledContentLocales: ["en"],
  });
  return { db, id: project.id };
}

afterEach(async () => {
  for (const db of stores.splice(0)) await db.database.delete();
});

it("marks only the exported row and keeps guide and brand data untouched", async () => {
  const { db, id } = await project();
  const save = vi.spyOn(db.projects, "save");
  const download = vi.fn();
  const result = await db.exportProjectBackup.execute(id, download);
  expect(result.ok).toBe(true);
  expect(download).toHaveBeenCalledOnce();
  expect(save).not.toHaveBeenCalled();
  expect((await db.projectLibrary.execute())[0]?.backupRecommended).toBe(false);
});

it("does not acknowledge an export that failed to start", async () => {
  const { db, id } = await project();
  await expect(
    db.exportProjectBackup.execute(id, () => {
      throw new Error("download blocked");
    }),
  ).rejects.toThrow("download blocked");
  expect((await db.projectLibrary.execute())[0]?.backupRecommended).toBe(true);
});

it("never marks a concurrent edit as backed up, even in the same millisecond", async () => {
  const { db, id } = await project();
  const other = createPersistenceRuntime(db.database.name);
  try {
    const encode = db.archiveCodec.encode.bind(db.archiveCodec);
    vi.spyOn(db.archiveCodec, "encode").mockImplementationOnce(async (data) => {
      const edited = structuredClone(data.snapshot);
      edited.project.metadata.name = "Written by another tab";
      await other.projects.save(edited);
      return encode(data);
    });
    const result = await db.exportProjectBackup.execute(id, () => {});
    if (!result.ok) throw result.error;
    const copy = await db.archiveCodec.decode(result.value);
    if (!copy.ok) throw copy.error;
    expect(copy.value.snapshot.project.metadata.name).toBe("North");
    expect((await db.projectLibrary.execute())[0]).toMatchObject({
      metadata: { name: "Written by another tab" },
      backupRecommended: true,
    });
  } finally {
    other.database.close();
  }
});

it("supports old rows without a write token and cannot resurrect a deleted project", async () => {
  const { db, id } = await project();
  const row = await db.database.projects.get(id);
  if (!row) throw new Error("missing project");
  delete row.writeToken;
  delete row.palette;
  await db.database.projects.put(row);
  expect((await db.projectLibrary.execute())[0]?.palette).toEqual([]);
  await db.exportProjectBackup.execute(id, () => {});
  expect((await db.projectLibrary.execute())[0]?.backupRecommended).toBe(false);
  const token = await db.projects.readWriteToken(id);
  if (!token) throw new Error("missing write token");
  await db.deleteStudioProject.execute(id);
  expect(await db.projects.recordBackup(id, token, db.clock.now())).toBe(false);
  expect(await db.projects.get(id)).toBeUndefined();
});
