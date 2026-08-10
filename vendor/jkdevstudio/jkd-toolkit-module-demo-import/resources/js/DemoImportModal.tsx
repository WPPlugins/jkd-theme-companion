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
  stepIndex,
  type PackGroup,
  type PackConflict,
  type PackSelection,
  type PackPreflight,
} from './useDemoPack';
import {
  PluginLogo,
  IntegrationLogo,
  normalizePlugin,
  slugToLabel,
  type DependentPlugin,
} from './PluginLogo';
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
    analyze,
    beginImport,
    resolveConflicts,
    cancelConflicts,
    reset,
  } = useDemoPack();
  const [checked, setChecked] = useState<Set<string>>(new Set());

  // Analyze (download first for Hub demos) whenever a new entry opens the modal.
  useEffect(() => {
    if (entry) analyze(entry.slug, type, Boolean(entry.requires_download));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.slug]);

  // Default every group to checked once they load.
  useEffect(() => {
    setChecked(new Set(groups.map((g) => g.id)));
  }, [groups]);

  const selection = useMemo(() => buildSelection(groups, checked), [groups, checked]);
  const nothingSelected =
    selection.content.length === 0 &&
    !selection.media &&
    !selection.settings &&
    !selection.widgets &&
    !selection.theme_options &&
    !selection.customizer;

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
        className={isDone ? 'sm:max-w-md' : 'w-[95vw] sm:max-w-[850px]'}
        showCloseButton={phase !== 'importing'}
      >
        {entry &&
          (isDone ? (
            <SuccessState
              homeUrl={homeUrl}
              issueSummary={issueSummary}
              onClose={() => handleOpenChange(false)}
            />
          ) : (
            <div className="grid gap-8 sm:grid-cols-[3fr_2fr] sm:gap-12">
              <PreviewPane entry={entry} />

              <div className="flex flex-col gap-4">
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
                  <div className="flex flex-1 flex-col items-start gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-destructive">
                      <AlertTriangle size={16} aria-hidden />
                      {__('Something went wrong', 'jkd-toolkit')}
                    </span>
                    <p className="text-muted-foreground">{errorMessage}</p>
                    <Button
                      variant="outline"
                      size="sm"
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

                {phase === 'importing' && <ImportProgress percent={percent} step={step} log={log} />}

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

                {phase === 'ready' && (
                  <ReadyPane
                    entry={entry}
                    selectable={selectable}
                    groups={groups}
                    checked={checked}
                    toggle={toggle}
                    nothingSelected={nothingSelected}
                    preflight={preflight}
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
  onStart,
}: {
  entry: CatalogEntry;
  selectable: boolean;
  groups: PackGroup[];
  checked: Set<string>;
  toggle: (id: string) => void;
  nothingSelected: boolean;
  preflight: PackPreflight | null;
  onStart: () => void;
}) {
  const plugins = entry.required_plugins ?? [];
  const integrations = entry.required_integrations ?? [];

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
        <div className="space-y-2.5">
          {groups.map((g) => (
            <label key={g.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <Checkbox checked={checked.has(g.id)} onCheckedChange={() => toggle(g.id)} />
              <span className="text-foreground">{g.label}</span>
              <span className="text-muted-foreground">({g.count})</span>
            </label>
          ))}
          {groups.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {__('This pack has no importable content.', 'jkd-toolkit')}
            </p>
          )}
        </div>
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
 * One expandable requirement counter: a chevron + label + a slightly-faded
 * "(N)" count. Clicking reveals the full list of logo + name rows. Used for both
 * Required Plugins and Required Integrations.
 */
function RequirementCounter({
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
        className="h-auto gap-1.5 px-0 font-normal hover:bg-transparent"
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
  integrations: string[];
}) {
  if (plugins.length === 0 && integrations.length === 0) return null;

  return (
    <div className="space-y-1">
      {plugins.length > 0 && (
        <RequirementCounter label={__('Required Plugins', 'jkd-toolkit')} count={plugins.length}>
          {plugins.map((plugin) => {
            const p = normalizePlugin(plugin);
            return (
              <div key={p.slug} className="flex items-center gap-2 text-sm text-foreground">
                <PluginLogo plugin={p} size="sm" />
                <span>{p.name || slugToLabel(p.slug)}</span>
              </div>
            );
          })}
        </RequirementCounter>
      )}

      {integrations.length > 0 && (
        <RequirementCounter label={__('Required Integrations', 'jkd-toolkit')} count={integrations.length}>
          {integrations.map((slug) => (
            <div key={slug} className="flex items-center gap-2 text-sm text-foreground">
              <IntegrationLogo slug={slug} size="sm" />
              <span>{slugToLabel(slug)}</span>
            </div>
          ))}
        </RequirementCounter>
      )}
    </div>
  );
}

/**
 * Progress view: a percent bar over a pre-listed checklist of the import stages.
 */
function ImportProgress({ percent, step, log }: { percent: number; step: string; log: string }) {
  const current = stepIndex(step);

  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{__('Importing...', 'jkd-toolkit')}</span>
        <span className="tabular-nums text-muted-foreground">{percent}%</span>
      </div>
      <Progress value={percent} />
      <ul className="space-y-2.5">
        {PACK_DISPLAY_STEPS.map((s) => {
          const idx = stepIndex(s.key);
          const done = current > idx;
          const active = current === idx;
          return (
            <li key={s.key} className="flex items-center gap-2.5 text-sm">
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
          {__(
            'Some content in this demo matches content already on your site. Choose how to handle it before importing.',
            'jkd-toolkit'
          )}
        </AlertDescription>
      </Alert>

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
  onClose,
}: {
  homeUrl: string;
  issueSummary: string | null;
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
