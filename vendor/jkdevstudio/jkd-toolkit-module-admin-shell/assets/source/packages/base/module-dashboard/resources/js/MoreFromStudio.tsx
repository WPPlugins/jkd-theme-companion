import { useQuery } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { ArrowUpRight } from 'lucide-react';
import { apiFetchData } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DismissButton } from '@/components/ui/dismiss-button';
import { useDismissed } from '@/hooks/useDismissed';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';

const GRID = 'm-0 grid list-none grid-cols-1 gap-3 p-0 @2xl/page:grid-cols-2 @4xl/page:grid-cols-4';
// Studio previews are marketplace thumbnails (590x300), so the frame is fixed
// before the image arrives.
const THUMB = 'aspect-[59/30]';

interface StudioTheme {
  id: string;
  name: string;
  category: string;
  image: string;
  url: string;
  pricing_url: string;
}

/**
 * "More from jkdevstudio": up to four featured studio themes, licensed installs
 * only, until the owner dismisses the row. The server answers an empty list without an active license; the client
 * check just skips the request (useLicenseGate reads active in a build with no
 * License module, so the payload's presence is checked too).
 */
export function MoreFromStudio() {
  const { isActive } = useLicenseGate();
  const { dismissed, dismiss } = useDismissed('more-from-studio');
  const enabled = !!window.__JKD_TOOLKIT__?.license && isActive && !dismissed;

  const { data, isPending } = useQuery({
    queryKey: ['dashboardFeatured'],
    queryFn: () => apiFetchData<StudioTheme[]>('dashboard/featured', undefined, 'Failed to load featured themes.'),
    enabled,
    staleTime: Infinity,
  });

  if (!enabled) return null;
  // The list is its own request (the rest of the Dashboard ships in the page
  // payload), so hold the space while it loads instead of popping in later.
  if (isPending) return <MoreFromStudioSkeleton />;
  if (!data?.length) return null;

  return (
    <section className="space-y-3" aria-label={__('More from jkdevstudio', 'jkd-toolkit')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-medium leading-snug text-foreground">
          {__('More from jkdevstudio', 'jkd-toolkit')}
        </h2>
        <DismissButton onClick={dismiss} />
      </div>
      <ul className={GRID}>
        {data.map((t) => (
          <li key={t.id} className="jkd-slab m-0 flex flex-col overflow-hidden rounded-lg bg-background">
            <a
              href={t.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`group relative block overflow-hidden bg-muted ${THUMB}`}
            >
              {t.image && (
                <img
                  src={t.image}
                  alt=""
                  loading="lazy"
                  className="block size-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              )}
              {t.category && (
                <Badge variant="brand" size="sm" className="absolute left-2.5 top-2.5">
                  {t.category}
                </Badge>
              )}
            </a>
            <div className="flex flex-1 flex-col gap-3 p-3">
              <p className="m-0 line-clamp-2 text-sm font-medium text-foreground">{t.name}</p>
              <div className="mt-auto flex items-center gap-2">
                {t.pricing_url && (
                  <Button variant="brand" size="sm" asChild>
                    <a href={t.pricing_url} target="_blank" rel="noopener noreferrer">
                      {__('See pricing', 'jkd-toolkit')}
                    </a>
                  </Button>
                )}
                <Button variant="dark" size="icon-sm" asChild>
                  <a
                    href={t.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={sprintf(__('View %s', 'jkd-toolkit'), t.name)}
                    title={__('View theme', 'jkd-toolkit')}
                  >
                    <ArrowUpRight aria-hidden />
                  </a>
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MoreFromStudioSkeleton() {
  return (
    <section className="space-y-3" aria-busy="true" aria-label={__('More from jkdevstudio', 'jkd-toolkit')}>
      <Skeleton className="h-5 w-44" />
      <ul className={GRID}>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="jkd-slab m-0 flex flex-col overflow-hidden rounded-lg bg-background">
            <Skeleton className={`rounded-none ${THUMB}`} />
            <div className="flex flex-col gap-3 p-3">
              <Skeleton className="h-4 w-3/4" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="size-8" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
