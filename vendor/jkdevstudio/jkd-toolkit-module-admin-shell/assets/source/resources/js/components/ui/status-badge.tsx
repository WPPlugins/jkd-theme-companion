import { Badge } from '@/components/ui/badge';
import { StatusDot } from '@/components/ui/status-dot';
import { cn } from '@/lib/utils';

type Status =
  | 'active'
  | 'inactive'
  | 'error'
  | 'warning'
  | 'expired'
  | 'grace_period'
  | 'blocked'
  | 'unverified';

const statusMap: Record<
  Status,
  {
    variant: 'success' | 'info' | 'error' | 'warning';
    dot: 'active' | 'inactive' | 'error' | 'warning';
    label: string;
  }
> = {
  active: { variant: 'success', dot: 'active', label: 'Active' },
  inactive: { variant: 'info', dot: 'inactive', label: 'Inactive' },
  error: { variant: 'error', dot: 'error', label: 'Error' },
  warning: { variant: 'warning', dot: 'warning', label: 'Warning' },
  expired: { variant: 'error', dot: 'error', label: 'Expired' },
  grace_period: { variant: 'warning', dot: 'warning', label: 'Grace Period' },
  blocked: { variant: 'error', dot: 'error', label: 'Blocked' },
  unverified: { variant: 'warning', dot: 'warning', label: 'Unverified' },
};

export interface StatusBadgeProps {
  status: Status;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { variant, dot, label } = statusMap[status];
  return (
    <Badge variant={variant} className={cn('gap-1.5', className)}>
      <StatusDot variant={dot} pulse={status === 'active'} />
      {label}
    </Badge>
  );
}
