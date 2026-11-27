import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';

/** The catalogue content types (the add-on registers `pages`). */
export type CatalogType = 'demos' | 'pages';

/** A normalized catalogue entry as returned by GET /demo/catalog. */
export interface CatalogEntry {
  slug: string;
  name: string;
  /** Small tile shown beside the name (Hub's `thumbnail`); the preview is `thumbnail` here. */
  icon?: string;
  /** Optional one-line subtitle shown under the card title. */
  subtitle?: string;
  category: string;
  thumbnail: string;
  url: string;
  /** Optional public live-preview URL; drives the card's "Live demo" button. */
  preview_url: string;
  imported: boolean;
  /**
   * Whether the demo can be installed in this context (free, or Pro-authorized).
   * Premium previews without access are false - the card locks them behind Pro.
   */
  installable?: boolean;
  /**
   * Listed but not covered by the current license - an Envato key gets the
   * designs that shipped with the marketplace version, not the ones published
   * since. Distinct from `installable`: that one answers "is the Pro layer
   * here", this one "does this license include this design".
   */
  locked?: boolean;
  /** Why an entry is not installable: 'pending' | 'preview' | 'locked'. */
  lock_reason?: string;
  /**
   * Hub-served demos have no public pack URL (analyze fetches the signed pack
   * server-side). The card counts it as installable.
   */
  requires_download?: boolean;
  /** Each plugin may carry a logo URL as `thumbnail` (no plugin brand art is bundled). */
  required_plugins?: Array<string | { slug: string; name?: string; thumbnail?: string }>;
  /** Integrations the demo expects, by slug or as {slug, name}. */
  required_integrations?: Array<string | { slug: string; name?: string }>;
}

export type DemoCatalog = Record<CatalogType, CatalogEntry[]>;

/**
 * Nothing to install yet: Hub says `pending`, or the entry has neither a picture
 * nor a live demo nor a package - an empty card that is a placeholder in all
 * but name.
 */
export function isComingSoon(e: CatalogEntry): boolean {
  return e.lock_reason === 'pending' || (!e.thumbnail && !e.preview_url && !e.installable);
}

const EMPTY_CATALOG: DemoCatalog = { demos: [], pages: [] };

/**
 * The typed demo catalogue (demos / pages) backing the SPA galleries. Entries come
 * from the `hub_catalog` filter: the public Hub catalogue (free demos installable
 * without a license) plus the Pro authorized layer when present.
 */
export function useDemoCatalog() {
  return useQuery({
    queryKey: ['demo-catalog'],
    queryFn: () =>
      apiFetch<ApiResponse<DemoCatalog>>('demo/catalog').then((r) => ({ ...EMPTY_CATALOG, ...r.data })),
  });
}
