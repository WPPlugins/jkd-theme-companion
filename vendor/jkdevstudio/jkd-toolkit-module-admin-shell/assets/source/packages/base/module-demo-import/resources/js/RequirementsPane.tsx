import { __ } from '@wordpress/i18n';
import { AlertTriangle, Check, CornerDownRight, Download, Minus } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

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

/**
 * One status mark per row: an icon box whose icon and colour carry the state,
 * with the words in the tooltip and for screen readers. No badges - a column of
 * labels repeats itself and buries the rows that need reading.
 */
const MARKS = {
  none: { icon: Check, tone: 'bg-[var(--badge-success-fill)] text-[var(--badge-success-text)]' },
  install: { icon: Download, tone: 'bg-[var(--badge-info-fill)] text-[var(--badge-info-text)]' },
  manual: { icon: AlertTriangle, tone: 'bg-[var(--badge-warning-fill)] text-[var(--badge-warning-text)]' },
  skipped: { icon: Minus, tone: 'bg-muted text-muted-foreground' },
} as const;

function ActionMark({ action, reason = '' }: { action: keyof typeof MARKS; reason?: string }) {
  const { icon: Icon, tone } = MARKS[action];
  const text = {
    none: __('Ready', 'jkd-toolkit'),
    install: __('Installed during the import', 'jkd-toolkit'),
    manual: reason,
    skipped: __('Skipped', 'jkd-toolkit'),
  }[action];
  return (
    <span className={cn('inline-flex size-6 shrink-0 items-center justify-center rounded-md', tone)} title={text}>
      <Icon size={14} aria-hidden />
      <span className="sr-only">{text}</span>
    </span>
  );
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
  skipped,
  onToggleIntegration,
  onContinue,
}: {
  preflight: PackPreflight | null;
  plugins: Array<string | DependentPlugin>;
  /** Integrations the user turned down - skipped by the import. */
  skipped: Set<string>;
  onToggleIntegration: (slug: string) => void;
  onContinue: () => void;
}) {
  const pluginRows = preflight?.plugins ?? [];
  const integrationRows = preflight?.integrations ?? [];
  // Names from the catalogue entry, which carries the logo the gallery shows.
  const known = new Map(plugins.map((p) => [normalizePlugin(p).slug, normalizePlugin(p)]));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* A heading, not muted prose: it opens the pane and must not read as the
          tail of the demo description above it. Outside the scroll zone - only
          the list scrolls. */}
      <h3 className="shrink-0 text-base font-semibold text-foreground">
        {__('The import will set these up first.', 'jkd-toolkit')}
      </h3>
      <div className="-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pb-1">

        {pluginRows.length > 0 && (
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">{__('Plugins', 'jkd-toolkit')}</p>
            {pluginRows.map((p) => (
              <div key={p.slug} className="flex h-7 items-center gap-2 text-sm">
                <PluginLogo
                  plugin={
                    p.source === 'companion'
                      ? { slug: p.slug, name: p.name, thumbnail: studioMark }
                      : known.get(p.slug) ?? { slug: p.slug, name: p.name }
                  }
                  wporg={p.source !== 'companion'}
                  size="sm"
                />
                <span className="min-w-0 flex-1 truncate text-foreground">{p.name}</span>
                <ActionMark action={p.action} reason={pluginManualReason(p)} />
              </div>
            ))}
          </div>
        )}

        {integrationRows.length > 0 && (
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">{__('Integrations', 'jkd-toolkit')}</p>
            {integrationRows.map((i) => (
              <div key={i.slug} className="space-y-0.5">
                {/* Optional: an integration the site does not want is unticked and
                    the import neither installs nor turns it on. */}
                <label className="flex h-7 cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={!skipped.has(i.slug)}
                    onCheckedChange={() => onToggleIntegration(i.slug)}
                    aria-label={i.name || slugToLabel(i.slug)}
                  />
                  <IntegrationLogo integration={i} size="sm" />
                  <span className={cn('min-w-0 flex-1 truncate', skipped.has(i.slug) ? 'text-muted-foreground line-through' : 'text-foreground')}>
                    {i.name || slugToLabel(i.slug)}
                  </span>
                  <ActionMark action={skipped.has(i.slug) ? 'skipped' : i.action} />
                </label>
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

      <Button variant="primary" className="mt-2 w-full shrink-0" onClick={onContinue}>
        {__('Continue', 'jkd-toolkit')}
      </Button>
    </div>
  );
}
