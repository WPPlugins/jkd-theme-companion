import { Input } from '../ui/input';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface NumberControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

function isFloatStep(step: number | null): boolean {
  return step !== null && step % 1 !== 0;
}

export function NumberControl({ value, onChange, control }: NumberControlProps) {
  const isFloat = isFloatStep(control.step);

  return (
    <div className="relative">
      <Input
        type="number"
        value={typeof value === 'number' ? value : ''}
        min={control.min ?? undefined}
        max={control.max ?? undefined}
        step={control.step ?? undefined}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === '') {
            onChange(control.min ?? 0);
            return;
          }
          onChange(isFloat ? parseFloat(raw) : parseInt(raw, 10));
        }}
        className={control.units ? 'pr-10' : undefined}
      />
      {control.units && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">
          {control.units}
        </span>
      )}
    </div>
  );
}
