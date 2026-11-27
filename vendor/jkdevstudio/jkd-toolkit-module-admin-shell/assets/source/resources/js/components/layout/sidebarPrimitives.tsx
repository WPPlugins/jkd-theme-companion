import { NavLink } from 'react-router';
import { Lock } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { type ScopedNavItem } from '@/lib/subPageScopes';
import { cn } from '@/lib/utils';
import { resolveIcon } from '@/lib/iconRegistry';
import { Badge } from '@/components/ui/badge';

// Shared sidebar building blocks. Extracted from Sidebar.tsx so the host layout
// AND the module-owned Theme Options schema navigation (SidebarSchemaNav, which
// lives in module-theme-options) render identical nav rows/sections without the
// host ever importing a Pro-only module.

export const ITEM_PADDING_X = 'px-[10px]';
export const ICON_SIZE = 18;

/**
 * ONE gating predicate for every scoped nav entry. A gated feature mirror is
 * accessible once its backing module is present - plus, for `requiresLicense`
 * entries (companion-only features), once the license is active. Lite-delivered
 * mirrors need no license, so they unlock the moment their module loads.
 * Non-gated items are always accessible (they are hidden upstream when absent).
 * While the license status is still resolving `showLock` stays false, so nothing
 * reads as locked (avoids a padlock flash). Shared by the render path and the
 * ordering pass so both agree.
 */
export function isItemAccessible(
  item: ScopedNavItem,
  ctx: { showLock: boolean; availableModules: Record<string, boolean> }
): boolean {
  if (!item.gated) return true;
  const modulePresent = !item.requires || ctx.availableModules[item.requires] === true;
  return modulePresent && (!item.requiresLicense || !ctx.showLock);
}

/**
 * Renders a single sub-page-scope navigation entry. Pulled out so the
 * Sidebar body stays readable.
 */
export function renderScopedNavItem(
  item: ScopedNavItem,
  ctx: {
    itemBaseClasses: string;
    showLock: boolean;
    availableModules: Record<string, boolean>;
  }
) {
  const Icon = resolveIcon(item.iconName);

  // Inaccessible gated mirrors render as a dimmed, padlocked - but still
  // clickable - entry. Clicking routes to `item.to`, where the page's own gate
  // shows the right screen (install JKD Theme Companion / Upgrade / activate license).
  // Same predicate that drives the bottom-sink ordering above.
  const accessible = isItemAccessible(item, {
    showLock: ctx.showLock,
    availableModules: ctx.availableModules,
  });

  if (!accessible) {
    return (
      <NavLink
        key={item.id}
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          cn(
            ctx.itemBaseClasses,
            // Dimmed + gray resting register read as "locked"; brand hover/active
            // matches a normal item so entering the gate never shifts the palette.
            'opacity-60',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
            isActive
              ? 'bg-brand/10 text-brand font-medium before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-5 before:bg-brand before:rounded-r-full'
              : 'text-gray-400 hover:text-brand hover:bg-brand/5'
          )
        }
        aria-label={sprintf( /* translators: %s: feature label */ __( '%s (locked)', 'jkd-toolkit' ), item.label )}
        title={sprintf( /* translators: %s: feature label */ __( '%s - locked', 'jkd-toolkit' ), item.label )}
      >
        <Icon size={ICON_SIZE} className="flex-shrink-0" />
        <SidebarLabel>
          <span className="flex-1 truncate">{item.label}</span>
          <LockPadlock />
        </SidebarLabel>
      </NavLink>
    );
  }

  return (
    <NavLink
      key={item.id}
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          ctx.itemBaseClasses,
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          isActive
            ? 'bg-brand/10 text-brand font-medium before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-5 before:bg-brand before:rounded-r-full'
            : 'text-gray-500 hover:text-brand hover:bg-brand/5'
        )
      }
    >
      <Icon size={ICON_SIZE} className="flex-shrink-0" />
      <SidebarLabel>
        <span className="flex-1 truncate">{item.label}</span>
        {item.badge && item.badge > 0 ? (
          <Badge
            variant="default"
            size="sm"
            // A nav counter is a label, not a surface - no slab edge under it.
            className="ml-auto flex-shrink-0 min-w-5 justify-center rounded-full border-transparent px-1.5 shadow-none tabular-nums"
          >
            {item.badge}
          </Badge>
        ) : null}
        {item.trailing ? <item.trailing /> : null}
      </SidebarLabel>
    </NavLink>
  );
}

export function SidebarLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 flex-1 min-w-0 whitespace-nowrap">
      {children}
    </span>
  );
}

export function LockPadlock() {
  // No own colour - inherits the nav item's text colour, so the padlock picks
  // up the brand tint on active/hover and sits dim (gray) at rest along with
  // the label. Slightly larger (14) to read as a clear "locked" marker.
  return (
    <span
      className="ml-auto inline-flex items-center flex-shrink-0"
      title={__( 'License required to use this feature', 'jkd-toolkit' )}
      aria-hidden="true"
    >
      <Lock size={14} />
    </span>
  );
}

export function SidebarSection({
  title,
  children,
  showLabel = true,
  isFirst = false,
}: {
  title: string;
  children: React.ReactNode;
  showLabel?: boolean;
  isFirst?: boolean;
}) {
  return (
    <div className={cn(!isFirst && 'pt-4 mt-3 border-t border-gray-100')}>
      {showLabel && (
        <span className="px-3 text-2xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 block whitespace-nowrap">
          {title}
        </span>
      )}
      {children}
    </div>
  );
}
