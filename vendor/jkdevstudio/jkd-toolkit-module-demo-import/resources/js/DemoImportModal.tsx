import { useEffect, useMemo, useState } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
  CheckCircle2,
  Circle,
  ChevronRight,
  ExternalLink,
  Loader2,
  AlertTriangle,
  Download,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import type { CatalogEntry, CatalogType } from './useDemoCatalog';
import {
  useDemoPack,
  PACK_DISPLAY_STEPS,
  displaySteps,
  stepIndex,
  type PackGroup,
  type PackConflict,
  type PackSelection,
  type PackPreflight,
  type RequirementResult,
} from './useDemoPack';
import {
  PluginLogo,
  IntegrationLogo,
  normalizePlugin,
  normalizeIntegration,
  slugToLabel,
  type DependentPlugin,
  type RequiredIntegration,
} from './PluginLogo';
import { RequirementsPane } from './RequirementsPane';
import placeholderImage from './assets/placeholder.svg';

function buildSelection(groups: PackGroup[], checked: Set<string>): PackSelection {
  return {
    content: groups
      .filter((g) => g.kind === 'content' && g.post_type && checked.has(g.id))
      .map((g) => g.post_type as string),
    media: checked.has('media'),
    settings: checked.has('settings'),
    widgets: checked.has('widgets'),
    theme_options: checked.has('theme_options'),
    customizer: checked.has('customizer'),
    fonts: checked.has('fonts'),
    requirements: true,
  };
}

/**
 * The left preview column (60%). The thumbnail keeps its NATIVE proportions and
 * a missing / 404 preview falls back to the branded placeholder, matching the
 * gallery cards.
 */
function PreviewPane({ entry }: { entry: CatalogEntry }) {
  return (
    <img
      src={entry.thumbnail || placeholderImage}
      alt={entry.name}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = placeholderImage;
      }}
      className="h-auto w-full self-start rounded-lg"
    />
  );
}

/**
 * Install modal for a catalogue entry. On open it (optionally downloads then)
 * analyzes the pack into selectable groups; on Import it drives the typed-pack
 * step machine. The header zone is gone - the close button floats top-right and
 * the demo name lives at the top of the right (info) column. The shell is a
 * 60/40 two-column grid for every working phase; only the success screen
 * collapses to its own size.
 */
export function DemoImportModal({
  entry,
  type,
  selectable,
  onClose,
}: {
  entry: CatalogEntry | null;
  type: CatalogType;
  selectable: boolean;
  onClose: () => void;
}) {
  const homeUrl = useAppStore((s) => s.homeUrl);
  const {
    phase,
    groups,
    percent,
    step,
    log,
    errorMessage,
    issueSummary,
    preflight,
    conflicts,
    failedRequirements,
    analyze,
    continueToSelection,
    beginImport,
    resolveConflicts,
    cancelConflicts,
    reset,
  } = useDemoPack();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  // A new WordPress site ships Search, Recent Posts and Archives in its widget
  // areas, and a demo area that is empty by design would show them. On by default
  // for demos; a page import never touches widgets.
  const [clearWidgets, setClearWidgets] = useState(true);
  const canClearWidgets = type === 'demos';

  // How many requirements the import will actually install on its own - drives
  // whether the progress checklist shows a "Installing required plugins" row.
  const requirementCount =
    (preflight?.plugins ?? []).filter((p) => p.action === 'install').length +
    (preflight?.integrations ?? []).filter((i) => i.action === 'install').length;

  // Analyze (download first for Hub demos) whenever a new entry opens the modal.
  useEffect(() => {
    if (entry) analyze(entry.slug, type, Boolean(entry.requires_download));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.slug]);

  // Default every group to checked once they load.
  useEffect(() => {
    setChecked(new Set(groups.map((g) => g.id)));
  }, [groups]);

  const selection = useMemo(
    () => ({ ...buildSelection(groups, checked), clear_widgets: canClearWidgets && clearWidgets }),
    [groups, checked, canClearWidgets, clearWidgets]
  );
  const nothingSelected =
    selection.content.length === 0 &&
    !selection.media &&
    !selection.settings &&
    !selection.widgets &&
    !selection.theme_options &&
    !selection.customizer &&
    !selection.fonts;

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
      reset();
    }
  };

  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const startImport = () => {
    if (entry) beginImport(entry.slug, type, selection);
  };

  const isDone = phase === 'done';

  return (
    <Dialog open={entry !== null} onOpenChange={handleOpenChange}>
      <DialogContent
        className={isDone ? 'sm:max-w-md' : 'max-h-[88vh] w-[95vw] sm:max-w-[1100px]'}
        showCloseButton={phase !== 'importing'}
      >
        {entry &&
          (isDone ? (
            <SuccessState
              homeUrl={homeUrl}
              issueSummary={issueSummary}
              failedRequirements={failedRequirements}
              onClose={() => handleOpenChange(false)}
            />
          ) : (
            // The options column scrolls on its own. A demo with fifteen groups
            // and two preflight warnings otherwise stretched the modal - and with
            // it the preview column, which then showed the thumbnail floating in
            // a column twice its height.
            <div className="grid gap-8 sm:grid-cols-[3fr_2fr] sm:gap-12">
              <PreviewPane entry={entry} />

              <div className="flex max-h-[68vh] flex-col gap-4 overflow-y-auto pr-1">
                <div>
                  <DialogTitle className="text-[22px] font-semibold leading-tight text-foreground">
                    {entry.name}
                  </DialogTitle>
                  {entry.subtitle ? (
                    <DialogDescription className="mt-1 text-sm text-muted-foreground">
                      {entry.subtitle}
                    </DialogDescription>
                  ) : (
                    <DialogDescription className="sr-only">{entry.name}</DialogDescription>
                  )}
                </div>

                {phase === 'downloading' && (
                  <div className="flex flex-1 flex-col justify-center gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                      <Loader2 size={15} className="animate-spin" aria-hidden />
                      {__('Downloading demo...', 'jkd-toolkit')}
                    </span>
                    <p className="text-sm text-muted-foreground">
                      {__('Fetching the demo package - this only takes a moment.', 'jkd-toolkit')}
                    </p>
                  </div>
                )}

                {phase === 'analyzing' && (
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-5 w-3/5" />
                  </div>
                )}

                {phase === 'error' && (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <AlertTriangle size={40} className="text-destructive" aria-hidden />
                    <div className="space-y-1">
                      <p className="text-lg font-semibold text-foreground">
                        {__('Something went wrong', 'jkd-toolkit')}
                      </p>
                      <p className="text-sm text-muted-foreground">{errorMessage}</p>
                    </div>
                    <Button
                      variant="primary"
                      onClick={() => entry && analyze(entry.slug, type, Boolean(entry.requires_download))}
                    >
                      {__('Try again', 'jkd-toolkit')}
                    </Button>
                  </div>
                )}

                {phase === 'checking' && (
                  <div className="flex flex-1 flex-col justify-center gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                      <Loader2 size={15} className="animate-spin" aria-hidden />
                      {__('Checking for existing content...', 'jkd-toolkit')}
                    </span>
                    <p className="text-sm text-muted-foreground">
                      {__('Looking for posts and pages that already exist on your site.', 'jkd-toolkit')}
                    </p>
                  </div>
                )}

                {phase === 'importing' && (
                  <ImportProgress
                    percent={percent}
                    step={step}
                    log={log}
                    steps={displaySteps(selection, requirementCount)}
                  />
                )}

                {phase === 'conflicts' && (
                  <ConflictPrompt
                    conflicts={conflicts}
                    onOverwrite={() =>
                      entry && resolveConflicts(entry.slug, type, selection, 'overwrite')
                    }
                    onDuplicate={() =>
                      entry && resolveConflicts(entry.slug, type, selection, 'duplicate')
                    }
                    onCancel={cancelConflicts}
                  />
                )}

                {phase === 'requirements' && (
                  <RequirementsPane
                    preflight={preflight}
                    plugins={entry.required_plugins ?? []}
                    onContinue={continueToSelection}
                  />
                )}

                {phase === 'ready' && (
                  <ReadyPane
                    entry={entry}
                    selectable={selectable}
                    groups={groups}
                    checked={checked}
                    toggle={toggle}
                    nothingSelected={nothingSelected}
                    preflight={preflight}
                    clearWidgets={canClearWidgets ? clearWidgets : null}
                    onClearWidgetsChange={setClearWidgets}
                    onStart={startImport}
                  />
                )}
              </div>
            </div>
          ))}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Selection screen: a short instruction, the data-group checkboxes (or a
 * read-only summary for one-click packs), the demo's expandable requirement
 * counters, then Start Import.
 */
function ReadyPane({
  entry,
  selectable,
  groups,
  checked,
  toggle,
  nothingSelected,
  preflight,
  clearWidgets,
  onClearWidgetsChange,
  onStart,
}: {
  entry: CatalogEntry;
  selectable: boolean;
  groups: PackGroup[];
  checked: Set<string>;
  toggle: (id: string) => void;
  nothingSelected: boolean;
  preflight: PackPreflight | null;
  /** null hides the option (page imports). */
  clearWidgets: boolean | null;
  onClearWidgetsChange: (value: boolean) => void;
  onStart: () => void;
}) {
  const plugins = entry.required_plugins ?? [];
  // Preflight names every integration by slug (falling back to the slug itself),
  // so it is the better source once it has run; the catalogue entry only covers
  // the case where preflight has not (or found nothing to check).
  const integrations =
    preflight && preflight.integrations.length > 0
      ? preflight.integrations.map((i) => ({ slug: i.slug, name: i.name }))
      : entry.required_integrations ?? [];

  // Environment limits that would otherwise fail silently DURING the import - the
  // upload quota is hit, the network blocks a file type - leaving a green "complete"
  // on a demo with missing images. This is the last moment the user can act on it.
  const blockers = (preflight?.environment ?? []).filter((e) => e.level === 'error');
  const cautions = (preflight?.environment ?? []).filter((e) => e.level === 'warning');

  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {selectable
          ? __('Choose what to import, then start.', 'jkd-toolkit')
          : __('Review and import.', 'jkd-toolkit')}
      </p>

      {blockers.map((issue) => (
        <Alert key={issue.id} variant="destructive">
          <AlertTriangle />
          <AlertTitle>{__('This site cannot fit the demo', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription>{issue.message}</AlertDescription>
        </Alert>
      ))}

      {cautions.map((issue) => (
        <Alert key={issue.id} variant="warning">
          <AlertTriangle />
          <AlertTitle>{__('Some files will be skipped', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription>{issue.message}</AlertDescription>
        </Alert>
      ))}

      {selectable ? (
        groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {__('This pack has no importable content.', 'jkd-toolkit')}
          </p>
        ) : (
          // Collapsed by default: a demo is normally imported whole, and fifteen
          // checkboxes are fifteen decisions nobody asked for. The count is what
          // is currently selected, so unticking a row is visible while closed.
          <>
          <CounterDisclosure
            label={__('Import everything', 'jkd-toolkit')}
            count={groups.reduce((n, g) => (checked.has(g.id) ? n + g.count : n), 0)}
          >
            {groups.map((g) => (
              <label key={g.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox checked={checked.has(g.id)} onCheckedChange={() => toggle(g.id)} />
                <span className="text-foreground">{g.label}</span>
                <span className="text-muted-foreground">({g.count})</span>
              </label>
            ))}
          </CounterDisclosure>

          {/* A demo is one piece: its pages point at its images, its menus at its
              pages. Leaving a part out is allowed, but the result is not the demo
              in the preview - and that has to be said before the import, not
              discovered afterwards. */}
          {groups.some((g) => !checked.has(g.id)) && (
            <Alert variant="warning">
              <AlertTriangle />
              <AlertTitle>{__('Some parts are left out', 'jkd-toolkit')}</AlertTitle>
              <AlertDescription>
                {__(
                  'The demo is built as one piece. What you skip can leave missing images, empty menus or links that go nowhere.',
                  'jkd-toolkit'
                )}
              </AlertDescription>
            </Alert>
          )}
          </>
        )
      ) : (
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          {groups.map((g) => (
            <li key={g.id} className="flex items-center justify-between">
              <span>{g.label}</span>
              <span className="tabular-nums">{g.count}</span>
            </li>
          ))}
        </ul>
      )}

      {clearWidgets !== null && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <Checkbox
            className="mt-0.5"
            checked={clearWidgets}
            onCheckedChange={(value) => onClearWidgetsChange(value === true)}
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-foreground">{__('Clear widget areas first', 'jkd-toolkit')}</span>
            <span className="text-muted-foreground">
              {__(
                'Widgets already on the site move to Inactive Widgets, so only the demo widgets show.',
                'jkd-toolkit'
              )}
            </span>
          </span>
        </label>
      )}

      <RequirementsList plugins={plugins} integrations={integrations} />

      <Button
        variant="primary"
        className="mt-auto w-full"
        onClick={onStart}
        // A hard blocker (no upload space) means the import CANNOT succeed. Letting
        // them start it anyway would write half a site and then report success.
        disabled={groups.length === 0 || (selectable && nothingSelected) || blockers.length > 0}
      >
        <Download size={15} aria-hidden />
        {__('Start Import', 'jkd-toolkit')}
      </Button>
    </div>
  );
}

/**
 * One expandable counter row: a chevron + label + a slightly-faded "(N)" count,
 * revealing its children when clicked. Used for the import selection and for
 * Required Plugins / Required Integrations.
 */
function CounterDisclosure({
  label,
  count,
  defaultOpen = false,
  children,
}: {
  label: string;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-auto gap-1.5 px-0 font-normal hover:bg-transparent aria-expanded:bg-transparent"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <ChevronRight
          size={15}
          aria-hidden
          className={cn('shrink-0 transition-transform', open && 'rotate-90')}
        />
        <span className="text-foreground">{label}</span>
        <span className="opacity-60">({count})</span>
      </Button>
      {open && <div className="space-y-2 pl-[26px] pt-1.5">{children}</div>}
    </div>
  );
}

/**
 * The demo's prerequisites as expandable counters: "Required Plugins (N)" /
 * "Required Integrations (N)". Expanding a counter lists each item as a logo +
 * name row. Renders nothing when the demo declares neither.
 */
function RequirementsList({
  plugins,
  integrations,
}: {
  plugins: Array<string | DependentPlugin>;
  integrations: Array<string | RequiredIntegration>;
}) {
  if (plugins.length === 0 && integrations.length === 0) return null;

  return (
    <div className="space-y-1">
      {plugins.length > 0 && (
        <CounterDisclosure label={__('Required Plugins', 'jkd-toolkit')} count={plugins.length}>
          {plugins.map((plugin) => {
            const p = normalizePlugin(plugin);
            return (
              <div key={p.slug} className="flex items-center gap-2 text-sm text-foreground">
                <PluginLogo plugin={p} size="sm" />
                <span>{p.name || slugToLabel(p.slug)}</span>
              </div>
            );
          })}
        </CounterDisclosure>
      )}

      {integrations.length > 0 && (
        <CounterDisclosure label={__('Required Integrations', 'jkd-toolkit')} count={integrations.length}>
          {integrations.map((integration) => {
            const i = normalizeIntegration(integration);
            return (
              <div key={i.slug} className="flex items-center gap-2 text-sm text-foreground">
                <IntegrationLogo integration={i} size="sm" />
                <span>{i.name || slugToLabel(i.slug)}</span>
              </div>
            );
          })}
        </CounterDisclosure>
      )}
    </div>
  );
}

/**
 * Progress view: a percent bar over a pre-listed checklist of the import stages.
 */
export function ImportProgress({
  percent,
  step,
  log,
  steps = PACK_DISPLAY_STEPS,
}: {
  percent: number;
  step: string;
  log: string;
  steps?: Array<{ key: string; label: string }>;
}) {
  const current = stepIndex(step);

  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{__('Importing...', 'jkd-toolkit')}</span>
        <span className="tabular-nums text-muted-foreground">{percent}%</span>
      </div>
      <Progress value={percent} />
      <ul className="space-y-2.5">
        {steps.map((s, i) => {
          const idx = stepIndex(s.key);
          const done = current > idx;
          const active = current === idx;
          return (
            <li key={`${s.key}:${i}`} className="flex items-center gap-2.5 text-sm">
              {done ? (
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" aria-hidden />
              ) : active ? (
                <Loader2 size={16} className="shrink-0 animate-spin text-foreground" aria-hidden />
              ) : (
                <Circle size={16} className="shrink-0 text-muted-foreground/40" aria-hidden />
              )}
              <span
                className={cn(
                  done && 'text-foreground',
                  active && 'font-medium text-foreground',
                  !done && !active && 'text-muted-foreground'
                )}
              >
                {s.label}
              </span>
            </li>
          );
        })}
      </ul>
      {log && <p className="sr-only">{log}</p>}
    </div>
  );
}

/**
 * Conflict decision gate, shown in the right column after Import when some
 * content already exists on the site (same slug).
 */
function ConflictPrompt({
  conflicts,
  onOverwrite,
  onDuplicate,
  onCancel,
}: {
  conflicts: PackConflict[];
  onOverwrite: () => void;
  onDuplicate: () => void;
  onCancel: () => void;
}) {
  const total = conflicts.length;

  // Names shown per type before the rest becomes "and N more".
  const SAMPLE = 3;

  const byType = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of conflicts) {
      const label = c.label || c.post_type;
      map.set(label, [...(map.get(label) ?? []), c.title || c.slug]);
    }
    return [...map.entries()];
  }, [conflicts]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <Alert variant="warning">
        <AlertTriangle />
        <AlertTitle>
          {sprintf(
            /* translators: %d: number of conflicting items */
            _n('%d item already exists', '%d items already exist', total, 'jkd-toolkit'),
            total
          )}
        </AlertTitle>
        <AlertDescription>
          {__('Choose what happens to these before importing.', 'jkd-toolkit')}
        </AlertDescription>
      </Alert>

      {/* Which items - "1 item already exists" alone leaves the user picking
          Overwrite blind. Grouped by type with a few names as examples, so a
          demo that collides on 300 posts stays one readable line per type
          instead of a 300-row scroller. */}
      <ul className="space-y-2 text-sm">
        {byType.map(([label, titles]) => (
          <li key={label}>
            <div className="flex items-baseline gap-2">
              <span className="font-medium text-foreground">{label}</span>
              <span className="text-muted-foreground">({titles.length})</span>
            </div>
            <p className="truncate text-muted-foreground">
              {titles.slice(0, SAMPLE).join(', ')}
              {titles.length > SAMPLE &&
                sprintf(
                  /* translators: %d: number of further items not listed by name */
                  __(' and %d more', 'jkd-toolkit'),
                  titles.length - SAMPLE
                )}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="link"
          size="sm"
          className="px-0 text-destructive underline hover:text-destructive/80"
          onClick={onCancel}
        >
          {__('Cancel', 'jkd-toolkit')}
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onDuplicate}>
            {__('Keep both', 'jkd-toolkit')}
          </Button>
          <Button variant="primary" size="sm" onClick={onOverwrite}>
            {__('Overwrite', 'jkd-toolkit')}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Post-import success screen. The modal collapses to this block's size.
 *
 * `issueSummary` is set when the import finished but lost something along the way -
 * an image that 404'd, a reference to content the user chose not to import. The run
 * genuinely succeeded, so this is not an error state, but saying nothing would mean
 * the user discovers the gaps themselves, later, with no idea what happened.
 */
function SuccessState({
  homeUrl,
  issueSummary,
  failedRequirements,
  onClose,
}: {
  homeUrl: string;
  issueSummary: string | null;
  failedRequirements: RequirementResult[];
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <DialogTitle className="sr-only">{__('Import complete', 'jkd-toolkit')}</DialogTitle>
      {issueSummary ? (
        <AlertTriangle size={44} className="text-amber-500" aria-hidden />
      ) : (
        <CheckCircle2 size={44} className="text-emerald-600" aria-hidden />
      )}
      <div className="space-y-1">
        <p className="text-lg font-semibold text-foreground">
          {issueSummary
            ? __('Demo installed, with some gaps', 'jkd-toolkit')
            : `${__('Congratulations! Demo installed', 'jkd-toolkit')} 🎉`}
        </p>
        <p className="text-sm text-muted-foreground">
          {issueSummary ?? __('The content has been imported into your site.', 'jkd-toolkit')}
        </p>
      </div>

      {failedRequirements.length > 0 && (
        <Alert variant="warning" className="w-full">
          <AlertTriangle />
          <AlertTitle>{__('Some plugins could not be set up', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription>
            <ul className="space-y-1">
              {failedRequirements.map((r) => (
                <li key={`${r.kind}:${r.slug}`}>
                  <span className="font-medium">{r.name}</span>
                  {r.error ? `: ${r.error}` : ''}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-center gap-2 pt-1">
        {homeUrl && (
          <Button variant="primary" asChild>
            <a href={homeUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} aria-hidden />
              {__('View website', 'jkd-toolkit')}
            </a>
          </Button>
        )}
        <Button variant="secondary" onClick={onClose}>
          {__('Back to admin', 'jkd-toolkit')}
        </Button>
      </div>
    </div>
  );
}
