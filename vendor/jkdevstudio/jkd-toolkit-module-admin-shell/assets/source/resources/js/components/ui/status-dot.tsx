import { cn } from '@/lib/utils';

type StatusDotVariant = 'active' | 'inactive' | 'error' | 'warning';

const dotColors: Record<StatusDotVariant, string> = {
  active: 'bg-emerald-500',
  inactive: 'bg-gray-400',
  error: 'bg-red-500',
  warning: 'bg-amber-500',
};

interface StatusDotProps {
  variant: StatusDotVariant;
  pulse?: boolean;
  className?: string;
}

export function StatusDot({ variant, pulse, className }: StatusDotProps) {
  return (
    <span
      className={cn(
        'inline-block w-2 h-2 rounded-full',
        dotColors[variant],
        pulse && variant === 'active' && 'animate-status-pulse',
        className
      )}
    />
  );
}
