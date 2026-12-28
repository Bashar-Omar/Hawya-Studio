import type { AuditIssueCode } from "@/domain/audit/audit-engine";
import type { MessageKey } from "@/i18n/types";
export const ISSUE_KEYS: Record<AuditIssueCode, MessageKey> = {
  "missing-primary-logo": "audit.issue.missingPrimaryLogo",
  "missing-primary-color": "audit.issue.missingPrimaryColor",
  "missing-body-style": "audit.issue.missingBodyStyle",
  "unresolved-guide-page": "audit.issue.unresolvedGuidePage",
  "missing-binary": "audit.issue.missingBinary",
  "duplicate-source-hash": "audit.issue.duplicateSourceHash",
  "huge-asset": "audit.issue.hugeAsset",
  "unsanitized-svg": "audit.issue.unsanitizedSvg",
  "missing-logo-asset": "audit.issue.missingLogoAsset",
  "missing-font-asset": "audit.issue.missingFontAsset",
  "missing-layer-asset": "audit.issue.missingLayerAsset",
  "missing-project-asset": "audit.issue.missingProjectAsset",
  "missing-color-token": "audit.issue.missingColorToken",
  "missing-text-style-token": "audit.issue.missingTextStyleToken",
  "detached-color-token": "audit.issue.detachedColorToken",
  "detached-text-style": "audit.issue.detachedTextStyle",
  "stale-print-value": "audit.issue.stalePrintValue",
  "arabic-font-coverage": "audit.issue.arabicFontCoverage",
  "arabic-font-shaping-review": "audit.issue.arabicFontShapingReview",
  "invalid-local-override": "audit.issue.invalidLocalOverride",
  "empty-guide-section": "audit.issue.emptyGuideSection",
  "incompatible-page-template": "audit.issue.incompatiblePageTemplate",
  "layer-outside-page": "audit.issue.layerOutsidePage",
  "zero-layer-size": "audit.issue.zeroLayerSize",
  "hidden-required-slot": "audit.issue.hiddenRequiredSlot",
};

export function auditKey(code: string) {
  const key = code.replace(/^audit\./, "");
  return Object.hasOwn(ISSUE_KEYS, key) ? ISSUE_KEYS[key as AuditIssueCode] : undefined;
}
