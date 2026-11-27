import { PanelRight } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { useAppStore } from '@/store/appStore';
import { useActiveSubPage } from '@/hooks/useActiveSubPage';
import { cn } from '@/lib/utils';

/**
 * Opens the off-canvas UtilityRail below the xl breakpoint. Self-gates: renders
 * nothing when the active scope has no rail. Placed opposite the page
 * breadcrumbs (and on the Dashboard, which has no breadcrumb row). The static
 * rail takes over from xl up, where this button is hidden.
 */
export function RailToggle({ className }: { className?: string }) {
  const setRailOpen = useAppStore((s) => s.setRailOpen);
  const scope = useActiveSubPage();
  if (scope.hideRail) return null;

  return (
    <button
      type="button"
      onClick={() => setRailOpen(true)}
      aria-label={__('Open panel', 'jkd-toolkit')}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:border-ring hover:bg-muted/40 hover:text-foreground xl:hidden',
        className
      )}
    >
      <PanelRight size={15} aria-hidden />
      <span>{__('More', 'jkd-toolkit')}</span>
    </button>
  );
}
