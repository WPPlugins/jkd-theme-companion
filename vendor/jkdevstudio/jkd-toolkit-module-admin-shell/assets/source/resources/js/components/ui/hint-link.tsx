import { ExternalLink } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { cn } from '@/lib/utils';

/**
 * Knowledge Base hint - a single link-styled affordance shared by every surface
 * that surfaces a help link (page headers, Theme Options group/control rows).
 *
 * It is a styled anchor (NOT a button): 14px, WP-theme-accent (`text-primary`),
 * opening in a new tab. Renders nothing when no URL is supplied, so callers can
 * pass it unconditionally.
 */
export function HintLink({
  url,
  text,
  className,
}: {
  url?: string | null;
  text?: string;
  className?: string;
}) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline',
        className
      )}
    >
      {text || __('Knowledge Base', 'jkd-toolkit')}
      <ExternalLink size={13} aria-hidden />
    </a>
  );
}
