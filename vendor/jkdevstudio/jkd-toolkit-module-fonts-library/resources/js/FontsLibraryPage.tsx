import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SquarePen, Trash2, Type, X } from 'lucide-react';
import { jkdToast } from '@/lib/toast';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
  useFontsLibrary,
  useRemoveFromLibrary,
  useUpdateLibraryEntry,
} from './useFonts';
import type { FontAxes, FontLibraryItem, FontVariantItem } from './useFonts';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { OverlayModal } from '@/components/ui/overlay-modal';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useFontPreview } from '@/lib/useFontPreview';
import { sourceBadgeClass } from './sourceBadge';
import { cn } from '@/lib/utils';

// Axis tags as the words a theme user knows. An unlisted tag falls back to its
// own tag - a family carrying one is rare, and inventing a name would be worse.
const AXIS_LABELS: Record<string, string> = {
  wght: 'weight',
  wdth: 'width',
  opsz: 'optical size',
  slnt: 'slant',
};

function axisSummary(axes: FontAxes): string {
  return Object.entries(axes)
    .map(([tag, [min, max]]) => `${AXIS_LABELS[tag] ?? tag} ${min}-${max}`)
    .join(', ');
}

function variantLabel(v: FontVariantItem): string {
  return v.style === 'italic' ? `${v.weight} Italic` : String(v.weight);
}

function variantKey(v: FontVariantItem): string {
  return v.style === 'italic' ? `${v.weight}italic` : String(v.weight);
}

// A unified toggle chip - a fully-rounded 20px pill matching our Badge geometry.
// Inactive = secondary fill; active = neutral foreground fill (NOT the theme
// accent) with light text, so it reads like a title rather than a brand chip.
function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-5 items-center rounded-full px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        active
          ? 'bg-foreground text-background'
          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      )}
    >
      {children}
    </button>
  );
}

// Edit modal - toggle variants/subsets that get loaded for the family. Shares
// the toolkit OverlayModal shell (same overlay/blur/animation/close-X as the
// Search and What's New modals).

interface EditModalProps {
  item: FontLibraryItem;
  saving: boolean;
  onClose: () => void;
  onSave: (variants: string[], subsets: string[], variable: boolean) => void;
}

function EditModal({ item, saving, onClose, onSave }: EditModalProps) {
  // item.variants / item.subsets are the FULL available set; the stored
  // selection ([] = all active) decides which chips start active. Excluded
  // entries stay rendered as inactive chips so they can be re-enabled.
  const allVariantKeys = item.variants.map(variantKey);
  const [selectedVariants, setSelectedVariants] = useState<string[]>(
    item.selected_variants.length ? item.selected_variants : allVariantKeys,
  );
  const [selectedSubsets, setSelectedSubsets] = useState<string[]>(
    item.selected_subsets.length ? item.selected_subsets : item.subsets,
  );
  const [variable, setVariable] = useState(item.variable);
  const axes = axisSummary(item.axes ?? {});

  const toggleIn = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const noneSelected = selectedVariants.length === 0;

  return (
    <OverlayModal
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
      ariaLabel={sprintf(__('Edit %s', 'jkd-toolkit'), item.family)}
      align="center"
      panelClassName="flex max-h-[80vh] max-w-lg flex-col"
    >
      <div className="flex flex-shrink-0 items-center gap-2.5 border-b border-border px-5 py-3">
        <Type size={18} aria-hidden />
        <h2 className="text-base font-medium leading-none text-foreground">
          {__('Edit', 'jkd-toolkit')}{' '}
          <span style={{ fontFamily: `'${item.family}', sans-serif` }}>{item.family}</span>
        </h2>
        <button
          type="button"
          aria-label={__('Close', 'jkd-toolkit')}
          onClick={onClose}
          disabled={saving}
          className="ml-auto -mr-1.5 flex size-7 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 text-muted-foreground shadow-none outline-none transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <p className="text-xs text-muted-foreground">
          {__('Choose which variants and subsets load on your site for this family.', 'jkd-toolkit')}
        </p>

        {axes !== '' && (
          <div className="flex items-start gap-4 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
            <div className="min-w-0 flex-1">
              <Label htmlFor="jkd-font-variable" className="block leading-snug">
                {__('Variable font', 'jkd-toolkit')}
              </Label>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {__('Loads one file that covers the ranges below, instead of a separate file per weight.', 'jkd-toolkit')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {sprintf(__('Ranges: %s.', 'jkd-toolkit'), axes)}
              </p>
            </div>
            <Switch
              id="jkd-font-variable"
              checked={variable}
              onCheckedChange={setVariable}
            />
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-medium text-foreground">
            {sprintf(__('Variants (%1$d/%2$d)', 'jkd-toolkit'), selectedVariants.length, item.variants.length)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {item.variants.map((v) => {
              const key = variantKey(v);
              return (
                <Chip
                  key={key}
                  active={selectedVariants.includes(key)}
                  onClick={() => setSelectedVariants((prev) => toggleIn(prev, key))}
                >
                  {variantLabel(v)}
                </Chip>
              );
            })}
          </div>
          {noneSelected && (
            <p className="mt-2 text-xs text-amber-600">
              {__('Select at least one variant.', 'jkd-toolkit')}
            </p>
          )}
        </div>

        {item.subsets.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">
              {sprintf(__('Subsets (%1$d/%2$d)', 'jkd-toolkit'), selectedSubsets.length, item.subsets.length)}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {item.subsets.map((s) => (
                <Chip
                  key={s}
                  active={selectedSubsets.includes(s)}
                  onClick={() => setSelectedSubsets((prev) => toggleIn(prev, s))}
                >
                  {s}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-shrink-0 justify-end gap-2 border-t border-border px-5 py-3">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
          {__('Cancel', 'jkd-toolkit')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => onSave(selectedVariants, selectedSubsets, variable)}
          loading={saving}
          loadingText={__('Saving', 'jkd-toolkit')}
          disabled={noneSelected}
        >
          {__('Save changes', 'jkd-toolkit')}
        </Button>
      </div>
    </OverlayModal>
  );
}

function LibraryRowSkeleton() {
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-4">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-64" />
        </div>
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="size-8 rounded-lg" />
      </CardContent>
    </Card>
  );
}

// Exit-animation duration (ms) - keep in sync with the row's `duration-300`.
const REMOVE_ANIM_MS = 300;

export default function FontsLibraryPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useFontsLibrary();
  const remove = useRemoveFromLibrary();
  const update = useUpdateLibraryEntry();
  const [editItem, setEditItem] = useState<FontLibraryItem | null>(null);
  // Slugs currently playing their exit animation (optimistic removal). The row
  // stays mounted until the animation finishes / the server confirms.
  const [exitingSlugs, setExitingSlugs] = useState<Set<string>>(() => new Set());

  useFontPreview(data?.items ?? []);

  if (isLoading) {
    return (
      <div className="space-y-2">
        <LibraryRowSkeleton />
        <LibraryRowSkeleton />
        <LibraryRowSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : __('Failed to load font library.', 'jkd-toolkit')}
        onRetry={() => refetch()}
      />
    );
  }

  const items = data?.items ?? [];

  if (items.length === 0) {
    return (
      <EmptyState
        description={__('Your library is empty - add fonts from the Catalog or upload custom files.', 'jkd-toolkit')}
      />
    );
  }

  const handleRemove = (item: FontLibraryItem) => {
    const ok = window.confirm(
      sprintf(
        __('Remove "%s" from your library? Anywhere it is used will switch back to the default font.', 'jkd-toolkit'),
        item.family,
      ),
    );
    if (!ok) return;

    const slug = item.slug;
    // Optimistic: play the exit animation on the frontend right away; the
    // server-side delete runs in the background. The row is dropped from the
    // cache once the animation has had time to finish (on success), or restored
    // if the request fails.
    setExitingSlugs((prev) => new Set(prev).add(slug));

    remove.mutate(slug, {
      onSuccess: () => {
        window.setTimeout(() => {
          qc.setQueryData<{ items: FontLibraryItem[] }>(['fonts', 'library'], (old) =>
            old ? { ...old, items: old.items.filter((i) => i.slug !== slug) } : old,
          );
        }, REMOVE_ANIM_MS);
        qc.invalidateQueries({ queryKey: ['onboarding'] });
        jkdToast({ type: 'success', message: sprintf(__('%s removed.', 'jkd-toolkit'), item.family) });
      },
      onError: (e) => {
        // Roll the animation back - the row stays.
        setExitingSlugs((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
        jkdToast({
          type: 'error',
          message: e instanceof Error ? e.message : sprintf(__('Could not remove %s.', 'jkd-toolkit'), item.family),
        });
      },
    });
  };

  const handleSave = (variants: string[], subsets: string[], variable: boolean) => {
    if (!editItem) return;
    update.mutate(
      { slug: editItem.slug, variants, subsets, variable },
      {
        onSuccess: () => {
          jkdToast({ type: 'success', message: sprintf(__('Changes saved for %s.', 'jkd-toolkit'), editItem.family) });
          setEditItem(null);
        },
        onError: (e) =>
          jkdToast({ type: 'error', message: e instanceof Error ? e.message : __('Could not save changes.', 'jkd-toolkit') }),
      },
    );
  };

  return (
    <TooltipProvider>
      <div>
        {items.map((item) => {
          const isRemoving = exitingSlugs.has(item.slug);
          // [] selection means every available variant/subset is active.
          const activeVariants = item.selected_variants.length || item.variants.length;
          const activeSubsets = item.selected_subsets.length || item.subsets.length;
          return (
            <div
              key={item.slug}
              className={cn(
                // overflow-hidden only while collapsing - otherwise it clips the
                // Card's slab edge (a box-shadow), flattening the row.
                'transition-all duration-300 ease-out',
                isRemoving ? 'mb-0 max-h-0 scale-95 overflow-hidden opacity-0' : 'mb-3 max-h-40 last:mb-0',
              )}
            >
            <Card size="sm">
              <CardContent className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-base font-semibold leading-tight text-foreground"
                    style={{ fontFamily: `'${item.family}', sans-serif` }}
                  >
                    {item.family}
                  </p>
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    <Badge size="sm" className={cn('capitalize', sourceBadgeClass(item.source))}>
                      {item.source}
                    </Badge>
                    {item.available ? (
                      <>
                        <span className="text-xs text-muted-foreground">
                          {sprintf(
                            _n('%d variant', '%d variants', activeVariants, 'jkd-toolkit'),
                            activeVariants,
                          )}
                        </span>
                        {item.subsets.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {'- '}
                            {sprintf(
                              _n('%d subset', '%d subsets', activeSubsets, 'jkd-toolkit'),
                              activeSubsets,
                            )}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <Badge size="sm" variant="warning">
                          {__('Unavailable', 'jkd-toolkit')}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {item.source === 'typekit'
                            ? __('Requires an active Typekit kit on this site.', 'jkd-toolkit')
                            : __('Not available in the current catalog.', 'jkd-toolkit')}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:bg-secondary hover:text-foreground"
                        onClick={() => setEditItem(item)}
                        disabled={isRemoving || !item.available}
                        aria-label={__('Edit', 'jkd-toolkit')}
                      >
                        <SquarePen size={15} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{__('Edit', 'jkd-toolkit')}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleRemove(item)}
                        loading={isRemoving}
                        aria-label={__('Remove', 'jkd-toolkit')}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{__('Remove', 'jkd-toolkit')}</TooltipContent>
                  </Tooltip>
                </div>
              </CardContent>
            </Card>
            </div>
          );
        })}
      </div>

      {editItem && (
        <EditModal
          item={editItem}
          saving={update.isPending}
          onClose={() => {
            if (!update.isPending) setEditItem(null);
          }}
          onSave={handleSave}
        />
      )}
    </TooltipProvider>
  );
}
