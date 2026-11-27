import { __, _n, sprintf } from '@wordpress/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  FileText,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Wand2,
  Zap,
  Accessibility,
  Plug,
  Wrench,
  SlidersHorizontal,
  Hammer,
  Archive,
  AlertOctagon,
  ShieldAlert,
  Trash2,
  Tag,
  Lock,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useChangelog, useLiteChangelog } from './useChangelog';
import { NativeUpdatesTab } from './NativeUpdatesTab';
import { RequirementsAlert } from '@packages/module-diagnostics/resources/js/RequirementsAlert';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { FeatureGate } from '@/components/access/ProFeatureScreen';
import { EnvatoLimitScreen } from '@/components/access/EnvatoLimitScreen';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import { LicenseGate } from '@/components/access/LicenseGate';
import { useAppStore } from '@/store/appStore';
import { useTabParam } from '@/lib/useTabParam';
import { useHubRateLimit } from '@/hooks/useHubRateLimit';
import { cn } from '@/lib/utils';
import { RollbackCard } from '@packages/module-version-control/resources/js/RollbackCard';
import { UpdatesCard } from '@packages/module-version-control/resources/js/UpdatesCard';

// Gated (locked) tabs stay selectable but get a neutral gray active state +
// padlock instead of the brand active (which reads as "available"). Mirrors
// the Tools page per-tab lock model.
const LOCKED_TAB = 'opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400';

// The 13 canonical Hub changelog types, each with its OWN distinct colour + icon.
// One consistent style throughout: a soft tinted background paired with same-hue
// text - never white text on a solid fill. NO __() here: calling the i18n shim at
// module-eval time is a TDZ footgun (the label is resolved at render in
// changelogLabel()).
// Tones come from the Badge variants (fill, text AND slab edge from tokens.css).
// Recolouring a badge with Tailwind ramps left it on a grey edge, and the
// ramps are desaturated on purpose - a blue-100 badge read as a grey chip.
type BadgeVariant = 'brand' | 'success' | 'info' | 'warning' | 'error' | 'breaking';
const CHANGELOG_META: Record<string, { variant: BadgeVariant; icon: LucideIcon }> = {
  new:           { variant: 'brand',     icon: Sparkles },
  improvement:   { variant: 'success',   icon: TrendingUp },
  ux:            { variant: 'info',      icon: Wand2 },
  performance:   { variant: 'warning',   icon: Zap },
  a11y:          { variant: 'info',      icon: Accessibility },
  compatibility: { variant: 'info',      icon: Plug },
  fix:           { variant: 'success',   icon: Wrench },
  tweak:         { variant: 'brand',     icon: SlidersHorizontal },
  refactor:      { variant: 'brand',     icon: Hammer },
  deprecated:    { variant: 'warning',   icon: Archive },
  breaking:      { variant: 'breaking',  icon: AlertOctagon },
  security:      { variant: 'error',     icon: ShieldAlert },
  removed:       { variant: 'error',     icon: Trash2 },
};

function changelogLabel(type: string): string {
  switch (type) {
    case 'new':           return __('New', 'jkd-toolkit');
    case 'improvement':   return __('Improved', 'jkd-toolkit');
    case 'ux':            return __('UX', 'jkd-toolkit');
    case 'performance':   return __('Performance', 'jkd-toolkit');
    case 'a11y':          return __('A11y', 'jkd-toolkit');
    case 'compatibility': return __('Compatibility', 'jkd-toolkit');
    case 'fix':           return __('Fix', 'jkd-toolkit');
    case 'tweak':         return __('Tweak', 'jkd-toolkit');
    case 'refactor':      return __('Refactor', 'jkd-toolkit');
    case 'deprecated':    return __('Deprecated', 'jkd-toolkit');
    case 'breaking':      return __('Breaking', 'jkd-toolkit');
    case 'security':      return __('Security', 'jkd-toolkit');
    case 'removed':       return __('Removed', 'jkd-toolkit');
    default:              return type;
  }
}

function ChangelogTypeBadge({ type }: { type: string }) {
  const meta = CHANGELOG_META[type] ?? { variant: 'brand', icon: Tag };
  const Icon = meta.icon;
  return (
    <Badge variant={meta.variant} size="sm" className="flex-shrink-0 gap-1">
      <Icon size={12} aria-hidden />
      {changelogLabel(type)}
    </Badge>
  );
}

// Collapse a version's flat entry list into [type, descriptions[]] groups, in
// the canonical CHANGELOG_META order (New, Improved, UX, Performance, ...).
// Unknown types fall to the end. One label badge per type; all of that type's
// changes stack to its right.
function groupEntries(
  entries: { type: string; description: string }[]
): [string, string[]][] {
  const order = Object.keys(CHANGELOG_META);
  const groups = new Map<string, string[]>();
  for (const entry of entries) {
    const list = groups.get(entry.type) ?? [];
    list.push(entry.description);
    groups.set(entry.type, list);
  }
  return [...groups.entries()].sort((a, b) => {
    const ia = order.indexOf(a[0]);
    const ib = order.indexOf(b[0]);
    return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib);
  });
}

// Compact catalog-style pager: [<] Page X / Y [>]. Mirrors the Fonts Catalog
// pagination pattern (page-count label flanked by nav), with arrow buttons.
function ChangelogPagination({
  page,
  totalPages,
  onChange,
  className,
}: {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button
        variant="dark"
        size="sm"
        className="px-2"
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label={__('Previous page', 'jkd-toolkit')}
      >
        <ChevronLeft size={16} />
      </Button>
      <span className="text-sm tabular-nums text-muted-foreground">
        {sprintf(__('Page %1$d / %2$d', 'jkd-toolkit'), page, totalPages)}
      </span>
      <Button
        variant="dark"
        size="sm"
        className="px-2"
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        aria-label={__('Next page', 'jkd-toolkit')}
      >
        <ChevronRight size={16} />
      </Button>
    </div>
  );
}

const VERSIONS_PER_PAGE = 10;

const versionId = (v: { kind: string; version: string }) =>
  v.kind ? `${v.kind}:${v.version}` : v.version;

/* The theme/plugin "new version available" banner is the global NoticeBar
 * (core-app NoticeService reads the native update transients), so it shows on
 * every page, not only here. */

export default function VersionControlPage() {
  // Compose product labels from the BARE name (config `name`, no " Pro" suffix)
  // so a Pro-suffixed displayName never produces "Verba Pro Pro". The theme row
  // reads "{name} Theme"; the companion row "{name} Pro".
  const baseName = useAppStore((s) => s.themeBaseName);
  const kbUrl = useAppStore((s) => s.knowledgeBase).version_control;
  const themeLabel = baseName ? sprintf(__('%s Theme', 'jkd-toolkit'), baseName) : __('Theme', 'jkd-toolkit');
  const pluginLabel = baseName ? sprintf(__('%s Pro', 'jkd-toolkit'), baseName) : __('Companion plugin', 'jkd-toolkit');
  const [tab, setTab] = useTabParam('changelog');
  const { restricted: envatoLimited } = useEnvatoLimit();
  const rateLimit = useHubRateLimit();

  // Rollback + Updates are Pro (Hub-backed): they need the version-control
  // module present AND an active license. Changelog is base/Lite (public Hub
  // feed) and always open. A tab is "gated" when its body would show a
  // placeholder instead of the real tool - same model as ToolsPage.
  const hasVersionControl = useAppStore((s) => s.availableModules['version-control'] === true);
  const { isActive, loading } = useLicenseGate();
  const gated = !hasVersionControl || (!isActive && !loading);
  // Updates is special: in JKD Theme Companion (no version-control module) it falls back
  // to the native wordpress.org surface, which is NOT gated. It is only padlocked
  // in a Pro build whose license is inactive.
  const updatesGated = hasVersionControl && !isActive && !loading;

  // The Lite changelog source shows whenever JKD Theme Companion is genuinely active
  // (its bridge module is loaded), even alongside a bundled build. If a customer
  // somehow runs Lite next to a bundled theme, its readme changelog is a real,
  // available source and we surface it truthfully rather than hiding it.
  const liteActive = useAppStore((s) => s.availableModules['lite_bridge'] === true);

  // Changelog source toggle. Theme + Pro come from the public Hub feed (one
  // fetch, split by `kind`); Lite is parsed from the active Lite plugin's
  // readme.txt. The Pro source is always offered but its BODY is license-gated.
  const [source, setSource] = useState<'theme' | 'lite' | 'pro'>('theme');

  const {
    data: changelogData,
    loading: changelogLoading,
    error: changelogError,
    refetch: refetchChangelog,
    refresh: refreshChangelog,
    refreshing: changelogRefreshing,
  } = useChangelog();

  const {
    data: liteData,
    loading: liteLoading,
    error: liteError,
    refetch: refetchLite,
  } = useLiteChangelog(liteActive && source === 'lite');

  // Pro changelog is locked until the license is active: freemium (no
  // version-control module) -> upgrade screen; bundled-unlicensed -> activate
  // screen (both via FeatureGate). When active, the Pro releases show.
  const proLocked = source === 'pro' && gated;

  // Pure controlled accordion: a version is open iff its id is in the set.
  // No index/size heuristics (the old default-open math fought the toggle and
  // made items open/close unpredictably).
  const [expandedVersions, setExpandedVersions] = useState<Set<string>>(
    new Set()
  );
  const [page, setPage] = useState(1);

  const toggleVersion = (version: string) => {
    setExpandedVersions((prev) => {
      const next = new Set(prev);
      if (next.has(version)) next.delete(version);
      else next.add(version);
      return next;
    });
  };

  const isExpanded = (version: string) => expandedVersions.has(version);

  const hubVersions = changelogData?.versions ?? [];
  // Theme + Pro split out of the single Hub feed by `kind`; Lite is its own feed.
  const sourceVersions = useMemo(() => {
    if (source === 'lite') return liteData?.versions ?? [];
    if (source === 'pro') return hubVersions.filter((v) => v.kind === 'plugin');
    // theme: explicit 'theme' kind, plus releases that carry no kind.
    return hubVersions.filter((v) => v.kind === 'theme' || v.kind === '');
  }, [source, hubVersions, liteData]);

  const listLoading = source === 'lite' ? liteLoading : changelogLoading;
  const listError = source === 'lite' ? liteError : changelogError;
  const retryList = source === 'lite' ? refetchLite : refetchChangelog;

  const totalPages = Math.max(1, Math.ceil(sourceVersions.length / VERSIONS_PER_PAGE));
  const dataPage = Math.min(page, totalPages);
  const visibleVersions = sourceVersions.slice(
    (dataPage - 1) * VERSIONS_PER_PAGE,
    dataPage * VERSIONS_PER_PAGE
  );

  // Reset paging + collapse when switching source, then open the first version
  // of the newly selected source as its data resolves.
  const seededRef = useRef(false);
  useEffect(() => {
    seededRef.current = false;
    setPage(1);
    setExpandedVersions(new Set());
  }, [source]);
  useEffect(() => {
    if (seededRef.current || sourceVersions.length === 0) return;
    seededRef.current = true;
    setExpandedVersions(new Set([versionId(sourceVersions[0])]));
  }, [sourceVersions]);

  const formattedRefreshedAt = changelogData?.refreshed_at
    ? new Date(changelogData.refreshed_at * 1000).toLocaleString()
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={__('Version Control', 'jkd-toolkit')}
        description={__('See what changed in each version and go back to an earlier one. Updates install through WordPress.', 'jkd-toolkit')}
        hint={kbUrl ? { url: kbUrl } : undefined}
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="changelog">{__('Changelog', 'jkd-toolkit')}</TabsTrigger>
          <TabsTrigger value="updates" className={cn('gap-1.5', (updatesGated || envatoLimited) && LOCKED_TAB)}>
            {(updatesGated || envatoLimited) && <Lock size={12} aria-hidden />}
            {__('Updates', 'jkd-toolkit')}
          </TabsTrigger>
          <TabsTrigger value="rollback" className={cn('gap-1.5', (gated || envatoLimited) && LOCKED_TAB)}>
            {(gated || envatoLimited) && <Lock size={12} aria-hidden />}
            {__('Rollback', 'jkd-toolkit')}
          </TabsTrigger>
        </TabsList>

        {/* --- Updates tab (Pro) --- */}
        {/* The Envato tier gets no updates through the toolkit, and the server
            reports none for it, so the whole tab is the limit screen. */}
        <TabsContent value="updates">
          {hasVersionControl ? (
            <LicenseGate feature="updates">
              {envatoLimited ? (
                <EnvatoLimitScreen
                  title={__('Automatic updates are not included with an Envato license', 'jkd-toolkit')}
                  description={__(
                    'Get new versions from your Envato downloads.',
                    'jkd-toolkit'
                  )}
                />
              ) : (
                <div className="space-y-4">
                  {/* Downloading + installing release zips needs writable paths,
                      curl/zip and a reachable Hub; warn when the host falls short. */}
                  <RequirementsAlert feature="updates" className="max-w-card-action" />
                  <UpdatesCard
                    themeLabel={themeLabel}
                    pluginLabel={pluginLabel}
                  />
                </div>
              )}
            </LicenseGate>
          ) : (
            // JKD Theme Companion: native wordpress.org updates for the theme + Lite, with
            // the Pro companion as a gated upsell.
            <NativeUpdatesTab themeLabel={themeLabel} pluginLabel={pluginLabel} />
          )}
        </TabsContent>

        {/* --- Changelog tab --- */}
        {/* Width-limited wrapper (the unified narrow card width) holding a single
            bordered card; each release is a divider-separated block. The change
            count is plain muted text next to the version, not a coloured pill. */}
        <TabsContent value="changelog">
          <div className="max-w-card-action space-y-4">
            {/* Source toggle. Theme + Pro come from the public Hub feed (split by
                kind); JKD Theme Companion reads the plugin readme and only appears when
                Lite is active (bundled/Pro never have lite_bridge). The Pro option
                carries a padlock while its changelog is license-locked. */}
            <ToggleGroup
              type="single"
              value={source}
              onValueChange={(v) => v && setSource(v as 'theme' | 'lite' | 'pro')}
              className="justify-start"
            >
              <ToggleGroupItem value="theme">{themeLabel}</ToggleGroupItem>
              {liteActive && (
                <ToggleGroupItem value="lite">{__('JKD Theme Companion', 'jkd-toolkit')}</ToggleGroupItem>
              )}
              <ToggleGroupItem value="pro" className="gap-1.5">
                {gated && <Lock size={12} aria-hidden />}
                {pluginLabel}
              </ToggleGroupItem>
            </ToggleGroup>

            {proLocked ? (
              /* Pro changelog locked: upgrade screen (freemium / wp.org theme) or
                 activate-license screen (bundled, unlicensed), via the unified gate. */
              <FeatureGate feature="version-control" />
            ) : (
              <>
                {/* Top pager rides the header row (next to Sync) rather than a
                    separate bar that would collide with the status line. */}
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {source === 'lite'
                      ? __('From the JKD Theme Companion plugin.', 'jkd-toolkit')
                      : formattedRefreshedAt
                        ? sprintf(__('Last updated: %s', 'jkd-toolkit'), formattedRefreshedAt)
                        : __('Recent release notes', 'jkd-toolkit')}
                  </p>
                  <div className="flex items-center gap-3">
                    {!listLoading && !listError && sourceVersions.length > 0 && (
                      <ChangelogPagination
                        page={page}
                        totalPages={totalPages}
                        onChange={setPage}
                      />
                    )}
                    {/* Sync is a Hub action - Lite's changelog ships in the plugin,
                        so it has nothing to sync. */}
                    {source !== 'lite' && (
                      <Button
                        size="sm"
                        onClick={() => { if (rateLimit('changelog-refresh')) refreshChangelog(); }}
                        disabled={changelogRefreshing || listLoading}
                      >
                        <RefreshCw
                          size={14}
                          className={changelogRefreshing ? 'animate-spin' : ''}
                        />
                        {changelogRefreshing ? __('Refreshing...', 'jkd-toolkit') : __('Refresh', 'jkd-toolkit')}
                      </Button>
                    )}
                  </div>
                </div>

                {listLoading && (
                  <Card className="py-0">
                    <div className="divide-y divide-border">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center gap-3 px-4 py-3">
                          <Skeleton className="size-4 rounded" />
                          <Skeleton className="h-4 w-16" />
                          <Skeleton className="h-4 w-6 rounded-full" />
                          <Skeleton className="ml-auto h-3 w-24" />
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {!listLoading && listError && (
                  <ErrorState message={listError} onRetry={retryList} />
                )}

                {!listLoading && !listError && sourceVersions.length === 0 && (
                  <EmptyState
                    description={
                      source === 'lite'
                        ? __('No release notes for JKD Theme Companion yet.', 'jkd-toolkit')
                        : __('No release notes yet. Refresh to load them.', 'jkd-toolkit')
                    }
                  />
                )}

                {!listLoading && !listError && sourceVersions.length > 0 && (
                  <>
                    <Card className="py-0">
                      <div className="divide-y divide-border">
                        {visibleVersions.map((version, index) => {
                          // Theme/plugin/lite releases can share a version string,
                          // so the expand/key id is composite (kind + version).
                          const vid = versionId(version);
                          const expanded = isExpanded(vid);
                          const count = version.entries.length;
                          return (
                            <div key={vid}>
                              <button
                                onClick={() => toggleVersion(vid)}
                                aria-expanded={expanded}
                                className={cn(
                                  'group flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                                  // Active state persists while open (no hover needed).
                                  expanded && 'bg-muted/50'
                                )}
                              >
                                <ChevronRight
                                  size={16}
                                  className={cn(
                                    'shrink-0 text-muted-foreground transition-transform duration-200',
                                    expanded && 'rotate-90'
                                  )}
                                  aria-hidden
                                />
                                <span className="text-base font-semibold tabular-nums text-foreground">
                                  v{version.version}
                                </span>
                                {page === 1 && index === 0 && (
                                  <Badge variant="brand" size="sm">{__('Latest', 'jkd-toolkit')}</Badge>
                                )}
                                {count > 0 && (
                                  <span className="text-xs tabular-nums text-muted-foreground">
                                    {sprintf(_n('%d change', '%d changes', count, 'jkd-toolkit'), count)}
                                  </span>
                                )}
                                {version.date && (
                                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                                    {version.date}
                                  </span>
                                )}
                              </button>

                              {expanded && (
                                // One row per change type, ruled apart, so a release
                                // reads as sections rather than one grey run of text.
                                <div className="divide-y divide-border/70 border-t border-border">
                                  {groupEntries(version.entries).map(([type, items]) => (
                                    <div
                                      key={type}
                                      className="grid grid-cols-1 gap-2 px-4 py-3.5 @md/page:grid-cols-[8.5rem_1fr] @md/page:gap-4"
                                    >
                                      {/* Fixed label column keeps the change text
                                          aligned across short and long labels. */}
                                      <div>
                                        <ChangelogTypeBadge type={type} />
                                      </div>
                                      <ul className="m-0 min-w-0 list-none space-y-2 p-0">
                                        {items.map((desc, idx) => (
                                          <li key={idx} className="flex gap-2.5 text-sm leading-snug text-foreground">
                                            <span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                                            <span>{desc}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </Card>

                    {/* Bottom pager - full-width, centered (the top pager rides the
                        header row). */}
                    <ChangelogPagination
                      page={page}
                      totalPages={totalPages}
                      onChange={setPage}
                      className="justify-center"
                    />
                  </>
                )}
              </>
            )}
          </div>
        </TabsContent>

        {/* --- Rollback tab (Pro) --- */}
        {/* Two compact, self-explained cards - theme + Pro companion plugin.
            Names come from config (never hardcoded). No section header. */}
        <TabsContent value="rollback">
          {hasVersionControl ? (
            <LicenseGate feature="rollback">
              {envatoLimited ? (
                // Rollback is part of the update path, not a separate right -
                // Hub refuses the version list for this tier, so there is
                // nothing to render behind this screen.
                <EnvatoLimitScreen
                  title={__( 'Rollback is not included with an Envato license', 'jkd-toolkit' )}
                  description={__(
                    'Going back to an earlier version from here comes with a license bought directly from us. Older versions of your theme stay in your Envato downloads.',
                    'jkd-toolkit'
                  )}
                />
              ) : (
                <RollbackCard
                  themeLabel={themeLabel}
                  pluginLabel={pluginLabel}
                />
              )}
            </LicenseGate>
          ) : (
            <FeatureGate feature="rollback" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
