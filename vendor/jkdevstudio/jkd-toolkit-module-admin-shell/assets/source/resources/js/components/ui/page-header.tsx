import { Link } from 'react-router';
import { Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useBreadcrumbs } from '@/lib/useBreadcrumbs';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
} from '@/components/ui/breadcrumb';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { BackButton } from '@/components/ui/back-button';
import { RailToggle } from '@/components/layout/RailToggle';
import { Skeleton } from '@/components/ui/skeleton';
import { HintLink } from '@/components/ui/hint-link';

function CrumbLabel({ label, to }: { label: string; to?: string }) {
  // Surface a small home glyph for the Dashboard root so the breadcrumb
  // trail anchors visually on a familiar icon.
  if (to === '/' && label === 'Dashboard') {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Home className="size-3.5" />
        <span>{label}</span>
      </span>
    );
  }
  return <>{label}</>;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  /**
   * Optional Knowledge Base link rendered under the description as a link-styled
   * affordance. `text` defaults to "Knowledge Base"; nothing renders without a url.
   */
  hint?: { text?: string; url?: string | null };
  /**
   * When the title/description resolve asynchronously (e.g. Theme Options reads
   * the active page label from the loaded schema), pass `loading` so the header
   * shows a skeleton instead of flashing a placeholder/stale title. Breadcrumbs
   * are route-derived and always render.
   */
  loading?: boolean;
}

function PageBreadcrumb() {
  const crumbs = useBreadcrumbs();
  if (crumbs.length === 0) return null;

  const collapse = crumbs.length > 4;
  const head = collapse ? crumbs.slice(0, 1) : crumbs.slice(0, -1);
  const hidden = collapse ? crumbs.slice(1, -2) : [];
  const tailMid = collapse ? [crumbs[crumbs.length - 2]] : [];
  const last = crumbs[crumbs.length - 1];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {head.map((c, i) => (
          <BreadcrumbItem key={`h-${i}`}>
            {c.to ? (
              <BreadcrumbLink asChild>
                <Link to={c.to}>
                  <CrumbLabel label={c.label} to={c.to} />
                </Link>
              </BreadcrumbLink>
            ) : (
              // Intermediate crumb with no link target (e.g. a Theme Options
              // section that isn't itself a page). Render as muted text - NOT
              // BreadcrumbPage - so only the final crumb reads as "current".
              <span className="text-muted-foreground">{c.label}</span>
            )}
            <BreadcrumbSeparator />
          </BreadcrumbItem>
        ))}
        {collapse && (
          <BreadcrumbItem>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Show hidden breadcrumbs"
                  className="inline-flex items-center"
                >
                  <BreadcrumbEllipsis />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto min-w-[180px] p-1">
                {hidden.map((c, i) =>
                  c.to ? (
                    <Link
                      key={`hd-${i}`}
                      to={c.to}
                      className="block rounded-sm px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span
                      key={`hd-${i}`}
                      className="block px-2 py-1.5 text-sm text-muted-foreground"
                    >
                      {c.label}
                    </span>
                  )
                )}
              </PopoverContent>
            </Popover>
            <BreadcrumbSeparator />
          </BreadcrumbItem>
        )}
        {tailMid.map((c, i) => (
          <BreadcrumbItem key={`tm-${i}`}>
            {c.to ? (
              <BreadcrumbLink asChild>
                <Link to={c.to}>
                  <CrumbLabel label={c.label} to={c.to} />
                </Link>
              </BreadcrumbLink>
            ) : (
              // Intermediate crumb with no link target (e.g. a Theme Options
              // section that isn't itself a page). Render as muted text - NOT
              // BreadcrumbPage - so only the final crumb reads as "current".
              <span className="text-muted-foreground">{c.label}</span>
            )}
            <BreadcrumbSeparator />
          </BreadcrumbItem>
        ))}
        <BreadcrumbItem>
          <BreadcrumbPage>{last.label}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  className,
  hint,
  loading = false,
}: PageHeaderProps) {
  const crumbs = useBreadcrumbs();
  return (
    <div className={cn('mb-10', className)}>
      {crumbs.length > 0 && (
        <div className="mb-6 flex items-center gap-3">
          {/* Breadcrumb-only override: tighter than the default xs button -
              24px tall with 7px side padding so it sits compactly in the trail. */}
          <BackButton fallbackTo="/" className="h-6 px-[7px]" />
          <PageBreadcrumb />
          {/* Off-canvas rail trigger - opposite the trail, hidden from xl up. */}
          <RailToggle className="ml-auto" />
        </div>
      )}
      <div className="flex items-start justify-between gap-4">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            {description && <Skeleton className="h-4 w-80" />}
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold text-foreground leading-tight tracking-tight">
              {title}
            </h1>
            {description && (
              <p className="text-sm text-muted-foreground mt-1">{description}</p>
            )}
            {hint?.url && <HintLink url={hint.url} text={hint.text} className="mt-2" />}
          </div>
        )}
        {!loading && actions && <div className="flex items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}
