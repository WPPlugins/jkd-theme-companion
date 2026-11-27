import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { __ } from '@wordpress/i18n';
import { Lock } from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { resolveIcon } from '@/lib/iconRegistry';
import { resolveQuickActionHref } from '@/lib/quickActions';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { useProLock } from '@/components/access/useProLock';
import { ProChip } from '@/components/access/ProChip';
import { Badge } from '@/components/ui/badge';
import { getExtensions, type QuickActionTile } from '@/lib/extensions';
import { cn } from '@/lib/utils';

type Tier = 'base' | 'lite' | 'pro';

// The tile shape is shared with the extension registry (QuickActionTile) so
// registry-contributed marketing tiles drop straight into the master list.
type Tile = QuickActionTile;

// A tile may carry an external `href` (a full admin URL, e.g. a Customizer
// deep-link) instead of a hash route. When set, the tile opens it directly.
type LocalTile = Tile & { href?: string };

const GRID_SIZE = 15;

/**
 * How many columns the grid is actually rendering.
 *
 * The count is container-query driven (2 / 3 / 4 / 5), so it cannot be derived
 * from a breakpoint here - it is read off the resolved `grid-template-columns`
 * and re-read when the container resizes.
 */
function useGridColumns(ref: React.RefObject<HTMLElement | null>): number {
  const [cols, setCols] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const tracks = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
      setCols(tracks > 0 ? tracks : 1);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  return cols;
}

/**
 * QuickActionsCard - Dashboard deep-link grid, SPA-owned and tier-aware.
 *
 * A fixed master tile list filtered per tier (base / JKD Theme Companion / Pro) from
 * payload presence only: `availableModules` (incl. lite_bridge / pro_bridge),
 * the license state, and the marketing layer. Live tiles render first; the rest
 * of the grid is padded with gated (padlocked) mirrors of the Pro features, so
 * the grid is a fixed 3-row, 15-tile block (extra gated mirrors trimmed).
 *   - bundled theme:         5 live + 10 gated
 *   - JKD Theme Companion:           10 live + 5 gated
 *   - Pro Companion:         15 live + 0 gated
 *
 * When Theme Options is absent, the registered top-level Customizer pages are
 * ADDED ON TOP of that 15 (the grid grows) - they never displace the gated
 * upsell mirrors.
 */
export function QuickActionsCard() {
  const navigate = useNavigate();
  const gridRef = useRef<HTMLUListElement>(null);
  const cols = useGridColumns(gridRef);
  const availableModules = useAppStore((s) => s.availableModules);
  const customizerPages = useAppStore((s) => s.customizerPages);
  const themeOptionsEmpty = useAppStore((s) => s.themeOptionsEmpty);
  const disabledModules = useAppStore((s) => s.disabledModules);
  const { isActive: licenseActive } = useLicenseGate();
  const { lockHref } = useProLock();
  // Marketing layer on = freemium (base/Lite). Drives the gated-tile label:
  // Pro chip / "Lite" badge when on, a plain padlock when off (bundled).
  const marketing = !!window.__JKD_TOOLKIT__?.upgradeCta;

  // Tier from payload presence (no edition branching): the Pro Companion ships
  // module-pro-bridge; JKD Theme Companion ships module-lite-bridge; anything else
  // (incl. a bundled base theme) is base.
  const tier: Tier =
    availableModules.pro_bridge === true
      ? 'pro'
      : availableModules.lite_bridge === true
      ? 'lite'
      : 'base';

  // Master tile list - declared at render so __() is never called at module
  // top-level (lazy-chunk TDZ safety). The Free vs Pro + Upgrade marketing tiles
  // are contributed by the optional marketing module via the extension registry
  // (merged below), so they live outside the base dashboard.
  // Master list order = the priority that drives BOTH the live order and the
  // gated-mirror order (live tiles always render before gated ones, so a LOCKED
  // tile never outranks an unlocked one - it just leads its own group). Fixed
  // top priority: License, then Demo Import, Theme Options, Fonts Library, then
  // everything else. So License leads the live tiles in a Pro install and the
  // Pro mirrors otherwise, and the three headline features follow it.
  const tiles: Tile[] = [
    { id: 'license',      label: __('License', 'jkd-toolkit'),      subtitle: __('Manage your license.', 'jkd-toolkit'),    icon: 'KeyRound',          route: 'license',                 tiers: ['pro'], requires: 'license' },
    { id: 'demo-import',  label: __('Demo Import', 'jkd-toolkit'),  subtitle: __('Import a starter site.', 'jkd-toolkit'),  icon: 'Download',          route: 'demo-import',             tiers: ['lite', 'pro'], requires: 'demo_import' },
    { id: 'theme-options',label: __('Theme Options', 'jkd-toolkit'),subtitle: __('Customize your theme.', 'jkd-toolkit'),   icon: 'SlidersHorizontal', route: 'theme-options',           tiers: ['pro'], requires: 'theme_options', requiresLicense: true },
    { id: 'fonts',        label: __('Fonts Library', 'jkd-toolkit'),subtitle: __('Manage your fonts.', 'jkd-toolkit'),      icon: 'Type',              route: 'fonts:library',           tiers: ['lite', 'pro'], requires: 'fonts_library' },
    // Base-only fundamentals (hidden in Pro).
    { id: 'customize',    label: __('Customize', 'jkd-toolkit'),    subtitle: __('Open the Customizer.', 'jkd-toolkit'),    icon: 'Paintbrush',        route: 'customize',    tiers: ['base', 'lite'], baseOnly: true },
    ...getExtensions().quickActionTiles,
    // Utilities.
    { id: 'info',         label: __('System Info', 'jkd-toolkit'),  subtitle: __('Environment details.', 'jkd-toolkit'),    icon: 'Info',              route: 'info',         tiers: ['base', 'lite', 'pro'], requires: 'info' },
    { id: 'preferences',  label: __('Preferences', 'jkd-toolkit'),  subtitle: __('Toolkit settings.', 'jkd-toolkit'),     icon: 'Settings2',         route: 'preferences',  tiers: ['base', 'lite', 'pro'], requires: 'preferences' },
    // JKD Theme Companion layer.
    { id: 'notifications',label: __('Notifications', 'jkd-toolkit'),subtitle: __('Open your inbox.', 'jkd-toolkit'),        icon: 'Bell',              route: 'notifications',           tiers: ['lite', 'pro'], requires: 'notifications' },
    { id: 'changelog',    label: __('Changelog', 'jkd-toolkit'),    subtitle: __("What's new.", 'jkd-toolkit'),             icon: 'History',           route: 'version-control:changelog', tiers: ['lite', 'pro'], requires: 'changelog' },
    { id: 'mcp',          label: __('MCP', 'jkd-toolkit'),          subtitle: __('Connect AI agents.', 'jkd-toolkit'),      icon: 'Sparkles',          route: 'ai:mcp',                  tiers: ['lite', 'pro'], requires: 'ai' },
    // Pro layer (license-gated).
    { id: 'ai-assistant', label: __('AI Assistant', 'jkd-toolkit'), subtitle: __('Configure the AI service.', 'jkd-toolkit'), icon: 'Bot',             route: 'ai:assistant',            tiers: ['pro'], requires: 'ai_assistant', requiresLicense: true },
    { id: 'updates',      label: __('Updates', 'jkd-toolkit'),      subtitle: __('Check for updates.', 'jkd-toolkit'),      icon: 'RefreshCw',         route: 'version-control:updates', tiers: ['pro'], requires: 'version-control', requiresLicense: true },
    { id: 'rollback',     label: __('Rollback', 'jkd-toolkit'),     subtitle: __('Restore a version.', 'jkd-toolkit'),      icon: 'RotateCcw',         route: 'version-control:rollback',tiers: ['pro'], requires: 'version-control', requiresLicense: true },
    { id: 'import-export',label: __('Import / Export', 'jkd-toolkit'),subtitle: __('Back up your settings.', 'jkd-toolkit'),icon: 'ArrowDownUp',       route: 'tools:import-export',     tiers: ['lite', 'pro'], requires: 'tools' },
    { id: 'white-label',  label: __('White Label', 'jkd-toolkit'),  subtitle: __('Brand the dashboard.', 'jkd-toolkit'),    icon: 'Palette',           route: 'tools:white-label',       tiers: ['pro'], requires: 'white_label', requiresLicense: true },
    { id: 'integrations', label: __('Integrations', 'jkd-toolkit'), subtitle: __('Connect your plugins.', 'jkd-toolkit'),   icon: 'Puzzle',            route: 'integrations',            tiers: ['lite', 'pro'], requires: 'integrations' },
  ];

  const isLive = (t: Tile): boolean => {
    if (!t.tiers.includes(tier)) return false;
    if (t.requires && availableModules[t.requires] !== true) return false;
    if (t.requiresLicense && !licenseActive) return false;
    return true;
  };

  // Customizer page tiles - the registered top-level Customizer pages, surfaced
  // ONLY when Theme Options is the gated (absent) editor. Each opens its native
  // Customizer deep-link (external, via `href`). They are ADDED on top of the
  // existing tiles (incl. the generic "Customize" tile), never a replacement.
  const themeOptionsActive = availableModules.theme_options === true && !themeOptionsEmpty;
  const hasLicenseModule = availableModules.license === true;
  const showCustomizerTiles = !themeOptionsActive && customizerPages.length > 0;

  const customizerTiles: LocalTile[] = showCustomizerTiles
    ? customizerPages.map((p) => ({
        id: `customizer-page:${p.id}`,
        label: p.title,
        subtitle: p.description || __('Open in the Customizer.', 'jkd-toolkit'),
        icon: p.icon || 'Paintbrush',
        route: 'customize',
        tiers: ['base', 'lite'],
        href: p.url,
      }))
    : [];

  // The standard grid: live tiles first, padded with gated (padlocked) mirrors to
  // a fixed 15 - computed EXACTLY as before, so every marketing / license upsell
  // mirror is preserved. Each cell carries its own locked state.
  // A theme with no Theme Options pages, or a module the theme switched off,
  // gets no tile, live or locked.
  // System Info is a utility, not a feature to unlock: without its module it
  // has no tile at all, never a locked mirror.
  const shown = (tiles as LocalTile[]).filter((t) =>
    !(t.id === 'theme-options' && themeOptionsEmpty)
    && !(t.requires && disabledModules.includes(t.requires))
    && !(t.id === 'info' && availableModules.info !== true),
  );
  const baseLive = shown.filter(isLive).slice(0, GRID_SIZE);
  // Which mirrors make the cut follows the master priority; how they are laid
  // out follows the tier ladder: what the free companion unlocks comes before
  // what only Pro unlocks, so the grid reads free -> Lite -> Pro. The sort is
  // stable, so each group keeps its priority order.
  const needsPro = (t: Tile): number => (t.tiers.includes('lite') ? 0 : 1);
  const baseGated = shown
    .filter((t) => !t.baseOnly && !isLive(t))
    .slice(0, Math.max(0, GRID_SIZE - baseLive.length))
    .sort((a, b) => needsPro(a) - needsPro(b));

  type Cell = { tile: LocalTile; locked: boolean };
  let cells: Cell[] = [
    ...baseLive.map((t): Cell => ({ tile: t, locked: false })),
    ...baseGated.map((t): Cell => ({ tile: t, locked: true })),
  ];

  // Customizer page tiles are ADDED ON TOP of that 15 - the grid simply grows;
  // they never displace the gated mirrors. Free / Lite: the first 5 right after
  // the System Info tile. Bundled (License module present): the License tile
  // moves to the FRONT as a live (clickable) tile, then the first 5 - so
  // activation is one click away, the basics stay reachable meanwhile, and the
  // grid lands on a clean 20 (a full 5-column row) just like Free / Lite.
  if (showCustomizerTiles) {
    if (hasLicenseModule) {
      cells = cells.filter((c) => c.tile.id !== 'license');
      const licenseTile: LocalTile = {
        id: 'license',
        label: __('License', 'jkd-toolkit'),
        subtitle: __('Manage your license.', 'jkd-toolkit'),
        icon: 'KeyRound',
        route: 'license',
        tiers: ['base', 'lite', 'pro'],
      };
      cells = [
        { tile: licenseTile, locked: false },
        ...customizerTiles.slice(0, 5).map((t): Cell => ({ tile: t, locked: false })),
        ...cells,
      ];
    } else {
      const custCells = customizerTiles.slice(0, 5).map((t): Cell => ({ tile: t, locked: false }));
      // Without the System Info tile they follow the last live tile.
      const infoIdx = cells.findIndex((c) => c.tile.id === 'info');
      const at = infoIdx >= 0 ? infoIdx + 1 : cells.filter((c) => !c.locked).length;
      cells = [...cells.slice(0, at), ...custCells, ...cells.slice(at)];
    }
  }

  // Upgrade leads the grid as the one accent tile.
  const upgradeAt = cells.findIndex((c) => c.tile.id === 'upgrade' && !c.locked);
  if (upgradeAt > 0) {
    cells = [cells[upgradeAt], ...cells.filter((_, i) => i !== upgradeAt)];
  }

  const open = (t: LocalTile, locked: boolean) => {
    if (locked) {
      navigate(lockHref);
      return;
    }
    // An external href (Customizer deep-link) wins over hash-route resolution.
    if (t.href) {
      window.location.href = t.href;
      return;
    }
    if (t.route === 'customize') {
      const url = window.__JKD_TOOLKIT__?.customize_url;
      if (url) window.location.href = url;
      return;
    }
    navigate(resolveQuickActionHref(t.route));
  };

  const renderTile = (t: LocalTile, locked: boolean) => {
    const Icon = resolveIcon(t.icon);
    // A gated tile carries a tier label top-right: the unified Pro chip (brand
    // color + crown) for a Pro-only feature, or a filled green "Lite" badge for
    // a feature that needs the free JKD Theme Companion. `isProTile` = the tile
    // is not part of the Lite layer (Lite tiles list 'lite' in their tiers).
    const isProTile = !t.tiers.includes('lite');
    const accent = t.id === 'upgrade' && !locked;
    return (
      <li key={t.id} className="m-0">
        {/* Opacity is applied to the CONTENT, never the whole tile - the tier
            badge in the corner must stay crisp (full opacity) above the dimmed
            zone, so it sits outside the dimmed wrapper. */}
        <button
          type="button"
          onClick={() => open(t, locked)}
          className={cn(
            // The tile is a surface like any other: the slab carries it, on a
            // plain ground. Focus is an OUTLINE - a ring is a box-shadow and
            // would paint over the slab's bottom edge.
            'group jkd-slab relative flex h-full w-full flex-col rounded-lg p-3 text-left focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring',
            // A locked tile is inert-looking: it neither lifts nor shifts.
            // An unlocked one moves on its edge only - no fill change.
            !locked && 'jkd-slab-lift',
            accent ? 'bg-primary [--slab-edge:var(--edge-brand)]' : 'bg-background',
          )}
        >
          {locked && (
            <span className="absolute right-2.5 top-2.5 z-10">
              {!marketing ? (
                // Bundled-but-unlicensed: no marketing chip, just a padlock.
                <Lock size={13} aria-hidden className="text-muted-foreground" />
              ) : isProTile ? (
                <ProChip />
              ) : (
                <Badge variant="lite" size="sm">{__('Lite', 'jkd-toolkit')}</Badge>
              )}
            </span>
          )}
          {/* The feature icon stays the same whether locked or not - a locked
              tile is marked ONLY by the padlock/chip in the top-right corner,
              never by swapping the glyph. Locked content is dimmed (the badge
              above stays crisp, as it sits outside this dimmed zone). */}
          <Icon
            size={18}
            aria-hidden
            className={cn(
              'mb-2.5',
              accent
                ? 'text-primary-foreground'
                : locked ? 'text-muted-foreground/50' : 'text-muted-foreground group-hover:text-foreground',
            )}
          />
          <span className={cn('text-sm font-medium leading-snug', accent ? 'text-primary-foreground' : locked ? 'text-foreground/50' : 'text-foreground')}>{t.label}</span>
          <span className={cn('mt-1 text-sm leading-snug', accent ? 'text-primary-foreground/80' : locked ? 'text-muted-foreground/60' : 'text-muted-foreground')}>{t.subtitle}</span>
        </button>
      </li>
    );
  };

  if (cells.length === 0) return null;

  // Whole rows only. The tile count is a moving target - a theme's Customizer
  // pages are added on top of the padded 15, and the column count is container-
  // driven - so any fixed number leaves a stray tile alone on a last row at some
  // width. Trimming to a multiple of the live column count is the one rule that
  // holds at every width; the tail is the lowest-priority locked mirror, so what
  // it drops is an upsell. A live tile is never dropped: live tiles come first,
  // and a grid without enough mirrors to trim keeps a short last row instead.
  // Below one full row everything renders - there is no gap to close.
  const liveCount = cells.filter((c) => !c.locked).length;
  const visible =
    cols > 1 && cells.length > cols
      ? cells.slice(0, Math.max(Math.floor(cells.length / cols) * cols, liveCount))
      : cells;

  return (
    <section className="mt-auto space-y-3" aria-label={__('Quick actions', 'jkd-toolkit')}>
      <h2 className="text-base font-medium leading-snug text-foreground">
        {__('Quick actions', 'jkd-toolkit')}
      </h2>
      <ul
        ref={gridRef}
        className="m-0 grid list-none grid-cols-2 gap-3 p-0 @sm/page:grid-cols-3 @2xl/page:grid-cols-4 @4xl/page:grid-cols-5"
      >
        {visible.map(({ tile, locked }) => renderTile(tile, locked))}
      </ul>
    </section>
  );
}
