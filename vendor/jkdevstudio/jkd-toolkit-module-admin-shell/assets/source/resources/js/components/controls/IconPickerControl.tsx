import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import {
  formatIconValue,
  getIconPacks,
  getPack,
  listIcons,
  parseIconValue,
  type IconPack,
} from '../../lib/iconPacks';
import { cn } from '../../lib/utils';

// A large font/svg pack ships thousands of icons; mounting them all at once
// jams the render. Paint a fixed window and grow it as the user scrolls near
// the bottom - search still filters the full list, so nothing is unreachable.
const ICON_PAGE_SIZE = 120;

interface IconPickerControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

function resolveAllowedPackIds(extra: Record<string, unknown>, all: IconPack[]): string[] {
  const raw = extra.pack;
  if (typeof raw === 'string' && raw !== '') return [raw];
  if (Array.isArray(raw)) return raw.map((p) => String(p)).filter(Boolean);
  return all.map((p) => p.id);
}

export function IconPickerControl({ value, onChange, control }: IconPickerControlProps) {
  const allPacks = useMemo(() => getIconPacks(), []);
  const allowedIds = useMemo(
    () => resolveAllowedPackIds(control.extra, allPacks),
    [control.extra, allPacks],
  );
  const allowedPacks = useMemo(
    () => allPacks.filter((p) => allowedIds.includes(p.id)),
    [allPacks, allowedIds],
  );

  const defaultPack = allowedPacks[0]?.id ?? '';
  const parsed = parseIconValue(value, defaultPack);
  const [open, setOpen] = useState(false);
  const [activePackId, setActivePackId] = useState<string>(parsed?.pack ?? defaultPack);
  const [query, setQuery] = useState('');

  const activePack = getPack(activePackId);
  const allIcons = useMemo(() => listIcons(activePackId), [activePackId]);
  const filteredIcons = useMemo(() => {
    if (query === '') return allIcons;
    const q = query.toLowerCase();
    return allIcons.filter((id) => id.toLowerCase().includes(q));
  }, [allIcons, query]);

  const [visibleCount, setVisibleCount] = useState(ICON_PAGE_SIZE);
  // Reset the window whenever the result set changes (new search or pack).
  useEffect(() => {
    setVisibleCount(ICON_PAGE_SIZE);
  }, [query, activePackId]);
  const visibleIcons = useMemo(
    () => filteredIcons.slice(0, visibleCount),
    [filteredIcons, visibleCount],
  );

  const handleGridScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (visibleCount >= filteredIcons.length) return;
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 200) {
      setVisibleCount((n) => n + ICON_PAGE_SIZE);
    }
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery('');
    if (next) setActivePackId(parsed?.pack ?? defaultPack);
  };

  const select = (iconId: string) => {
    onChange(formatIconValue(activePackId, iconId));
    handleOpenChange(false);
  };

  const clear = () => onChange('');

  const renderIcon = (packId: string, iconId: string, size = 16) => {
    const pack = getPack(packId);
    if (!pack || !pack.icons) return null;
    // Font pack: a glyph from the class template (`ti ti-{id}`). The font stylesheet
    // is enqueued in admin by the framework (IconPackRegistry::enqueueJkdToolkitAdminFonts).
    if (pack.type === 'font') {
      if (!(iconId in pack.icons)) return null;
      const className = (pack.classTemplate ?? '').replace(/\{id\}/g, iconId);
      return (
        <i
          aria-hidden
          className={cn('inline-flex not-italic leading-none', className)}
          style={{ fontSize: size }}
        />
      );
    }
    const svg = pack.icons[iconId];
    if (!svg) return null;
    // Custom pack SVG strings come from theme PHP - themes are responsible for trusted markup.
    return (
      <span
        className="inline-flex"
        style={{ width: size, height: size }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger
          // Mirror SelectTrigger exactly so the icon picker reads as a standard
          // full-width Theme Options input: same slab, same height, same accent
          // edge on focus/open.
          className={cn(
            'jkd-slab jkd-slab-lift flex h-[35px] w-full items-center justify-between gap-1.5 rounded-lg bg-transparent px-3 text-sm whitespace-nowrap outline-none select-none',
            'focus-visible:[--slab-edge:var(--edge-focus)] data-[state=open]:[--slab-edge:var(--edge-focus)]',
          )}
          aria-label="Pick an icon"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
              {parsed ? (
                renderIcon(parsed.pack, parsed.icon, 18)
              ) : (
                <Search size={15} className="text-muted-foreground" />
              )}
            </span>
            <span className={cn('truncate', parsed ? 'text-foreground' : 'text-muted-foreground')}>
              {parsed ? parsed.icon : 'Pick an icon'}
            </span>
          </span>
          <ChevronDown size={16} className="shrink-0 text-muted-foreground opacity-70" />
        </DialogTrigger>

        <DialogContent className="gap-0 p-0 sm:max-w-md [&_[data-slot=dialog-close]]:top-[7px]">
          <DialogHeader className="border-b px-4 py-3">
            <DialogTitle>Pick an icon</DialogTitle>
            <DialogDescription className="sr-only">
              Browse and search icons. Select one to apply it to the control.
            </DialogDescription>
          </DialogHeader>

          {allowedPacks.length > 1 && (
            <div className="flex items-center gap-1 overflow-x-auto border-b px-4 py-2.5">
              {allowedPacks.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setActivePackId(pack.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                    activePackId === pack.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {pack.name}
                </button>
              ))}
            </div>
          )}

          <div className="border-b px-4 py-3">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${activePack?.name ?? activePackId}...`}
                autoFocus
                className="pl-9"
              />
            </div>
          </div>

          <div className="max-h-[300px] overflow-y-auto p-3" onScroll={handleGridScroll}>
            {filteredIcons.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No icons match &ldquo;{query}&rdquo;
              </div>
            ) : (
              <div className="grid grid-cols-8 gap-1.5">
                {visibleIcons.map((iconId) => {
                  const isSelected = parsed?.pack === activePackId && parsed?.icon === iconId;
                  return (
                    <button
                      key={iconId}
                      type="button"
                      onClick={() => select(iconId)}
                      title={iconId}
                      className={cn(
                        'inline-flex aspect-square items-center justify-center rounded-lg text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {renderIcon(activePackId, iconId, 17)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {parsed && (
        <Button
          variant="ghost"
          size="icon"
          onClick={clear}
          aria-label="Clear icon"
          className="bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
        >
          <X size={16} />
        </Button>
      )}
    </div>
  );
}
