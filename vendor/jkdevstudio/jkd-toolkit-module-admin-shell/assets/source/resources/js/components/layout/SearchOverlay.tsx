import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Lock, ArrowUpRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { useAppStore } from '@/store/appStore';
import { getSubPageScopes, SCOPE_DASHBOARD, SCOPE_FONTS, SCOPE_DEMO_IMPORT } from '@/lib/subPageScopes';
import { resolveIcon } from '@/lib/iconRegistry';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { apiFetchData } from '@/api/client';
import type { ThemeOptionsData } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { OverlayModal } from '@/components/ui/overlay-modal';
import { cn } from '@/lib/utils';
import { isNavItemListed } from '@/lib/edition';

/**
 * Global Search overlay - a command-palette style modal.
 *
 * The index is composed, never hand-maintained: it tracks the same
 * `subPageScopes` registry the sidebar uses (so a new sub-page appears here
 * automatically), the theme-declared Quick Actions, and - the deep layer - the
 * registered Theme Options pages, groups and controls (so typing a setting
 * name jumps straight to the page that hosts it). The Theme Options schema is
 * fetched lazily the first time the overlay opens and shared with the rest of
 * the SPA via the `themeOptions` query cache.
 *
 * Filtering is a naive substring match against label + group + subtitle +
 * keywords; the dataset is small enough that a fuzzy matcher is unwarranted.
 *
 * Keyboard: up/down move through the flattened result list (across group
 * headings), Enter opens the highlighted row, Escape closes (handled by the
 * modal shell). The hands never have to leave the keyboard between opening the
 * palette and landing on a setting.
 */

interface SearchEntry {
  id: string;
  label: string;
  group: string;
  to: string;
  icon?: string;
  /** Secondary line shown under the label (e.g. the page a control lives on). */
  subtitle?: string;
  /** Extra terms folded into the match but not displayed. */
  keywords?: string;
  /** Deep entries (groups / controls) surface only once the user types. */
  deep?: boolean;
  /** Set for a page outside the app (a Customizer panel): a full page load. */
  href?: string;
  /** A gated Pro entry not yet accessible - shows a padlock; still navigable
      (clicking lands on the unified lock/upgrade screen). */
  locked?: boolean;
}

// Resolve lazily (at call time, never at module scope). A module-level `__()`
// call runs during chunk init, where the bundled i18n binding may not be ready
// yet - that throws "Cannot access '...' before initialization" (a TDZ error)
// and crashes the whole SPA. The arrow defers the `__()` call to render time.
const themeOptionsGroup = () => __( 'Theme Options', 'jkd-toolkit' );
const customizerGroup = () => __( 'Customizer', 'jkd-toolkit' );

/**
 * Flatten the Theme Options schema into searchable entries: one per page
 * (always shown) plus one per group and control (deep - shown when filtering).
 * Routes mirror the sidebar's page nav: a page with populated tabs links to its
 * first tab, otherwise to the page itself.
 */
function buildThemeOptionsEntries(schema: ThemeOptionsData['schema']): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const section of schema) {
    for (const page of section.pages) {
      const visibleTabs = (page.tabs ?? []).filter((t) => t.groups.length > 0);
      const hasTabs = visibleTabs.length > 0;
      const pageRoute = hasTabs
        ? `/theme-options/${page.id}/${visibleTabs[0].id}`
        : `/theme-options/${page.id}`;

      out.push({
        id: `to:page:${page.id}`,
        label: page.label,
        group: themeOptionsGroup(),
        to: pageRoute,
        icon: page.icon,
      });

      const groupRefs = hasTabs
        ? visibleTabs.flatMap((t) => t.groups.map((g) => ({ g, tabId: t.id })))
        : (page.groups ?? []).map((g) => ({ g, tabId: undefined as string | undefined }));

      for (const { g, tabId } of groupRefs) {
        const route = tabId ? `/theme-options/${page.id}/${tabId}` : pageRoute;
        // `?group=` is what actually selects the group on arrival - without it
        // the page falls back to the first group in the sub-page, so every deep
        // hit landed on the same screen. `&control=` scrolls to the exact row.
        const groupRoute = `${route}?group=${encodeURIComponent(g.id)}`;
        out.push({
          id: `to:group:${page.id}:${g.id}`,
          label: g.label,
          group: themeOptionsGroup(),
          to: groupRoute,
          icon: page.icon,
          subtitle: page.label,
          deep: true,
        });
        for (const control of g.controls) {
          if (!control.label) continue;
          out.push({
            id: `to:ctrl:${page.id}:${control.id}`,
            label: control.label,
            group: themeOptionsGroup(),
            to: `${groupRoute}&control=${encodeURIComponent(control.id)}`,
            icon: page.icon,
            subtitle: page.label,
            deep: true,
          });
        }
      }
    }
  }
  return out;
}

export function SearchOverlay({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const availableModules = useAppStore((s) => s.availableModules);
  const themeOptionsEmpty = useAppStore((s) => s.themeOptionsEmpty);
  const disabledModules = useAppStore((s) => s.disabledModules);
  const customizerPages = useAppStore((s) => s.customizerPages);

  // Lock signals mirror the sidebar: a Pro nav item locks when its module is
  // absent (base) or the license is inactive (pro-unlicensed). Quick actions
  // use the shared marketing/license gate. Locked rows stay clickable - the
  // target route already renders the unified lock/upgrade screen.
  const { isActive: licenseActive, loading: licenseLoading } = useLicenseGate();
  const showLock = !licenseActive && !licenseLoading;

  // Theme Options schema - fetched lazily the first time the overlay opens,
  // then served from the shared `themeOptions` cache on later opens.
  const { data: themeOptions } = useQuery({
    queryKey: ['themeOptions'],
    queryFn: () =>
      apiFetchData<ThemeOptionsData>('theme-options/schema', undefined, __( 'Failed to load theme options.', 'jkd-toolkit' )),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  // Reset query when overlay closes so it opens fresh next time.
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const entries: SearchEntry[] = useMemo(() => {
    const base: SearchEntry[] = [];
    // Every scope's nav items - the sidebar surfaces these by scope; the
    // overlay flattens them into one global list grouped by scope. New
    // sub-pages declared in the registry appear here with no extra wiring.
    for (const scope of getSubPageScopes()) {
      const groupLabel = scope.header?.title
        ?? scope.id.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      for (const item of scope.items) {
        if (item.requires && disabledModules.includes(item.requires)) continue;
        if (!isNavItemListed(item, availableModules)) continue;
        const moduleAbsent = !!item.requires && availableModules[item.requires] !== true;
        base.push({
          id: `nav:${scope.id}:${item.id}`,
          label: item.label,
          group: groupLabel,
          to: item.to,
          icon: item.iconName,
          locked: !!item.gated && (moduleAbsent || (!!item.requiresLicense && showLock)),
        });
      }
    }
    // Upgrade owns a page but no sidebar item, so it is added here wherever
    // its module ships.
    if (availableModules.upgrade === true) {
      base.push({
        id: 'upgrade',
        label: __( 'Upgrade', 'jkd-toolkit' ),
        group: getSubPageScopes().find((sc) => sc.id === SCOPE_DASHBOARD)?.header?.title ?? 'Dashboard',
        to: '/upgrade',
        icon: 'Crown',
        keywords: 'pro compare free vs pro pricing',
      });
    }
    // The Customizer panels the theme registered - the same links the Theme
    // Options sidebar lists - open the native Customizer.
    for (const page of customizerPages) {
      base.push({
        id: `customizer:${page.id}`,
        label: page.title,
        group: customizerGroup(),
        to: '',
        href: page.url,
        icon: page.icon || 'Paintbrush',
        keywords: page.description,
      });
    }
    // When the Theme Options module is absent it surfaces ONLY as the locked
    // "Theme Options" nav row above - never the Advanced page or the deep
    // page/control index. When present but unlicensed, the entries show locked.
    const themeOptionsPresent = availableModules.theme_options === true && !themeOptionsEmpty;
    if (themeOptionsPresent) {
      // The System "Advanced" maintenance page (Reset / Import / Export).
      base.push({
        id: 'to:advanced',
        label: __( 'Advanced', 'jkd-toolkit' ),
        group: themeOptionsGroup(),
        to: '/theme-options/advanced',
        icon: 'Settings',
        keywords: 'reset import export danger zone advanced maintenance system',
        locked: showLock,
      });
      // Theme Options deep index - pages (always) + groups/controls (on query).
      if (themeOptions?.schema?.length) {
        base.push(
          ...buildThemeOptionsEntries(themeOptions.schema).map((e) => ({ ...e, locked: showLock })),
        );
      }
    }
    return base;
  }, [themeOptions, availableModules, themeOptionsEmpty, disabledModules, showLock, customizerPages]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.filter((e) => !e.deep);
    return entries.filter(
      (e) =>
        e.label.toLowerCase().includes(q) ||
        e.group.toLowerCase().includes(q) ||
        e.subtitle?.toLowerCase().includes(q) ||
        e.keywords?.toLowerCase().includes(q),
    );
  }, [entries, query]);

  // Group by `group`, then order the groups deliberately: Dashboard, Theme
  // Options, Fonts Library, Demo Import. Any other group (e.g. Quick actions)
  // sorts after these in first-seen order - the sort is stable. Labels are
  // resolved the same way `entries` builds them, so they match exactly.
  const grouped = useMemo(() => {
    const scopeLabel = (id: string) => {
      const scope = getSubPageScopes().find((s) => s.id === id);
      return (
        scope?.header?.title
        ?? id.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      );
    };
    const order = [
      scopeLabel(SCOPE_DASHBOARD),
      themeOptionsGroup(),
      customizerGroup(),
      scopeLabel(SCOPE_FONTS),
      scopeLabel(SCOPE_DEMO_IMPORT),
    ];
    const rank = (group: string) => {
      const i = order.indexOf(group);
      return i === -1 ? order.length : i;
    };

    const map = new Map<string, SearchEntry[]>();
    for (const e of filtered) {
      const list = map.get(e.group) ?? [];
      list.push(e);
      map.set(e.group, list);
    }
    // Within each group, available items come first and locked ones sink to the
    // bottom - never interleaved. The sort is stable, so the first-seen order is
    // preserved inside each subset.
    return [...map.entries()]
      .map(([group, list]) => [
        group,
        [...list].sort((a, b) => (a.locked ? 1 : 0) - (b.locked ? 1 : 0)),
      ] as [string, SearchEntry[]])
      .sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [filtered]);

  // The keyboard walks ONE flat list in the order the groups render, so up/down
  // crosses group headings instead of dead-ending at the bottom of a group.
  const flat = useMemo(() => grouped.flatMap(([, list]) => list), [grouped]);

  // Highlight the first row again whenever the list changes under the cursor
  // (a keystroke, a schema arriving) - keeping a stale index would point the
  // Enter key at whatever row happened to land in that slot.
  useEffect(() => {
    setActiveIndex(0);
  }, [query, flat.length]);

  // Keep the highlighted row inside the scroll box. `nearest` scrolls the
  // minimum needed, so paging down the list doesn't jump the viewport.
  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flat.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flat.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const entry = flat[activeIndex];
      if (!entry) return;
      onOpenChange(false);
      if (entry.href) window.location.assign(entry.href);
      else navigate(entry.to);
    }
  };

  return (
    <OverlayModal
      open={open}
      onOpenChange={onOpenChange}
      ariaLabel={__( 'Search', 'jkd-toolkit' )}
      align="top"
      panelClassName="max-w-xl"
    >
        {/* The header keeps its px-4 py-2 padding; a nested relative block holds
            a full-width input with the search icon and the esc hint laid ON TOP
            of it (absolute), so the field reads as one element. The input
            reserves left/right padding so typed text never slides under them;
            the icon accents on focus. */}
        <div className="group border-b border-border px-4 py-2">
          <div className="relative flex items-center">
            <Search
              size={18}
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-foreground"
              aria-hidden
            />
            {/* No type="text" on purpose: it keeps this field out of the native
                input armor reset (which force-applies a border + 35px height),
                so it stays a clean transparent search box and the pl/pr reserve
                actually shows. It is still a text input functionally. */}
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder={__( 'Search pages, settings, actions...', 'jkd-toolkit' )}
              className="w-full bg-transparent pl-7 pr-11 text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="pointer-events-none absolute right-0 top-1/2 inline-flex h-5 -translate-y-1/2 select-none items-center rounded-md bg-muted px-1.5 text-xs font-medium leading-none text-muted-foreground">
              esc
            </kbd>
          </div>
        </div>
        <div ref={listRef} className="max-h-[60vh] overflow-y-auto p-2">
          {grouped.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {sprintf(
                /* translators: %s: search query entered by the user */
                __( 'No matches for "%s"', 'jkd-toolkit' ),
                query
              )}
            </p>
          )}
          {grouped.map(([group, list]) => (
            <div key={group} className="mb-1 last:mb-0">
              {/* Group label: regular weight, sentence case, >=12px (no uppercase,
                  no 500 - those are reserved for titles). */}
              <div className="px-2 pb-1 pt-2 text-sm font-normal text-muted-foreground">
                {group}
              </div>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {list.map((entry) => {
                  const Icon = resolveIcon(entry.icon ?? '');
                  // Index into the flat list - the row the keyboard is on. The
                  // pointer moves it too, so hovering and typing never leave two
                  // rows looking equally selected.
                  const index = flat.indexOf(entry);
                  const active = index === activeIndex;
                  return (
                    <li key={entry.id} className="m-0">
                      {(() => {
                        const rowProps = {
                          onClick: () => onOpenChange(false),
                          onMouseEnter: () => setActiveIndex(index),
                          'data-active': active,
                          className: cn(
                            'flex items-center gap-2.5 rounded-lg px-2 py-1 text-sm text-foreground transition-colors',
                            active && 'bg-accent text-accent-foreground',
                          ),
                        };
                        const body = (
                          <>
                            <Icon size={16} className="shrink-0 text-muted-foreground" aria-hidden />
                            <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                            {entry.subtitle && (
                              <span className="shrink-0 truncate text-xs text-muted-foreground">
                                {entry.subtitle}
                              </span>
                            )}
                            {entry.locked && (
                              <Lock size={14} className="shrink-0 text-muted-foreground" aria-hidden />
                            )}
                            {entry.href && (
                              <ArrowUpRight size={14} className="shrink-0 text-muted-foreground" aria-hidden />
                            )}
                          </>
                        );
                        return entry.href ? (
                          <a href={entry.href} {...rowProps}>{body}</a>
                        ) : (
                          <Link to={entry.to} {...rowProps}>{body}</Link>
                        );
                      })()}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
    </OverlayModal>
  );
}
