import type { StudioRuntime } from "@/infrastructure/runtime/create-studio-runtime";
import type { ProjectId } from "@/domain/project/hawya-project";

// A font reference alone cannot be used for outlined or raster exports.
export async function addTypeface(
  runtime: StudioRuntime,
  id: ProjectId,
  file: File,
  license?: string,
) {
  const source = await runtime.assetFiles.read(file, "font");
  const { font, snapshot } = await runtime.importFont.execute(id, source, license);
  for (const [role, name, size] of [
    ["body", "Body", 22],
    ["display", "Display", 72],
    ["h1", "Heading", 46],
  ] as const) {
    const style = {
      name,
      role,
      fontRefId: font.id,
      fontSize: size,
      ...(role !== "body" ? { fontWeight: 650 } : {}),
      lineHeight: size * 1.24,
      letterSpacing: 0,
      direction: "auto" as const,
    };
    const previous = snapshot.project.brand.typography.styles.find((item) => item.role === role);
    if (previous)
      await runtime.textStyles.update(id, previous.id, { ...previous, fontRefId: font.id });
    else await runtime.textStyles.add(id, style);
  }
  return font;
}
