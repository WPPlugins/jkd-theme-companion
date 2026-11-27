/**
 * Build-time fallback for `resolveUpgradeUrl` when module-upgrade is excluded
 * from a bundle. module-upgrade is the marketing layer present only when the
 * License module is absent, so it ships in base/lite/bundled but NOT in the pro
 * bundle. In a pro build there is no upgrade target (already licensed) and
 * `upgradeCta` is null, so the real resolver returns null too - this fallback
 * mirrors that, keeping the host UpgradeButton import resolvable.
 */
export function resolveUpgradeUrl(): string | null {
  return null;
}
