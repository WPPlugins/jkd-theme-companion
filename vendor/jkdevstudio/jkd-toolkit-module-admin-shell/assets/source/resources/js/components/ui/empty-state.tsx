import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  /** The single line of empty-state copy. Keep it to one short sentence. */
  description?: string;
  className?: string;
}

/**
 * The one and only empty-state surface for the admin SPA: a single muted line of
 * copy, centered, inside a dashed-border box - and NOTHING else (no icon, no
 * heading, no CTA).
 *
 * Every "nothing here yet" / empty-list message reuses this by passing just the
 * text. Never hand-roll another empty block, and never add an icon, a title, or
 * a CTA to one - empty states are a dashed box with one line of text, by design
 * across the SPA.
 */
export function EmptyState({ description, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'w-full rounded-lg border border-dashed border-muted-foreground/25 px-6 py-10 text-center text-sm text-muted-foreground',
        className
      )}
    >
      {description}
    </div>
  );
}
