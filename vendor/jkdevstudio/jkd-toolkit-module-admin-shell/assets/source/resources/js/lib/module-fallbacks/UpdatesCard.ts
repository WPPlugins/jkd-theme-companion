/**
 * Build-time fallback for `UpdatesCard` when module-version-control is excluded
 * from a bundle (Pro-only). The Version Control page renders the card only when
 * that module is available; Lite shows the native updates tab instead.
 */
export function UpdatesCard(_props: { themeLabel: string; pluginLabel: string }): null {
  return null;
}
