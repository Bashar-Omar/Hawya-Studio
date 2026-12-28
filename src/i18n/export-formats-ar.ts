import type { ExportFormat } from "@/domain/export/export-contract";

export const exportFormatsAr: Record<
  ExportFormat,
  { label: string; description: string; limitation?: string }
> = {
  hawya: {
    label: "نسخة احتياطية ‎.hawya",
    description: "احفظ المشروع كاملًا لاستعادته أو نقله إلى جهاز آخر.",
  },
  "svg-editable": {
    label: "SVG قابل للتحرير",
    description: "رسومات متجهة بنصوص قابلة للتعديل.",
    limitation: "يحتاج المستلم إلى تثبيت الخطوط المستخدمة لعرض النصوص بنفس الشكل.",
  },
  "svg-outlined": {
    label: "SVG بمسارات نصية",
    description: "رسومات متجهة تتحول فيها الحروف إلى مسارات.",
    limitation:
      "بعد التحويل، لن تتمكن من تعديل الكلمات أو البحث فيها، ولن تقرأها قارئات الشاشة كنصوص.",
  },
  png: { label: "PNG", description: "صورة لشاشات RGB بضغط يحافظ على التفاصيل." },
  webp: { label: "WebP", description: "صورة WebP بألوان RGB للعرض على الشاشات." },
  jpeg: { label: "JPEG", description: "صورة JPEG بألوان RGB للعرض على الشاشات." },
  print: {
    label: "الطباعة أو حفظ PDF",
    description: "اطبع صفحات الدليل أو احفظها بصيغة PDF من المتصفح.",
    limitation: "الألوان بنظام RGB. الملف لا يدعم PDF/X أو فصل ألوان CMYK للمطابع.",
  },
  "tokens-json": {
    label: "عناصر التصميم JSON",
    description: "بيانات نظام الهوية بتنسيق منظم يمكن قراءته برمجيًا.",
  },
  "css-variables": {
    label: "متغيرات CSS",
    description: "متغيرات للألوان بنظام sRGB والخطوط لاستخدامها على الويب.",
  },
  "brand-guidelines": {
    label: "brand-guidelines.md",
    description: "دليل الهوية بصيغة Markdown للقراءة أو الاستخدام مع أدوات الذكاء الاصطناعي.",
  },
  "web-guide": {
    label: "دليل ويب ZIP",
    description: "دليل ثابت يعمل مستقلًا دون الحاجة إلى خادم هوية.",
  },
  delivery: { label: "حزمة التسليم ZIP", description: "ملفات العميل والمطوّر في حزمة واحدة." },
};
