import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { apiFetchData } from '../../api/client';
import { disabledChoiceValues } from './shared/DisabledChoiceNotice';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import { cn, decodeEntities } from '../../lib/utils';

interface Select2ControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

interface Option {
  value: string;
  label: string;
  /** Optional trusted left-of-label HTML/SVG supplied by the theme's callback. */
  icon?: string;
}

/**
 * Searchable dropdown (SELECT2-equivalent). One control type, two modes gated on
 * `extra.multiple`:
 *   - false (default) - single choice, stored as a string ('' when unset).
 *   - true            - multiple choices, stored as an ordered list<string>.
 *
 * Options come from ONE of:
 *   - a bounded set shipped in `control.choices` (static or `choices_callback`),
 *     filtered client-side; or
 *   - AJAX remote search (`extra.remote`), where matches are fetched on demand
 *     from `/theme-options/select2/search` and selected-value labels from
 *     `/theme-options/select2/resolve` - for unbounded sets like posts.
 */
export function Select2Control({ value, onChange, control }: Select2ControlProps) {
  const multiple = Boolean(control.extra?.multiple);
  const remote = Boolean(control.extra?.remote);
  const searchable = remote || control.extra?.searchable !== false;
  const placeholder =
    typeof control.extra?.placeholder === 'string'
      ? control.extra.placeholder
      : __( 'Select...', 'jkd-toolkit' );

  const max =
    typeof control.extra?.max === 'number' ? control.extra.max : Number.POSITIVE_INFINITY;
  const min = typeof control.extra?.min === 'number' ? control.extra.min : 0;
  const limit = typeof control.extra?.limit === 'number' ? control.extra.limit : 30;
  const minChars = typeof control.extra?.min_chars === 'number' ? control.extra.min_chars : 0;

  const disabledValues = useMemo(() => disabledChoiceValues(control), [control]);

  const entries = useMemo(() => Object.entries(control.choices), [control.choices]);
  const choiceKeys = useMemo(() => entries.map(([k]) => k), [entries]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  // Accumulated {value -> label} and {value -> icon} for remote options (search
  // results + resolved selected values), so chips and rows can label/icon opaque keys.
  const [labelMap, setLabelMap] = useState<Record<string, string>>({});
  const [iconMap, setIconMap] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);

  const mergeLabels = (options: Option[]) => {
    setLabelMap((prev) => {
      const next = { ...prev };
      for (const o of options) next[o.value] = o.label;
      return next;
    });
    setIconMap((prev) => {
      const next = { ...prev };
      for (const o of options) if (o.icon) next[o.value] = o.icon;
      return next;
    });
  };

  // Normalize the incoming value. Remote values are opaque keys (not in choices),
  // so only static-mode values are filtered against the known choice keys.
  const selected: string[] = multiple
    ? Array.isArray(value)
      ? (value as unknown[]).filter(
          (v): v is string => typeof v === 'string' && (remote || choiceKeys.includes(v)),
        )
      : []
    : typeof value === 'string' && value !== '' && (remote || choiceKeys.includes(value))
      ? [value]
      : [];
  const selectedSet = new Set(selected);

  const labelFor = (key: string): string =>
    decodeEntities(control.choices[key] ?? labelMap[key] ?? key);
  const iconFor = (key: string): string | undefined => control.choice_icons?.[key] ?? iconMap[key];

  // Resolve labels for the initially-selected values (remote only), once.
  const resolvedRef = useRef(false);
  useEffect(() => {
    if (!remote || resolvedRef.current || selected.length === 0) return;
    resolvedRef.current = true;
    let cancelled = false;
    apiFetchData<{ options: Option[] }>('theme-options/select2/resolve', {
      method: 'POST',
      body: JSON.stringify({ control: control.id, values: selected }),
    })
      .then((res) => {
        if (!cancelled) mergeLabels(res.options);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote, control.id]);

  // Debounced remote search while the popover is open.
  useEffect(() => {
    if (!remote || !open) return;
    if (query.length < minChars) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      apiFetchData<{ options: Option[] }>(
        `theme-options/select2/search?control=${encodeURIComponent(control.id)}&q=${encodeURIComponent(query)}&limit=${limit}`,
      )
        .then((res) => {
          if (cancelled) return;
          mergeLabels(res.options);
          setResults(res.options);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote, open, query, control.id, limit, minChars]);

  const staticFiltered = useMemo(() => {
    if (query === '') return entries;
    const q = query.toLowerCase();
    return entries.filter(([key, label]) =>
      String(label).toLowerCase().includes(q) || key.toLowerCase().includes(q),
    );
  }, [entries, query]);

  // Unified list of {value,label,icon?} rows to render.
  const rows: Option[] = remote
    ? results
    : staticFiltered.map(([value, label]) => ({
        value,
        label: String(label),
        icon: control.choice_icons?.[value],
      }));

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery('');
  };

  const pick = (key: string) => {
    if (disabledValues.includes(key)) return;

    if (!multiple) {
      onChange(key);
      handleOpenChange(false);
      return;
    }

    if (selectedSet.has(key)) {
      if (selected.length <= min) return;
      onChange(selected.filter((k) => k !== key));
    } else {
      if (selected.length >= max) return;
      onChange([...selected, key]);
    }
  };

  const removeChip = (key: string) => {
    if (selected.length <= min) return;
    onChange(selected.filter((k) => k !== key));
  };

  const clearSingle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  const emptyMessage = remote
    ? loading
      ? __( 'Searching...', 'jkd-toolkit' )
      : query.length < minChars
        ? __( 'Type to search...', 'jkd-toolkit' )
        : __( 'No matches.', 'jkd-toolkit' )
    : entries.length === 0
      ? __( 'No choices configured.', 'jkd-toolkit' )
      : __( 'No matches.', 'jkd-toolkit' );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        // Mirror SelectTrigger so it reads as a standard full-width Theme Options
        // input: the same slab (border + hard bottom edge), the same height
        // baseline, and the same accent edge on focus/open. A hand-rolled
        // border+ring was the one input on the page sitting flat.
        className={cn(
          'jkd-slab jkd-slab-lift flex min-h-[35px] w-full items-center justify-between gap-1.5 rounded-lg bg-transparent px-3 py-1.5 text-sm outline-none select-none',
          'focus-visible:[--slab-edge:var(--edge-focus)] data-[state=open]:[--slab-edge:var(--edge-focus)]',
        )}
        aria-label={control.label || placeholder}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {selected.length === 0 && (
            <span className="text-muted-foreground">{placeholder}</span>
          )}

          {multiple
            ? selected.map((key) => {
                const icon = iconFor(key);
                return (
                  <Badge
                    key={key}
                    // A selected value is a coloured chip: a grey one inside an
                    // input reads as disabled.
                    variant="brand"
                    className="max-w-full gap-1 pr-1 font-normal"
                  >
                    {icon && (
                      <span
                        aria-hidden
                        className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center [&_img]:h-3.5 [&_img]:w-3.5 [&_svg]:h-3.5 [&_svg]:w-3.5"
                        dangerouslySetInnerHTML={{ __html: icon }}
                      />
                    )}
                    <span className="truncate">{labelFor(key)}</span>
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={__( 'Remove', 'jkd-toolkit' )}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeChip(key);
                      }}
                      className="inline-flex shrink-0 items-center rounded-sm text-muted-foreground hover:text-foreground"
                    >
                      <X size={12} />
                    </span>
                  </Badge>
                );
              })
            : selected.length > 0 && (
                <span className="flex min-w-0 items-center gap-1.5 text-foreground">
                  {iconFor(selected[0]) && (
                    <span
                      aria-hidden
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center [&_img]:h-4 [&_img]:w-4 [&_svg]:h-4 [&_svg]:w-4"
                      dangerouslySetInnerHTML={{ __html: iconFor(selected[0]) as string }}
                    />
                  )}
                  <span className="truncate">{labelFor(selected[0])}</span>
                </span>
              )}
        </span>

        {!multiple && selected.length > 0 && (
          <span
            role="button"
            tabIndex={-1}
            aria-label={__( 'Clear', 'jkd-toolkit' )}
            onClick={clearSingle}
            className="inline-flex shrink-0 items-center text-muted-foreground hover:text-foreground"
          >
            <X size={14} />
          </span>
        )}
        <ChevronDown size={16} className="shrink-0 text-muted-foreground opacity-70" />
      </DialogTrigger>

      <DialogContent className="gap-0 p-0 sm:max-w-md [&_[data-slot=dialog-close]]:top-[7px]">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle>{control.label || placeholder}</DialogTitle>
          <DialogDescription className="sr-only">
            {__( 'Search and select an option from the list.', 'jkd-toolkit' )}
          </DialogDescription>
        </DialogHeader>

        {searchable && (
          <div className="border-b px-2 py-2">
            <div className="relative">
              {remote && loading ? (
                <Loader2
                  size={15}
                  className="absolute left-3 top-1/2 z-10 -translate-y-1/2 animate-spin text-muted-foreground"
                />
              ) : (
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground"
                />
              )}
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={__( 'Search...', 'jkd-toolkit' )}
                autoFocus
                className="pl-9"
              />
            </div>
          </div>
        )}

        <div className="flex max-h-[300px] flex-col gap-px overflow-y-auto p-1.5">
          {rows.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">
              {emptyMessage}
            </div>
          ) : (
            rows.map(({ value: key, label, icon }) => {
              const isSelected = selectedSet.has(key);
              const isDisabled =
                disabledValues.includes(key) ||
                (multiple && !isSelected && selected.length >= max);
              const text = decodeEntities(label);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pick(key)}
                  disabled={isDisabled}
                  title={text}
                  // Neutralize native/WP-admin <button> chrome: this list is
                  // portaled to document.body, OUTSIDE #JkdToolkit-app, so the
                  // scoped Tailwind preflight doesn't reach it - without an
                  // explicit reset the browser default button border/background
                  // leaks in. Styled to match shadcn SelectItem (accent on hover).
                  className={cn(
                    'flex w-full cursor-pointer appearance-none items-center gap-2 rounded-lg border-0 bg-transparent px-1.5 py-1.5 text-left text-sm text-foreground shadow-none outline-none transition-colors',
                    'hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground',
                    'disabled:pointer-events-none disabled:opacity-50',
                    isSelected && 'bg-accent text-accent-foreground',
                  )}
                >
                  {icon && (
                    // Trusted theme-authored markup (SVG/img/glyph), same trust
                    // boundary as the icon-picker custom packs.
                    <span
                      aria-hidden
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center [&_img]:h-4 [&_img]:w-4 [&_svg]:h-4 [&_svg]:w-4"
                      dangerouslySetInnerHTML={{ __html: icon }}
                    />
                  )}
                  <span className="flex-1 truncate">{text}</span>
                  {isSelected && (
                    <Check size={14} strokeWidth={2.5} className="shrink-0 text-current" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
