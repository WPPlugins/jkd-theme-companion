import { useMemo } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { Checkbox } from '../ui/checkbox';
import { cn } from '../../lib/utils';
import { disabledChoiceValues } from './shared/DisabledChoiceNotice';

interface MultiSelectControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function MultiSelectControl({ value, onChange, control }: MultiSelectControlProps) {
  const sortable = Boolean(control.extra?.sortable);
  const max = typeof control.extra?.max === 'number' ? control.extra.max : Number.POSITIVE_INFINITY;
  const min = typeof control.extra?.min === 'number' ? control.extra.min : 0;

  const choiceKeys = useMemo(() => Object.keys(control.choices), [control.choices]);

  // Per-option disable list (extra.disabled = string[] of choice keys) - lets a
  // theme grey out a choice whose requirement is absent (e.g. a "WooCommerce" box
  // when WooCommerce is not active) while keeping it visible. Parity with SelectControl.
  const disabledValues = useMemo(() => disabledChoiceValues(control), [control]);

  const selected: string[] = Array.isArray(value)
    ? (value as unknown[]).filter(
        (v): v is string => typeof v === 'string' && choiceKeys.includes(v),
      )
    : [];
  const selectedSet = new Set(selected);

  const toggle = (key: string) => {
    if (disabledValues.includes(key)) return;
    if (selectedSet.has(key)) {
      // Removing: respect min
      if (selected.length <= min) return;
      onChange(selected.filter((k) => k !== key));
    } else {
      // Adding: respect max
      if (selected.length >= max) return;
      onChange([...selected, key]);
    }
  };

  const move = (key: string, direction: -1 | 1) => {
    const i = selected.indexOf(key);
    if (i === -1) return;
    const j = i + direction;
    if (j < 0 || j >= selected.length) return;
    const next = [...selected];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  // Render order: selected items first (in user-defined order), then unselected
  const renderOrder: string[] = sortable
    ? [...selected, ...choiceKeys.filter((k) => !selectedSet.has(k))]
    : choiceKeys;

  return (
    <div className="jkd-slab rounded-lg bg-white divide-y divide-border">
      {renderOrder.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs text-muted-foreground">
          No choices configured.
        </div>
      ) : (
        renderOrder.map((key) => {
          const isSelected = selectedSet.has(key);
          const isDisabled = disabledValues.includes(key);
          const label = control.choices[key] ?? key;
          const selectedIndex = selected.indexOf(key);
          // Min/max are row-level: the last selected item cannot be unticked and
          // no further item can be ticked once the cap is reached.
          const rowDisabled =
            isDisabled ||
            (isSelected && selected.length <= min) ||
            (!isSelected && selected.length >= max);

          return (
            <div
              key={key}
              className={cn(
                'flex items-center gap-2 px-3 py-2',
                isDisabled ? 'opacity-40' : '',
              )}
            >
              {sortable && isSelected && (
                <div className="flex items-center gap-0.5 mr-1">
                  <button
                    type="button"
                    onClick={() => move(key, -1)}
                    disabled={selectedIndex === 0}
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    aria-label="Move up"
                  >
                    <ChevronUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(key, 1)}
                    disabled={selectedIndex === selected.length - 1}
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    aria-label="Move down"
                  >
                    <ChevronDown size={12} />
                  </button>
                </div>
              )}

              {/*
                A label wrapping the shadcn Checkbox, not a button wrapping a
                span that looks like one. The hand-rolled box carried no slab -
                it was the only checkbox in the SPA with a flat edge - and a
                row-wide <button> cannot legally contain the Radix checkbox that
                would fix that. The label keeps the whole row clickable and hands
                the semantics to the real control.
              */}
              <label
                className={cn(
                  'flex flex-1 items-center gap-3 text-left',
                  rowDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                )}
              >
                <Checkbox
                  checked={isSelected}
                  disabled={rowDisabled}
                  onCheckedChange={() => toggle(key)}
                />
                <span className="text-sm text-foreground">{label}</span>
                {sortable && isSelected && (
                  <span className="ml-auto text-2xs text-muted-foreground">
                    {selectedIndex + 1}
                  </span>
                )}
              </label>
            </div>
          );
        })
      )}
    </div>
  );
}
