import type { RenderedSceneLayer } from "@/editor/model/editor-types";

const roles: Record<string, [string, string]> = {
  "folio.rule": ["Divider", "فاصل"],
  "folio.index": ["Page number", "رقم الصفحة"],
  "folio.surface": ["Backdrop", "خلفية"],
  "folio.sample": ["Specimen", "عيّنة"],
  "folio.data": ["Details", "تفاصيل"],
  "folio.label": ["Caption", "تسمية"],
  "brand.name": ["Brand name", "اسم العلامة"],
  "brand.descriptor": ["Description", "وصف العلامة"],
  "brand.logo.primary": ["Primary logo", "الشعار الأساسي"],
  "brand.logo.variants": ["Logo variants", "نسخ الشعار"],
  "brand.colors.palette": ["Color palette", "لوحة الألوان"],
  "page.title": ["Page title", "عنوان الصفحة"],
  "page.introduction": ["Introduction", "المقدمة"],
  "brand.story": ["Brand story", "قصة العلامة"],
  "brand.values": ["Values", "القيم"],
  "brand.logo.clear-space": ["Clear space", "مساحة الأمان"],
  "brand.logo.minimum-size": ["Minimum size", "الحد الأدنى للحجم"],
  "brand.logo.incorrect-usage": ["Incorrect uses", "الاستخدامات الخاطئة"],
  "brand.typography.fonts": ["Typefaces", "الخطوط"],
  "brand.typography.styles": ["Text styles", "أنماط النص"],
  "project.assets": ["Assets", "الملفات"],
  "delivery.checklist": ["Checklist", "قائمة المراجعة"],
  "delivery.summary": ["Summary", "الملخص"],
};
const types = { text: "نص", image: "صورة", vector: "رسم متجهي", shape: "شكل", group: "مجموعة" };
export function layerLabel(layer: RenderedSceneLayer, locale: string) {
  const ar = locale === "ar";
  const name =
    layer.source === "template" ? (roles[layer.name]?.[ar ? 1 : 0] ?? layer.name) : layer.name;
  const type = ar ? types[layer.type] : layer.type;
  const source = ar ? (layer.source === "template" ? "قالب" : "إضافة") : layer.source;
  return { name, description: `${source} · ${type}` };
}
