import { ImageIcon, SlidersHorizontal, KeyRound, Crown, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router';
import { __, sprintf } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/appStore';
import { useCompanionInstall } from '@/lib/useCompanionInstall';
import { proName } from '@/lib/proName';
import { OnboardingProgressBadge } from './OnboardingProgressBadge';

/**
 * WelcomeBanner - premium theme-introduction block on the Dashboard.
 *
 * The subtitle ALWAYS shows the theme's own description (style.css) - this is the
 * theme intro, not an onboarding nudge (those live in the activation notice +
 * ProActivateAlert). The buttons surface the single most useful next step, with the Pro
 * plugin taking priority over JKD Theme Companion whenever it is on disk; "Start
 * Customizing" sits beside that step as the secondary, or solo when nothing is
 * pending.
 */
export function WelcomeBanner() {
  const navigate = useNavigate();
  const welcome        = useAppStore((s) => s.welcome);
  const themeThumbnail = useAppStore((s) => s.themeThumbnail);
  const themeFullName  = useAppStore((s) => s.themeFullName);
  const themeVersion   = useAppStore((s) => s.themeVersion);

  const hasLicenseModule = useAppStore((s) => s.availableModules.license === true);
  const proPlugin        = useAppStore((s) => s.proPlugin);

  const displayName = themeFullName || welcome.name || __('Your Theme', 'jkd-toolkit');
  // Subtitle is ALWAYS the theme's style.css description (with a neutral fallback).
  const description = welcome.description || __('Set up, customize, and manage your theme from one place.', 'jkd-toolkit');
  const screenshot  = welcome.screenshot;

  const licenseStatus = (window.__JKD_TOOLKIT__?.license as { status?: string } | undefined)?.status;
  const showActivate = hasLicenseModule && licenseStatus !== 'active' && licenseStatus !== 'grace_period';
  const companion = useCompanionInstall();
  const pro      = proName();

  // Single next-step action, by priority. Pro-on-disk beats the license prompt.
  type Action =
    | { kind: 'link'; label: string; href: string; icon: typeof Crown }
    | { kind: 'companion' }
    | { kind: 'route'; label: string; to: string; icon: typeof KeyRound }
    | null;

  const action: Action = (() => {
    // Licensed: the shared install/activate flow (server message, upload path,
    // last failure). Without a license that flow does not exist, so an on-disk
    // Pro plugin is activated through the native Plugins screen link.
    if (companion.canAct) {
      return { kind: 'companion' };
    }
    if (proPlugin?.state === 'installed' && proPlugin.activate_url) {
      return { kind: 'link', label: sprintf(__('Activate %s', 'jkd-toolkit'), pro), href: proPlugin.activate_url, icon: Crown };
    }
    if (showActivate) {
      return { kind: 'route', label: __('Activate license', 'jkd-toolkit'), to: '/license', icon: KeyRound };
    }
    return null;
  })();

  // Theme Options when that module ships with pages; otherwise the native Customizer.
  const themeOptions = useAppStore((s) => s.availableModules.theme_options === true && !s.themeOptionsEmpty);
  const customizeUrl = window.__JKD_TOOLKIT__?.customize_url || '';
  const startCustomizing = (variant: 'default' | 'dark') =>
    themeOptions || !customizeUrl ? (
      <Button variant={variant} iconLeft={SlidersHorizontal} onClick={() => navigate('/theme-options')}>
        {__('Start Customizing', 'jkd-toolkit')}
      </Button>
    ) : (
      <Button asChild variant={variant} iconLeft={SlidersHorizontal}>
        <a href={customizeUrl}>{__('Start Customizing', 'jkd-toolkit')}</a>
      </Button>
    );

  // When the Pro plugin is on disk but the license is still inactive, activating
  // the plugin (primary) and activating the license are BOTH pending - surface
  // the license step as the secondary instead of "Start Customizing".
  const secondaryAfterPrimary = (
    showActivate && action?.kind === 'link' ? (
      <Button variant="dark" iconLeft={KeyRound} onClick={() => navigate('/license')}>
        {__('Activate license', 'jkd-toolkit')}
      </Button>
    ) : (
      startCustomizing('dark')
    )
  );

  return (
    <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-12">
      <div className="lg:w-[45%] shrink-0">
        {screenshot ? (
          <img
            src={screenshot}
            alt={sprintf(/* translators: %s: theme name */ __('%s preview', 'jkd-toolkit'), displayName)}
            className="block h-auto w-full rounded-lg"
          />
        ) : (
          <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted">
            {themeThumbnail ? (
              <img src={themeThumbnail} alt={displayName} className="h-14 w-14 rounded-lg object-contain opacity-70" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted-foreground/10">
                <ImageIcon size={24} className="text-muted-foreground" aria-hidden="true" />
              </span>
            )}
            <p className="text-xs text-muted-foreground">{__('No preview image', 'jkd-toolkit')}</p>
          </div>
        )}
      </div>

      <div className="flex flex-col justify-center gap-4">
        <div className="space-y-3">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold tracking-tight text-foreground leading-[1.15]">
            {displayName}
            {themeVersion && <span className="font-normal opacity-50 text-[0.7em]"> (v{themeVersion})</span>}
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>

          <OnboardingProgressBadge />
        </div>

        <div className="flex flex-wrap gap-2">
          {action === null && startCustomizing('default')}
          {action?.kind === 'companion' && (
            <>
              <Button variant="default" iconLeft={companion.Icon} loading={companion.busy} onClick={companion.run}>
                {companion.label}
              </Button>
              {startCustomizing('dark')}
            </>
          )}
          {action?.kind === 'route' && (
            <>
              <Button variant="default" iconLeft={action.icon} onClick={() => navigate(action.to)}>
                {action.label}
              </Button>
              {startCustomizing('dark')}
            </>
          )}
          {action?.kind === 'link' && (
            <>
              <Button asChild variant="default" iconLeft={action.icon}>
                <a href={action.href}>
                  {action.label}
                  <ArrowRight size={14} className="opacity-70" />
                </a>
              </Button>
              {secondaryAfterPrimary}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
