import { Link2, Unlink2 } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface LinkedToggleButtonProps {
  active: boolean;
  onToggle: () => void;
  ariaLabel?: string;
}

export function LinkedToggleButton({
  active,
  onToggle,
  ariaLabel = 'Link sides',
}: LinkedToggleButtonProps) {
  const Icon = active ? Link2 : Unlink2;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={ariaLabel}
      title={active ? 'Sides linked - values stay synchronized' : 'Sides unlinked - values are independent'}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        active
          ? 'border-border bg-accent text-accent-foreground'
          : 'border-border bg-white text-muted-foreground hover:border-input hover:text-foreground',
      )}
    >
      <Icon size={14} />
    </button>
  );
}
