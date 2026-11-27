import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { disabledChoiceValues } from './shared/DisabledChoiceNotice';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { cn } from '../../lib/utils';

interface RadioControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function RadioControl({ value, onChange, control }: RadioControlProps) {
  const currentValue = typeof value === 'string' ? value : '';

  const disabledValues = disabledChoiceValues(control);

  return (
    <RadioGroup
      value={currentValue}
      onValueChange={(v) => onChange(v)}
      className="flex flex-col gap-2.5"
    >
      {Object.entries(control.choices).map(([val, label]) => {
        const id = `radio-${control.id}-${val}`;
        const isDisabled = disabledValues.includes(val);
        return (
          <label
            key={val}
            htmlFor={id}
            className={cn(
              'inline-flex items-center gap-2.5',
              isDisabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
            )}
          >
            <RadioGroupItem id={id} value={val} disabled={isDisabled} />
            <span className="text-sm text-foreground">{label}</span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
