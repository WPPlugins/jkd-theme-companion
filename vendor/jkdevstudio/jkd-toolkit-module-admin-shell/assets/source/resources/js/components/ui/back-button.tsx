import { useNavigate, useLocation } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';

export function BackButton({
  fallbackTo = '/',
  className,
}: {
  fallbackTo?: string;
  /** Optional size override - used by the breadcrumb row for a tighter chip. */
  className?: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const idx = (location.state as { idx?: number } | null)?.idx;
  const goBack = () =>
    typeof idx === 'number' && idx > 0 ? navigate(-1) : navigate(fallbackTo);
  return (
    <Button
      type="button"
      variant="dark"
      size="xs"
      onClick={goBack}
      iconLeft={ArrowLeft}
      className={className}
    >
      {__( 'Back', 'jkd-toolkit' )}
    </Button>
  );
}
