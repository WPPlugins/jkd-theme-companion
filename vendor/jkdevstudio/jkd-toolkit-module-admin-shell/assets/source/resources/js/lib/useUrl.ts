import { useAppStore } from '@/store/appStore';

/**
 * Read an external URL from the framework-wide `links` block (resolved
 * server-side from jkd.config.php `links.*` overrides + Hub item-info
 * defaults). Returns null when the key is missing, null in config, or an
 * empty string (theme explicitly opted out).
 *
 * Known keys (extensible - themes may add custom):
 *   docs, support, support_forum, rate, roadmap, community,
 *   changelog, main_website, customers_hub, bug_report, subscribe
 *
 * Used by the Utility Rail Resources list and any future external-link
 * surface. The single canonical reach so URL keys can't drift between
 * call sites.
 */
export function useUrl(key: string): string | null {
  const links = useAppStore((s) => s.links);
  const value = links[key];
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return value;
}
