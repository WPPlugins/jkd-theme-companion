import { useMemo } from 'react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { LinkedToggleButton } from './shared/LinkedToggleButton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { cn } from '../../lib/utils';

interface DimensionsControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

type Side = 'top' | 'right' | 'bottom' | 'left';

interface DimensionsValue {
  top: number;
  right: number;
  bottom: number;
  left: number;
  unit: string;
  linked: boolean;
}

const ALL_SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const DEFAULT_UNITS = ['px', 'rem', 'em', '%'];

const SIDE_LABELS: Record<Side, string> = {
  top: 'T',
  right: 'R',
  bottom: 'B',
  left: 'L',
};

function coerce(raw: unknown, defaults: DimensionsValue): DimensionsValue {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    top: typeof v.top === 'number' ? v.top : defaults.top,
    right: typeof v.right === 'number' ? v.right : defaults.right,
    bottom: typeof v.bottom === 'number' ? v.bottom : defaults.bottom,
    left: typeof v.left === 'number' ? v.left : defaults.left,
    unit: typeof v.unit === 'string' ? v.unit : defaults.unit,
    linked: typeof v.linked === 'boolean' ? v.linked : defaults.linked,
  };
}

export function DimensionsControl({ value, onChange, control }: DimensionsControlProps) {
  const allowedSides = useMemo<Side[]>(() => {
    const raw = control.extra?.sides;
    if (!Array.isArray(raw)) return ALL_SIDES;
    const filtered = raw.filter((s): s is Side => ALL_SIDES.includes(s as Side));
    return filtered.length === 0 ? ALL_SIDES : filtered;
  }, [control.extra]);

  const allowedUnits = useMemo<string[]>(() => {
    const raw = control.extra?.allowed_units;
    if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_UNITS;
    return raw.map(String);
  }, [control.extra]);

  const defaults: DimensionsValue = {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    unit: allowedUnits[0],
    linked: false,
    ...(control.default && typeof control.default === 'object'
      ? (control.default as Record<string, unknown>)
      : {}),
  } as DimensionsValue;

  const dims = coerce(value, defaults);

  const update = (next: Partial<DimensionsValue>) => {
    onChange({ ...dims, ...next });
  };

  const setSide = (side: Side, num: number) => {
    if (dims.linked) {
      update({ top: num, right: num, bottom: num, left: num });
    } else {
      update({ [side]: num } as Partial<DimensionsValue>);
    }
  };

  const handleSideInput = (side: Side, raw: string) => {
    if (raw === '') {
      setSide(side, 0);
      return;
    }
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed)) {
      setSide(side, parsed);
    }
  };

  return (
    <div className="flex items-start gap-2">
      <div className="grid grid-cols-4 gap-1.5 flex-1">
        {ALL_SIDES.map((side) => {
          const enabled = allowedSides.includes(side);
          return (
            <div key={side} className="relative">
              <input
                type="number"
                value={enabled ? dims[side] : 0}
                disabled={!enabled}
                onChange={(e) => handleSideInput(side, e.target.value)}
                className={cn(
                  'w-full h-[35px] box-border rounded-lg border bg-white pl-2.5 pr-6 text-sm text-foreground outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand/10',
                  enabled
                    ? 'border-input'
                    : 'border-border bg-muted text-muted-foreground cursor-not-allowed',
                )}
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-2xs text-muted-foreground">
                {SIDE_LABELS[side]}
              </span>
            </div>
          );
        })}
      </div>

      <Select value={dims.unit} onValueChange={(v) => update({ unit: v })}>
        <SelectTrigger className="w-20 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {allowedUnits.map((u) => (
            <SelectItem key={u} value={u}>
              {u}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <LinkedToggleButton
        active={dims.linked}
        onToggle={() => update({ linked: !dims.linked })}
      />
    </div>
  );
}
