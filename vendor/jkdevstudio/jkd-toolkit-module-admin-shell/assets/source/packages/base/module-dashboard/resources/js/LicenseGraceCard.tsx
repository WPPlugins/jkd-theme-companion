import { Link } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

/**
 * Dashboard surface for the license grace period.
 *
 * Reads window.__JKD_TOOLKIT__.license DIRECTLY (no pro-package import) so the base
 * dashboard bundle stays tier-agnostic: in a base build (no License module) the
 * payload is absent and this renders nothing; in a Pro build it renders only
 * while the license is in the grace period. The non-dismissible top banner
 * (NoticeBar) covers the warning copy globally; this card adds the progress bar
 * the License page also shows, so the countdown is visible from the home screen.
 */
export function LicenseGraceCard() {
  const license = window.__JKD_TOOLKIT__?.license as
    | { status?: string; grace_remaining?: number | null; grace_period?: number | null }
    | undefined;

  if (!license || license.status !== 'grace_period') {
    return null;
  }

  const remaining = typeof license.grace_remaining === 'number' ? license.grace_remaining : null;
  const total = typeof license.grace_period === 'number' ? license.grace_period : null;
  const percent =
    remaining !== null && total ? Math.min(100, Math.max(0, (remaining / total) * 100)) : 0;
  const days = remaining ? Math.ceil(remaining / 86400) : null;

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-50">
            <ShieldAlert size={18} className="text-amber-600" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">{__('License verification failing', 'jkd-toolkit')}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {__('Re-verify before the grace period ends to avoid losing access to premium features.', 'jkd-toolkit')}
            </p>
          </div>
          <Link to="/license" className="shrink-0 text-sm font-medium text-primary hover:underline">
            {__('Re-verify', 'jkd-toolkit')}
          </Link>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs text-muted-foreground">{__('Grace period', 'jkd-toolkit')}</span>
            <span className="text-xs text-muted-foreground">
              {days !== null
                ? sprintf(_n('%d day left', '%d days left', days, 'jkd-toolkit'), days)
                : __('limited time', 'jkd-toolkit')}
            </span>
          </div>
          <Progress value={percent} tone="warning" aria-label={__('Grace period remaining', 'jkd-toolkit')} />
        </div>
      </CardContent>
    </Card>
  );
}
