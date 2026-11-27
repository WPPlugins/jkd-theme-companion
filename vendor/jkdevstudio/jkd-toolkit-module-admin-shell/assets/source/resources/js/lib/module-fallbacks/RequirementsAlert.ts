/**
 * Build-time fallback for `RequirementsAlert` when module-diagnostics is
 * excluded from a bundle (diagnostics is Pro-only). The real component already
 * renders null without the diagnostics data source, so the fallback is a no-op
 * - the free demo-import / integrations / fonts pages simply show no
 * requirements banner.
 */
export type RequirementFeature = 'demo-import' | 'integrations' | 'updates' | 'fonts';

export function RequirementsAlert(_props: { feature: RequirementFeature; className?: string }): null {
  return null;
}
