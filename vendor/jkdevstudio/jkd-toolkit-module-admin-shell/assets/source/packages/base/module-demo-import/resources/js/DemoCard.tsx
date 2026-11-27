import { useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { ArrowUpRight, Download, CheckCircle2, Lock, Crown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UpgradeButton } from '@/components/access/UpgradeButton';
import { useProLock } from '@/components/access/useProLock';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useUrl } from '@/lib/useUrl';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import { NotInLicenseNotice } from '@/components/access/NotInLicenseNotice';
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
  importing = null,
}: {
  entry: CatalogEntry;
  installLabel: string;
  onInstall: (entry: CatalogEntry) => void;
  /** A run holds the import lock: `this` card's demo is the one importing. */
  importing?: 'this' | 'other' | null;
}) {
  const comingSoon = isComingSoon(entry);

  // The catalogue lists before its images are cached, so each image holds a
  // skeleton until it has drawn instead of popping in over an empty frame.
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [iconLoaded, setIconLoaded] = useState(false);

  const preview = (
    <>
      {!previewLoaded && <Skeleton className="absolute inset-0 rounded-none" />}
      {/* A missing or broken preview falls back to the branded placeholder, so
          the grid stays consistent; onerror is cleared first so it can't loop. */}
      <img
        src={entry.thumbnail || placeholderImage}
        alt={entry.name}
        loading="lazy"
        onLoad={() => setPreviewLoaded(true)}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = placeholderImage;
        }}
        // A coming-soon demo has no real preview yet - a square tile, not a
        // tall placeholder.
        className={`block w-full ${comingSoon ? 'aspect-square object-cover' : previewLoaded ? 'h-auto' : 'aspect-[4/5] object-cover'} ${previewLoaded ? 'opacity-100' : 'opacity-0'} transition-[scale,opacity] duration-300 ease-out group-hover/thumb:scale-105 motion-reduce:transition-none motion-reduce:group-hover/thumb:scale-100`}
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
      {entry.preview_url ? (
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
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3 py-1 pr-1">
        {/* Name and category read as one heading block - a tight pair. */}
        <div className="space-y-1">
        <div className="flex min-w-0 items-start gap-2.5">
          {entry.icon && (
            <span className="relative size-6 shrink-0">
              {!iconLoaded && <Skeleton className="absolute inset-0 rounded" />}
              <img
                src={entry.icon}
                alt=""
                className={cn('size-6 rounded object-cover transition-opacity', iconLoaded ? 'opacity-100' : 'opacity-0')}
                loading="lazy"
                onLoad={() => setIconLoaded(true)}
                onError={() => setIconLoaded(true)}
              />
            </span>
          )}
          <h3 className="min-w-0 break-words text-lg font-semibold uppercase tracking-wide text-foreground">
            {entry.name}
          </h3>
          {comingSoon && (
            // No file uploaded yet, so it is missing for everyone - a note beside
            // the name, not a dead button.
            <span className="shrink-0 text-sm text-muted-foreground">{__('(coming soon)', 'jkd-toolkit')}</span>
          )}
        </div>

        {entry.category?.trim() && (
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{entry.category}</p>
        )}
        </div>

        {/* Five lines on the card; the import modal shows it whole. */}
        {entry.subtitle && (
          <p className="line-clamp-5 text-sm leading-normal text-muted-foreground">{entry.subtitle}</p>
        )}

        {!comingSoon && entry.locked && (
          <div className="mt-auto">
            <NotInLicenseNotice
              reason={__('Envato licenses include the designs that shipped with the theme on Envato. This one comes with a license bought from us.', 'jkd-toolkit')}
            />
          </div>
        )}

        <CardActions
          entry={entry}
          installLabel={installLabel}
          onInstall={onInstall}
          importing={importing}
          className={!(entry.locked && !comingSoon) ? 'mt-auto' : undefined}
        />
        </div>
      </div>
    </article>
  );
}

/** The import / upgrade / notify action row shared by demo and page cards. */
export function CardActions({
  entry,
  installLabel,
  onInstall,
  importing = null,
  className,
}: {
  entry: CatalogEntry;
  installLabel: string;
  onInstall: (entry: CatalogEntry) => void;
  importing?: 'this' | 'other' | null;
  className?: string;
}) {
  const { upgradeUrl } = useEnvatoLimit();
  const marketing = useProLock().reason === 'marketing';
  const subscribeUrl = useUrl('subscribe');

  // Installability is decided server-side (DemoImportService::normalizeCatalogEntry):
  // free demos install with just the module, Hub-authorized entries via a signed
  // download (Pro + license). A premium PREVIEW without access is not installable -
  // shown to everyone, but locked behind Pro. Fall back to the url/requires_download
  // heuristic for any older payload that predates the explicit flag.
  const comingSoon = isComingSoon(entry);
  const installable =
    entry.installable ?? (Boolean(entry.url) || entry.requires_download === true);

  return (
    <div className={cn('flex flex-wrap items-center gap-x-1.5 gap-y-2', className)}>
      {comingSoon ? (
        subscribeUrl && (
          <Button variant="link" size="sm" className="h-auto gap-1 p-0" asChild>
            <a href={subscribeUrl} target="_blank" rel="noopener noreferrer">
              {__('Notify me', 'jkd-toolkit')}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          </Button>
        )
      ) : entry.locked ? (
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
            >
              <Crown size={15} aria-hidden />
              {__('Upgrade', 'jkd-toolkit')}
            </a>
          </Button>
        ) : (
          <Button
            variant="dark"
            size="sm"
            disabled
            title={__('This design is not included with an Envato license.', 'jkd-toolkit')}
          >
            <Lock size={15} aria-hidden />
            {__('Not included', 'jkd-toolkit')}
          </Button>
        )
      ) : installable ? (
        // One import at a time: the server refuses a second, so the button
        // says so before anyone clicks.
        <Button variant="primary" size="sm" disabled={importing !== null} onClick={() => onInstall(entry)}>
          {importing === 'this' ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden />
              {__('Importing...', 'jkd-toolkit')}
            </>
          ) : (
            <>
              <Download size={15} aria-hidden />
              {installLabel}
            </>
          )}
        </Button>
      ) : marketing ? (
        // Free site: the way in is the upgrade, not a dead padlock.
        <UpgradeButton label={__('Upgrade', 'jkd-toolkit')} />
      ) : (
        <Button
          variant="dark"
          size="sm"
          disabled
          title={__('This premium demo needs the Pro plugin and an active license to install.', 'jkd-toolkit')}
        >
          <Lock size={15} aria-hidden />
          {__('Pro', 'jkd-toolkit')}
        </Button>
      )}
      {entry.preview_url && (
        <Button variant="dark" size="icon-sm" asChild>
          <a
            href={entry.preview_url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={__('Live preview', 'jkd-toolkit')}
            title={__('Live preview', 'jkd-toolkit')}
          >
            <ArrowUpRight aria-hidden />
          </a>
        </Button>
      )}
    </div>
  );
}

/** Page catalogue card: preview on top, name under it, then the shared actions. */
export function PageCard({
  entry,
  installLabel,
  onInstall,
  importing = null,
}: {
  entry: CatalogEntry;
  installLabel: string;
  onInstall: (entry: CatalogEntry) => void;
  importing?: 'this' | 'other' | null;
}) {
  const [previewLoaded, setPreviewLoaded] = useState(false);

  const preview = (
    <>
      {!previewLoaded && <Skeleton className="absolute inset-0 rounded-none" />}
      <img
        src={entry.thumbnail || placeholderImage}
        alt={entry.name}
        loading="lazy"
        onLoad={() => setPreviewLoaded(true)}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = placeholderImage;
        }}
        className={cn(
          'block w-full transition-[scale,opacity] duration-300 ease-out group-hover/thumb:scale-105 motion-reduce:transition-none motion-reduce:group-hover/thumb:scale-100',
          // The whole screenshot at its own ratio; a fixed box only holds the skeleton.
          previewLoaded ? 'h-auto opacity-100' : 'aspect-[4/3] object-cover opacity-0'
        )}
      />
      {entry.imported && (
        <Badge variant="success" size="sm" className="absolute right-2 top-2 gap-1">
          <CheckCircle2 size={12} aria-hidden />
          {__('Imported', 'jkd-toolkit')}
        </Badge>
      )}
    </>
  );
  const frame = 'group/thumb relative block overflow-hidden rounded-lg bg-muted';

  return (
    <article className="jkd-slab flex flex-col gap-3 rounded-xl bg-card p-3">
      {entry.preview_url ? (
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
      )}
      <div className="flex items-start gap-2">
        <h3 className="line-clamp-2 text-sm font-semibold text-foreground">{entry.name}</h3>
        {isComingSoon(entry) && (
          <span className="shrink-0 text-sm text-muted-foreground">{__('(coming soon)', 'jkd-toolkit')}</span>
        )}
      </div>
      <CardActions entry={entry} installLabel={installLabel} onInstall={onInstall} importing={importing} className="mt-auto" />
    </article>
  );
}
