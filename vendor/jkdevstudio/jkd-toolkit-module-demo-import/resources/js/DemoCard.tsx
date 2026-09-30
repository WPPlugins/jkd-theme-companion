import { __, sprintf } from '@wordpress/i18n';
import { Eye, Download, CheckCircle2, Lock, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import { PluginLogo, IntegrationLogo, normalizePlugin, normalizeIntegration } from './PluginLogo';
import { isComingSoon, type CatalogEntry } from './useDemoCatalog';
import placeholderImage from './assets/placeholder.svg';

/**
 * One catalogue card: the preview on the left (a link to the live demo, zooming
 * a little under the cursor), and on the right the demo's tile + name, its
 * subtitle, then the import action beside "Live preview" and the round marks of
 * the plugins and integrations it depends on. Two cards per row.
 */
export function DemoCard({
  entry,
  installLabel,
  onInstall,
  hideThumbnail = false,
}: {
  entry: CatalogEntry;
  installLabel: string;
  onInstall: (entry: CatalogEntry) => void;
  /** Style kits have no meaningful preview image - drop the preview column. */
  hideThumbnail?: boolean;
}) {
  const { upgradeUrl } = useEnvatoLimit();
  const deps = entry.required_plugins ?? [];
  const integrations = entry.required_integrations ?? [];

  // Installability is decided server-side (DemoImportService::normalizeCatalogEntry):
  // free demos install with just the module, Hub-authorized entries via a signed
  // download (Pro + license). A premium PREVIEW without access is not installable -
  // shown to everyone, but locked behind Pro. Fall back to the url/requires_download
  // heuristic for any older payload that predates the explicit flag.
  const comingSoon = isComingSoon(entry);
  const installable =
    entry.installable ?? (Boolean(entry.url) || entry.requires_download === true);

  // At most 3 dependency marks, then a "+N" circle; the import modal lists all.
  const MAX_MARKS = 3;
  const shownDeps = deps.slice(0, MAX_MARKS);
  const shownIntegrations = integrations.slice(0, Math.max(0, MAX_MARKS - shownDeps.length));
  const overflow = deps.length + integrations.length - (shownDeps.length + shownIntegrations.length);
  const mark = 'size-7 rounded-full';

  const preview = (
    <>
      {/* A missing or broken preview falls back to the branded placeholder, so
          the grid stays consistent; onerror is cleared first so it can't loop. */}
      <img
        src={entry.thumbnail || placeholderImage}
        alt={entry.name}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = placeholderImage;
        }}
        // A coming-soon demo has no real preview yet - a square tile, not a
        // tall placeholder.
        className={`block w-full ${comingSoon ? 'aspect-square object-cover' : 'h-auto'} transition-transform duration-300 ease-out group-hover/thumb:scale-105 motion-reduce:transition-none motion-reduce:group-hover/thumb:scale-100`}
      />
      {entry.imported && (
        <Badge variant="success" size="sm" className="absolute right-2 top-2 gap-1">
          <CheckCircle2 size={12} aria-hidden />
          {__('Imported', 'jkd-toolkit')}
        </Badge>
      )}
    </>
  );
  // No border, no slab edge - the preview is the content.
  const frame = 'group/thumb relative block shrink-0 self-start overflow-hidden rounded-lg bg-muted @md/card:w-[46%]';

  return (
    <article className="@container/card jkd-slab rounded-xl bg-card p-3">
      <div className="flex flex-col gap-4 @md/card:flex-row">
      {!hideThumbnail &&
        (entry.preview_url ? (
          <a
            href={entry.preview_url}
            target="_blank"
            rel="noopener noreferrer"
            className={frame}
            aria-label={sprintf(__('%s live demo', 'jkd-toolkit'), entry.name)}
          >
            {preview}
          </a>
        ) : (
          <div className={frame}>{preview}</div>
        ))}

      <div className="flex min-w-0 flex-1 flex-col gap-3 py-1 pr-1">
        <div className="flex min-w-0 items-center gap-2.5">
          {entry.icon && (
            <img src={entry.icon} alt="" className="size-6 shrink-0 rounded object-cover" loading="lazy" />
          )}
          <h3 className="min-w-0 truncate text-lg font-semibold uppercase tracking-wide text-foreground">
            {entry.name}
          </h3>
          {comingSoon && (
            // No file uploaded yet, so it is missing for everyone - a note beside
            // the name, not a dead button.
            <span className="shrink-0 text-sm text-muted-foreground">{__('(coming soon)', 'jkd-toolkit')}</span>
          )}
          {hideThumbnail && entry.imported && (
            <Badge variant="success" size="sm" className="shrink-0 gap-1">
              <CheckCircle2 size={12} aria-hidden />
              {__('Imported', 'jkd-toolkit')}
            </Badge>
          )}
        </div>

        {entry.category?.trim() && (
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{entry.category}</p>
        )}

        {/* Six lines on the card; the import modal shows it whole. */}
        {entry.subtitle && (
          <p className="line-clamp-6 text-sm leading-normal text-muted-foreground">{entry.subtitle}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
          {comingSoon ? null : entry.locked ? (
            // Not a Pro padlock: the license is valid and this design is simply
            // newer than the version it covers. So the card offers the way to get
            // it rather than a dead disabled button - a locked design is the best
            // possible moment to show the upgrade. Without an upgrade URL there is
            // nowhere to send anyone, and only then does it fall back to the
            // padlock.
            upgradeUrl ? (
              <Button variant="primary" size="sm" asChild>
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={__('This design comes with a license bought from us.', 'jkd-toolkit')}
                >
                  <Crown size={15} aria-hidden />
                  {__('Upgrade', 'jkd-toolkit')}
                </a>
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                disabled
                title={__('This design is not included with an Envato license.', 'jkd-toolkit')}
              >
                <Lock size={15} aria-hidden />
                {__('Not included', 'jkd-toolkit')}
              </Button>
            )
          ) : installable ? (
            <Button variant="primary" size="sm" onClick={() => onInstall(entry)}>
              <Download size={15} aria-hidden />
              {installLabel}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              disabled
              title={__('This premium demo needs the Pro plugin and an active license to install.', 'jkd-toolkit')}
            >
              <Lock size={15} aria-hidden />
              {__('Pro', 'jkd-toolkit')}
            </Button>
          )}
          {entry.preview_url && (
            <Button variant="outline" size="icon-sm" asChild>
              <a
                href={entry.preview_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={__('Live preview', 'jkd-toolkit')}
                title={__('Live preview', 'jkd-toolkit')}
              >
                <Eye aria-hidden />
              </a>
            </Button>
          )}
          {(deps.length > 0 || integrations.length > 0) && (
            <div className="ml-auto flex items-center gap-1">
              {shownDeps.map((p) => {
                const plugin = normalizePlugin(p);
                return <PluginLogo key={plugin.slug} plugin={plugin} className={mark} />;
              })}
              {shownIntegrations.map((i) => {
                const integration = normalizeIntegration(i);
                return <IntegrationLogo key={integration.slug} integration={integration} className={mark} />;
              })}
              {overflow > 0 && (
                <span className={`${mark} inline-flex items-center justify-center bg-foreground text-xs font-medium text-background`}>
                  {overflow}+
                </span>
              )}
            </div>
          )}
        </div>
        </div>
      </div>
    </article>
  );
}
