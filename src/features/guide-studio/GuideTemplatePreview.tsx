import { useEffect, useMemo, useState } from "react";
import type { GuidePageView } from "@/application/queries/guide-studio-query";
import { useStudioRuntime } from "@/app/providers/studio-runtime";
import type { ProjectSnapshot } from "@/domain/project/hawya-project";
import type { TemplateLocaleMode } from "@/domain/templates/template-definition";
import { localizedValue } from "@/domain/guide/page-content";
import { resolveRenderedScene } from "@/editor/scene/scene-resolver";
import { SvgExportRenderer } from "@/infrastructure/export/svg-export-renderer";
import { useI18n } from "@/i18n/I18nProvider";

export function GuideTemplatePreview({
  pageView,
  localeMode,
  snapshot,
}: {
  pageView: GuidePageView;
  localeMode: TemplateLocaleMode;
  snapshot: ProjectSnapshot;
}) {
  const { locale, t } = useI18n();
  const { binaries } = useStudioRuntime();
  const { page, template } = pageView;
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const layers = useMemo(
    () => resolveRenderedScene(snapshot, page, localeMode).layers.filter((layer) => layer.visible),
    [snapshot, page, localeMode],
  );
  useEffect(() => {
    const abort = new AbortController();
    let objectUrl: string | undefined;
    setFailed(false);
    void SvgExportRenderer.preview(binaries, snapshot, page, localeMode, abort.signal)
      .then((svg) => {
        if (abort.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true);
      });
    return () => {
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [binaries, snapshot, page, localeMode]);
  if (failed || !template) return <p role="alert">{t("common.unknownError")}</p>;
  return (
    <figure
      className="guide-canvas"
      data-template-id={template.id}
      data-family={template.familyId}
      data-locale-mode={localeMode}
    >
      {url ? (
        <img src={url} alt={localizedValue(page.name, locale)} onError={() => setFailed(true)} />
      ) : (
        <p role="status">{t("common.loading")}</p>
      )}
      <figcaption>
        {layers.map((layer) =>
          layer.type === "text" ? (
            <span className="sr-only" key={layer.id}>
              {layer.text}
            </span>
          ) : layer.type === "shape" && layer.palette ? (
            <span key={layer.id} className="palette-legend">
              {layer.palette.map((color, i) => (
                <code key={snapshot.project.brand.colors.tokens[i]?.id ?? color}>
                  <i style={{ background: color }} />
                  {color}
                </code>
              ))}
            </span>
          ) : null,
        )}
      </figcaption>
    </figure>
  );
}
