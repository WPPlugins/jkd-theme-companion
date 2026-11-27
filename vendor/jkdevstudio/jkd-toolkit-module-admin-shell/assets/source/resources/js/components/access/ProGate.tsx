import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Lock } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { useProLock } from '@/components/access/useProLock';
import { Button } from '@/components/ui/button';
import { getExtensions } from '@/lib/extensions';
import { proName } from '@/lib/proName';
import { cn } from '@/lib/utils';

interface ProGateProps {
  /** When false (or absent), gate is transparent - children render as-is. */
  gated?: boolean;
  /** Visual variant chosen by the wrapping surface (control/group/page). */
  variant?: 'control' | 'group' | 'page';
  /** Whether to also disable pointer events on the children. Default true. */
  disableInteractions?: boolean;
  children: ReactNode;
}

/**
 * Gates `gated: true` surfaces behind an active license. Three guarantees:
 *
 *  1. **Not gated / licensed / still resolving** - children render directly,
 *     no lock UI, no overhead.
 *
 *  2. **Gated + locked** - children render visually but get a blocking overlay
 *     with a lock icon and a CTA. Pointer events are suppressed on the children
 *     layer so locked controls can't be edited; the overlay stays clickable.
 *     The locked state covers BOTH the base marketing case (upgrade -> Free vs
 *     Pro) and pro-unlicensed (activate -> License) via useProLock; only the
 *     copy + CTA target differ.
 *
 * Identity: ProGate is the single React surface that paints a gated overlay.
 * Every consumer (control renderer, group section) imports it - no parallel
 * lock UI, no duplicate copy.
 */
export function ProGate({
  gated = false,
  variant = 'control',
  disableInteractions = true,
  children,
}: ProGateProps) {
  const { shouldLock, lockHref, reason } = useProLock();

  // Not gated, licensed, or status still resolving - fully transparent.
  // useProLock() keeps shouldLock false while the license is loading, so no
  // padlock flashes over gated controls on refresh.
  if (!gated || !shouldLock) {
    return <>{children}</>;
  }

  // Copy mirrors the full-block gate screens, split by the same `reason`:
  // marketing (base upsell), license-required (pro-unlicensed), or
  // Companion-required (licensed but the Companion plugin isn't active yet).
  // For the Companion case the action depends on whether the plugin is on disk:
  // 'missing' -> install, anything else -> activate.
  const companionState = window.__JKD_TOOLKIT__?.companion?.state;
  const lockCopy = getExtensions().lockCopy;
  const title =
    reason === 'marketing'
      ? {
          control: __( 'Pro feature', 'jkd-toolkit' ),
          group: __( 'Pro feature', 'jkd-toolkit' ),
          page: __( 'Pro feature', 'jkd-toolkit' ),
        }[variant]
      : reason === 'companion'
        ? sprintf( /* translators: %s: Pro plugin name */ __( '%s required', 'jkd-toolkit' ), proName() )
        : __( 'License required', 'jkd-toolkit' );
  const hint =
    reason === 'marketing'
      ? lockCopy?.title ?? __( 'Unlock', 'jkd-toolkit' )
      : reason === 'companion'
        ? __( 'Activate the plugin to unlock these settings', 'jkd-toolkit' )
        : __( 'Activate your license to unlock these settings', 'jkd-toolkit' );
  // Short inline CTA (control variant) + full button label (group/page variant).
  const shortCta = reason === 'marketing' ? ( lockCopy?.shortCta ?? __( 'Unlock', 'jkd-toolkit' ) ) : __( 'Activate', 'jkd-toolkit' );
  const buttonLabel =
    reason === 'marketing'
      ? lockCopy?.buttonLabel ?? __( 'Unlock', 'jkd-toolkit' )
      : reason === 'companion'
        ? companionState === 'missing'
          ? __( 'Install plugin', 'jkd-toolkit' )
          : __( 'Activate plugin', 'jkd-toolkit' )
        : __( 'Activate license', 'jkd-toolkit' );

  // The locked content sits under a weakened overlay: a light scrim + faint blur
  // so the underlying fields stay clearly legible (the overlay communicates the
  // lock; it does not hide what is behind it).
  const dimmed = (
    <div
      className={cn(
        'transition-opacity',
        disableInteractions && 'pointer-events-none select-none opacity-70'
      )}
      aria-hidden="true"
    >
      {children}
    </div>
  );
  const scrim = 'absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-[1px] rounded-lg';

  // CONTROL variant - a compact inline pill over a single field.
  if (variant === 'control') {
    return (
      <div className="relative">
        {dimmed}
        <div className={scrim}>
          <div
            role="status"
            className="flex items-center gap-5 rounded-lg border border-border bg-card px-3.5 py-2 text-sm shadow-sm"
          >
            <div className="flex items-center gap-3">
              <Lock size={15} className="text-muted-foreground flex-shrink-0" />
              <div className="flex flex-col leading-tight">
                <span className="font-medium text-foreground">{title}</span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </div>
            </div>
            <Link
              to={lockHref}
              className="text-sm font-medium text-primary underline underline-offset-4 whitespace-nowrap"
            >
              {shortCta}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // GROUP / PAGE variant - an enlarged, centered block with a real button.
  return (
    <div className="relative">
      {dimmed}
      <div className={scrim}>
        <div
          role="status"
          className="flex max-w-xs flex-col items-center gap-2 rounded-xl border border-border bg-card px-6 py-5 text-center shadow-sm"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-muted">
            <Lock size={18} className="text-muted-foreground" />
          </span>
          <span className="text-base font-semibold text-foreground">{title}</span>
          <span className="text-sm text-muted-foreground">{hint}</span>
          <Button asChild size="sm" className="mt-1">
            <Link to={lockHref}>{buttonLabel}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
