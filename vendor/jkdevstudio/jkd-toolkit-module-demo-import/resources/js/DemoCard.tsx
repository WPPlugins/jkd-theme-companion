import { __ } from '@wordpress/i18n';
import { ExternalLink, Download, CheckCircle2, Lock, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import { PluginLogoRow, IntegrationLogoRow } from './PluginLogo';
import { isComingSoon, type CatalogEntry } from './useDemoCatalog';
import placeholderImage from './assets/placeholder.svg';

/**
 * One catalogue card - borderless and padding-free by design: the preview at its
 * OWN aspect ratio on a muted underlay (rounded-lg), the name + inline
 * dependent-plugin logos, the category, an optional subtitle, then the Install /
 * Live demo actions. The card chrome is intentionally absent so the grid reads
 * as a gallery of previews.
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

  // Keep the title row compact: show at most 3 requirement marks, then a "+N"
  // badge. The full list lives in the import modal.
  const MAX_MARKS = 3;
  const shownDeps = deps.slice(0, MAX_MARKS);
  const shownIntegrations = integrations.slice(0, Math.max(0, MAX_MARKS - shownDeps.length));
  const overflow = deps.length + integrations.length - (shownDeps.length + shownIntegrations.length);

  return (
    <div className="group flex flex-col gap-3">
      {!hideThumbnail && (
        // The preview is a surface like any other: it carries the slab, so it
        // gets the same border and hard bottom edge as the cards and controls
        // around it. No hover scale - the image is the content, and zooming it
        // under the cursor moves the design the customer is trying to read.
        <div className="jkd-slab relative overflow-hidden rounded-lg bg-muted">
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
            // No crop: a demo's own proportions are part of what it looks like,
            // so the card is as tall as its preview rather than the reverse.
            className="block h-auto w-full"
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
            {comingSoon && (
              // The package has no file uploaded yet, so it is missing for
              // everyone - a note beside the name, not a dead button.
              <span className="shrink-0 text-sm text-muted-foreground">
                {__('(coming soon)', 'jkd-toolkit')}
              </span>
            )}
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
          {entry.category?.trim() && (
            <p className="truncate text-sm text-muted-foreground">{entry.category}</p>
          )}
          {entry.subtitle && (
            <p className="truncate text-sm text-muted-foreground">{entry.subtitle}</p>
          )}
        </div>
        {hideThumbnail && entry.imported && (
          <Badge variant="success" size="sm" className="shrink-0 gap-1">
            <CheckCircle2 size={12} aria-hidden />
            {__('Imported', 'jkd-toolkit')}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* `pending` has no package yet, so there is nothing to install and no
            upsell to make - the note beside the name says it, and only Live
            demo remains. */}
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
        {/* A text link, not a second box: the row has ONE action with weight
            (Install / Upgrade), and two equal-looking buttons made the card read
            as a choice between them. A `coming soon` card is left with the link
            alone, which is the whole point. */}
        {entry.preview_url && (
          <Button variant="link" size="sm" className="h-auto gap-1 px-0 py-0 font-medium" asChild>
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
