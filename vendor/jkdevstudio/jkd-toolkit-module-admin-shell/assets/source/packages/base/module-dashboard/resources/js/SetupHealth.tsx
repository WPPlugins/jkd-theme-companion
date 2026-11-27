import { useState } from 'react';
import { ChevronDown, Circle, Lock } from 'lucide-react';
import { Link } from 'react-router';
import { __, sprintf } from '@wordpress/i18n';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useProLock } from '@/components/access/useProLock';
import { useCompanionInstall } from '@/lib/useCompanionInstall';
import { useOnboarding, type OnboardingStep } from './useOnboarding';

/** Single icon size shared across done / locked / pending states. */
const ICON_SIZE = 16;

/**
 * The setup-action steps (install Lite / install Companion / activate license).
 * They are the path that UNLOCKS everything else, so they always render as
 * actionable rows - never padlocked, never folded into the collapsed group.
 */
const ACTION_IDS = new Set(['install-lite', 'install-companion', 'activate-license']);

/** How many locked feature teasers stay visible before the rest collapse. */
const MAX_VISIBLE_LOCKED = 2;

/**
 * Completed-step glyph. Lucide's CheckCircle2 sizes the ring and the inner check
 * together; here the ring keeps the exact r=10 geometry while ONLY the inner
 * check (`m9 12 2 2 4-4`, centred at 12,12) is scaled up ~2px about the centre.
 * The stroke is non-scaling so the check keeps the ring's weight.
 */
function DoneIcon({ size = ICON_SIZE, className }: { size?: number; className?: string }) {
  const s = 1 + 8 / size;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" />
      <path
        d="m9 12 2 2 4-4"
        transform={`translate(12 12) scale(${s}) translate(-12 -12)`}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * SetupHealth - compact setup checklist card for the Dashboard right column.
 *
 * Renders the server-driven setup steps (from `GET /onboarding`, extensible via
 * the `jkd-toolkit/onboarding/steps` PHP filter). Gated feature steps read as a
 * padlock (no "PRO" badge - the lock is the only marketing affordance) and only
 * the first two stay visible; the rest collapse into a single "+N more with Pro"
 * row that expands on demand. Once everything is unlocked (license active +
 * Companion live) nothing locks and every declared step is visible. Optional
 * steps carry an "Optional" badge when unlocked and never count toward the
 * progress percentage (computed server-side).
 */
export function SetupHealth() {
  const { data, loading } = useOnboarding();
  const [expanded, setExpanded] = useState(false);

  // A feature step locks when it isn't accessible - in base (marketing teaser),
  // in a Pro install with an inactive license, AND when the license is active
  // but the Companion plugin isn't. Once fully unlocked (or while status
  // resolves) nothing locks. See useProLock for the state table.
  const { shouldLock, marketing, lockHref } = useProLock();

  // The Companion install/activate action, mirrored from the dashboard banner so
  // the `install-companion` row unlocks the toolkit in place.
  const companion = useCompanionInstall();

  const progressPct = loading ? 0 : data.pct;

  // A step is locked (padlock) when it is a gated Lite/Pro feature that is not
  // yet deliverable. Action steps (install / activate) are never padlocked -
  // they are the unlock path itself. Lock takes PRIORITY over done: a gated step
  // that is not reachable in this install (its delivering module is absent / the
  // tier is locked) shows the padlock even when its underlying probe reports
  // "done" - a completed-but-inaccessible feature must not read as available. For
  // most features the delivering module's absence (route === null) IS the gate;
  // the premium-demos step is the exception - the free demo engine (Lite) shares
  // its route, so it stays locked until the Pro Companion is live.
  const isLocked = (item: OnboardingStep) => {
    if (!item.gated || !shouldLock) {
      return false;
    }
    if (ACTION_IDS.has(item.id)) {
      return false;
    }
    if (item.id === 'demo-import') {
      return true;
    }
    return item.route === null;
  };

  // Actionable rows (incl. action steps + done + Lite-available features) read
  // first; locked teasers sink below. Only the first two locked teasers stay
  // visible - the rest collapse behind a "+N more" toggle.
  const actionable = data.steps.filter((s) => !isLocked(s));
  const lockedAll = data.steps.filter(isLocked);
  const visibleLocked = lockedAll.slice(0, MAX_VISIBLE_LOCKED);
  const hiddenLocked = lockedAll.slice(MAX_VISIBLE_LOCKED);

  const liteInstallUrl = window.__JKD_TOOLKIT__?.lite?.install_url || '';

  // Negative inline margin cancels the row's own horizontal padding so the icon's
  // left edge lines up with the card title, while the hover surface still extends
  // past it - matching the Resources list hover.
  const rowCls = 'group/step block rounded-lg px-2 py-1.5 -mx-2 transition-colors';

  const renderStep = (item: OnboardingStep) => {
    const locked = isLocked(item);
    // Lock wins over done: a locked row reads as a padlock, never a green check,
    // even if its probe says done (the feature is not reachable in this install).
    const ItemIcon = locked ? Lock : item.done ? DoneIcon : Circle;
    // All states share ONE icon size so the checked glyph never grows and shifts
    // the row. Resting/locked icons are muted; only an unlocked completed check
    // is emerald.
    const iconCls = !locked && item.done ? 'text-emerald-600' : 'text-muted-foreground';

    const inner = (
      <div className="flex items-start gap-2.5">
        <ItemIcon size={ICON_SIZE} className={`mt-0.5 shrink-0 ${iconCls}`} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <span className="flex items-center gap-1.5">
            <span
              className={`text-sm font-medium leading-snug ${
                !locked && item.done ? 'text-emerald-700 line-through' : 'text-foreground'
              }`}
            >
              {item.label}
            </span>
            {/* "Optional" is an under-the-hood distinction surfaced only AFTER
                the license is active (nothing locks). Before activation the label
                would read as aggressive marketing, so it stays hidden. */}
            {item.optional && !shouldLock && (
              <Badge variant="info" size="sm">
                {__('Optional', 'jkd-toolkit')}
              </Badge>
            )}
          </span>
          {item.description && (
            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
              {item.description}
            </p>
          )}
        </div>
      </div>
    );

    // Install JKD Theme Companion - a one-click admin-post round-trip that
    // installs the free companion from wp.org and activates it (an external
    // wp-admin URL, not an SPA route).
    if (item.id === 'install-lite' && !item.done && liteInstallUrl) {
      return (
        <li key={item.id} className="m-0">
          <a href={liteInstallUrl} className={`${rowCls} hover:bg-muted`}>
            {inner}
          </a>
        </li>
      );
    }

    // The Companion step, once actionable (license active, Companion not yet
    // active), installs/activates in place - same action as the dashboard
    // banner - instead of routing anywhere. While the license is still inactive
    // it points at the License page (activate first).
    if (item.id === 'install-companion' && !item.done) {
      if (companion.canAct) {
        return (
          <li key={item.id} className="m-0">
            <button
              type="button"
              onClick={companion.run}
              disabled={companion.busy}
              className={`${rowCls} w-full text-left hover:bg-muted disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40`}
            >
              {inner}
            </button>
          </li>
        );
      }
      return (
        <li key={item.id} className="m-0">
          <Link to="/license" className={`${rowCls} hover:bg-muted`}>
            {inner}
          </Link>
        </li>
      );
    }

    // Actionable rows are clickable. A locked feature routes to the upgrade /
    // license page so the checklist guides activation (in base the marketing
    // teaser stays a dead row); an unlocked feature routes to itself.
    const linkTo = locked ? (!marketing ? lockHref : null) : item.route;
    if (linkTo) {
      return (
        <li key={item.id} className="m-0">
          <Link to={linkTo} className={`${rowCls} hover:bg-muted`}>
            {inner}
          </Link>
        </li>
      );
    }

    return (
      <li key={item.id} className={`m-0 ${rowCls}`}>
        {inner}
      </li>
    );
  };

  return (
    <section className="space-y-4 p-4" aria-label={__('Setup checklist', 'jkd-toolkit')}>
      <h3 className="text-base font-medium leading-snug text-foreground">
        {__('Setup checklist', 'jkd-toolkit')}
      </h3>
      <div className="space-y-4">
        {/* Progress bar */}
        <div className="space-y-1.5">
          <Progress value={progressPct} max={100} tone={progressPct === 100 ? 'success' : 'default'} />
          <p className="text-sm text-muted-foreground">
            {loading
              ? __('Loading...', 'jkd-toolkit')
              : sprintf(
                  /* translators: 1: completed recommended steps, 2: total recommended steps */
                  __('%1$d of %2$d recommended steps complete', 'jkd-toolkit'),
                  data.completed,
                  data.total
                )}
          </p>
        </div>

        {/* Checklist - flush list (no space-y / no per-li margin). WP admin
            leaks `li { margin }` into the app; rhythm is owned by each row's
            py-1.5 padding alone, so neutralise any inherited margin with m-0. */}
        <ul className="m-0 list-none p-0">
          {actionable.map(renderStep)}
          {visibleLocked.map(renderStep)}
          {expanded && hiddenLocked.map(renderStep)}

          {/* Collapsed gated features - a single subtle row carrying the count
              that becomes available on upgrade. The padlock (not a PRO badge) is
              the only marketing affordance, keeping the upsell quiet. */}
          {hiddenLocked.length > 0 && (
            <li className="m-0">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className={`${rowCls} flex items-center gap-2.5 text-left text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40`}
                aria-expanded={expanded}
              >
                <Lock size={ICON_SIZE} className="shrink-0" />
                <span className="flex-1 text-sm font-medium leading-snug">
                  {expanded
                    ? __('Show less', 'jkd-toolkit')
                    : sprintf(
                        /* translators: %d: number of additional gated features */
                        __('+%d more with Pro', 'jkd-toolkit'),
                        hiddenLocked.length
                      )}
                </span>
                <ChevronDown
                  size={14}
                  className={`shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                />
              </button>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
