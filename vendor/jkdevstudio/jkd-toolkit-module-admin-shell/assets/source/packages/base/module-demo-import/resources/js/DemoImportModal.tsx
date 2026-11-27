import { useEffect, useMemo, useState } from 'react';
import type { DemoJob } from './useRunningImport';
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
import { RequirementsPane } from './RequirementsPane';
import { InlineConfirm, RollbackImport, StopImport } from './StopImport';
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
      className="max-h-[78vh] w-full self-start rounded-lg border border-border object-contain"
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
  resume = null,
  onClose,
}: {
  entry: CatalogEntry | null;
  type: CatalogType;
  selectable: boolean;
  /** A run the page lost: continue it instead of starting over. */
  resume?: DemoJob | null;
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
    canRollBack,
    issueSummary,
    issuesMinor,
    preflight,
    conflicts,
    failedRequirements,
    analyze,
    continueToSelection,
    beginImport,
    resumeImport,
    resolveConflicts,
    cancelConflicts,
    reset,
  } = useDemoPack();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  // A new WordPress site ships Search, Recent Posts and Archives in its widget
  // areas, and a demo area that is empty by design would show them next to the
  // demo's own. On for demos; a page import never touches widgets.
  const [clearWidgets, setClearWidgets] = useState(true);
  // On = what WordPress does anyway. Off skips the theme's cropped sizes, which
  // is the single biggest saving on a media-heavy demo.
  const [thumbnails, setThumbnails] = useState(true);
  const canClearWidgets = type === 'demos';
  // Integrations the user unticked on the requirements screen - a demo built
  // with ten of them should not force all ten on a site that wants three.
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const toggleSkip = (slug: string) =>
    setSkipped((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  useEffect(() => setSkipped(new Set()), [entry?.slug]);

  // How many requirements the import will actually install on its own - drives
  // whether the progress checklist shows a "Required plugins" row.
  const requirementCount =
    (preflight?.plugins ?? []).filter((p) => p.action === 'install').length +
    (preflight?.integrations ?? []).filter((i) => i.action === 'install' && !skipped.has(i.slug)).length;

  // Analyze (download first for Hub demos) whenever a new entry opens the modal.
  useEffect(() => {
    if (!entry) return;
    if (resume) resumeImport(resume);
    else analyze(entry.slug, type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.slug]);

  // Default every group to checked once they load.
  useEffect(() => {
    setChecked(new Set(groups.map((g) => g.id)));
  }, [groups]);

  const selection = useMemo(
    () => ({
      ...buildSelection(groups, checked),
      clear_widgets: canClearWidgets && clearWidgets,
      thumbnails,
      requirement_count: requirementCount,
      skip_integrations: [...skipped],
    }),
    [groups, checked, canClearWidgets, clearWidgets, thumbnails, requirementCount, skipped]
  );
  const nothingSelected =
    selection.content.length === 0 &&
    !selection.media &&
    !selection.settings &&
    !selection.widgets &&
    !selection.theme_options &&
    !selection.customizer &&
    !selection.fonts;

  // Closing mid-import asks first. The run keeps going either way - the steps
  // are driven from here and the gallery notice picks the progress back up.
  const [confirmClose, setConfirmClose] = useState(false);
  useEffect(() => {
    if (phase !== 'importing') setConfirmClose(false);
  }, [phase]);
  const handleOpenChange = (open: boolean) => {
    if (open) return;
    if (phase === 'importing' && !confirmClose) {
      setConfirmClose(true);
      return;
    }
    setConfirmClose(false);
    onClose();
    reset();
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
        // [--slab-depth:0px] drops the hard bottom edge: this modal is mostly a
        // big image panel, and the decorative edge under it read as a stray bar.
        className={cn(
          '[--slab-depth:0px]',
          isDone ? 'sm:max-w-md' : 'max-h-[88vh] w-[95vw] sm:max-w-[1100px]'
        )}
        // Only the corner button closes it: a stray click outside or Escape
        // must not drop the user out of an import screen.
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {entry &&
          (isDone ? (
            <SuccessState
              homeUrl={homeUrl}
              issueSummary={issueSummary}
              issuesMinor={issuesMinor}
              failedRequirements={failedRequirements}
              onClose={() => handleOpenChange(false)}
            />
          ) : (
            <div className="grid gap-8 sm:grid-cols-[3fr_2fr] sm:gap-12">
              <PreviewPane entry={entry} />

              {/* The thumbnail owns the modal height. This column is taken out of
                  the grid's row sizing (absolute inside a relative track) so a
                  demo with fifteen groups scrolls instead of stretching the modal
                  - and with it the preview column, which then showed the
                  thumbnail floating in a column twice its height. The demo name
                  stays at the top and the action button at the bottom; only the
                  zone between them scrolls. */}
              <div className="relative min-h-0 sm:min-h-[380px]">
              {/* Inset like the preview is inset from the dialog edge, so both
                  columns share one margin. */}
              <div className="flex h-full flex-col gap-4 sm:absolute sm:inset-0 sm:py-2 sm:pr-3">
                <div className="shrink-0">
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

                {phase === 'analyzing' && (
                  <PendingState
                    title={__('Preparing the demo...', 'jkd-toolkit')}
                    description={__('Checking what the demo includes and what your site needs.', 'jkd-toolkit')}
                  />
                )}

                {phase === 'stopped' && (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
                    <div className="space-y-1">
                      <p className="text-lg font-semibold text-foreground">{__('Import stopped', 'jkd-toolkit')}</p>
                      <p className="text-sm text-muted-foreground">
                        {__('Anything already imported stays on your site.', 'jkd-toolkit')}
                      </p>
                    </div>
                    <Button variant="primary" onClick={() => handleOpenChange(false)}>
                      {__('Close', 'jkd-toolkit')}
                    </Button>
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
                      onClick={() => entry && analyze(entry.slug, type)}
                    >
                      {__('Try again', 'jkd-toolkit')}
                    </Button>
                    {canRollBack && <RollbackImport onDone={() => handleOpenChange(false)} />}
                  </div>
                )}

                {phase === 'checking' && (
                  <PendingState
                    title={__('Checking for existing content...', 'jkd-toolkit')}
                    description={__('Looking for posts and pages that already exist on your site.', 'jkd-toolkit')}
                  />
                )}

                {phase === 'importing' && (
                  <>
                    <ImportProgress
                      percent={percent}
                      step={step}
                      log={log}
                      steps={displaySteps(selection, requirementCount)}
                    />
                    {confirmClose ? (
                      <InlineConfirm
                        title={__('Close this window?', 'jkd-toolkit')}
                        body={__('The import keeps going. You can open its progress again from this page.', 'jkd-toolkit')}
                        cancelLabel={__('Stay here', 'jkd-toolkit')}
                        confirmLabel={__('Close', 'jkd-toolkit')}
                        onCancel={() => setConfirmClose(false)}
                        onConfirm={() => handleOpenChange(false)}
                      />
                    ) : (
                      <StopImport />
                    )}
                  </>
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
                    skipped={skipped}
                    onToggleIntegration={toggleSkip}
                    onContinue={continueToSelection}
                  />
                )}

                {phase === 'ready' && (
                  <ReadyPane
                    skipped={skipped}
                    selectable={selectable}
                    groups={groups}
                    checked={checked}
                    toggle={toggle}
                    nothingSelected={nothingSelected}
                    preflight={preflight}
                    clearWidgets={canClearWidgets ? clearWidgets : null}
                    onClearWidgetsChange={setClearWidgets}
                    thumbnails={thumbnails}
                    onThumbnailsChange={setThumbnails}
                    onStart={startImport}
                  />
                )}
              </div>
              </div>
            </div>
          ))}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Selection screen: a short instruction, the data-group checkboxes (or a
 * read-only summary for one-click packs), then Start Import. What the demo
 * requires is the screen BEFORE this one, so it is not repeated here.
 */
function ReadyPane({
  skipped,
  selectable,
  groups,
  checked,
  toggle,
  nothingSelected,
  preflight,
  clearWidgets,
  onClearWidgetsChange,
  thumbnails,
  onThumbnailsChange,
  onStart,
}: {
  skipped: Set<string>;
  selectable: boolean;
  groups: PackGroup[];
  checked: Set<string>;
  toggle: (id: string) => void;
  nothingSelected: boolean;
  preflight: PackPreflight | null;
  /** null hides the option (page imports never touch widgets). */
  clearWidgets: boolean | null;
  onClearWidgetsChange: (value: boolean) => void;
  thumbnails: boolean;
  onThumbnailsChange: (value: boolean) => void;
  onStart: () => void;
}) {
  // Environment limits that would otherwise fail silently DURING the import - the
  // upload quota is hit, the network blocks a file type - leaving a green "complete"
  // on a demo with missing images. This is the last moment the user can act on it.
  const blockers = (preflight?.environment ?? []).filter((e) => e.level === 'error');
  const cautions = (preflight?.environment ?? []).filter((e) => e.level === 'warning');

  // A requirement the import cannot bring up on its own - the theme's Pro plugin,
  // a premium plugin, a network where only a Super Admin may install. The demo
  // would import against a site missing the post types and blocks it is built on,
  // and still report success. So it waits for the user instead.
  const unmet = (preflight?.plugins ?? []).filter((p) => p.required && p.action === 'manual').map((p) => p.name);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* A heading outside the bordered block and outside the scroll zone. */}
      <h3 className="shrink-0 text-base font-semibold text-foreground">
        {selectable
          ? __('Choose what to import, then start.', 'jkd-toolkit')
          : __('Review and import.', 'jkd-toolkit')}
      </h3>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">

      {blockers.map((issue) => (
        <Alert key={issue.id} variant="destructive">
          <AlertTriangle />
          <AlertTitle>{__('This site cannot fit the demo', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription>{issue.message}</AlertDescription>
        </Alert>
      ))}

      {unmet.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>{__('Set these up first', 'jkd-toolkit')}</AlertTitle>
          <AlertDescription>
            {sprintf(
              /* translators: %s: comma-separated plugin names. */
              __('The demo is built on %s. Install and turn them on, then open this demo again.', 'jkd-toolkit'),
              unmet.join(', ')
            )}
          </AlertDescription>
        </Alert>
      )}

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
          <div className="rounded-lg border border-border p-3">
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
          </div>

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

      <div className="space-y-2.5">
        {clearWidgets !== null && (
          <ImportOption
            checked={clearWidgets}
            onChange={onClearWidgetsChange}
            label={__('Clear widget areas first', 'jkd-toolkit')}
            help={__(
              "Anything already in a widget area moves to Inactive Widgets, so only the demo's widgets show.",
              'jkd-toolkit'
            )}
          />
        )}
        <ImportOption
          checked={thumbnails}
          onChange={onThumbnailsChange}
          label={__('Create image sizes', 'jkd-toolkit')}
          help={__(
            'Turn it off for a faster import. Images still arrive at full size, without the crops the theme uses for thumbnails.',
            'jkd-toolkit'
          )}
        />
        {thumbnails && (
          <Alert variant="warning">
            <AlertTriangle />
            <AlertDescription>
              {__('This makes the import much slower. WordPress makes several copies of each image in different sizes.', 'jkd-toolkit')}
            </AlertDescription>
          </Alert>
        )}
      </div>
      </div>

      <Button
        variant="primary"
        className="w-full shrink-0"
        onClick={onStart}
        // A hard blocker (no upload space) means the import CANNOT succeed. Letting
        // them start it anyway would write half a site and then report success.
        disabled={
          groups.length === 0 ||
          (selectable && nothingSelected) ||
          blockers.length > 0 ||
          unmet.length > 0
        }
      >
        <Download size={15} aria-hidden />
        {__('Start Import', 'jkd-toolkit')}
      </Button>
    </div>
  );
}

/** One import option: a checkbox, its label, and the line that says what it costs. */
function ImportOption({
  checked,
  onChange,
  label,
  help,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  help: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <Checkbox className="mt-0.5" checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <span className="flex flex-col gap-0.5">
        <span className="text-foreground">{label}</span>
        <span className="text-muted-foreground">{help}</span>
      </span>
    </label>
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
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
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
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <Button
          variant="link"
          size="sm"
          className="px-0 text-destructive underline hover:text-destructive/80"
          onClick={onCancel}
        >
          {__('Cancel', 'jkd-toolkit')}
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="dark" size="sm" onClick={onDuplicate}>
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
  issuesMinor = false,
  failedRequirements,
  onClose,
}: {
  homeUrl: string;
  issueSummary: string | null;
  /** Only links to posts outside the demo were dropped - a success, with a note. */
  issuesMinor?: boolean;
  failedRequirements: RequirementResult[];
  onClose: () => void;
}) {
  // Links dropped to posts outside the demo are expected and change nothing the
  // customer can see; naming the count on the success screen only alarmed people.
  const note = issuesMinor ? null : issueSummary;

  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <DialogTitle className="sr-only">{__('Import complete', 'jkd-toolkit')}</DialogTitle>
      {note ? (
        <AlertTriangle size={44} className="text-amber-500" aria-hidden />
      ) : (
        <CheckCircle2 size={44} className="text-emerald-600" aria-hidden />
      )}
      <div className="space-y-1">
        <p className="text-lg font-semibold text-foreground">
          {note
            ? __('Demo installed, with some gaps', 'jkd-toolkit')
            : `${__('Congratulations! Demo installed', 'jkd-toolkit')} 🎉`}
        </p>
        <p className="text-base text-muted-foreground">
          {note ?? __('The demo content is on your site now.', 'jkd-toolkit')}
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
        <Button variant="dark" onClick={onClose}>
          {__('Back to admin', 'jkd-toolkit')}
        </Button>
      </div>
    </div>
  );
}

/** A wait the user sits through: an accent spinner, centred, with what is happening. */
function PendingState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status">
      <span className="inline-flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Loader2 size={32} className="animate-spin" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="text-lg font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
