import { Input } from '../ui/input';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface TextControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function TextControl({ value, onChange }: TextControlProps) {
  return (
    <Input
      type="text"
      value={typeof value === 'string' ? value : ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
