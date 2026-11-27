/**
 * Build-time fallback for `RollbackCard` when module-version-control is excluded
 * from a bundle (Pro-only). The Version Control page renders the card only when
 * that module is available, so in base / Lite this is never mounted.
 */
export function RollbackCard(_props: { themeLabel: string; pluginLabel: string }): null {
  return null;
}
