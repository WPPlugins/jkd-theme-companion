import { AlertCircle } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title,
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  const resolvedTitle = title ?? __( 'Something went wrong', 'jkd-toolkit' );
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-16 text-center',
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
        <AlertCircle size={24} className="text-destructive" />
      </div>
      <p className="text-base font-semibold text-foreground">{resolvedTitle}</p>
      <p className="text-sm text-muted-foreground mt-1.5 max-w-[360px]">{message}</p>
      {onRetry && (
        <Button size="sm" className="mt-5" onClick={onRetry}>
          {__( 'Try again', 'jkd-toolkit' )}
        </Button>
      )}
    </div>
  );
}
