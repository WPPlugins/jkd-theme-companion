import { Switch } from '../ui/switch';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface ToggleControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function ToggleControl({ value, onChange }: ToggleControlProps) {
  return (
    <Switch
      checked={Boolean(value)}
      onCheckedChange={(checked) => onChange(checked)}
    />
  );
}
