export const inks = [
  { hex: "#244BEE", en: "Cobalt", ar: "كوبالت" },
  { hex: "#B7C9FF", en: "Periwinkle", ar: "أزرق فاتح" },
  { hex: "#FF6036", en: "Vermilion", ar: "برتقالي" },
  { hex: "#D7F56A", en: "Citron", ar: "ليموني" },
  { hex: "#191B20", en: "Carbon", ar: "فحمي" },
] as const;

export const emblem = Array.from({ length: 12 }, (_, i) => i * 30);
export const petal = "M46 49L46 2Q58 2 64 8L52 49Z";
export function sampleMark(ink: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 100 100"><g fill="${ink}">${emblem.map((angle) => `<path transform="rotate(${angle} 50 50)" d="${petal}"/>`).join("")}</g></svg>`;
}
