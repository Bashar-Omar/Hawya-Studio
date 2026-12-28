import { ArrowUpRight, Code, FileDown, FolderLock, Languages, RotateCcw } from "lucide-react";
import { useState } from "react";
import { appMetadata } from "@/app/app-metadata";
import { appRoutes, projectPath } from "@/app/routes/route-config";
import { AppLink, useRouter } from "@/app/routes/RouterProvider";
import { LanguageSwitcher } from "@/components/app/LanguageSwitcher";
import { SkipLink } from "@/components/app/SkipLink";
import { useI18n } from "@/i18n/I18nProvider";
import { Mark, SwatchBook } from "./SwatchBook";
import { SampleTools } from "./SampleTools";
import { inks } from "./sample";
import "./landing.css";

export function LandingPage() {
  const { locale, t } = useI18n();
  const ar = locale === "ar";
  const { navigate } = useRouter();
  const [ink, setInk] = useState(0);
  const [label, setLabel] = useState("Orbit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const current = inks[ink] ?? inks[0];
  const sample = async () => {
    if (busy || !label.trim()) return;
    setBusy(true);
    setError(false);
    try {
      const { createSample } = await import("./create-sample");
      const id = await createSample(label.trim(), ink, locale);
      navigate(projectPath(id));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  const action = (
    <button
      type="button"
      className="sample-button"
      onClick={() => void sample()}
      disabled={busy || !label.trim()}
    >
      {busy ? t("common.loading") : ar ? "جرّب مشروعًا نموذجيًا" : "Try a sample project"}
    </button>
  );
  return (
    <div className="landing-page">
      <SkipLink />
      <header className="landing-header">
        <AppLink className="landing-wordmark" href="/" aria-label={appMetadata.name}>
          <span className="app-mark" aria-hidden="true">
            هـ
          </span>
          {appMetadata.name}
        </AppLink>
        <div className="landing-header__actions">
          <LanguageSwitcher compact />
          <a
            className="toolbar-action"
            href={appMetadata.repositoryUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={t("landing.viewSource")}
          >
            <Code size={18} />
            <span>GitHub</span>
          </a>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="intro">
          <div className="pitch">
            <h1>
              {ar ? "هويتك،" : "Your brand,"} <br />
              {ar ? "في دليل واحد." : "in one guide."}
            </h1>
            <p>
              {ar
                ? "حوّل الشعار والألوان والخطوط إلى دليل هوية جاهز للتسليم بالعربية والإنجليزية. مجانًا، مباشرةً في متصفحك."
                : "Turn logos, colors and type into a client-ready brand guide in English and Arabic. Free, right in your browser."}
            </p>
            <div className="pitch-actions">
              <AppLink href={appRoutes.studio} className="open-studio">
                {t("landing.openStudio")}
                <ArrowUpRight className="directional-icon" size={19} />
              </AppLink>
              {action}
            </div>
            {error && (
              <p role="alert">
                {ar
                  ? "تعذّر إنشاء المثال. تأكد من توفر مساحة تخزين في المتصفح."
                  : "Couldn’t create the sample. Check your browser storage and retry."}
              </p>
            )}
          </div>
          <SwatchBook index={ink} onChange={setInk} />
        </section>
        <div className="proof">
          <section className="proof-work">
            <div className="proof-copy">
              <h2>{ar ? "جرّب هويتك هنا." : "Make it yours."}</h2>
              <p>
                {ar
                  ? "غيّر الاسم واللون، ثم افتح المثال لتعديل الدليل وحفظه على جهازك."
                  : "Change the name and color, then open the sample to edit and save your own copy."}
              </p>
              <label className="field-stack">
                <span>{t("wizard.basic.projectName")}</span>
                <input
                  className="text-input"
                  dir="auto"
                  maxLength={32}
                  value={label}
                  onChange={(e) => setLabel(e.currentTarget.value)}
                />
              </label>
              {!label.trim() && (
                <p role="alert">{ar ? "اكتب اسم المشروع." : "Enter a project name."}</p>
              )}
              <section className="proof-color">
                <h3>{ar ? "اللون الأساسي" : "Primary color"}</h3>
                <div>
                  {inks.map((item, i) => (
                    <button
                      type="button"
                      key={item.hex}
                      aria-label={item.hex}
                      aria-pressed={ink === i}
                      style={{ background: item.hex }}
                      onClick={() => setInk(i)}
                    />
                  ))}
                </div>
              </section>
              <div className="pitch-actions">
                {action}
                <button
                  className="reset-sample"
                  type="button"
                  aria-label={ar ? "إعادة ضبط" : "Reset sample"}
                  onClick={() => {
                    setLabel("Orbit");
                    setInk(0);
                  }}
                >
                  <RotateCcw size={17} />
                </button>
              </div>
              {error && (
                <p role="alert">
                  {ar ? "تعذّر حفظ المشروع النموذجي." : "Couldn’t save the sample project."}
                </p>
              )}
            </div>
            <div className="proof-sheet" dir="ltr">
              <section>
                <h3>Brand guidelines</h3>
                <span style={{ color: current.hex }}>
                  <Mark />
                </span>
                <strong dir="auto">{label.trim() || "—"}</strong>
              </section>
              <section>
                <h3>{current[locale]}</h3>
                <div style={{ background: current.hex }} />
                <code>{current.hex}</code>
              </section>
              <section>
                <h3>Typography</h3>
                <b>Aa</b>
                <b lang="ar" dir="rtl">
                  أب
                </b>
              </section>
            </div>
          </section>
          <SampleTools ink={ink} label={label} ar={ar} />
          <div className="handoff">
            <section>
              <Languages />
              <h2>{ar ? "دليل بلغتين" : "Two languages, one layout"}</h2>
              <p>
                {ar
                  ? "اختار لغة الدليل بشكل مستقل عن لغة الواجهة، وعاين النص في الاتجاهين."
                  : "Set your guide language independently of the interface. Preview both reading directions."}
              </p>
            </section>
            <section>
              <FolderLock />
              <h2>{ar ? "ملفاتك على جهازك" : "Your files stay local"}</h2>
              <p>
                {ar
                  ? "المشاريع محفوظة في المتصفح. نزّل نسخة ‎.hawya قبل مسح بياناته أو تغيير الجهاز."
                  : "Projects live in this browser. Save a .hawya backup before clearing storage or switching devices."}
              </p>
            </section>
            <section>
              <FileDown />
              <h2>{ar ? "اختار صيغة التسليم" : "Choose what to deliver"}</h2>
              <p>
                {ar
                  ? "صدّر صفحات SVG وصور PNG ودليل ويب وملفات ألوان للمطورين."
                  : "Export SVG pages, PNG images, a web guide or design tokens for developers."}
              </p>
            </section>
          </div>
          <section className="final-action">
            <h2>{ar ? "جاهز تبدأ بهويتك؟" : "Ready for your own brand?"}</h2>
            <AppLink className="open-studio" href={appRoutes.newProject}>
              {t("studio.projects.create")}
              <ArrowUpRight size={19} className="directional-icon" />
            </AppLink>
          </section>
        </div>
      </main>
      <footer className="landing-footer">
        <span>{t("landing.footer")}</span>
        <AppLink href="/about">{t("about.title")}</AppLink>
      </footer>
    </div>
  );
}
