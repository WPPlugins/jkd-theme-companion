import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Info, RefreshCw, Loader2 } from 'lucide-react';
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
import { useDemoCatalog } from '../useDemoCatalog';
import type { CatalogType, CatalogEntry } from '../useDemoCatalog';
import { DemoCard, PageCard } from '../DemoCard';
import { DemoImportModal } from '../DemoImportModal';
import { RunningImportModal } from '../RunningImportModal';
import { type DemoJob, useRunningImport } from '../useRunningImport';
import { RollbackImport } from '../StopImport';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface CatalogGalleryProps {
  type: CatalogType;
  title: string;
  subtitle: string;
  emptyMessage: string;
}

const ALL = '__all__';
const DEMOS_GRID = 'grid grid-cols-1 gap-5 @4xl/page:grid-cols-2';
const PAGES_GRID = 'grid grid-cols-1 gap-5 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4';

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

/** Position of the first entry naming `category` (Hub's curated order). */
function firstIndex(entries: CatalogEntry[], category: string): number {
  return entries.findIndex((e) => entryCategories(e).includes(category));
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
    // the customer to click the same button again in both cases. A warning, not
    // an error: a failed refresh keeps the last catalogue, nothing is broken.
    onError: (err: unknown) =>
      jkdToast({
        type: 'warning',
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
  // A run nobody drives any more (the tab closed, the connection dropped) is
  // marked interrupted by the server. Say so calmly, once per run.
  // A failed run counts only when it wrote something: a refused start (a demo
  // that could not be downloaded) leaves nothing to finish or undo.
  const ledger = job?.ledger;
  const leftContent = Boolean(
    ledger && ['posts', 'attachments', 'terms', 'overwritten'].some((k) => {
      const v = ledger[k];
      return Array.isArray(v) ? v.length > 0 : Boolean(v && Object.keys(v).length > 0);
    })
  );
  const unfinished = job?.status === 'interrupted' || (job?.status === 'failed' && leftContent);
  const interruptedKey = unfinished ? String(job?.started_at ?? '') : '';
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem('jkd-demo-interrupted') ?? '';
    } catch {
      return '';
    }
  });
  const dismissInterrupted = () => {
    setDismissed(interruptedKey);
    try {
      window.localStorage.setItem('jkd-demo-interrupted', interruptedKey);
    } catch {
      // Storage blocked: the notice just comes back on the next visit.
    }
  };

  const { installLabel, selectable } = typeConfig(type);
  const isPages = type === 'pages';

  // A run this page can drive again: interrupted (or failed after writing), or
  // still "running" with no step in flight and no write for 30s - its tab was
  // reloaded or closed. A long step (a big plugin install) holds the step, so a
  // live driver is never doubled. Only from the gallery of its own type, and only
  // with the selection it was started with (an older job row has none).
  const [resumeJob, setResumeJob] = useState<DemoJob | null>(null);
  const stalled = isRunning && job?.step_live === false && Date.now() / 1000 - (job?.updated_at ?? Infinity) > 30;
  const resumeEntry =
    job?.selection && job.demo_type === type && (unfinished || stalled)
      ? entries.find((e) => e.slug === job.demo_slug)
      : undefined;
  const continueImport = () => {
    if (!job || !resumeEntry) return;
    setWatching(false);
    setResumeJob(job);
    setModalEntry(resumeEntry);
  };

  // Category options: All + each distinct category, with counts. An entry can sit in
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
    // The Hub's order, untouched: the catalogue is curated there (Main first),
    // and re-sorting it here silently overrode that.
    return filtered;
  }, [entries, activeCategory]);

  // Pages under "All" read as one section per category, in the order Hub lists
  // them; an entry in several categories shows in each, the uncategorised last.
  const sections = useMemo(() => {
    if (!isPages || activeCategory !== ALL || categories.length < 2) {
      return [{ label: null as string | null, entries: visible }];
    }
    const out = categories
      .slice(1)
      .map((c) => c.label)
      .sort((a, b) => firstIndex(entries, a) - firstIndex(entries, b))
      .map((label) => ({ label: label as string | null, entries: entries.filter((e) => entryCategories(e).includes(label)) }));
    const other = entries.filter((e) => entryCategories(e).length === 0);
    return other.length > 0 ? [...out, { label: __('Other pages', 'jkd-toolkit') as string | null, entries: other }] : out;
  }, [isPages, activeCategory, categories, entries, visible]);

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
            {resumeEntry ? (
              <Button size="sm" onClick={continueImport}>
                {__('Continue import', 'jkd-toolkit')}
              </Button>
            ) : (
              <Button variant="link" size="sm" className="h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75" onClick={() => setWatching(true)}>
                {__('Show progress', 'jkd-toolkit')}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {lockedCount > 0 && (
        <EnvatoLimitNotice title={__('Some designs are not included with an Envato license', 'jkd-toolkit')}>
          {__(
            'Your Envato license covers the designs that shipped with the version on Envato. Anything published since needs a license bought directly from us.',
            'jkd-toolkit'
          )}
        </EnvatoLimitNotice>
      )}

      {isLoading && (
        <div className={isPages ? PAGES_GRID : DEMOS_GRID}>
          {Array.from({ length: isPages ? 8 : 4 }, (_, i) => (
            <Skeleton key={i} className={cn('rounded-lg', isPages ? 'aspect-[4/3]' : 'aspect-[16/10]')} />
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

          {sections.map((section) => (
            <section key={section.label ?? ''} className="space-y-3">
              {section.label && <h2 className="text-base font-semibold text-foreground">{section.label}</h2>}
              <div className={isPages ? PAGES_GRID : DEMOS_GRID}>
                {section.entries.map((entry) => {
                  const Card = isPages ? PageCard : DemoCard;
                  return (
                    <Card
                      key={entry.slug}
                      entry={entry}
                      installLabel={installLabel}
                      onInstall={setModalEntry}
                      importing={isRunning ? (job?.demo_slug === entry.slug ? 'this' : 'other') : null}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}

      {interruptedKey !== '' && dismissed !== interruptedKey && (
        <Alert variant="info">
          <Info />
          <AlertTitle>{__('The last import did not finish', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>{__('Anything already imported is kept. Continue the import, or undo it.', 'jkd-toolkit')}</span>
            <div className="flex flex-wrap items-center gap-3">
              {resumeEntry && (
                <Button size="sm" onClick={continueImport}>
                  {__('Continue import', 'jkd-toolkit')}
                </Button>
              )}
              <RollbackImport />
              <Button variant="link" size="sm" className="h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75" onClick={dismissInterrupted}>
                {__('Dismiss', 'jkd-toolkit')}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <RunningImportModal job={job} open={watching && isRunning} onClose={() => setWatching(false)} />

      <DemoImportModal
        entry={modalEntry}
        type={type}
        selectable={selectable}
        resume={resumeJob}
        onClose={() => {
          setModalEntry(null);
          setResumeJob(null);
        }}
      />
    </div>
  );
}
