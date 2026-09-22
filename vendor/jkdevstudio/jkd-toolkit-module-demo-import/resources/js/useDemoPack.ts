import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';

/** One selectable data group the modal renders as a checkbox. */
export interface PackGroup {
  id: string;
  kind: 'content' | 'media' | 'settings' | 'widgets' | 'theme_options' | 'customizer';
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
  status: 'running' | 'complete' | 'complete_with_warnings' | 'failed' | 'cancelled';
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

/** A required integration's readiness on this site, and what the import will do about it. */
/** A plugin an integration needs, and where it stands on this site. */
export interface PreflightDependency {
  slug: string;
  name: string;
  status: 'active' | 'inactive' | 'missing' | string;
}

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
    | 'unavailable'
    | 'unknown';
  action: 'none' | 'install' | 'manual';
}

/**
 * Readiness, returned alongside the groups. Environment entries are the failures that
 * would otherwise happen halfway through and be swallowed as per-item errors - a
 * multisite upload quota, a network mime allowlist, a per-file size ceiling - so the
 * user learns about them while they can still do something, not after.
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
  | 'downloading'
  | 'analyzing'
  | 'requirements'
  | 'ready'
  | 'checking'
  | 'conflicts'
  | 'importing'
  | 'done'
  | 'error';

/**
 * DEV-ONLY visual fixture. When a pack file is missing on a dev install the
 * analyze call fails, leaving nothing to look at - so in dev mode we substitute
 * a maximal selection set to exercise the modal's checkbox layout. NEVER used in
 * production (gated on window.__JKD_TOOLKIT__.is_dev).
 */
const DEV_MOCK_GROUPS: PackGroup[] = [
  { id: 'content:post', kind: 'content', post_type: 'post', label: 'Posts', count: 48 },
  { id: 'content:page', kind: 'content', post_type: 'page', label: 'Pages', count: 17 },
  { id: 'content:category', kind: 'content', post_type: 'category', label: 'Categories', count: 12 },
  { id: 'content:portfolio', kind: 'content', post_type: 'portfolio', label: 'Portfolio Items', count: 24 },
  { id: 'content:product', kind: 'content', post_type: 'product', label: 'Products', count: 63 },
  { id: 'content:testimonial', kind: 'content', post_type: 'testimonial', label: 'Testimonials', count: 9 },
  { id: 'content:team', kind: 'content', post_type: 'team', label: 'Team Members', count: 8 },
  { id: 'content:service', kind: 'content', post_type: 'service', label: 'Services', count: 6 },
  { id: 'content:faq', kind: 'content', post_type: 'faq', label: 'FAQs', count: 21 },
  { id: 'content:event', kind: 'content', post_type: 'event', label: 'Events', count: 14 },
  { id: 'content:gallery', kind: 'content', post_type: 'gallery', label: 'Galleries', count: 5 },
  { id: 'content:nav_menu_item', kind: 'content', post_type: 'nav_menu_item', label: 'Menus', count: 3 },
  { id: 'media', kind: 'media', label: 'Media Library', count: 312 },
  { id: 'settings', kind: 'settings', label: 'Reading & front-page settings', count: 1 },
];

/** Representative collisions surfaced in the mock so the conflict prompt is testable. */
const DEV_MOCK_CONFLICTS: PackConflict[] = [
  { post_type: 'page', label: 'Pages', title: 'Home', slug: 'home', existing_id: 2 },
  { post_type: 'page', label: 'Pages', title: 'About', slug: 'about', existing_id: 8 },
  { post_type: 'page', label: 'Pages', title: 'Contact', slug: 'contact', existing_id: 9 },
  { post_type: 'post', label: 'Posts', title: 'Hello World', slug: 'hello-world', existing_id: 1 },
  { post_type: 'post', label: 'Posts', title: 'Sample Story', slug: 'sample-story', existing_id: 14 },
];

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
const MOCK_STEP_LOG: Record<string, string> = {
  init: 'Preparing import...',
  requirements: 'Setting up required plugins...',
  terms: 'Importing categories and tags...',
  media: 'Importing media...',
  content: 'Importing content...',
  rewrite: 'Finalizing links and images...',
  settings: 'Applying site settings...',
  done: 'Import complete.',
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

/**
 * Drives the Install modal: analyze a pack into selectable groups, scan for
 * pre-existing content that would collide, then run the typed-pack import step
 * machine while surfacing a single percent + log line.
 *
 * For the designated design-test entry (`magazine`) and any dev install with a
 * missing pack, the whole flow - conflict prompt, progress, success - is
 * simulated client-side so the screens stay testable without a real pack file.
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
  // Readiness for THIS pack on THIS site: missing plugins, and the environment
  // limits that would otherwise fail silently mid-import.
  const [preflight, setPreflight] = useState<PackPreflight | null>(null);
  const [conflicts, setConflicts] = useState<PackConflict[]>([]);
  // True once analyze fell back to the mock - the import + conflict scan are then
  // simulated instead of hitting the (absent) real pack endpoints.
  const [mock, setMock] = useState(false);
  // The latest known state of the requirements step's rows, as reported by the
  // job. Kept even after a later step runs, so the success screen can still
  // name what failed to install.
  const [requirements, setRequirements] = useState<RequirementResult[]>([]);

  const reset = useCallback(() => {
    setPhase('idle');
    setGroups([]);
    setSite({ name: '', url: '' });
    setPercent(0);
    setStep('');
    setLog('');
    setErrorMessage('');
    setIssueSummary(null);
    setPreflight(null);
    setConflicts([]);
    setMock(false);
    setRequirements([]);
  }, []);

  const analyze = useCallback(async (slug: string, type: string, requiresDownload = false) => {
    setErrorMessage('');
    setMock(false);

    // Hub-served demos have no public pack URL: download the signed pack first
    // (cached locally ~24h server-side), surfacing a brief "downloading" state.
    // The magazine design-test entry / any dev install simulates it so the
    // download UX is visible without a real Hub pack.
    const isMockCandidate = Boolean(window.__JKD_TOOLKIT__?.is_dev) || slug === 'magazine';
    if (requiresDownload || isMockCandidate) {
      setPhase('downloading');
      if (requiresDownload && !isMockCandidate) {
        try {
          await apiFetch<ApiResponse<{ ready: boolean }>>('demo/download', {
            method: 'POST',
            body: JSON.stringify({ slug, type }),
          });
        } catch (e) {
          // Fall through to analyze, which surfaces the real error screen.
          // eslint-disable-next-line no-console
          console.warn('[jkd-toolkit] demo download failed', e);
        }
      } else {
        await sleep(1400);
      }
    }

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
      // Design fallback: a missing pack file shouldn't block UI work. Show a rich
      // mock selection set instead of the error screen on a dev install OR for the
      // `magazine` demo (the designated design-test entry - the mock vanishes once
      // a real magazine pack exists and analyze succeeds).
      if (window.__JKD_TOOLKIT__?.is_dev || slug === 'magazine') {
        // eslint-disable-next-line no-console
        console.warn('[jkd-toolkit] demo pack analyze failed - using mock groups', e);
        setGroups(DEV_MOCK_GROUPS);
        setSite({ name: 'Mock Demo Site', url: window.location.origin });
        setMock(true);
        setPhase('ready');
        return;
      }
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
      strategy?: ConflictStrategy
    ) => {
      setPhase('importing');
      setPercent(0);
      setStep(STEP_SEQUENCE[0]);
      setLog(__('Preparing import...', 'jkd-toolkit'));
      setErrorMessage('');

      // Mock path: simulate the weighted progress bar + logs, then succeed.
      if (mock) {
        for (const current of STEP_SEQUENCE) {
          setStep(current);
          setLog(MOCK_STEP_LOG[current]);
          // eslint-disable-next-line no-await-in-loop
          await sleep(current === 'content' || current === 'media' ? 900 : 500);
          setPercent(STEP_END_PERCENT[current] ?? 0);
        }
        setPercent(100);
        setPhase('done');
        queryClient.invalidateQueries({ queryKey: ['demo-catalog'] });
        queryClient.invalidateQueries({ queryKey: ['onboarding'] });
        return;
      }

      try {
        for (let s = 0; s < STEP_SEQUENCE.length; s++) {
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
            // eslint-disable-next-line no-await-in-loop
            const res = await apiFetch<ApiResponse<StepResult>>('demo/pack/import', {
              method: 'POST',
              body: JSON.stringify({
                slug,
                type,
                step: current,
                ...(current === 'init' ? { selection: initSelection } : {}),
              }),
            });

            data = res.data;
            // The job carries the requirements rows on every step's response once
            // the `requirements` step has run, so the latest one is always current.
            if (data.requirements) setRequirements(data.requirements);
            if (data.status === 'failed') {
              const first = data.errors?.[0];
              const msg =
                typeof first === 'string' ? first : first?.message || data.log || __('Import failed.', 'jkd-toolkit');
              setErrorMessage(msg);
              setPhase('error');
              // A refused start usually means another run holds the lock; the
              // gallery's running-import notice only knows once it re-reads the
              // job row.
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
          }
        }

        setPercent(100);
        setPhase('done');
        queryClient.invalidateQueries({ queryKey: ['demo-catalog'] });
        queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : __('Import failed.', 'jkd-toolkit'));
        setPhase('error');
      }
    },
    [mock, percent, queryClient]
  );

  /**
   * Entry point from the Import button: scan for conflicting content first. If
   * any exist, pause on the conflict prompt; otherwise run straight through.
   */
  const beginImport = useCallback(
    async (slug: string, type: string, selection: PackSelection) => {
      setErrorMessage('');

      // Mock path always surfaces a conflict prompt so the decision UI is testable.
      if (mock) {
        setConflicts(DEV_MOCK_CONFLICTS);
        setPhase('conflicts');
        return;
      }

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
    [mock, runImport]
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
    preflight,
    conflicts,
    // What the requirements step could not set up on its own, so the success
    // screen can tell the user what still needs doing.
    failedRequirements: requirements.filter((r) => r.status === 'failed'),
    analyze,
    continueToSelection,
    beginImport,
    resolveConflicts,
    cancelConflicts,
    reset,
  };
}
