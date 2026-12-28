import { useState } from "react";
import { Download } from "lucide-react";
import { inks } from "./sample";

import { contrastRatio } from "@/domain/brand/contrast";

export function SampleTools({ ink, label, ar }: { ink: number; label: string; ar: boolean }) {
  const [light, setLight] = useState(true);
  const bg = inks[ink]?.hex ?? inks[0].hex;
  const color = light ? "#FFFFFF" : "#101010";
  const ratio = contrastRatio(bg, color);
  const css = `:root {\n  --brand: ${bg};\n  --on-brand: ${color};\n}`;
  return (
    <div className="sample-tools">
      <section className="contrast-tool">
        <h2>{ar ? "اختبر وضوح النص" : "Check the contrast"}</h2>
        <div style={{ background: bg, color }} dir="auto">
          {label.trim() || "Orbit"}
        </div>
        <div className="compare-inks">
          <button type="button" onClick={() => setLight(false)} aria-pressed={!light}>
            {ar ? "نص داكن" : "Dark text"}
          </button>
          <button type="button" onClick={() => setLight(true)} aria-pressed={light}>
            {ar ? "نص فاتح" : "Light text"}
          </button>
          <output dir="ltr">{ratio.toFixed(2)} : 1</output>
        </div>
        <p>
          {ratio >= 4.5
            ? ar
              ? "التباين مناسب للنص العادي وفق معيار AA."
              : "Meets AA contrast for regular text."
            : ar
              ? "التباين أقل من المطلوب للنص العادي. جرّب اللون الآخر."
              : "Below AA for regular text. Try the other text color."}
        </p>
      </section>
      <section className="token-tool">
        <h2>{ar ? "جرّب اللون في موقعك" : "Use this color pair"}</h2>
        <pre dir="ltr">{css}</pre>
        <a
          href={`data:text/css;charset=utf-8,${encodeURIComponent(css)}`}
          download="hawya-colors.css"
        >
          <Download size={16} />
          {ar ? "نزّل ملف CSS" : "Download CSS"}
        </a>
      </section>
    </div>
  );
}
