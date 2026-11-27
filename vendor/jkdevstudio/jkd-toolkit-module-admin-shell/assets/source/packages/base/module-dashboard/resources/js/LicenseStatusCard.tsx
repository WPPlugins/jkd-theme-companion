import { Link } from 'react-router';
import { KeyRound, ShieldCheck, ShieldAlert, ArrowRight } from 'lucide-react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Progress } from '@/components/ui/progress';

type SeededLicense = {
  status?: 'active' | 'inactive' | 'error' | 'expired' | 'grace_period' | 'blocked' | 'unverified';
  supported_until?: string | null;
  tier?: string;
  grace_remaining?: number | null;
  grace_period?: number | null;
};

/**
 * Dashboard license-status widget (the fixed-width card in the License block).
 *
 * Reads window.__JKD_TOOLKIT__.license DIRECTLY (no pro-package import) so the base
 * dashboard bundle stays tier-agnostic - without the License module the payload
 * is absent and this renders nothing (the Dashboard shows the upsell card from
 * the marketing module instead, if any). With the License module it always shows the current activation state so the
 * user can see at a glance whether premium features are unlocked, with a single
 * contextual action that deep-links to the License page.
 */
export function LicenseStatusCard() {
  const license = window.__JKD_TOOLKIT__?.license as SeededLicense | undefined;
  if (!license?.status) {
    return null;
  }

  const status = license.status;
  // grace_period surfaces to the user as "Unverified" (access kept, but
  // verification is failing) - same wording the License page uses.
  const displayStatus = status === 'grace_period' ? 'unverified' : status;

  // A Free product has no support window: its supported_until is a far-future
  // placeholder, not a countdown.
  const supportDaysLeft =
    status === 'active' && license.tier !== 'free' && license.supported_until
      ? Math.max(0, Math.ceil((new Date(license.supported_until).getTime() - Date.now()) / 86400000))
      : null;
  const supportedLine =
    supportDaysLeft !== null
      ? sprintf(
          /* translators: %d = number of days */
          _n('%d day of premium support left', '%d days of premium support left', supportDaysLeft, 'jkd-toolkit'),
          supportDaysLeft
        )
      : null;
  // Support running low (<=30 days, incl. 0) -> highlight the line in amber.
  const supportLow = supportDaysLeft !== null && supportDaysLeft <= 30;

  // Grace-period countdown - mirrors the License page's grace progress bar.
  const graceDays =
    status === 'grace_period' && license.grace_remaining
      ? Math.ceil(license.grace_remaining / 86400)
      : null;
  const gracePercent =
    status === 'grace_period' && license.grace_remaining != null && license.grace_period
      ? Math.min(100, Math.max(0, (license.grace_remaining / license.grace_period) * 100))
      : null;

  const detail = ((): { Icon: typeof ShieldCheck; tone: string; title: string; hint: string; cta: string } => {
    switch (status) {
      case 'active':
        return {
          Icon: ShieldCheck,
          tone: 'text-emerald-600',
          title: __('License active', 'jkd-toolkit'),
          hint: supportedLine ?? __('All premium features are on.', 'jkd-toolkit'),
          cta: __('Manage license', 'jkd-toolkit'),
        };
      case 'grace_period':
        return {
          Icon: ShieldAlert,
          tone: 'text-amber-600',
          title: __('Verification failing', 'jkd-toolkit'),
          hint: __('Re-verify before the grace period ends to keep access.', 'jkd-toolkit'),
          cta: __('Re-verify', 'jkd-toolkit'),
        };
      case 'expired':
        return {
          Icon: ShieldAlert,
          tone: 'text-destructive',
          title: __('License inactive', 'jkd-toolkit'),
          hint: __('Verification lapsed. Re-activate to restore premium features.', 'jkd-toolkit'),
          cta: __('Re-activate', 'jkd-toolkit'),
        };
      default:
        return {
          Icon: KeyRound,
          tone: 'text-muted-foreground',
          title: __('Not activated', 'jkd-toolkit'),
          hint: __('Activate your license to use every premium feature.', 'jkd-toolkit'),
          cta: __('Activate license', 'jkd-toolkit'),
        };
    }
  })();

  const { Icon, tone, title, hint, cta } = detail;

  return (
    <Card className="h-full">
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <Icon size={24} className={`mt-0.5 shrink-0 ${tone}`} aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{title}</p>
              <p className={`mt-0.5 text-sm leading-relaxed ${status === 'active' && supportLow ? 'text-amber-600' : 'text-muted-foreground'}`}>{hint}</p>
            </div>
          </div>
          <StatusBadge status={displayStatus} />
        </div>

        {gracePercent !== null && (
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-foreground">{__('Verification grace period', 'jkd-toolkit')}</span>
              <span className="text-sm text-muted-foreground">
                {graceDays !== null
                  ? sprintf(_n('%d day left', '%d days left', graceDays, 'jkd-toolkit'), graceDays)
                  : __('limited time', 'jkd-toolkit')}
              </span>
            </div>
            <Progress value={gracePercent} tone="warning" aria-label={__('Grace period remaining', 'jkd-toolkit')} />
          </div>
        )}
        <Link
          to="/license"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {cta}
          <ArrowRight size={14} aria-hidden />
        </Link>
      </CardContent>
    </Card>
  );
}
