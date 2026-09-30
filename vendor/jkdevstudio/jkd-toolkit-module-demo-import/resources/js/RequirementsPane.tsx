import { __ } from '@wordpress/i18n';
import { Check, CornerDownRight } from 'lucide-react';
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
import studioMark from './assets/studio-mark.svg';

/** Why a row is left for the user to handle themselves. */
function pluginManualReason(plugin: PreflightPlugin): string {
  switch (plugin.source) {
    case 'companion':
      return __('Comes with your theme. Install and turn it on.', 'jkd-toolkit');
    case 'external':
      return __('Install it yourself.', 'jkd-toolkit');
    default:
      return __('Ask a network admin to install it.', 'jkd-toolkit');
  }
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

/**
 * One status mark, driven entirely by the preflight row's `action`. A row that is
 * already in place gets a tick, not a word: a column of "Ready" badges repeats
 * the same label fifteen times and buries the two rows that need reading.
 */
function ActionMark({ action, reason }: { action: 'none' | 'install' | 'manual'; reason: string }) {
  if (action === 'none') {
    return (
      <span
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--badge-success-fill)] text-[var(--badge-success-text)]"
        title={__('Ready', 'jkd-toolkit')}
      >
        <Check size={12} aria-hidden />
        <span className="sr-only">{__('Ready', 'jkd-toolkit')}</span>
      </span>
    );
  }
  if (action === 'install') {
    return <Badge variant="info" size="sm">{__('Auto-install', 'jkd-toolkit')}</Badge>;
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
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {/* A heading, not muted prose: it opens the pane and must not read as
            the tail of the demo description above it. */}
        <h3 className="text-base font-semibold text-foreground">
          {__('The import will set these up first.', 'jkd-toolkit')}
        </h3>

        {pluginRows.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">{__('Plugins', 'jkd-toolkit')}</p>
            {pluginRows.map((p) => (
              <div key={p.slug} className="flex items-center gap-2 text-sm">
                <PluginLogo
                  plugin={
                    // The theme's own Pro plugin has no directory icon; it is ours.
                    p.source === 'companion'
                      ? { slug: p.slug, name: p.name, logo: studioMark }
                      : known.get(p.slug) ?? { slug: p.slug, name: p.name }
                  }
                  wporg={p.source === 'wordpress.org'}
                  size="sm"
                />
                <span className="min-w-0 flex-1 truncate text-foreground">{p.name}</span>
                <ActionMark action={p.action} reason={pluginManualReason(p)} />
              </div>
            ))}
          </div>
        )}

        {integrationRows.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">{__('Integrations', 'jkd-toolkit')}</p>
            {integrationRows.map((i) => (
              <div key={i.slug} className="space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <IntegrationLogo integration={i} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-foreground">{i.name || slugToLabel(i.slug)}</span>
                  <ActionMark action={i.action} reason={integrationManualReason(i.status)} />
                </div>
                {/* What the integration needs, under it and without a mark of its
                    own: it is not a separate row to act on. The import brings it
                    up with the integration, so the only thing worth saying is
                    that it comes too. */}
                {(i.requires ?? []).map((dep) => (
                  <div
                    key={dep.slug}
                    className="flex items-center gap-2 pl-7 text-xs text-muted-foreground"
                  >
                    <CornerDownRight size={12} className="shrink-0 opacity-60" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{dep.name || slugToLabel(dep.slug)}</span>
                    <span className="shrink-0">
                      {dep.status === 'active'
                        ? __('Ready', 'jkd-toolkit')
                        : __('Comes with it', 'jkd-toolkit')}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <Button variant="primary" className="w-full shrink-0" onClick={onContinue}>
        {__('Continue', 'jkd-toolkit')}
      </Button>
    </div>
  );
}
