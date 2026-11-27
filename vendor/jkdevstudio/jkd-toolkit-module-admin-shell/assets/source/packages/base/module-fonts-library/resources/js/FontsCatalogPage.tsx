import { useEffect, useMemo, useState } from 'react';
import { Check, Lock, RefreshCw, Search } from 'lucide-react';
import { jkdToast } from '@/lib/toast';
import { __, _n, sprintf } from '@wordpress/i18n';
import { useAppStore } from '@/store/appStore';
import { useProLock } from '@/components/access/useProLock';
import {
  useFontsLibrary,
  useFontsCatalog,
  useFontsProviders,
  useAddToLibrary,
  useRefreshCatalog,
} from './useFonts';
import type { FontFamilyItem } from './useFonts';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { ProChip } from '@/components/access/ProChip';
import { useFontPreview } from '@/lib/useFontPreview';
import { sourceBadgeVariant } from './sourceBadge';
import { cn } from '@/lib/utils';

function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// 25 fills the widest grid (5 columns) into even rows; 24 left a ragged
// trailing row of 4.
const PER_PAGE = 25;

function CatalogCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-16 rounded-full mt-1" />
        <Skeleton className="h-8 w-full rounded-lg mt-2" />
      </CardContent>
    </Card>
  );
}

function Pagination({
  page,
  totalPages,
  isFetching,
  onChange,
  className,
}: {
  page: number;
  totalPages: number;
  isFetching: boolean;
  onChange: (next: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className={cn('flex items-center justify-between gap-2', className)}>
      <Button
        variant="dark"
        size="sm"
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1 || isFetching}
      >
        {__('Previous', 'jkd-toolkit')}
      </Button>
      <span className="text-sm text-muted-foreground">
        {sprintf(__('Page %1$d / %2$d', 'jkd-toolkit'), page, totalPages)}
      </span>
      <Button
        variant="dark"
        size="sm"
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages || isFetching}
      >
        {__('Next', 'jkd-toolkit')}
      </Button>
    </div>
  );
}

/**
 * Count + pagination row. Reused above and below the grid so both bars are
 * pixel-identical.
 */
function ResultsBar({
  total,
  isFetching,
  page,
  totalPages,
  onChange,
  className,
}: {
  total: number;
  isFetching: boolean;
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between gap-2', className)}>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {sprintf(_n('%d font found', '%d fonts found', total, 'jkd-toolkit'), total)}
        {isFetching && ` - ${__('updating...', 'jkd-toolkit')}`}
      </p>
      <Pagination
        page={page}
        totalPages={totalPages}
        isFetching={isFetching}
        onChange={onChange}
      />
    </div>
  );
}

export default function FontsCatalogPage() {
  const [searchInput, setSearchInput] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);

  const search = useDebouncedValue(searchInput, 250);

  useEffect(() => {
    setPage(1);
  }, [search, source]);

  const { data, isLoading, isFetching, isError, error, refetch } = useFontsCatalog({
    page,
    per_page: PER_PAGE,
    search,
    source,
  });
  const { data: library } = useFontsLibrary();
  const { data: providersData } = useFontsProviders();
  const add = useAddToLibrary();
  const refresh = useRefreshCatalog();

  // Source filter options. Every option is always listed so the user sees the
  // full provider landscape; locked sources render disabled with a padlock.
  // useProLock, not useLicenseGate: without the License module the gate reads
  // as licensed, which would hide the locked teaser on a free site.
  const licensed = !useProLock().shouldLock;
  const isProEdition = useAppStore((s) => s.availableModules.license === true);
  const providerSlugs = useMemo(
    () => new Set((providersData?.providers ?? []).map((p) => p.slug)),
    [providersData],
  );

  const sourceOptions: Array<{ value: string; label: string; locked: boolean }> = [
    { value: 'all', label: __('All sources', 'jkd-toolkit'), locked: false },
    { value: 'system', label: __('System', 'jkd-toolkit'), locked: false },
    // Google is a single source. While unlicensed it reads as the self-hosted
    // catalog plus a locked teaser for the full live library; once licensed the
    // two collapse into one plain "Google Fonts".
    { value: 'google', label: licensed ? __('Google Fonts', 'jkd-toolkit') : __('Google Fonts (stored on your site)', 'jkd-toolkit'), locked: false },
    ...(!licensed
      ? [{ value: '__google_api', label: __('Google Fonts (full library)', 'jkd-toolkit'), locked: true }]
      : []),
    { value: 'typekit', label: __('Typekit', 'jkd-toolkit'), locked: !(licensed && providerSlugs.has('typekit')) },
    // Custom uploads are intentionally absent: uploaded fonts live only in the
    // Library (they would always read as "in Library" here), so the Catalog
    // neither lists them nor offers them as a source filter.
  ];

  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<Set<string>>(new Set());

  const librarySlugs = useMemo(
    () => new Set((library?.items ?? []).map((it) => it.slug)),
    [library],
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  useFontPreview(items);

  const handleAdd = (item: FontFamilyItem) => {
    setPendingSlug(item.slug);
    add.mutate(
      { slug: item.slug },
      {
        onSuccess: () => {
          setJustAdded((s) => new Set(s).add(item.slug));
          jkdToast({ type: 'success', message: sprintf(__('%s added to your library.', 'jkd-toolkit'), item.family) });
        },
        onError: (e) =>
          jkdToast({ type: 'error', message: e instanceof Error ? e.message : __('Could not add font to library.', 'jkd-toolkit') }),
        onSettled: () => setPendingSlug(null),
      },
    );
  };

  const handleRefresh = () => {
    refresh.mutate(undefined, {
      onSuccess: () => jkdToast({ type: 'success', message: __('Catalog refreshed.', 'jkd-toolkit') }),
      onError: () => jkdToast({ type: 'error', message: __('Could not refresh the catalog.', 'jkd-toolkit') }),
    });
  };

  // Controls applied to native <input>/<select> via wrapping classes. The
  // shadcn primitives render the actual elements; we set bg-white so they
  // stand out on the page's gray surface.
  const controlBg = 'bg-white';

  return (
    <div className="@container/page space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder={__('Search fonts...', 'jkd-toolkit')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={cn('pl-9', controlBg)}
              aria-label={__('Search fonts', 'jkd-toolkit')}
            />
          </div>
          <Select
            value={source || 'all'}
            onValueChange={(v) => setSource(v === 'all' ? '' : v)}
          >
            <SelectTrigger className={cn('w-32 sm:w-40', controlBg)} aria-label={__('Filter by source', 'jkd-toolkit')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sourceOptions.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.locked}
                  // Keep the row at full opacity so the PRO chip stays vivid; the
                  // locked cue is carried by the muted label + padlock instead.
                  className={opt.locked ? 'data-[disabled]:opacity-100' : undefined}
                >
                  <span className={cn('flex items-center gap-1.5', opt.locked && 'text-muted-foreground')}>
                    {opt.locked && <Lock size={12} aria-hidden className="text-muted-foreground" />}
                    {opt.label}
                    {opt.locked && !isProEdition && <ProChip className="ml-1" />}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="primary"
          size="control"
          iconLeft={RefreshCw}
          onClick={handleRefresh}
          loading={refresh.isPending}
          loadingText={__('Refreshing', 'jkd-toolkit')}
        >
          {__('Refresh catalog', 'jkd-toolkit')}
        </Button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid grid-cols-2 @sm/page:grid-cols-3 @2xl/page:grid-cols-4 @4xl/page:grid-cols-5 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <CatalogCardSkeleton key={i} />)}
        </div>
      )}

      {/* Error */}
      {isError && !isLoading && (
        <ErrorState
          message={error instanceof Error ? error.message : __('Failed to load catalog.', 'jkd-toolkit')}
          onRetry={() => refetch()}
        />
      )}

      {/* Empty */}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          description={
            search
              ? sprintf(__('No fonts found for "%s". Try a different search or refresh the catalog.', 'jkd-toolkit'), search)
              : __('No fonts match your filters - try a different filter or refresh the catalog.', 'jkd-toolkit')
          }
        />
      )}

      {/* Results */}
      {!isLoading && !isError && items.length > 0 && (
        <>
          <ResultsBar
            total={total}
            isFetching={isFetching}
            page={page}
            totalPages={totalPages}
            onChange={setPage}
          />

          <div className="grid grid-cols-2 @sm/page:grid-cols-3 @2xl/page:grid-cols-4 @4xl/page:grid-cols-5 gap-4">
            {items.map((item) => {
              const inLibrary = librarySlugs.has(item.slug) || justAdded.has(item.slug);
              const isAdding = pendingSlug === item.slug;
              return (
                <Card key={item.slug} className="flex aspect-[12/10] flex-col">
                  {/* min-h-0, never overflow-hidden: the CTA sits flush at the
                      bottom of this box and its slab edge is painted OUTSIDE the
                      border box, so clipping here shaves the button's edge off.
                      Long names are already handled by truncate / line-clamp. */}
                  <CardContent className="flex min-h-0 flex-1 flex-col gap-2">
                    <p
                      className="truncate text-lg font-semibold text-foreground"
                      style={{ fontFamily: `'${item.family}', ${item.category || 'sans-serif'}` }}
                      title={item.family}
                    >
                      {item.family}
                    </p>
                    <p
                      className="text-sm text-muted-foreground flex-1 line-clamp-2"
                      style={{ fontFamily: `'${item.family}', ${item.category || 'sans-serif'}` }}
                    >
                      {__('The quick brown fox jumps over the lazy dog', 'jkd-toolkit')}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge size="sm" variant={sourceBadgeVariant(item.source)} className="capitalize">
                        {item.source}
                      </Badge>
                      {item.variants.length > 0 && (
                        <span className="text-[11px] text-muted-foreground/80">
                          {sprintf(
                            _n('%d variant', '%d variants', item.variants.length, 'jkd-toolkit'),
                            item.variants.length,
                          )}
                        </span>
                      )}
                    </div>
                    {inLibrary ? (
                      <Button
                        variant="dark"
                        size="sm"
                        iconLeft={Check}
                        disabled
                        className="mt-1 w-full"
                      >
                        {__('In library', 'jkd-toolkit')}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleAdd(item)}
                        loading={isAdding}
                        loadingText={__('Adding', 'jkd-toolkit')}
                        className="mt-1 w-full"
                      >
                        {__('Add to library', 'jkd-toolkit')}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <ResultsBar
            total={total}
            isFetching={isFetching}
            page={page}
            totalPages={totalPages}
            onChange={setPage}
            className="pt-2"
          />
        </>
      )}
    </div>
  );
}
