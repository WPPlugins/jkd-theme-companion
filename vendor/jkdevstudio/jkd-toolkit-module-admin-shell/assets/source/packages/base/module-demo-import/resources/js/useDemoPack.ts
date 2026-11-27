import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import type { DemoJob } from './useRunningImport';
import { ApiError, apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';

/** One selectable data group the modal renders as a checkbox. */
export interface PackGroup {
  id: string;
  kind: 'content' | 'media' | 'settings' | 'widgets' | 'theme_options' | 'customizer' | 'fonts';
  post_type?: string;
  label: string;
  count: number;
}

export interface PackAnalyze {
  site: { name: string; url: string };
  groups: PackGroup[];
  preflight?: PackPreflight;
}

/** What the user chose to import. Maps to the PackImportService init selection. */
export interface PackSelection {
  content: string[];
  media: boolean;
  settings: boolean;
  widgets: boolean;
  theme_options: boolean;
  customizer: boolean;
  fonts: boolean;
  // Install and activate the pack's required plugins/integrations. Always true -
  // there is no UI to turn it off, it just documents the `init` payload.
  requirements: boolean;
  // Integrations the pack declares that the user turned down on the requirements
  // screen: neither installed nor turned on.
  skip_integrations?: string[];
  // Move the site's existing widgets to Inactive Widgets before the demo's areas
  // are applied (demos only).
  clear_widgets?: boolean;
  // Build the theme's cropped image sizes while media imports. Defaults to true
  // server-side, so an older caller keeps WordPress's own behaviour.
  thumbnails?: boolean;
  // Display only, ignored by the importer: how many requirements the run will
  // install. It rides along so the job row carries everything the checklist
  // needs, and a second tab watching the run draws the SAME list as the tab
  // that started it instead of the generic fallback.
  requirement_count?: number;
}

/** How to resolve content whose slug already exists on the site. */
export type ConflictStrategy = 'overwrite' | 'duplicate';

/** One pre-existing entity the import would collide with (same slug + type). */
export interface PackConflict {
  post_type: string;
  label: string;
  title: string;
  slug: string;
  existing_id: number;
}

/** One requirement (plugin or integration) and what the `requirements` step did with it. */
export interface RequirementResult {
  kind: 'plugin' | 'integration';
  slug: string;
  name: string;
  status: 'active' | 'activated' | 'failed';
  error: string | null;
}

interface StepResult {
  // `complete_with_warnings` = the import finished, but something did not make it:
  // an image 404'd, a mime was blocked, or a reference pointed at content that was
  // not imported. Reporting that as a flat "complete" is how a demo that lost 30 of
  // its 200 images looks like a clean success.
  // `busy` = another request is still running a step; wait and send it again.
  // `interrupted` / `idle` = the run is gone (the server gave up on it).
  status: 'running' | 'complete' | 'complete_with_warnings' | 'failed' | 'cancelled' | 'busy' | 'interrupted' | 'idle';
  /** The only issues were dropped links to posts outside the demo. */
  issues_minor?: boolean;
  step: string;
  done: number;
  total: number;
  log?: string;
  errors?: Array<string | { url?: string; message?: string }>;
  warning_count?: number;
  error_overflow?: number;
  // Accumulates as the `requirements` step processes each plugin/integration -
  // present on every step's response once `requirements` has run.
  requirements?: RequirementResult[];
}

/** A required plugin's readiness on this site, and what the import will do about it. */
export interface PreflightPlugin {
  slug: string;
  name: string;
  source: 'wordpress.org' | 'external' | 'companion';
  required: boolean;
  status: 'active' | 'inactive' | 'not_installed';
  installable: boolean;
  action: 'none' | 'install' | 'manual';
}

/** A plugin an integration needs, and where it stands on this site. */
export interface PreflightDependency {
  slug: string;
  name: string;
  status: 'active' | 'inactive' | 'missing' | string;
}

/** A required integration's readiness on this site, and what the import will do about it. */
export interface PreflightIntegration {
  slug: string;
  name: string;
  /** Brand art from the integration descriptor, when it declares any. */
  thumbnail?: string | null;
  /** Installed with the integration; listed under it, never chosen separately. */
  requires?: PreflightDependency[];
  status:
    | 'active'
    | 'inactive'
    | 'installed'
    | 'available'
    | 'dependency_missing'
    | 'dependency_inactive'
    | 'gated'
    | 'toolkit_outdated'
    | 'unsupported'
    | 'unavailable'
    | 'unknown';
  action: 'none' | 'install' | 'manual';
}

/**
 * Readiness, returned alongside the groups. Environment entries are the failures that
 * would otherwise happen halfway through and be swallowed as per-item errors - a
 * multisite upload quota, a network mime allowlist, an unwritable uploads folder, a
 * filesystem that asks for FTP details, no image editor, a short PHP time limit, a
 * pack made for another theme - so the user learns about them while they can still
 * do something, not after.
 */
export interface PackPreflight {
  ready: boolean;
  missing: number;
  plugins: PreflightPlugin[];
  integrations: PreflightIntegration[];
  environment: Array<{ id: string; level: 'error' | 'warning'; message: string }>;
}

export type PackPhase =
  | 'idle'
  | 'stopped'
  | 'analyzing'
  | 'requirements'
  | 'ready'
  | 'checking'
  | 'conflicts'
  | 'importing'
  | 'done'
  | 'error';

// Ordered steps and the percent the bar reaches once each completes. The gaps
// are weighted by typical cost (content + media dominate).
//
// The order is load-bearing. Requirements run first: the pack's plugins and
// integrations have to be active before their post types and taxonomies show up
// in the terms/content steps. Terms come next because a post's category, a
// taxonomy menu item and `default_category` all resolve through the term map.
// MEDIA then runs BEFORE content: an attachment depends on nothing (its URL is
// absolute), while content refers to attachments - so importing media first
// dissolves the dependency cycle outright, and a quota or mime failure surfaces
// before a single post is written rather than after, with content already full
// of dangling ids.
const STEP_SEQUENCE = ['init', 'requirements', 'terms', 'media', 'content', 'rewrite', 'settings', 'done'] as const;
const STEP_END_PERCENT: Record<string, number> = {
  init: 4,
  requirements: 10,
  terms: 16,
  media: 52,
  content: 80,
  rewrite: 90,
  settings: 97,
  done: 100,
};
/**
 * The user-facing import checklist. Each entry maps a machine step to a short
 * label the modal pre-lists and ticks off as the import advances. `init` and the
 * terminal `done` step are intentionally omitted - the checklist shows only the
 * meaningful work stages.
 *
 * Every label is a NOUN, never "Importing x" / "Applying y". The tick and the
 * spinner already say which stage is running, and the heading above the list
 * already says "Importing..." - so a verb per row only repeated itself, three
 * "Importing" over three "Applying", and the eye had to read past it to reach
 * the word that differs.
 */
export const PACK_DISPLAY_STEPS: Array<{ key: string; label: string }> = [
  { key: 'terms', label: __('Categories and tags', 'jkd-toolkit') },
  { key: 'media', label: __('Images and files', 'jkd-toolkit') },
  { key: 'content', label: __('Posts and pages', 'jkd-toolkit') },
  { key: 'rewrite', label: __('Links and references', 'jkd-toolkit') },
  { key: 'settings', label: __('Site settings', 'jkd-toolkit') },
];

/**
 * The checklist for ONE selection. A run that carries no media never reaches
 * "Images and files", and a checklist that lists it anyway leaves a row that
 * never ticks - the user reads that as a stall. The settings step covers
 * several separately-chosen blocks, so it contributes one row per block that
 * was actually selected; they share the step and therefore tick together.
 *
 * `requirementCount` is the number of plugins/integrations the requirements
 * step will actually install (preflight `action === 'install'`) - a demo with
 * none never reaches that step, so listing it would leave a row that never ticks.
 */
export function displaySteps(
  selection: PackSelection | null,
  requirementCount = 0
): Array<{ key: string; label: string }> {
  if (!selection) return PACK_DISPLAY_STEPS;

  const steps: Array<{ key: string; label: string }> = [];

  if (selection.requirements && requirementCount > 0) {
    steps.push({ key: 'requirements', label: __('Required plugins', 'jkd-toolkit') });
  }

  steps.push({ key: 'terms', label: __('Categories and tags', 'jkd-toolkit') });

  if (selection.media) steps.push({ key: 'media', label: __('Images and files', 'jkd-toolkit') });
  if (selection.content.length > 0) {
    steps.push({ key: 'content', label: __('Posts and pages', 'jkd-toolkit') });
  }
  if (selection.media || selection.content.length > 0) {
    steps.push({ key: 'rewrite', label: __('Links and references', 'jkd-toolkit') });
  }
  if (selection.settings) steps.push({ key: 'settings', label: __('Site settings', 'jkd-toolkit') });
  if (selection.widgets) steps.push({ key: 'settings', label: __('Widgets', 'jkd-toolkit') });
  if (selection.theme_options) {
    steps.push({ key: 'settings', label: __('Theme options', 'jkd-toolkit') });
  }
  if (selection.customizer) {
    steps.push({ key: 'settings', label: __('Customizer', 'jkd-toolkit') });
  }
  if (selection.fonts) steps.push({ key: 'settings', label: __('Fonts', 'jkd-toolkit') });

  return steps;
}

/** Index of a step within the full machine sequence (for done/active math). */
export function stepIndex(step: string): number {
  return STEP_SEQUENCE.indexOf(step as (typeof STEP_SEQUENCE)[number]);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** How long one step request may take before the loop treats it as lost. */
const STEP_TIMEOUT_MS = 120_000;

/** How many times a `busy` answer is waited out (3s apart) before giving up. */
const BUSY_WAITS = 100;

/**
 * What to tell the user when a step request failed.
 *
 * A server that stopped the request (a gateway error, a timeout, a page of PHP
 * output instead of JSON) is almost always a PHP time or memory limit - say so,
 * and that a restart continues where it stopped. Anything the server answered on
 * purpose (a refused licence, a bad request) is shown as sent.
 */
function stepErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if ([502, 503, 504].includes(err.status) || err.kind === 'invalid_json' || err.kind === 'timeout') {
      return __(
        'The server stopped the import part-way, usually because of a PHP time or memory limit. Anything already imported is kept. Start the import again in a few minutes to continue.',
        'jkd-toolkit'
      );
    }
    if (err.kind === 'network') {
      return __(
        'The connection to your site dropped. Anything already imported is kept. Start the import again in a few minutes to continue.',
        'jkd-toolkit'
      );
    }
    return err.message;
  }
  return err instanceof Error && err.message ? err.message : __('Import failed.', 'jkd-toolkit');
}

/**
 * Drives the Install modal: analyze a pack into selectable groups, scan for
 * pre-existing content that would collide, then run the typed-pack import step
 * machine while surfacing a single percent + log line.
 */
export function useDemoPack() {
  const queryClient = useQueryClient();

  const [phase, setPhase] = useState<PackPhase>('idle');
  const [groups, setGroups] = useState<PackGroup[]>([]);
  const [site, setSite] = useState<{ name: string; url: string }>({ name: '', url: '' });
  const [percent, setPercent] = useState(0);
  // The step currently being processed by the import machine - drives the
  // modal's step checklist (which items read as done / active / pending).
  const [step, setStep] = useState<string>('');
  const [log, setLog] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  // Set when the import finished but lost something (a 404'd image, an unresolvable
  // reference). The import DID succeed - this is not an error - but the success
  // screen has to say so rather than claim a clean run.
  const [issueSummary, setIssueSummary] = useState<string | null>(null);
  const [issuesMinor, setIssuesMinor] = useState(false);
  // Readiness for THIS pack on THIS site: missing plugins, and the environment
  // limits that would otherwise fail silently mid-import.
  const [preflight, setPreflight] = useState<PackPreflight | null>(null);
  const [conflicts, setConflicts] = useState<PackConflict[]>([]);
  // The latest known state of the requirements step's rows, as reported by the
  // job. Kept even after a later step runs, so the success screen can still
  // name what failed to install.
  const [requirements, setRequirements] = useState<RequirementResult[]>([]);
  // True once `init` started a run: an error after that may have left content
  // behind, so the error screen offers to undo it.
  const [ranImport, setRanImport] = useState(false);

  const reset = useCallback(() => {
    setPhase('idle');
    setGroups([]);
    setSite({ name: '', url: '' });
    setPercent(0);
    setStep('');
    setLog('');
    setErrorMessage('');
    setIssueSummary(null);
    setIssuesMinor(false);
    setPreflight(null);
    setConflicts([]);
    setRequirements([]);
    setRanImport(false);
  }, []);

  const analyze = useCallback(async (slug: string, type: string) => {
    setErrorMessage('');
    // A Hub demo's signed pack is fetched by analyze itself (resolve_pack).
    setPhase('analyzing');
    try {
      const res = await apiFetch<ApiResponse<PackAnalyze>>('demo/pack/analyze', {
        method: 'POST',
        body: JSON.stringify({ slug, type }),
      });
      setGroups(res.data.groups ?? []);
      setSite(res.data.site ?? { name: '', url: '' });
      const pf = res.data.preflight ?? null;
      setPreflight(pf);
      // A pack that needs Elementor imports Elementor templates into a site that
      // renders none of them. So an unmet requirement is a step, not a footnote.
      setPhase(pf && pf.missing > 0 ? 'requirements' : 'ready');
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : __('Could not read the pack.', 'jkd-toolkit'));
      setPhase('error');
    }
  }, []);

  /** Walk the step machine, optionally applying a conflict-resolution strategy. */
  const runImport = useCallback(
    async (
      slug: string,
      type: string,
      selection: PackSelection,
      strategy?: ConflictStrategy,
      // Re-attach to a run already past `init` (its tab was reloaded or closed):
      // the server keeps the cursor, so the loop just picks up at that step.
      fromStep?: string
    ) => {
      const first = fromStep ? Math.max(0, STEP_SEQUENCE.indexOf(fromStep as (typeof STEP_SEQUENCE)[number])) : 0;
      setPhase('importing');
      setPercent(0);
      setStep(STEP_SEQUENCE[first]);
      if (first > 0) setRanImport(true);
      setLog(__('Preparing import...', 'jkd-toolkit'));
      setErrorMessage('');

      try {
        for (let s = first; s < STEP_SEQUENCE.length; s++) {
          const current = STEP_SEQUENCE[s];
          setStep(current);
          // A step may need several POSTs (resume-safe batching): the backend
          // returns done < total until its cursor reaches the end, and we re-call
          // the SAME step. Percent interpolates across the step's band.
          const startPct = s > 0 ? STEP_END_PERCENT[STEP_SEQUENCE[s - 1]] ?? 0 : 0;
          const endPct = STEP_END_PERCENT[current] ?? percent;
          let data: StepResult;
          let prevDone = -1;
          do {
            const initSelection = strategy ? { ...selection, strategy } : selection;
            const body = JSON.stringify({
              slug,
              type,
              step: current,
              ...(current === 'init' ? { selection: initSelection } : {}),
            });
            // A step is safe to send again (the server resumes from its cursor), so
            // one dropped request - a timeout, a page of PHP notices instead of
            // JSON - is retried instead of silently ending the run while the job
            // row still says it is going.
            let res: ApiResponse<StepResult> | undefined;
            for (let attempt = 0, waits = 0; ; ) {
              try {
                // eslint-disable-next-line no-await-in-loop
                res = await apiFetch<ApiResponse<StepResult>>('demo/pack/import', {
                  method: 'POST',
                  body,
                  timeout: STEP_TIMEOUT_MS,
                });
              } catch (err) {
                // Not `init`: a lost init response may already have started the run
                // and taken the lock, so a resend is refused as a second import.
                if (current === 'init' || attempt >= 2) throw err;
                // eslint-disable-next-line no-await-in-loop
                await sleep(3000 * (attempt + 1));
                attempt++;
                continue;
              }
              // The request a resend replaced may still be running on the server.
              // It holds the step, so this one waits for it rather than racing it.
              if (res.data?.status === 'busy' && waits < BUSY_WAITS) {
                waits++;
                // eslint-disable-next-line no-await-in-loop
                await sleep(3000);
                continue;
              }
              break;
            }

            data = (res as ApiResponse<StepResult>).data;
            if (current === 'init' && data.status === 'running') setRanImport(true);
            // The run now holds the lock: let the gallery know at once, so closing
            // the modal mid-import shows the running notice and locks the Install
            // buttons without a page reload.
            if (current === 'init') queryClient.invalidateQueries({ queryKey: ['demo-job'] });
            // The job carries the requirements rows on every step's response once
            // the `requirements` step has run, so the latest one is always current.
            if (data.requirements) setRequirements(data.requirements);
            if (data.status === 'cancelled') {
              setPhase('stopped');
              queryClient.invalidateQueries({ queryKey: ['demo-job'] });
              return;
            }
            if (data.status === 'failed') {
              // The LAST error is the one that stopped the run; earlier ones are
              // per-item failures it carried on past.
              const last = data.errors?.[data.errors.length - 1];
              const msg =
                typeof last === 'string' ? last : last?.message || data.log || __('Import failed.', 'jkd-toolkit');
              setErrorMessage(msg);
              setPhase('error');
              // A refused start usually means another run holds the lock; the
              // gallery's running-import notice only knows once it re-reads the
              // job row.
              queryClient.invalidateQueries({ queryKey: ['demo-job'] });
              return;
            }

            // Only `running` (or the final step's `complete*`) means the step went
            // through. Anything else - `interrupted`, `idle`, a busy step that never
            // freed up - used to fall out of the loop as "step done", and the
            // modal walked on to a success screen over a run that had stopped.
            const finished = current === 'done' && data.status.startsWith('complete');
            if (data.status !== 'running' && !finished) {
              setErrorMessage(
                data.status === 'interrupted'
                  ? __('The import was interrupted. Anything already imported is kept. Start the import again to continue, or undo it.', 'jkd-toolkit')
                  : data.status === 'busy'
                    ? __('The previous step is still running on the server. Wait a few minutes, then start the import again to continue.', 'jkd-toolkit')
                    : __('The import stopped unexpectedly. Anything already imported is kept. Start the import again to continue.', 'jkd-toolkit')
              );
              setPhase('error');
              queryClient.invalidateQueries({ queryKey: ['demo-job'] });
              return;
            }

            setPercent(
              data.total > 0 && data.done < data.total
                ? Math.round(startPct + (endPct - startPct) * (data.done / data.total))
                : endPct
            );
            if (data.log) setLog(data.log);

            // Stop the inner loop when the step is done, or if it stalls (done not
            // advancing) so a stuck cursor can never spin forever.
            if (data.done <= prevDone) break;
            prevDone = data.done;
          } while (data.status === 'running' && data.step === current && data.done < data.total);

          // The final step reports whether anything was lost along the way. Carry it
          // to the success screen instead of overwriting it with a cheerful default.
          if (data.status === 'complete_with_warnings') {
            setIssueSummary(data.log ?? null);
            setIssuesMinor(data.issues_minor === true);
          }
        }

        setPercent(100);
        setPhase('done');
        queryClient.invalidateQueries({ queryKey: ['demo-catalog'] });
        queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      } catch (err) {
        // The server kept everything imported so far. Say why the run stopped in
        // words that point at the fix, and keep a refusal the server worded itself.
        setErrorMessage(stepErrorMessage(err));
        setPhase('error');
        queryClient.invalidateQueries({ queryKey: ['demo-job'] });
      }
    },
    [percent, queryClient]
  );

  /**
   * Entry point from the Import button: scan for conflicting content first. If
   * any exist, pause on the conflict prompt; otherwise run straight through.
   */
  const beginImport = useCallback(
    async (slug: string, type: string, selection: PackSelection) => {
      setErrorMessage('');

      setPhase('checking');
      try {
        const res = await apiFetch<ApiResponse<{ conflicts: PackConflict[]; count: number }>>(
          'demo/pack/conflicts',
          { method: 'POST', body: JSON.stringify({ slug, type, selection }) }
        );
        const list = res.data?.conflicts ?? [];
        if (list.length > 0) {
          setConflicts(list);
          setPhase('conflicts');
          return;
        }
      } catch (e) {
        // The scan is best-effort: a failure must not block importing. Fall
        // through to a normal (non-strategy) run.
        // eslint-disable-next-line no-console
        console.warn('[jkd-toolkit] conflict scan failed - importing without prompt', e);
      }

      await runImport(slug, type, selection);
    },
    [runImport]
  );

  /**
   * Pick up a run the page lost (reload, closed tab). A run still marked running
   * is driven on from its own step. An interrupted one starts again with the same
   * selection: `init` inherits its ledger and id map, so what was imported is
   * skipped, not duplicated.
   */
  const resumeImport = useCallback(
    async (job: DemoJob) => {
      const slug = job.demo_slug ?? '';
      const type = job.demo_type ?? 'demos';
      const selection = (job.selection ?? {}) as PackSelection;
      if (job.status === 'running' && job.step && job.step !== 'init') {
        await runImport(slug, type, selection, undefined, job.step);
        return;
      }
      await runImport(slug, type, selection);
    },
    [runImport]
  );

  /** Continue a paused import with the user's chosen strategy. */
  const resolveConflicts = useCallback(
    (slug: string, type: string, selection: PackSelection, strategy: ConflictStrategy) => {
      setConflicts([]);
      return runImport(slug, type, selection, strategy);
    },
    [runImport]
  );

  /** Leave the requirements step for the selection screen. */
  const continueToSelection = useCallback(() => setPhase('ready'), []);

  /** Back out of the conflict prompt to the selection screen. */
  const cancelConflicts = useCallback(() => {
    setConflicts([]);
    setPhase('ready');
  }, []);

  return {
    phase,
    groups,
    site,
    percent,
    step,
    log,
    errorMessage,
    issueSummary,
    issuesMinor,
    preflight,
    conflicts,
    // What the requirements step could not set up on its own, so the success
    // screen can tell the user what still needs doing.
    failedRequirements: requirements.filter((r) => r.status === 'failed'),
    // An error screen after the run started: offer to undo what it wrote.
    canRollBack: phase === 'error' && ranImport,
    analyze,
    continueToSelection,
    beginImport,
    resumeImport,
    resolveConflicts,
    cancelConflicts,
    reset,
  };
}
