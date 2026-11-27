import { useQuery } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { useAppStore } from '../../store/appStore';
import { apiFetch } from '../../api/client';
import type { ApiResponse, ItemInfo } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { cn } from '../../lib/utils';

/**
 * Theme brand block - logo + theme name + version + edition badge.
 *
 * Single source for the brand identity row, reused by the Dashboard-scope
 * sidebar header AND the mobile top bar (so the two never drift). The caller
 * supplies the wrapper padding/border via `className`; this renders the inner
 * row. The `itemInfo` query shares the TanStack cache with the sidebar
 * (same query key), so mounting it twice costs nothing.
 */
const EDITION_VARIANTS = ['info', 'lite', 'brand', 'success', 'warning'] as const;

export function BrandHeader({ className }: { className?: string }) {
  const editionBadge = useAppStore((s) => s.editionBadge);
  const { themeName, themeVersion, themeLogo } = useAppStore();
  // The route ships with the Pro Hub client only; free and Lite sites keep the
  // (empty) bootstrap seed instead of a 404 on every screen.
  const hasItemInfo = useAppStore((s) => s.availableModules.item_info === true);

  const { data: itemInfo } = useQuery<ItemInfo>({
    queryKey: ['itemInfo'],
    queryFn: () => apiFetch<ApiResponse<ItemInfo>>('item-info').then((r) => r.data),
    enabled: hasItemInfo,
  });

  const externalLogoSrc =
    themeLogo ||
    (itemInfo?.product_thumbnail && !itemInfo.is_fallback ? itemInfo.product_thumbnail : null);
  // Prefer the PHP-resolved themeName so the edition-driven " Pro" suffix
  // (ConfigManager::displayName()) wins over the plain Hub item name.
  const displayName = themeName || itemInfo?.name || 'JKD Toolkit';

  return (
    <div className={cn('flex items-center gap-3 overflow-hidden', className)}>
      {externalLogoSrc ? (
        <img
          src={externalLogoSrc}
          alt={displayName}
          className="size-8 flex-shrink-0 rounded-lg object-contain"
        />
      ) : (
        <StudioMark className="size-8 flex-shrink-0 rounded-lg overflow-hidden" />
      )}
      <div className="min-w-0 flex-1">
        <span className="text-foreground text-[14px] font-semibold block leading-tight whitespace-nowrap truncate">
          {displayName}
        </span>
        {themeVersion && (
          <span className="text-muted-foreground text-xs block leading-tight whitespace-nowrap truncate mt-px">
            {sprintf(
              /* translators: %s: theme version number */
              __('version %s', 'jkd-toolkit'),
              themeVersion
            )}
          </span>
        )}
      </div>
      {editionBadge && (
        <Badge
          // A theme can set the variant through a filter; one the Badge does not
          // have would render an unstyled chip, so it falls back to `info`.
          variant={EDITION_VARIANTS.find((v) => v === editionBadge.variant) ?? 'info'}
          size="sm"
          className="shrink-0"
        >
          {editionBadge.label}
        </Badge>
      )}
    </div>
  );
}

export function StudioMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="80" height="80" className="fill-primary" />
      <path
        d="M64 52.069C64 59.2106 58.1602 65 50.9565 65H16V15H64V52.069ZM26.9565 34.4828H42.087V45.3448H26.9565V54.138H45.9288C49.8581 54.138 53.0435 50.973 53.0435 47.069V25.862H26.9565V34.4828Z"
        className="fill-primary-foreground"
      />
    </svg>
  );
}
