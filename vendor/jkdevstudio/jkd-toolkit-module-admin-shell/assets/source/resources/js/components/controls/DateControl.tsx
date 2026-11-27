import { Calendar, Clock } from 'lucide-react';
import { Input } from '../ui/input';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface DateControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function DateControl({ value, onChange, control }: DateControlProps) {
  // `mode` wins; `with_time` is the shorthand Custom Fields ships. Same rule as
  // the shared DateSanitizer, so the picker and the accepted value never differ.
  const mode =
    control.extra?.mode === 'datetime' || (control.extra?.mode == null && control.extra?.with_time)
      ? 'datetime'
      : 'date';
  const inputType = mode === 'datetime' ? 'datetime-local' : 'date';
  const Icon = mode === 'datetime' ? Clock : Calendar;
  const display = typeof value === 'string' ? value : '';

  return (
    <div className="relative">
      <Icon
        size={14}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-10 text-muted-foreground"
      />
      <Input
        type={inputType}
        value={display}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}
