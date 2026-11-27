import { Textarea } from '../ui/textarea';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface TextareaControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function TextareaControl({ value, onChange }: TextareaControlProps) {
  return (
    <Textarea
      value={typeof value === 'string' ? value : ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
