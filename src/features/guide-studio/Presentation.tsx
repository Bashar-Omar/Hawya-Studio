import { ChevronLeft, ChevronRight, Presentation as PresentIcon, X } from "lucide-react";
import { useRef, useState } from "react";
import type { GuidePageView, GuideStudioView } from "@/application/queries/guide-studio-query";
import type { PageId } from "@/domain/guide/guide-document";
import { localizedValue } from "@/domain/guide/page-content";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/button";
import { GuideTemplatePreview } from "./GuideTemplatePreview";

interface Props {
  view: GuideStudioView;
  selected: GuidePageView;
  onSelect: (id: PageId) => void;
}
export function Presentation({ view, selected, onSelect }: Props) {
  const { locale, t } = useI18n();
  const ar = locale === "ar";
  const title = ar ? "عرض الدليل" : "Present guide";
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const order = view.snapshot.project.guide.pageOrder;
  const index = order.indexOf(selected.page.id);
  const move = (at: number) => {
    const id = order[at];
    if (id) onSelect(id);
  };
  const axis = ar ? -1 : 1;
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <PresentIcon size={16} aria-hidden="true" />
        {title}
      </Button>
      <dialog
        ref={dialog}
        className="folio-dialog"
        aria-label={title}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          switch (event.key) {
            case "ArrowLeft":
              move(index - axis);
              break;
            case "ArrowRight":
              move(index + axis);
              break;
            case "Home":
              move(0);
              break;
            case "End":
              move(order.length - 1);
              break;
            default:
              return;
          }
          event.preventDefault();
        }}
      >
        {open && (
          <>
            <div
              className="folio-screen"
              onTouchStart={(e) => {
                const point = e.touches[0];
                touch.current =
                  point && e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
              }}
              onTouchEnd={(e) => {
                const point = e.changedTouches[0];
                const start = touch.current;
                touch.current = null;
                if (!point || !start) return;
                const dx = start.x - point.clientX;
                if (Math.abs(dx) > Math.max(48, Math.abs(start.y - point.clientY) * 1.4))
                  move(index + axis * Math.sign(dx));
              }}
            >
              <GuideTemplatePreview
                pageView={selected}
                snapshot={view.snapshot}
                localeMode={view.localeMode}
                key={selected.page.id}
              />
            </div>
            <div className="folio-controls">
              <span aria-live="polite">{localizedValue(selected.page.name, locale)}</span>
              <button
                type="button"
                aria-label={ar ? "الصفحة السابقة" : "Previous page"}
                disabled={index === 0}
                onClick={() => move(index - 1)}
              >
                <ChevronLeft className="directional-icon" size={21} />
              </button>
              <output dir="ltr">
                {index + 1} / {order.length}
              </output>
              <button
                type="button"
                aria-label={ar ? "الصفحة التالية" : "Next page"}
                disabled={index === order.length - 1}
                onClick={() => move(index + 1)}
              >
                <ChevronRight className="directional-icon" size={21} />
              </button>
              <button
                type="button"
                aria-label={t("dialog.close")}
                onClick={() => dialog.current?.close()}
              >
                <X size={20} />
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
