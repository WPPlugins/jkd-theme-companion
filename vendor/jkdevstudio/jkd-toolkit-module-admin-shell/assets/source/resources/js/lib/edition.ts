/**
 * Whether a scope nav item is listed at all. A gated mirror of an absent module
 * shows padlocked; any other item needs its module. Shared by the sidebar and
 * the search so both list the same pages.
 */
export function isNavItemListed(
  item: { requires?: string; gated?: boolean },
  availableModules: Record<string, boolean>
): boolean {
  if (item.gated) return true;
  return !(item.requires && availableModules[item.requires] === false);
}
