import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Loader2 } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import { cn } from '@/lib/utils';
import { jkdToast } from '@/lib/toast';
import { useAppStore } from '@/store/appStore';
import { EnvatoLimitNotice } from '@/components/access/EnvatoLimitScreen';
import { useDemoCatalog, isComingSoon } from '../useDemoCatalog';
import type { CatalogType, CatalogEntry } from '../useDemoCatalog';
import { DemoCard } from '../DemoCard';
import { DemoImportModal } from '../DemoImportModal';
import { RunningImportModal } from '../RunningImportModal';
import { useRunningImport } from '../useRunningImport';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface CatalogGalleryProps {
  type: CatalogType;
  title: string;
  subtitle: string;
  emptyMessage: string;
}

const ALL = '__all__';

/** Per-type Install button label and whether the Install modal offers a group picker. */
function typeConfig(type: CatalogType): { installLabel: string; selectable: boolean } {
  switch (type) {
    case 'pages':
      return { installLabel: __('Import page', 'jkd-toolkit'), selectable: true };
    case 'demos':
    default:
      return { installLabel: __('Import demo', 'jkd-toolkit'), selectable: true };
  }
}

/** The categories one entry names: its `category` string, split on commas. */
function entryCategories(entry: CatalogEntry): string[] {
  return (entry.category ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
}

/** The category filter: one select, so a catalogue with many categories stays
 *  one line instead of a wrapping row of buttons. */
function FilterBar({
  categories,
  active,
  onSelect,
}: {
  categories: Array<{ id: string; label: string; count: number }>;
  active: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Select value={active} onValueChange={onSelect}>
      <SelectTrigger className="w-56" aria-label={__('Category', 'jkd-toolkit')}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {categories.map((cat) => (
          <SelectItem key={cat.id} value={cat.id}>
            {cat.label} <span className="opacity-60">({cat.count})</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Generic gallery for one catalogue type (demos / pages). A muted filter bar
 * sits above a borderless preview grid; Install opens the typed-pack import
 * modal. Renders an empty state when no packs ship for the type yet.
 */
export function CatalogGallery({ type, title, subtitle, emptyMessage }: CatalogGalleryProps) {
  const { data, isLoading, isError, error } = useDemoCatalog();
  const entries = useMemo(() => data?.[type] ?? [], [data, type]);
  // One shared Demo Import KB link, shown on every gallery (Demos/Pages/...).
  const kbUrl = useAppStore((s) => s.knowledgeBase).demo_import;

  // Refresh syncs the Hub demo catalogue. Gated on the Pro Hub layer being
  // present - NOT on demos already showing - so the customer can always pull
  // updates, newly published demos, or any Hub-side change, and can trigger the
  // very first sync when the catalogue is still empty.
  const queryClient = useQueryClient();
  const hasHubLayer = useAppStore((s) => s.availableModules.demo_import_hub === true);
  const refresh = useMutation({
    mutationFn: () => apiFetch<ApiResponse<{ refreshed: boolean }>>('demo/refresh', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demo-catalog'] });
      jkdToast({ type: 'success', message: __('Demo catalogue refreshed.', 'jkd-toolkit') });
    },
    // Show what the server actually said - a throttle ("you just refreshed") and
    // an unreachable Hub are different problems, and the generic sentence sent
    // the customer to click the same button again in both cases.
    onError: (err: unknown) =>
      jkdToast({
        type: 'error',
        message:
          err instanceof Error && err.message
            ? err.message
            : __('Could not refresh the demo catalogue. Please try again.', 'jkd-toolkit'),
      }),
  });

  const [activeCategory, setActiveCategory] = useState<string>(ALL);
  const [modalEntry, setModalEntry] = useState<CatalogEntry | null>(null);
  // An import already under way - possibly started in another tab, or before a
  // reload. Without this the only sign of it was the next Install failing with
  // "Another import is already in progress".
  const { job, isRunning } = useRunningImport();
  const [watching, setWatching] = useState(false);

  const { installLabel, selectable } = typeConfig(type);

  // Category chips: All + each distinct category, with counts. An entry can sit in
  // several ("Magazine, Blog"), so it counts toward each one it names.
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      for (const c of entryCategories(e)) counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    const list = [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, count]) => ({ id: label, label, count }));
    return [{ id: ALL, label: __('All', 'jkd-toolkit'), count: entries.length }, ...list];
  }, [entries]);

  // The notice is driven by the catalogue itself, not by the licence tier: a
  // locked entry is Hub's answer, and reading it here keeps the banner honest if
  // the rule ever moves (a promotion, a different tier, a per-demo exception).
  const lockedCount = useMemo(() => entries.filter((e) => e.locked).length, [entries]);

  const visible = useMemo(() => {
    const filtered =
      activeCategory === ALL ? entries : entries.filter((e) => entryCategories(e).includes(activeCategory));
    // Coming-soon entries sink below everything installable instead of breaking
    // up the usable grid; the ones without even a picture go last of all.
    const rank = (e: CatalogEntry) => (!isComingSoon(e) ? 0 : e.thumbnail ? 1 : 2);
    return [...filtered].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  }, [entries, activeCategory]);

  return (
    <div className="@container/page space-y-6">
      <PageHeader
        title={title}
        description={subtitle}
        hint={kbUrl ? { url: kbUrl } : undefined}
        actions={
          hasHubLayer ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => refresh.mutate()}
              disabled={refresh.isPending}
            >
              <RefreshCw size={15} aria-hidden className={cn(refresh.isPending && 'animate-spin')} />
              {__('Refresh', 'jkd-toolkit')}
            </Button>
          ) : undefined
        }
      />

      {isRunning && (
        <Alert variant="warning">
          <Loader2 className="animate-spin" />
          <AlertTitle>{__('Import in progress', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>{__('Wait for it to finish before starting another one.', 'jkd-toolkit')}</span>
            <Button variant="link" size="sm" className="h-auto p-0 font-medium text-current underline underline-offset-2 hover:decoration-2" onClick={() => setWatching(true)}>
              {__('Show progress', 'jkd-toolkit')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {lockedCount > 0 && (
        <EnvatoLimitNotice title={__('Some designs are not included with an Envato license', 'jkd-toolkit')}>
          {__(
            'Your Envato license covers the designs that shipped with the version on the marketplace. Anything published since needs a license bought directly from us.',
            'jkd-toolkit'
          )}
        </EnvatoLimitNotice>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 gap-5 @4xl/page:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-[16/10] rounded-lg" />
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          message={error instanceof Error ? error.message : __('Failed to load the catalogue.', 'jkd-toolkit')}
        />
      )}

      {!isLoading && !isError && entries.length === 0 && (
        <EmptyState description={emptyMessage} />
      )}

      {!isLoading && !isError && entries.length > 0 && (
        <>
          {categories.length > 1 && (
            <FilterBar
              categories={categories}
              active={activeCategory}
              onSelect={setActiveCategory}
            />
          )}

          <div className="grid grid-cols-1 gap-5 @4xl/page:grid-cols-2">
            {visible.map((entry) => (
              <DemoCard
                key={entry.slug}
                entry={entry}
                installLabel={installLabel}
                onInstall={setModalEntry}
              />
            ))}
          </div>
        </>
      )}

      <RunningImportModal job={job} open={watching && isRunning} onClose={() => setWatching(false)} />

      <DemoImportModal
        entry={modalEntry}
        type={type}
        selectable={selectable}
        onClose={() => setModalEntry(null)}
      />
    </div>
  );
}
