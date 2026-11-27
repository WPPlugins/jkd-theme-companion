import { Info, KeyRound } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/**
 * The compact "Not in your license" band a card shows when Hub withholds that
 * one item from an Envato licence (an integration, a demo). The reason lives in
 * a tooltip so the card stays one line; the caller puts its own Upgrade button
 * under it.
 */
export function NotInLicenseNotice({ reason }: { reason: string }) {
  return (
    <Alert variant="warning" icon={KeyRound} className="py-2">
      <span className="flex items-center gap-1.5">
        {__('Not in your license', 'jkd-toolkit')}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="-my-1 text-current hover:bg-transparent hover:text-current hover:opacity-70 aria-expanded:bg-transparent"
              aria-label={__('Why is this not in my license?', 'jkd-toolkit')}
            >
              <Info size={14} aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{reason}</TooltipContent>
        </Tooltip>
      </span>
    </Alert>
  );
}
