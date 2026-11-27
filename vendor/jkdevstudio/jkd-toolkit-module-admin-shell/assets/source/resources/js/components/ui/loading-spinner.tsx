import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

type SpinnerSize = 'sm' | 'md' | 'lg';
type SpinnerColor = 'brand' | 'white';

const sizeMap: Record<SpinnerSize, string> = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-8',
};

export interface LoadingSpinnerProps {
  size?: SpinnerSize;
  color?: SpinnerColor;
  className?: string;
}

export function LoadingSpinner({ size = 'md', color = 'brand', className }: LoadingSpinnerProps) {
  return (
    <div className={cn('flex items-center justify-center', className)}>
      <Spinner
        className={cn(
          sizeMap[size],
          color === 'white' ? 'text-white' : 'text-primary'
        )}
      />
    </div>
  );
}
