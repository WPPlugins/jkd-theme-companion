import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { disabledChoiceValues } from './shared/DisabledChoiceNotice';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface SelectControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

// Radix Select forbids empty-string item values (it reserves '' for "no
// selection / show placeholder"). Themes legitimately register choices keyed
// by '' (e.g. an explicit "- None -" option), so we tunnel that through a
// sentinel for Radix and translate back at the boundary.
const EMPTY_SENTINEL = '__jkd_empty__';

export function SelectControl({ value, onChange, control }: SelectControlProps) {
  const currentValue = typeof value === 'string' && value !== '' ? value : EMPTY_SENTINEL;
  const handleChange = (next: string) => {
    onChange(next === EMPTY_SENTINEL ? '' : next);
  };

  const choices = Object.entries(control.choices);
  const hasEmptyChoice = choices.some(([val]) => val === '');
  const disabledValues = disabledChoiceValues(control);
  return (
    <Select value={hasEmptyChoice ? currentValue : (currentValue === EMPTY_SENTINEL ? undefined : currentValue)} onValueChange={handleChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select..." />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {choices.map(([val, label]) => (
            <SelectItem
              key={val}
              value={val === '' ? EMPTY_SENTINEL : val}
              disabled={disabledValues.includes(val)}
            >
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
