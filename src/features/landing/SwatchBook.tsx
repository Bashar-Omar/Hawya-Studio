import { useState, type CSSProperties } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { inks, emblem, petal } from "./sample";

export function Mark() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
      {emblem.map((a) => (
        <path key={a} d={petal} transform={`rotate(${a} 50 50)`} />
      ))}
    </svg>
  );
}

export function SwatchBook({ index, onChange }: { index: number; onChange: (i: number) => void }) {
  const { locale } = useI18n();
  const [closed, setClosed] = useState(false);
  return (
    <div className="book-stage" dir="ltr">
      <button
        className="book"
        type="button"
        aria-label={locale === "ar" ? "فتح وإغلاق عينات الألوان" : "Fold or spread color samples"}
        aria-expanded={!closed}
        onPointerMove={(e) => {
          if (
            e.pointerType !== "mouse" ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
          )
            return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            "--tilt",
            `${(12 * (e.clientX - box.left)) / box.width - 6}deg`,
          );
          e.currentTarget.style.setProperty(
            "--lift",
            `${(10 * (e.clientY - box.top)) / box.height - 5}deg`,
          );
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty("--tilt");
          e.currentTarget.style.removeProperty("--lift");
        }}
        onClick={() => setClosed(!closed)}
      >
        <span className="book-stack" aria-hidden="true">
          {inks.map((ink, i) => {
            const order = (i - index + inks.length) % inks.length;
            return (
              <span
                className="leaf"
                data-ink={i}
                key={ink.hex}
                style={{ "--i": order, "--ink": ink.hex } as CSSProperties}
              >
                <span className="leaf-code">{ink.hex}</span>
                <span className="leaf-title">
                  Orbit<sup>✳</sup>
                </span>
                <Mark />
                <span className="leaf-label">
                  Brand Identity
                  <br />
                  Color System
                </span>
                {order === 0 && <span className="bolt" />}
              </span>
            );
          })}
        </span>
      </button>
      <fieldset
        className="ink-options"
        aria-label={locale === "ar" ? "اللون الأساسي" : "Primary color"}
      >
        {inks.map((ink, i) => (
          <button
            key={ink.hex}
            type="button"
            title={ink[locale]}
            aria-label={ink[locale]}
            aria-pressed={i === index}
            onClick={() => {
              onChange(i);
              setClosed(false);
            }}
          >
            <span style={{ background: ink.hex }} />
          </button>
        ))}
      </fieldset>
    </div>
  );
}
