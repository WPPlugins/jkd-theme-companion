import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The ONE layout every full-block gate uses (marketing Pro upsell AND the
 * pro-unlicensed "license required" screen). Identical shell everywhere it
 * gates a whole tab or page; callers swap only the icon tone, copy and CTA.
 *
 * Deliberately minimal - a colored icon (no icon-box), a generic title, a short
 * one-line description, and an action slot. No feature lists, no bullet copy.
 *   - `tone="primary"` -> icon in the theme color (marketing / Pro).
 *   - `tone="muted"`   -> gray icon (license required).
 *   - `image`          -> a brand mark instead of an icon (Envato limits).
 */
export function GateShell({
  icon: Icon,
  image,
  tone = 'primary',
  title,
  description,
  children,
}: {
  icon?: LucideIcon;
  /** Image URL rendered in place of the icon - for a brand mark (e.g. Envato). */
  image?: string;
  tone?: 'primary' | 'muted';
  title: string;
  description: string;
  /** Optional action row - a gate whose only answer is "update the plugin" has none. */
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-[360px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-muted-foreground/30 bg-card px-8 py-10 text-center">
      {image ? (
        <img src={image} alt="" aria-hidden className="mb-5 size-10" />
      ) : Icon ? (
        <Icon
          size={38}
          className={cn('mb-5', tone === 'primary' ? 'text-primary' : 'opacity-30')}
          aria-hidden
        />
      ) : null}
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {children && <div className="mt-5 flex flex-col items-center gap-3">{children}</div>}
    </div>
  );
}
