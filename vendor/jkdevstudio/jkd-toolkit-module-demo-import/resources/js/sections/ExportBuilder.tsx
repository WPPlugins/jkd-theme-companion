import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { __, _n, sprintf } from '@wordpress/i18n';
import { ChevronRight, CornerDownRight, Download, Loader2, Sparkles, Images, Ban, Info } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';
import { jkdToast } from '@/lib/toast';
import { slugToLabel } from '../PluginLogo';
import {
  useDemoExport,
  type MediaMode,
  type ExportContentType,
  type ExportPlugin,
  type ExportIntegration,
} from '../useDemoExport';

/**
 * Pack types this content builder can meaningfully produce. The labels are
 * resolved at RENDER (packTypeLabel), never here - calling __() at module-eval
 * time is a TDZ footgun in lazy chunks (it crashes the chunk on load).
 */
const PACK_TYPE_VALUES = ['demo', 'page'] as const;

function packTypeLabel(value: string): string {
  switch (value) {
    case 'demo': return __('Demo (full site)', 'jkd-toolkit');
    case 'page': return __('Page', 'jkd-toolkit');
    default:     return value;
  }
}

/**
 * One collapsible post-type group. In `singleSelect` mode (Page pack) only one
 * item may be picked, so the tri-state "select all" header checkbox is dropped.
 */
function TypeGroup({
  group,
  selected,
  onToggleItem,
  onToggleAll,
  singleSelect = false,
}: {
  group: ExportContentType;
  selected: Set<number>;
  onToggleItem: (id: number) => void;
  onToggleAll: (ids: number[], select: boolean) => void;
  singleSelect?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const ids = group.items.map((i) => i.id);
  // Shift-click selects a range: from the last item clicked in THIS group to
  // the one clicked now, all set to the clicked item's new state. The shift key
  // is read on the label's click (the checkbox's own change event carries none).
  const anchor = useRef<number | null>(null);
  const shift = useRef(false);

  const pick = (index: number) => {
    if (!singleSelect && shift.current && anchor.current !== null) {
      const [from, to] = [anchor.current, index].sort((a, b) => a - b);
      onToggleAll(ids.slice(from, to + 1), !selected.has(ids[index]));
    } else {
      onToggleItem(ids[index]);
    }
    anchor.current = index;
  };
  const selectedCount = ids.filter((id) => selected.has(id)).length;
  const allSelected = selectedCount === ids.length && ids.length > 0;
  const someSelected = selectedCount > 0 && !allSelected;

  return (
    <div className="jkd-slab rounded-lg bg-white">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        {!singleSelect && (
          <Checkbox
            checked={allSelected ? true : someSelected ? 'indeterminate' : false}
            onCheckedChange={(c) => onToggleAll(ids, c === true)}
            aria-label={sprintf(
              /* translators: %s: post type label */
              __('Select all %s', 'jkd-toolkit'),
              group.label
            )}
          />
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <ChevronRight
            size={15}
            className={cn(
              'shrink-0 text-muted-foreground transition-transform duration-200',
              open && 'rotate-90'
            )}
            aria-hidden
          />
          <span className="text-sm font-medium text-foreground">{group.label}</span>
          <span className="text-xs text-muted-foreground">
            {selectedCount > 0
              ? sprintf(
                  /* translators: 1: selected count, 2: total count */
                  __('%1$d / %2$d', 'jkd-toolkit'),
                  selectedCount,
                  ids.length
                )
              : sprintf(
                  _n('%d item', '%d items', ids.length, 'jkd-toolkit'),
                  ids.length
                )}
          </span>
        </button>
      </div>

      {open && (
        <div className="max-h-56 space-y-px overflow-y-auto border-t border-border px-3 py-1.5">
          {group.items.map((item, index) => {
            const isSelected = selected.has(item.id);
            return (
              <label
                key={item.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60"
                onClickCapture={(e) => (shift.current = e.shiftKey)}
                // Shift-click would otherwise select the label text in between.
                onMouseDown={(e) => e.shiftKey && e.preventDefault()}
              >
                <Checkbox checked={isSelected} onCheckedChange={() => pick(index)} />
                <span
                  className={cn(
                    'truncate text-sm',
                    isSelected ? 'font-medium text-foreground' : 'text-foreground/70'
                  )}
                >
                  {item.title}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Collapsible "Required plugins" group - mirrors TypeGroup. Lists the installed
 * wordpress.org plugins (active or not) and the registered JkdToolkit integrations as
 * two clearly separated checkbox lists, so the author marks the demo's deps.
 */
function RequirementsGroup({
  plugins,
  integrations,
  selectedPlugins,
  selectedIntegrations,
  onTogglePlugin,
  onToggleIntegration,
}: {
  plugins: ExportPlugin[];
  integrations: ExportIntegration[];
  selectedPlugins: Set<string>;
  selectedIntegrations: Set<string>;
  onTogglePlugin: (slug: string) => void;
  onToggleIntegration: (slug: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const count = selectedPlugins.size + selectedIntegrations.size;
  const total = plugins.length + integrations.length;

  return (
    <div className="jkd-slab rounded-lg bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
      >
        <ChevronRight
          size={15}
          className={cn(
            'shrink-0 text-muted-foreground transition-transform duration-200',
            open && 'rotate-90'
          )}
          aria-hidden
        />
        <span className="flex-1 text-sm font-medium text-foreground">
          {__('Required plugins', 'jkd-toolkit')}
        </span>
        <span className="text-xs text-muted-foreground">
          {count > 0
            ? sprintf(/* translators: 1: selected, 2: total */ __('%1$d / %2$d', 'jkd-toolkit'), count, total)
            : sprintf(_n('%d available', '%d available', total, 'jkd-toolkit'), total)}
        </span>
      </button>

      {open && (
        <div className="max-h-56 space-y-2 overflow-y-auto border-t border-border px-3 py-2">
          {plugins.length > 0 && (
            <div className="space-y-px">
              <p className="px-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {__('Plugins', 'jkd-toolkit')}
              </p>
              {plugins.map((p) => {
                const isSelected = selectedPlugins.has(p.slug);
                return (
                  <label
                    key={p.slug}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60"
                  >
                    <Checkbox checked={isSelected} onCheckedChange={() => onTogglePlugin(p.slug)} />
                    <span className={cn('min-w-0 flex-1 truncate text-sm', isSelected ? 'font-medium text-foreground' : 'text-foreground/70')}>
                      {p.name}
                    </span>
                    {p.source === 'external' && (
                      <Badge variant="secondary" size="sm" className="shrink-0">
                        {__('Manual install', 'jkd-toolkit')}
                      </Badge>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          {integrations.length > 0 && (
            <div className="space-y-px">
              <p className="px-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {__('Integrations', 'jkd-toolkit')}
              </p>
              {integrations.map((i) => {
                const isSelected = selectedIntegrations.has(i.slug);
                return (
                  <div key={i.slug}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60">
                      <Checkbox checked={isSelected} onCheckedChange={() => onToggleIntegration(i.slug)} />
                      <span className={cn('truncate text-sm', isSelected ? 'font-medium text-foreground' : 'text-foreground/70')}>
                        {i.name}
                      </span>
                    </label>
                    {/* The plugins the integration needs, under it and without a
                        checkbox: they are not a second decision. Ticking the
                        integration requires them too, and the import installs
                        them with it. Shown so that is visible here, rather than
                        at activation time on the target site. */}
                    {i.requires.map((dep) => (
                      <div
                        key={dep.slug}
                        className="flex items-center gap-2.5 py-0.5 pl-[34px] pr-2 text-xs text-muted-foreground"
                      >
                        <CornerDownRight size={12} className="shrink-0 opacity-60" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{dep.name}</span>
                        <span className="shrink-0">{__('Required', 'jkd-toolkit')}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          <p className="px-2 pb-1 text-xs text-muted-foreground">
            {__('Only plugins from WordPress.org can be required. Custom plugins are not listed. Integrations are the ones set up for your theme.', 'jkd-toolkit')}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Export Builder - hand-pick site content (posts / pages / any CPT), choose how
 * much media to ship, optionally fold in content settings, and download a
 * validated, typed JSON pack the Import detector recognises.
 */
export function ExportBuilder() {
  const { contentQuery, buildMutation } = useDemoExport();

  const [packType, setPackType] = useState<string>('demo');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [media, setMedia] = useState<MediaMode>('all');
  const [includeSettings, setIncludeSettings] = useState(false);
  const [includeWidgets, setIncludeWidgets] = useState(false);
  const [includeThemeOptions, setIncludeThemeOptions] = useState(false);
  const [includeCustomizer, setIncludeCustomizer] = useState(false);
  const [includeMenus, setIncludeMenus] = useState(false);
  const [includeTemplates, setIncludeTemplates] = useState(false);
  const [includeFonts, setIncludeFonts] = useState(false);
  const [reqPlugins, setReqPlugins] = useState<Set<string>>(new Set());
  const [reqIntegrations, setReqIntegrations] = useState<Set<string>>(new Set());

  const data = contentQuery.data;

  // A "Page" pack is a single page, so it restricts selection to one item and
  // only exposes the pages list (no other post types).
  const singleSelect = packType === 'page';

  const handlePackTypeChange = (value: string) => {
    setPackType(value);
    setSelected(new Set()); // selection rules differ per pack type - start clean

    // A Page pack carries only content and media - clear every global option so
    // switching back doesn't quietly resurface a stale choice.
    if (value === 'page') {
      setIncludeSettings(false);
      setIncludeWidgets(false);
      setIncludeThemeOptions(false);
      setIncludeCustomizer(false);
      setIncludeMenus(false);
      setIncludeTemplates(false);
      setIncludeFonts(false);
      setReqPlugins(new Set());
      setReqIntegrations(new Set());
      if (media === 'all') setMedia('used');
    }
  };

  const visibleTypes = useMemo(() => {
    const types = data?.types ?? [];
    return singleSelect ? types.filter((g) => g.type === 'page') : types;
  }, [data, singleSelect]);

  const toggleItem = (id: number) =>
    setSelected((prev) => {
      if (singleSelect) {
        // Radio semantics: pick exactly one, click again to clear.
        return prev.has(id) ? new Set() : new Set([id]);
      }
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = (ids: number[], select: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (select ? next.add(id) : next.delete(id)));
      return next;
    });

  const toggleReqPlugin = (slug: string) =>
    setReqPlugins((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  const toggleReqIntegration = (slug: string) =>
    setReqIntegrations((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  const totalItems = useMemo(
    () => (data?.types ?? []).reduce((n, g) => n + g.items.length, 0),
    [data]
  );

  const onBuild = () => {
    buildMutation.mutate(
      {
        type: packType,
        post_ids: [...selected],
        media,
        settings: includeSettings,
        widgets: includeWidgets,
        theme_options: includeThemeOptions,
        customizer: includeCustomizer,
        menus: includeMenus,
        templates: includeTemplates,
        fonts: includeFonts,
        required_plugins: [...reqPlugins],
        required_integrations: [...reqIntegrations],
      },
      {
        onSuccess: (result) => {
          jkdToast({
            type: 'success',
            message: sprintf(
              /* translators: 1: post count, 2: media count */
              __('Pack built: %1$d items, %2$d media files.', 'jkd-toolkit'),
              result.counts.posts,
              result.counts.media
            ),
          });
          // A requirement can vanish between picking it and building the pack (a
          // plugin gets deactivated, an integration turned off) - say which ones
          // were left out rather than silently shipping a shorter list.
          if (result.dropped.length > 0) {
            jkdToast({
              type: 'warning',
              title: __('Some plugins were left out of the pack', 'jkd-toolkit'),
              message: result.dropped.map(slugToLabel).join(', '),
            });
          }
        },
        onError: (err) =>
          jkdToast({
            type: 'error',
            message: err instanceof Error ? err.message : __('Export failed.', 'jkd-toolkit'),
          }),
      }
    );
  };

  if (contentQuery.isLoading) {
    return (
      <div className="max-w-card-action space-y-3">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-40 rounded-lg" />
      </div>
    );
  }

  if (contentQuery.isError) {
    return (
      <div className="max-w-card-action">
        <ErrorState
          message={
            contentQuery.error instanceof Error
              ? contentQuery.error.message
              : __('Could not load exportable content.', 'jkd-toolkit')
          }
          onRetry={() => contentQuery.refetch()}
        />
      </div>
    );
  }

  if (!data || totalItems === 0) {
    return (
      <EmptyState
        description={__('This site has no content to export yet.', 'jkd-toolkit')}
      />
    );
  }

  return (
    <Card className="max-w-card-action">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download size={20} />
          {__('Export builder', 'jkd-toolkit')}
        </CardTitle>
        <CardDescription>
          {__('Pick what to include, then build a portable pack. Your content is copied exactly as it is.', 'jkd-toolkit')}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Scope notice - this builder produces NEW standalone demo packs, not a
            settings/site transfer. Point consumer-side migrations at Dashboard > Tools. */}
        <Alert variant="warning">
          <Info className="size-4" aria-hidden />
          <AlertDescription>
            {__('This builder makes new demo packs. To move your settings between sites, use the', 'jkd-toolkit')}{' '}
            <Link to="/tools" className="font-medium underline underline-offset-2">
              {__('Tools tab on the dashboard.', 'jkd-toolkit')}
            </Link>
          </AlertDescription>
        </Alert>

        {/* Pack type */}
        <div className="space-y-1.5">
          <Label>{__('Pack type', 'jkd-toolkit')}</Label>
          <Select value={packType} onValueChange={handlePackTypeChange}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PACK_TYPE_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {packTypeLabel(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Content selection */}
        <div className="space-y-2">
          <Label>{singleSelect ? __('Page', 'jkd-toolkit') : __('Content', 'jkd-toolkit')}</Label>
          <div className="space-y-2">
            {visibleTypes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-muted-foreground/25 px-3 py-4 text-sm text-muted-foreground">
                {__('This site has no pages to export yet.', 'jkd-toolkit')}
              </p>
            ) : (
              visibleTypes.map((group) => (
                <TypeGroup
                  key={group.type}
                  group={group}
                  selected={selected}
                  onToggleItem={toggleItem}
                  onToggleAll={toggleAll}
                  singleSelect={singleSelect}
                />
              ))
            )}
            {!singleSelect && visibleTypes.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {__('Hold Shift and click to select a range.', 'jkd-toolkit')}
              </p>
            )}
          </div>
        </div>

        <Separator />

        {/* Media mode */}
        <div className="space-y-1.5">
          <Label>{__('Media', 'jkd-toolkit')}</Label>
          <ToggleGroup
            type="single"
            value={media}
            onValueChange={(v) => v && setMedia(v as MediaMode)}
            className="justify-start"
          >
            {/* The whole library is site data - a Page pack never carries it. */}
            {!singleSelect && (
              <ToggleGroupItem value="all" className="gap-1.5">
                <Images size={14} aria-hidden />
                {__('All media', 'jkd-toolkit')}
              </ToggleGroupItem>
            )}
            <ToggleGroupItem value="used" className="gap-1.5">
              <Sparkles size={14} aria-hidden />
              {__('Only used', 'jkd-toolkit')}
            </ToggleGroupItem>
            <ToggleGroupItem value="none" className="gap-1.5">
              <Ban size={14} aria-hidden />
              {__('None', 'jkd-toolkit')}
            </ToggleGroupItem>
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">
            {media === 'used'
              ? __('Only the media used by the content you picked.', 'jkd-toolkit')
              : media === 'all'
                ? sprintf(
                    /* translators: %d: total media count */
                    _n('Includes all %d media file in your library.', 'Includes all %d media files in your library.', data.media_total, 'jkd-toolkit'),
                    data.media_total
                  )
                : __('No media is included in the pack.', 'jkd-toolkit')}
          </p>
        </div>

        {/* Settings - a Page pack carries only content and media, so this and
            every block below it are hidden (and never sent) for that pack type. */}
        {!singleSelect && data.has_settings && (
          <label className="flex cursor-pointer items-start gap-2.5">
            <Checkbox
              checked={includeSettings}
              onCheckedChange={(c) => setIncludeSettings(c === true)}
              className="mt-0.5"
            />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium text-foreground">
                {__('Include content site settings', 'jkd-toolkit')}
              </span>
              <span className="block text-xs text-muted-foreground">
                {__('Reading / front-page settings only. Site identity, URLs, and permalinks are never exported.', 'jkd-toolkit')}
              </span>
            </span>
          </label>
        )}

        {/* Site data - standalone blocks, each independently selectable. They can
            ship with or without content (export just Theme Options, for example). */}
        {!singleSelect &&
          (data.has_widgets ||
            data.has_theme_options ||
            data.has_customizer ||
            data.has_fonts ||
            data.has_menus ||
            data.has_templates) && (
          <div className="space-y-2">
            <Label>{__('Site data', 'jkd-toolkit')}</Label>
            {data.has_widgets && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  checked={includeWidgets}
                  onCheckedChange={(c) => setIncludeWidgets(c === true)}
                  className="mt-0.5"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {__('Widget Areas', 'jkd-toolkit')}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {sprintf(
                      _n('%d block-widget area and its widgets.', '%d block-widget areas and their widgets.', data.widget_count, 'jkd-toolkit'),
                      data.widget_count
                    )}
                  </span>
                </span>
              </label>
            )}
            {data.has_theme_options && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  checked={includeThemeOptions}
                  onCheckedChange={(c) => setIncludeThemeOptions(c === true)}
                  className="mt-0.5"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {__('Theme Options', 'jkd-toolkit')}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {__("The theme's functional options (separate from the Customizer).", 'jkd-toolkit')}
                  </span>
                </span>
              </label>
            )}
            {data.has_fonts && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  checked={includeFonts}
                  onCheckedChange={(c) => setIncludeFonts(c === true)}
                  className="mt-0.5"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {__('Whole font library', 'jkd-toolkit')}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {__(
                      'Fonts picked in the settings are always included. Tick this to add every other font in the library too.',
                      'jkd-toolkit'
                    )}
                  </span>
                </span>
              </label>
            )}
            {data.has_customizer && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  checked={includeCustomizer}
                  onCheckedChange={(c) => setIncludeCustomizer(c === true)}
                  className="mt-0.5"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {__('Customizer Settings', 'jkd-toolkit')}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {__(
                      'Colors, typography and other Customizer styles, plus the logo and menu locations.',
                      'jkd-toolkit'
                    )}
                  </span>
                </span>
              </label>
            )}
            {data.has_menus && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  checked={includeMenus}
                  onCheckedChange={(c) => setIncludeMenus(c === true)}
                  className="mt-0.5"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {__('Navigation Menus', 'jkd-toolkit')}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {sprintf(
                      /* translators: %d: number of navigation menus. */
                      _n(
                        '%d menu and every item in it. Links to imported pages follow them.',
                        '%d menus and every item in them. Links to imported pages follow them.',
                        data.menu_count,
                        'jkd-toolkit'
                      ),
                      data.menu_count
                    )}
                  </span>
                </span>
              </label>
            )}
            {data.has_templates && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox
                  checked={includeTemplates}
                  onCheckedChange={(c) => setIncludeTemplates(c === true)}
                  className="mt-0.5"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {__('Site Templates & Styles', 'jkd-toolkit')}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {sprintf(
                      /* translators: %d: number of templates, template parts, patterns and style records. */
                      _n(
                        '%d template, template part, synced pattern or Styles record.',
                        '%d templates, template parts, synced patterns and Styles records.',
                        data.template_count,
                        'jkd-toolkit'
                      ),
                      data.template_count
                    )}
                  </span>
                </span>
              </label>
            )}
          </div>
        )}

        {/* Required plugins + integrations - recorded in the pack so the import
            preflight knows what the demo depends on. A Page pack never carries
            requirements. */}
        {!singleSelect && (data.plugins.length > 0 || data.integrations.length > 0) && (
          <div className="space-y-2">
            <Label>{__('Requirements', 'jkd-toolkit')}</Label>
            <RequirementsGroup
              plugins={data.plugins}
              integrations={data.integrations}
              selectedPlugins={reqPlugins}
              selectedIntegrations={reqIntegrations}
              onTogglePlugin={toggleReqPlugin}
              onToggleIntegration={toggleReqIntegration}
            />
          </div>
        )}

        {/* Full-width export action - no selected-count footer, no divider rule. */}
        <Button
          variant="primary"
          className="w-full"
          onClick={onBuild}
          disabled={
            (selected.size === 0 && !includeWidgets && !includeThemeOptions && !includeCustomizer && !includeFonts) ||
            buildMutation.isPending
          }
        >
          {buildMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          {__('Build & download', 'jkd-toolkit')}
        </Button>
      </CardContent>
    </Card>
  );
}
