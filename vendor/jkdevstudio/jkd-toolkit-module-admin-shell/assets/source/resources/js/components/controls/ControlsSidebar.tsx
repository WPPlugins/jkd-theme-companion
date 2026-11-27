import { cn } from '../../lib/utils';
import type { Group } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface GroupsSidebarProps {
  groups: Group[];
  activeGroupId: string;
  onSelectGroup: (groupId: string) => void;
  /**
   * Ids of groups whose controls are all hidden by condition - rendered greyed
   * and non-navigable (parity with the disabled sub-page rows in the main sidebar).
   */
  disabledGroupIds?: Set<string>;
}

/**
 * Internal sidebar shown inside a Theme Options page - lists the page's groups.
 */
export function ControlsSidebar({
  groups,
  activeGroupId,
  onSelectGroup,
  disabledGroupIds,
}: GroupsSidebarProps) {
  // Skip the 220px group-nav column when there is nothing to navigate: zero
  // groups (a freshly registered tab with no controls yet) OR a single group
  // (the column would just mirror the one section heading). The content area
  // then claims the full width and renders its controls (or empty state).
  if (groups.length <= 1) return null;

  return (
    <div
      className="w-full sm:w-[220px] flex-shrink-0 self-start"
      style={{
        position: 'sticky',
        top: 0,
      }}
    >
      <div className="flex flex-col gap-0.5">
        {groups.map((group) => {
          const isActive = activeGroupId === group.id;
          const isDisabled = disabledGroupIds?.has(group.id) ?? false;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => !isDisabled && onSelectGroup(group.id)}
              disabled={isDisabled}
              aria-disabled={isDisabled}
              className={cn(
                'flex items-center gap-1.5 text-sm py-2 px-3 rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                // Mirror the MAIN sidebar's active item exactly: the studio
                // brand accent via the `brand` token - a 10% tint surface +
                // full-accent text when active, a faint 5% tint on hover.
                // `text-muted-foreground` default keeps inactive groups quiet.
                isDisabled
                  ? 'text-muted-foreground opacity-40 pointer-events-none cursor-not-allowed'
                  : isActive
                    ? 'bg-brand/10 text-brand font-medium cursor-pointer'
                    : 'text-muted-foreground hover:bg-brand/5 hover:text-brand cursor-pointer'
              )}
            >
              <span className="min-w-0 flex-1 truncate">{group.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
