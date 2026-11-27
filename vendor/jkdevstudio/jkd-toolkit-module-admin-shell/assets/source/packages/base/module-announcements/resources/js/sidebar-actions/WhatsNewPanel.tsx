import { useMemo, useState } from 'react';
import { Megaphone, X, ExternalLink, RefreshCw, ChevronDown } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { OverlayModal } from '@/components/ui/overlay-modal';
import { useHubRateLimit } from '@/hooks/useHubRateLimit';
import { cn } from '@/lib/utils';
import type { Announcement, AnnouncementTag } from '../useAnnouncements';

/**
 * "What's New" popup.
 *
 * A centered modal showing the global Hub news feed (release notes,
 * announcements, tips) read through the public `/api/v1/news` endpoint. Items
 * arrive already shaped by `useAnnouncements`; an empty feed renders an empty
 * state, not an error. The list scrolls inside a content-fitted box capped at
 * 80% of the viewport height.
 *
 * ## One type scale
 *
 * The panel has exactly two text sizes: 16px semibold for a title (the panel's
 * own and each item's), 14px for everything else - body copy, the tag, the date,
 * the expand toggle and the link. `.jkd-prose` is set to the same 14px, so an announcement body
 * joins the panel instead of arriving from a different design. Nothing here is
 * 12px: a caption-sized date under 15px prose was the jump that made every item
 * read as three fragments rather than one.
 */

// Resolve tag labels LAZILY (at render), never at module scope. A module-level
// `__()` call runs during chunk init, where the bundled i18n binding may not be
// initialized yet - that crashes the whole SPA with "Cannot access 'a' before
// initialization" (a TDZ error on the minified `__` import).
function tagLabel(tag: AnnouncementTag): string {
  switch (tag) {
    case 'release': return __('Release', 'jkd-toolkit');
    case 'announcement': return __('Announcement', 'jkd-toolkit');
    case 'news': return __('News', 'jkd-toolkit');
    case 'tip': return __('Tip', 'jkd-toolkit');
    case 'breaking_news': return __('Breaking', 'jkd-toolkit');
  }
}

const TAG_VARIANT: Record<AnnouncementTag, 'brand' | 'info' | 'success' | 'breaking'> = {
  release: 'brand',
  announcement: 'info',
  // News and an announcement are the same kind of message: one tone, not a warning.
  news: 'info',
  tip: 'success',
  breaking_news: 'breaking',
};

/** Beyond this many characters of actual text, an item opens collapsed. */
const LONG_BODY = 1000;

/** A text link, not a pressable surface. */
const LINK_ACTION = 'h-auto gap-1 px-0 py-0 font-medium';

/**
 * The external link an item can carry, rendered on its own or next to the
 * expand toggle.
 */
function FullPostLink({ url }: { url: string }) {
  return (
    <Button asChild variant="link" size="sm" className={LINK_ACTION}>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {__('Read the full post', 'jkd-toolkit')}
        <ExternalLink size={14} aria-hidden />
      </a>
    </Button>
  );
}

/**
 * One announcement body.
 *
 * Hub sends real HTML - lists, headings, quotes - so it renders through
 * `.jkd-prose`, which puts back the list markers and heading sizes the SPA's
 * scoped preflight strips.
 *
 * A long item collapses to a fixed height rather than being CUT AT 1000
 * CHARACTERS: slicing the string would cut through a tag and hand
 * `dangerouslySetInnerHTML` broken markup. The character count decides WHETHER
 * to collapse; CSS decides where the fold lands, so the markup stays intact.
 */
function AnnouncementBody({ html, url }: { html: string; url?: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const long = useMemo(
    () => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length > LONG_BODY,
    [html]
  );
  const collapsed = long && !expanded;

  return (
    <>
      <div
        className={cn(
          'jkd-prose mt-2',
          collapsed &&
            'relative max-h-64 overflow-hidden after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-12 after:bg-gradient-to-t after:from-white after:to-transparent'
        )}
        // Body is sanitized server-side by Hub before storage.
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {/* One row for both actions. They are different things - a toggle that
          opens the rest of THIS item, and a link that leaves for the post - so
          the toggle is a pressable button and only the link reads as a link.
          Rendered as two adjacent text links with no gap, they ran together
          into a single line of blue words. */}
      {(long || url) && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {long && (
            <Button variant="primary" size="sm" onClick={() => setExpanded((v) => !v)}>
              {expanded ? __('Show less', 'jkd-toolkit') : __('Read more', 'jkd-toolkit')}
              <ChevronDown size={14} aria-hidden className={expanded ? 'rotate-180' : undefined} />
            </Button>
          )}
          {url && <FullPostLink url={url} />}
        </div>
      )}
    </>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function WhatsNewPanel({
  open,
  onOpenChange,
  items = [],
  onRefresh,
  refreshing = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items?: Announcement[];
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const rateLimit = useHubRateLimit();
  const guardedRefresh = () => { if (onRefresh && rateLimit('announcements-refresh')) onRefresh(); };
  return (
    <OverlayModal
      open={open}
      onOpenChange={onOpenChange}
      ariaLabel={__("What's New", 'jkd-toolkit')}
      align="center"
      panelClassName="flex max-h-[80vh] max-w-lg flex-col"
    >
      <div className="flex flex-shrink-0 items-center gap-2.5 border-b border-border px-5 py-3.5">
        <Megaphone size={18} aria-hidden />
        <h2 className="text-base font-semibold leading-none text-foreground">{__("What's New", 'jkd-toolkit')}</h2>
        {onRefresh && (
          <button
            type="button"
            aria-label={__('Refresh', 'jkd-toolkit')}
            title={__('Check for updates', 'jkd-toolkit')}
            onClick={guardedRefresh}
            disabled={refreshing}
            className="ml-auto flex size-7 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 text-muted-foreground shadow-none outline-none transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} aria-hidden />
          </button>
        )}
        <button
          type="button"
          aria-label={__('Close', 'jkd-toolkit')}
          onClick={() => onOpenChange(false)}
          className={`${onRefresh ? '' : 'ml-auto'} -mr-1.5 flex size-7 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 text-muted-foreground shadow-none outline-none transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40`}
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 p-5">
            <EmptyState
              description={__('No announcements yet. Release notes will show up here.', 'jkd-toolkit')}
            />
            {onRefresh && (
              <Button variant="primary" size="sm" onClick={guardedRefresh} loading={refreshing} loadingText={__('Checking', 'jkd-toolkit')}>
                <RefreshCw size={14} aria-hidden />
                {__('Check for updates', 'jkd-toolkit')}
              </Button>
            )}
          </div>
        ) : (
          <ul className="m-0 list-none divide-y divide-border p-0">
            {items.map((item) => (
              <li key={item.id} className="px-5 py-4">
                {/* Tag and date share one line above the title. They are the same
                    kind of thing - where this item came from and when - and split
                    across the top and bottom of the item they read as two
                    unrelated strips of small print. */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {item.tag && (
                    <Badge variant={TAG_VARIANT[item.tag]} size="lg">
                      {tagLabel(item.tag)}
                    </Badge>
                  )}
                  <time dateTime={item.date}>{formatDate(item.date)}</time>
                </div>

                <h3 className="mt-2 text-base font-semibold leading-snug text-foreground">
                  {item.title}
                </h3>

                {item.body ? (
                  <AnnouncementBody html={item.body} url={item.url} />
                ) : (
                  item.url && (
                    <div className="mt-3">
                      <FullPostLink url={item.url} />
                    </div>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </OverlayModal>
  );
}
