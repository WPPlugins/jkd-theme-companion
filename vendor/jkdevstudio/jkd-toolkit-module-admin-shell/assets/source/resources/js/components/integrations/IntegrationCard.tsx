import { Loader2, AlertCircle, ShieldAlert, KeyRound, Crown, ArrowUpCircle, WifiOff, Info } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '../ui/card';
import { Alert } from '../ui/alert';
import { Switch } from '../ui/switch';
import { Button } from '../ui/button';
import { NotInLicenseNotice } from '@/components/access/NotInLicenseNotice';
import { UpgradeButton } from '@/components/access/UpgradeButton';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import type {
  Integration,
  InstallPhase,
} from '@packages/module-integrations/resources/js/useIntegrations';
import { useInstallProgress } from '@packages/module-integrations/resources/js/useIntegrations';

const colorMap: Record<string, string> = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  orange: 'bg-orange-500',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  gray: 'bg-gray-500',
  brand: 'bg-brand',
  pink: 'bg-red-500',
  purple: 'bg-blue-500',
  green: 'bg-emerald-500',
  yellow: 'bg-amber-500',
  teal: 'bg-brand',
};

const phaseLabel: Record<InstallPhase, string> = {
  pending:     'Preparing...',
  downloading: 'Downloading...',
  extracting:  'Extracting...',
  installing:  'Installing...',
  done:        'Installed',
  failed:      'Failed',
};

interface IntegrationCardProps {
  integration: Integration;
  onToggle: (slug: string, enabled: boolean) => void;
  isToggling?: boolean;
  togglingSlug?: string | null;
  onInstall: (slug: string) => Promise<unknown>;
  isInstalling: boolean;
  installingSlug: string | null;
  /** Resolves true once activated; false when it failed (already reported). */
  onActivate: (slug: string) => Promise<boolean>;
  isActivating: boolean;
  activatingSlug: string | null;
  onRemove?: (slug: string) => void;
  isRemoving?: boolean;
  removingSlug?: string | null;
  onUpdate?: (slug: string) => void;
  isUpdating?: boolean;
  updatingSlug?: string | null;
}

/**
 * One integration card. The status reads UNDER the integration name (no
 * standalone badges); the action area adapts to the lifecycle state:
 *   - built-in without its plugin  -> "Install X to enable" hint
 *   - available (free, external)   -> Install button (downloads + activates)
 *   - installed (external)         -> Activate button
 *   - active / inactive            -> toggle + a Remove link (free externals,
 *                                     enabled only while the toggle is OFF)
 *   - gated (Pro)                  -> Upgrade to Pro, or a "Required license" hint
 */
export function IntegrationCard({
  integration,
  onToggle,
  isToggling,
  togglingSlug,
  onInstall,
  isInstalling,
  installingSlug,
  onActivate,
  isActivating,
  activatingSlug,
  onRemove,
  isRemoving,
  removingSlug,
  onUpdate,
  isUpdating,
  updatingSlug,
}: IntegrationCardProps) {
  const bgClass = colorMap[integration.color] ?? 'bg-gray-500';
  const isExternal = integration.type === 'external';
  const isThisInstalling = isInstalling && installingSlug === integration.slug;
  const isThisActivating = isActivating && activatingSlug === integration.slug;
  const isThisRemoving = Boolean(isRemoving) && removingSlug === integration.slug;
  const isThisUpdating = Boolean(isUpdating) && updatingSlug === integration.slug;
  const marketing = !!window.__JKD_TOOLKIT__?.upgradeCta;
  // The integration's own plugin is on disk but off: WordPress's own rule for deleting a plugin.
  const removable = isExternal && integration.state === 'installed';
  // When the License module is present (non-marketing), an active license means
  // the lock is the Pro Companion plugin, not the license itself.
  const { isActive: licenseActive } = useLicenseGate();
  // A marketplace licence carries SOME integrations - Hub marks the others per
  // row as `withheld`. Only that flag means "not in your license"; any other
  // gated row is the "no licence / no Pro plugin" answer.
  const { upgradeUrl: envatoUpgradeUrl } = useEnvatoLimit();
  const proPluginActive = window.__JKD_TOOLKIT__?.pro_plugin?.state === 'active';

  const { data: progress } = useInstallProgress(integration.slug, isThisInstalling);

  // Unmet dependencies drive the notice wording: a required THEME that is not the
  // active theme needs a different message than a missing/inactive plugin.
  const unmetDeps = integration.dependencies.filter((dep) => dep.status !== 'active');
  const needsTheme = unmetDeps.some((dep) => dep.type === 'theme');
  const needsPlugin = unmetDeps.some((dep) => dep.type === 'plugin');
  // Only a THEME dependency earns a notice: the fix (switch themes) is not
  // something the "Requires:" row implies. A missing plugin needs no sentence -
  // the row already names it, and the unmet ones are marked there.
  const dependencyMessage = needsTheme
    ? needsPlugin
      ? __('Activate the required theme and install the required plugins to enable this integration.', 'jkd-toolkit')
      : __('This integration requires a different active theme.', 'jkd-toolkit')
    : null;

  return (
    <Card
      className={cn(
        // h-full = stretch to the tallest card in the grid row (equal-height
        // neighbours); min-h is just the floor when a whole row is short.
        'relative flex h-full min-h-[168px] flex-col p-4',
        // Offline = managed locally (not in the Hub catalog): a dashed border
        // instead of the solid ring, plus the corner marker below.
        integration.offline && 'border border-dashed border-muted-foreground/30 ring-0',
        integration.invalid && 'ring-destructive/50',
      )}
    >
      {integration.offline && (
        <span
          className="absolute right-3 top-3 text-muted-foreground/60"
          title={__('Managed locally - not part of the Hub catalog.', 'jkd-toolkit')}
        >
          <WifiOff className="size-4" aria-hidden />
        </span>
      )}
      <CardContent className="p-0 flex flex-1 flex-col gap-3">
        <div className="flex items-start gap-3">
          {integration.thumbnail ? (
            <img
              src={integration.thumbnail}
              alt=""
              aria-hidden="true"
              className="w-10 h-10 rounded-full object-cover flex-shrink-0 bg-muted"
            />
          ) : (
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0 ${bgClass}`}
              aria-hidden="true"
            >
              {integration.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-foreground truncate">{integration.name}</p>
              {integration.version && (
                <span className="flex-shrink-0 text-xs text-muted-foreground/60">v{integration.version}</span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{integration.description}</p>
          </div>
        </div>

        {/* Action / notice area - pinned to the bottom so buttons align across the grid. */}
        <div className="mt-auto flex flex-col gap-3">
          {/* Required theme/plugin(s): NAMES ONLY (no plugin logos), sitting just
              above the notices - e.g. "Requires: Gravity Forms, WooCommerce". */}
          {integration.dependencies.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
              <span className="font-normal text-muted-foreground">{__('Requires:', 'jkd-toolkit')}</span>
              {integration.dependencies.map((dep, idx) => (
                <span
                  key={`${dep.type}-${dep.slug}`}
                  className={cn(
                    'font-medium',
                    // An unmet dependency is marked right here rather than
                    // restated in a notice under the row.
                    dep.status === 'active' ? 'text-foreground' : 'text-[var(--alert-warning-text)]',
                  )}
                >
                  {dep.name}{idx < integration.dependencies.length - 1 ? ',' : ''}
                </span>
              ))}
            </div>
          )}

          {/* Invalid: the installed plugin is missing the integration declaration. */}
          {integration.invalid && (
            <Alert variant="error" icon={ShieldAlert}>
              {__('This plugin is not a verified integration.', 'jkd-toolkit')}
            </Alert>
          )}

          {/* Theme dependency only - see dependencyMessage. */}
          {dependencyMessage
            && (integration.state === 'dependency_missing' || integration.state === 'dependency_inactive') && (
            <Alert variant="warning" icon={AlertCircle}>
              {dependencyMessage}
            </Alert>
          )}

          {/* Built-in without its plugin: the same unified notice instead of a toggle. */}
          {integration.state === 'unavailable' && !isExternal && (
            <Alert variant="info" icon={Info}>
              {__('Install the required plugins to enable this integration.', 'jkd-toolkit')}
            </Alert>
          )}

          {/* Offline EXTERNAL (registered locally, not on the Hub) whose plugin is
              not active: there is no install affordance (the Hub has no package for
              it), so explain how to enable it. Built-ins are covered by the notice
              above; this branch is external + offline only. */}
          {integration.state === 'unavailable' && isExternal && integration.offline && (
            <Alert variant="info" icon={Info}>
              {__('This integration is registered locally and not available on the Hub. Install and activate its plugin to enable it.', 'jkd-toolkit')}
            </Alert>
          )}

          {/* Built against a newer toolkit than this site runs. The integration is
              installed and its plugin is present - it is the FRAMEWORK that is
              behind, so the fix is updating the theme, not touching the plugin. */}
          {integration.state === 'toolkit_outdated' && (
            <Alert variant="warning" icon={AlertCircle}>
              {sprintf(
                /* translators: %s: version number. */
                __('Needs version %s or newer of the toolkit. Update the theme to turn this on.', 'jkd-toolkit'),
                integration.requires_toolkit ?? '',
              )}
            </Alert>
          )}

          {/* The Hub does not list this integration for the active theme. Nothing
              to install or switch on; the toggle is gone and it reads as off. */}
          {integration.state === 'unsupported' && (
            <Alert variant="warning" icon={AlertCircle}>
              {__("This integration doesn't work with your theme.", 'jkd-toolkit')}
            </Alert>
          )}

          {/* Gated external integration - "not in your license" only for a row
              Hub withheld from this licence, a Pro/licence answer otherwise. */}
          {integration.state === 'gated' && (
            integration.withheld ? (
              <div className="flex flex-col gap-2">
                <NotInLicenseNotice
                  reason={__('Envato licenses include the integrations that ship with the theme. This one comes with a license bought from us.', 'jkd-toolkit')}
                />
                {envatoUpgradeUrl && (
                  <Button asChild variant="primary" size="sm" className="w-full">
                    <a href={envatoUpgradeUrl} target="_blank" rel="noopener noreferrer">
                      <Crown size={14} aria-hidden />
                      {__('Upgrade license', 'jkd-toolkit')}
                    </a>
                  </Button>
                )}
              </div>
            ) : marketing ? (
              <UpgradeButton className="self-start" />
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <KeyRound size={14} aria-hidden />
                {licenseActive && !proPluginActive
                  ? __('Pro plugin required', 'jkd-toolkit')
                  : __('Required license', 'jkd-toolkit')}
              </p>
            )
          )}

          {/* Free external, not yet installed: Install (download + activate). */}
          {isExternal && integration.state === 'available' && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="self-start"
              disabled={isThisInstalling}
              onClick={() => onInstall(integration.slug)}
            >
              {isThisInstalling ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  {progress ? phaseLabel[progress.phase] : phaseLabel.pending}
                </>
              ) : (
                __('Install', 'jkd-toolkit')
              )}
            </Button>
          )}
          {isExternal && integration.state === 'available' && !isThisInstalling && progress?.phase === 'failed' && (
            <p className="text-xs text-destructive">{progress.error || __('The install failed.', 'jkd-toolkit')}</p>
          )}

          {/* External, on disk but its plugin is not active yet. The plugin being
              present IS the install, so this is the same one-switch control every
              other card has - just off; turning it on activates the plugin. A
              second "Activate" button here read as "not installed". */}
          {isExternal && integration.state === 'installed' && (
            <div className="flex items-center justify-between gap-2">
              <Switch
                checked={false}
                disabled={isThisActivating}
                aria-label={integration.name}
                onCheckedChange={() =>
                  onActivate(integration.slug).then((ok) => {
                    if (ok) {
                      window.location.reload();
                    }
                  })
                }
              />
              {isThisActivating && (
                <Loader2 size={14} className="animate-spin text-muted-foreground" aria-hidden />
              )}
              {removable && onRemove && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-destructive underline"
                  disabled={isThisRemoving || isThisActivating}
                  onClick={() => onRemove(integration.slug)}
                >
                  {isThisRemoving ? __('Removing...', 'jkd-toolkit') : __('Remove', 'jkd-toolkit')}
                </Button>
              )}
            </div>
          )}

          {/* Active / inactive: the toggle, plus update (Pro). */}
          {(integration.state === 'active' || integration.state === 'inactive') && (
            <div className="flex items-center justify-between gap-2">
              {/* Optimistic: `enabled` is flipped in the cache on click (see
                  useIntegrations), so the switch moves instantly; only THIS card's
                  switch is briefly disabled while its own request is in flight. */}
              <Switch
                checked={integration.enabled}
                onCheckedChange={(checked) => onToggle(integration.slug, Boolean(checked))}
                disabled={Boolean(isToggling) && togglingSlug === integration.slug}
              />
              <div className="flex items-center gap-3">
                {isExternal && integration.update_available && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isThisUpdating}
                    onClick={() => onUpdate?.(integration.slug)}
                  >
                    {isThisUpdating ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        {__('Updating...', 'jkd-toolkit')}
                      </>
                    ) : (
                      <>
                        <ArrowUpCircle size={14} />
                        {integration.latest_version
                          ? sprintf(/* translators: %s: version */ __('Update to %s', 'jkd-toolkit'), integration.latest_version)
                          : __('Update', 'jkd-toolkit')}
                      </>
                    )}
                  </Button>
                )}
                {isExternal && integration.update_withheld && (
                  // An update EXISTS but is held back: the user is entitled to know
                  // that, and to know the fix is updating the theme rather than
                  // touching this plugin.
                  <span className="text-xs text-muted-foreground">
                    {sprintf(
                      /* translators: %s: version number. */
                      __('Update held back - needs toolkit %s', 'jkd-toolkit'),
                      integration.requires_toolkit ?? '',
                    )}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
