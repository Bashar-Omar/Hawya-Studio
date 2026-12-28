import { addTypeface } from "@/features/new-project/add-typeface";
import { createStudioRuntime } from "@/infrastructure/runtime/create-studio-runtime";
import { inks, sampleMark } from "./sample";

export async function createSample(name: string, primary: number, locale: "ar" | "en") {
  const runtime = createStudioRuntime();
  try {
    const { project } = await runtime.createProject.execute({
      name,
      defaultContentLocale: locale,
      enabledContentLocales: ["en", "ar"],
    });
    const id = project.id;
    try {
      const hex = inks[primary]?.hex ?? inks[0].hex;
      const source = await runtime.assetFiles.read(
        new File([sampleMark(hex)], "Orbit.svg", { type: "image/svg+xml" }),
        "logo",
      );
      const { asset } = await runtime.importAsset.execute(id, source);
      await runtime.logoVariants.add(id, {
        assetId: asset.id,
        name: { en: "Orbit", ar: "مدار" },
        role: "primary",
      });
      await runtime.setupWizard.completeLogo(id);
      await runtime.setupWizard.completeColors(id, hex);
      for (const ink of inks) {
        if (ink.hex !== hex)
          await runtime.colorTokens.add(id, {
            name: { en: ink.en, ar: ink.ar },
            srgbHex: ink.hex,
            role: ink === inks[4] ? "neutral" : "secondary",
          });
      }
      const arabic = locale === "ar" || /\p{Script=Arabic}/u.test(name);
      const getFile = async (useArabic: boolean) => {
        const path = useArabic ? "noto/NotoSansArabic.ttf" : "instrument/InstrumentSans.woff2";
        const response = await fetch(`${import.meta.env.BASE_URL}assets/${path}`);
        if (!response.ok) throw new Error("Sample typeface unavailable");
        return new File([await response.arrayBuffer()], path.split("/")[1] ?? "sample.ttf", {
          type: useArabic ? "font/ttf" : "font/woff2",
        });
      };
      const license = "SIL Open Font License 1.1";
      const [primaryFile, companionFile] = await Promise.all([getFile(arabic), getFile(!arabic)]);
      const font = await addTypeface(runtime, id, primaryFile, license);
      runtime.fontRegistry.unregister(font.id);
      const companion = await runtime.importFont.execute(
        id,
        await runtime.assetFiles.read(companionFile, "font"),
        license,
      );
      runtime.fontRegistry.unregister(companion.font.id);
      await runtime.setupWizard.completeTypography(id);
      await runtime.setupWizard.completeFoundation(id, {
        mission:
          locale === "ar"
            ? "نصمّم هويات بصرية تجمع بين الحروف العربية واللاتينية."
            : "We design visual identities across Arabic and Latin scripts.",
        descriptor:
          locale === "ar" ? "استوديو تصميم مستقل في القاهرة" : "Independent design studio in Cairo",
      });
      await runtime.setupWizard.finish(id, "standard");
      await runtime.generateGuide.execute(id, {
        familyId: "essential",
        profile: "standard",
        localeMode: locale,
      });
      return id;
    } catch (error) {
      await runtime.deleteStudioProject.execute(id);
      throw error;
    }
  } finally {
    runtime.database.close();
  }
}
