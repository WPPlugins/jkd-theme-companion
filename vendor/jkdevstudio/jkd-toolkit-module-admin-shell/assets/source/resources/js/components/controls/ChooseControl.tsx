import { useMemo } from 'react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { disabledChoiceValues } from './shared/DisabledChoiceNotice';
import { resolveIcon } from '../../lib/iconRegistry';
import { cn } from '../../lib/utils';

interface ChooseControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function ChooseControl({ value, onChange, control }: ChooseControlProps) {
  const icons = useMemo<Record<string, string>>(() => {
    const raw = control.extra?.icons;
    if (!raw || typeof raw !== 'object') return {};
    return raw as Record<string, string>;
  }, [control.extra]);

  const disabledValues = disabledChoiceValues(control);

  const choices = Object.entries(control.choices);
  const current = typeof value === 'string' ? value : '';

  return (
    <div className="jkd-slab inline-flex rounded-lg bg-white p-0.5">
      {choices.map(([key, label], i) => {
        const iconName = icons[key];
        const Icon = iconName ? resolveIcon(iconName) : null;
        const isActive = current === key;
        const isDisabled = disabledValues.includes(key);
        const isFirst = i === 0;
        const isLast = i === choices.length - 1;

        return (
          <button
            key={key}
            type="button"
            onClick={() => !isDisabled && onChange(key)}
            disabled={isDisabled}
            title={label}
            aria-label={label}
            aria-pressed={isActive}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
              isFirst ? 'rounded-l-lg' : '',
              isLast ? 'rounded-r-lg' : '',
              !isFirst ? 'border-l border-border' : '',
              isDisabled
                ? 'cursor-not-allowed text-muted-foreground opacity-40'
                : isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {Icon && <Icon size={14} />}
            {!Icon && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
