import { __ } from '@wordpress/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  PluginLogo,
  IntegrationLogo,
  slugToLabel,
  normalizePlugin,
  type DependentPlugin,
} from './PluginLogo';
import type { PackPreflight, PreflightPlugin, PreflightIntegration } from './useDemoPack';

/** Why a row is left for the user to handle themselves. */
function pluginManualReason(plugin: PreflightPlugin): string {
  return plugin.source === 'external'
    ? __('Install it yourself.', 'jkd-toolkit')
    : __('Ask a network admin to install it.', 'jkd-toolkit');
}

function integrationManualReason(status: PreflightIntegration['status']): string {
  switch (status) {
    case 'gated':
      return __('Needs the Pro plugin and a license.', 'jkd-toolkit');
    case 'toolkit_outdated':
      return __('Needs a toolkit update.', 'jkd-toolkit');
    case 'unknown':
      return __('Not available on this site.', 'jkd-toolkit');
    default:
      return __('Turn it on yourself.', 'jkd-toolkit');
  }
}

/** One status badge, driven entirely by the preflight row's `action`. */
function ActionBadge({ action, reason }: { action: 'none' | 'install' | 'manual'; reason: string }) {
  if (action === 'none') {
    return <Badge variant="success" size="sm">{__('Ready', 'jkd-toolkit')}</Badge>;
  }
  if (action === 'install') {
    return <Badge variant="info" size="sm">{__('Installs automatically', 'jkd-toolkit')}</Badge>;
  }
  return <Badge variant="warning" size="sm">{reason}</Badge>;
}

/**
 * Read-only preview of what the import will set up before it starts. The
 * `requirements` step installs and activates every row here on its own; this
 * screen only explains what will happen and what, if anything, still needs the
 * user's attention. There are no install/turn-on buttons - that work moved to
 * the server.
 */
export function RequirementsPane({
  preflight,
  plugins,
  onContinue,
}: {
  preflight: PackPreflight | null;
  plugins: Array<string | DependentPlugin>;
  onContinue: () => void;
}) {
  const pluginRows = preflight?.plugins ?? [];
  const integrationRows = preflight?.integrations ?? [];
  // Names from the catalogue entry, which carries the logo the gallery shows.
  const known = new Map(plugins.map((p) => [normalizePlugin(p).slug, normalizePlugin(p)]));

  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {__('The import will set these up first.', 'jkd-toolkit')}
      </p>

      {pluginRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">{__('Plugins', 'jkd-toolkit')}</p>
          {pluginRows.map((p) => (
            <div key={p.slug} className="flex items-center gap-2 text-sm">
              <PluginLogo plugin={known.get(p.slug) ?? { slug: p.slug, name: p.name }} size="sm" />
              <span className="min-w-0 flex-1 truncate text-foreground">{p.name}</span>
              <ActionBadge action={p.action} reason={pluginManualReason(p)} />
            </div>
          ))}
        </div>
      )}

      {integrationRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">{__('Integrations', 'jkd-toolkit')}</p>
          {integrationRows.map((i) => (
            <div key={i.slug} className="flex items-center gap-2 text-sm">
              <IntegrationLogo integration={i} size="sm" />
              <span className="min-w-0 flex-1 truncate text-foreground">{i.name || slugToLabel(i.slug)}</span>
              <ActionBadge action={i.action} reason={integrationManualReason(i.status)} />
            </div>
          ))}
        </div>
      )}

      <Button variant="primary" className="mt-auto w-full" onClick={onContinue}>
        {__('Continue', 'jkd-toolkit')}
      </Button>
    </div>
  );
}
