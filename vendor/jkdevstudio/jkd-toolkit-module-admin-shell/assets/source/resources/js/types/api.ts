/**
 * Shared REST envelope type returned by every JkdToolkit `/wp-json/jkd-toolkit/v1/*`
 * endpoint. Mirrored on the PHP side as `RestController::successResponse()` /
 * `errorResponse()` - see packages/core/src/Api/AbstractRestController.php.
 *
 * Lives at this stable location so any module's hooks can import the type
 * without coupling itself to module-license's `useLicenseStatus.ts` (which
 * was the historical home of this declaration).
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * Hub `GET /api/v1/item/{sourceId}` payload, served both as
 * `window.__JKD_TOOLKIT__.itemInfo` (the bootstrap seed) and by
 * `GET /wp-json/jkd-toolkit/v1/item-info` (the `['itemInfo']` query).
 *
 * ONE declaration for both, so a Hub field rename is a single edit that then
 * fails the typecheck at every consumer - rather than compiling clean and
 * rendering a blank logo. `sources` lists where the product is sold;
 * `latest_version` is a per-package-line map, never a scalar. Null-ish blocks
 * mean Hub was unreachable (`is_fallback`).
 */
export interface ItemInfo {
  name: string;
  type_label: string | null;
  /** 'lite' = a wordpress.org edition exists; 'free' = the product is given away. */
  sources: Array<'envato' | 'creem' | 'lite' | 'free'>;
  product_thumbnail: string | null;
  product_image: string | null;
  preview_url: string | null;
  product_url: string | null;
  latest_version: { theme: string | null; plugin: string | null } | null;
  is_fallback: boolean;
  links: {
    docs: string | null;
    support: string | null;
    marketplace: string | null;
    changelog: string | null;
    roadmap: string | null;
  } | null;
  features: {
    has_changelog: boolean;
    has_roadmap: boolean;
    has_docs: boolean;
    updates: boolean;
  } | null;
}
