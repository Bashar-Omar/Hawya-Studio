import { FileCheck2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

export function SetupFile({
  kind,
  busy,
  existing,
  onContinue,
  onBack,
}: {
  kind: "logo" | "typography";
  busy: boolean;
  existing: string;
  onContinue: (file?: File) => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [file, setFile] = useState<File>();
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const logo = kind === "logo";
  const accept = logo ? ".svg,.png,.jpg,.jpeg,.webp" : ".ttf,.otf,.woff,.woff2";
  return (
    <>
      <button
        className="asset-drop"
        type="button"
        data-over={over}
        disabled={busy}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
        }}
      >
        {file || existing ? <FileCheck2 /> : <Upload />}
        <strong>{file?.name || existing || t("wizard.chooseFile")}</strong>
        <span dir="ltr">{accept.replaceAll(".", "").toUpperCase().split(",").join(" · ")}</span>
      </button>
      <input
        hidden
        type="file"
        ref={input}
        accept={accept}
        aria-label={t(logo ? "brand.logos.uploadAsset" : "brand.type.upload")}
        onChange={(e) => setFile(e.currentTarget.files?.[0])}
      />
      {!logo && <p className="wizard-note">{t("brand.type.rightsReminder")}</p>}
      <div className="wizard-actions wizard-actions--split">
        <Button variant="secondary" onClick={onBack} disabled={busy}>
          {t(logo ? "common.saveExit" : "common.back")}
        </Button>
        <Button disabled={busy} onClick={() => onContinue(file)}>
          {busy
            ? t("common.loading")
            : file || existing
              ? t("common.continue")
              : t("wizard.skipForNow")}
        </Button>
      </div>
    </>
  );
}
