import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IntegrationCard } from '@/components/integrations/IntegrationCard';
import { RequirementsAlert } from '@packages/module-diagnostics/resources/js/RequirementsAlert';
import { useAppStore } from '@/store/appStore';
import { cn } from '@/lib/utils';
import { EnvatoLimitScreen } from '@/components/access/EnvatoLimitScreen';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import { useIntegrations } from './useIntegrations';

function IntegrationCardSkeleton() {
  return <Skeleton className="min-h-[168px] rounded-lg" />;
}

export default function IntegrationsPage() {
  const {
    integrations,
    isLoading,
    isError,
    error,
    toggle,
    isToggling,
    togglingSlug,
    install,
    isInstalling,
    activate,
    isActivating,
    update,
    isUpdating,
    updatingSlug,
    remove,
    isRemoving,
    removingSlug,
    refresh,
    isRefreshing,
  } = useIntegrations();
  const kbUrl = useAppStore((s) => s.knowledgeBase).integrations;
  const hint = kbUrl ? { url: kbUrl } : undefined;
  // An Envato licence covers SOME integrations - the ones Hub marks for it. The
  // grid renders either way; the full-screen limit notice is kept only for the
  // case where nothing on this product is included, which would otherwise read
  // as a broken install.
  const { restricted: envatoLimited } = useEnvatoLimit();
  // The Hub integration layer (Pro) owns the catalogue + the Refresh control.
  const hasHubLayer = useAppStore((s) => s.availableModules.integrations_hub === true);
  // Refresh fetches the catalogue on demand, so the route needs a site admin.
  const siteAdmin = useAppStore((s) => s.siteAdmin);

  // Track which slug is currently mid-install / mid-activate so each card
  // can render its own spinner without one click visually freezing the
  // whole grid.
  const [installingSlug, setInstallingSlug] = useState<string | null>(null);
  const [activatingSlug, setActivatingSlug] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="@container/page space-y-6">
        <PageHeader title={__('Integrations', 'jkd-toolkit')} description={__('Connect other plugins to your theme.', 'jkd-toolkit')} hint={hint} />
        <div className="grid grid-cols-1 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4 gap-4">
          <IntegrationCardSkeleton />
          <IntegrationCardSkeleton />
          <IntegrationCardSkeleton />
          <IntegrationCardSkeleton />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title={__('Integrations', 'jkd-toolkit')} description={__('Connect other plugins to your theme.', 'jkd-toolkit')} hint={hint} />
        <ErrorState message={error?.message ?? __('Failed to load integrations.', 'jkd-toolkit')} />
      </div>
    );
  }

  const list = integrations ?? [];
  // Every row withheld on a marketplace licence: the grid would be a wall of
  // padlocks saying nothing, so say it once instead. Reads `withheld` (Hub's
  // per-row entitlement answer) and never `gated`, which every catalogue row
  // carries before the Hub has said anything - on that flag an install whose
  // catalogue had not synced yet was told its licence covers nothing.
  const allWithheld = envatoLimited && list.length > 0 && list.every((i) => i.withheld);

  return (
    <div className="@container/page space-y-6">
      <PageHeader
        title={__('Integrations', 'jkd-toolkit')}
        description={__('Plugins your theme works with. Turn on the ones you want.', 'jkd-toolkit')}
        hint={hint}
        actions={
          hasHubLayer && siteAdmin ? (
            <Button variant="primary" size="sm" onClick={() => refresh()} disabled={isRefreshing}>
              <RefreshCw size={15} aria-hidden className={cn(isRefreshing && 'animate-spin')} />
              {__('Refresh', 'jkd-toolkit')}
            </Button>
          ) : undefined
        }
      />

      {/* Installing external plugins needs writable paths + curl/zip; warn when
          the host falls short - but only when there are integrations to install. */}
      {list.length > 0 && <RequirementsAlert feature="integrations" />}

      {allWithheld ? (
        <EnvatoLimitScreen
          title={__( 'These integrations are not included with an Envato license', 'jkd-toolkit' )}
          description={__(
            'Your Envato license covers the theme itself. The integrations for it come with a license bought directly from us.',
            'jkd-toolkit'
          )}
        />
      ) : list.length === 0 ? (
        <EmptyState description={__('Your theme has not added any integrations yet.', 'jkd-toolkit')} />
      ) : (
        <div className="grid grid-cols-1 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4 gap-4">
          {list.map((integration) => (
            <IntegrationCard
              key={integration.slug}
              integration={integration}
              onToggle={(slug, enabled) => toggle({ slug, enabled })}
              isToggling={isToggling}
              togglingSlug={togglingSlug}
              onInstall={async (slug) => {
                setInstallingSlug(slug);
                try {
                  await install(slug);
                } catch {
                  // The mutation already toasted the server's message.
                } finally {
                  setInstallingSlug(null);
                }
              }}
              isInstalling={isInstalling}
              installingSlug={installingSlug}
              onActivate={async (slug) => {
                setActivatingSlug(slug);
                try {
                  await activate(slug);
                  return true;
                } catch {
                  // The mutation already toasted the server's message.
                  return false;
                } finally {
                  setActivatingSlug(null);
                }
              }}
              isActivating={isActivating}
              activatingSlug={activatingSlug}
              onUpdate={(slug) => update(slug)}
              isUpdating={isUpdating}
              updatingSlug={updatingSlug}
              onRemove={(slug) => remove(slug)}
              isRemoving={isRemoving}
              removingSlug={removingSlug}
            />
          ))}
        </div>
      )}
    </div>
  );
}
