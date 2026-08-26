import { __ } from '@wordpress/i18n';
import { ExternalLink, Download, CheckCircle2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PluginLogoRow, IntegrationLogoRow } from './PluginLogo';
import type { CatalogEntry } from './useDemoCatalog';
import placeholderImage from './assets/placeholder.svg';

/**
 * One catalogue card - borderless and padding-free by design: a 16:10 preview on
 * a muted underlay (rounded-lg), the name + inline dependent-plugin logos, an
 * optional subtitle, then the Install / Live demo actions. The card chrome is
 * intentionally absent so the grid reads as a gallery of previews.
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
  /** Style kits have no meaningful preview image - drop the 16:10 thumbnail. */
  hideThumbnail?: boolean;
}) {
  const deps = entry.required_plugins ?? [];
  const integrations = entry.required_integrations ?? [];

  // Installability is decided server-side (DemoImportService::normalizeCatalogEntry):
  // free demos install with just the module, Hub-authorized entries via a signed
  // download (Pro + license). A premium PREVIEW without access is not installable -
  // shown to everyone, but locked behind Pro. Fall back to the url/requires_download
  // heuristic for any older payload that predates the explicit flag.
  const installable =
    entry.installable ?? (Boolean(entry.url) || entry.requires_download === true);

  // Keep the title row compact: show at most 3 requirement marks, then a "+N"
  // badge. The full list lives in the import modal.
  const MAX_MARKS = 3;
  const shownDeps = deps.slice(0, MAX_MARKS);
  const shownIntegrations = integrations.slice(0, Math.max(0, MAX_MARKS - shownDeps.length));
  const overflow = deps.length + integrations.length - (shownDeps.length + shownIntegrations.length);

  return (
    <div className="group flex flex-col gap-3">
      {!hideThumbnail && (
        <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-lg bg-muted">
          {/* A missing preview falls back to the branded placeholder, never a
              bare icon, so the grid stays visually consistent. */}
          <img
            src={entry.thumbnail || placeholderImage}
            alt={entry.name}
            loading="lazy"
            // A broken/404 preview URL falls back to the same branded placeholder
            // as a missing one. onerror is cleared first so a failing placeholder
            // can't loop.
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = placeholderImage;
            }}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          {entry.imported && (
            <Badge variant="success" size="sm" className="absolute right-2 top-2 gap-1">
              <CheckCircle2 size={12} aria-hidden />
              {__('Imported', 'jkd-toolkit')}
            </Badge>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="min-w-0 truncate text-lg font-semibold text-foreground">{entry.name}</h3>
            {(deps.length > 0 || integrations.length > 0) && (
              <div className="flex shrink-0 items-center gap-1">
                {shownDeps.length > 0 && <PluginLogoRow plugins={shownDeps} size="sm" />}
                {shownIntegrations.length > 0 && <IntegrationLogoRow integrations={shownIntegrations} size="sm" />}
                {overflow > 0 && (
                  <Badge variant="secondary" size="sm" className="px-1.5">
                    +{overflow}
                  </Badge>
                )}
              </div>
            )}
          </div>
          {entry.subtitle && (
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{entry.subtitle}</p>
          )}
        </div>
        {hideThumbnail && entry.imported && (
          <Badge variant="success" size="sm" className="shrink-0 gap-1">
            <CheckCircle2 size={12} aria-hidden />
            {__('Imported', 'jkd-toolkit')}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-1">
        {entry.locked ? (
          // Not a Pro padlock: the license is valid and this design is simply
          // newer than the version it covers. The page-level notice carries the
          // upgrade path, so the card only has to stop being clickable.
          <Button
            variant="secondary"
            size="sm"
            disabled
            title={__('This design is not included with an Envato license.', 'jkd-toolkit')}
          >
            <Lock size={15} aria-hidden />
            {__('Not in your license', 'jkd-toolkit')}
          </Button>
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
          <Button variant="secondary" size="sm" asChild>
            <a href={entry.preview_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={15} aria-hidden />
              {__('Live demo', 'jkd-toolkit')}
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
