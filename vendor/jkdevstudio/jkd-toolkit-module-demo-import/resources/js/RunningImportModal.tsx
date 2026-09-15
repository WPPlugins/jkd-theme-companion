import { __ } from '@wordpress/i18n';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ImportProgress } from './DemoImportModal';
import { jobPercent, type DemoJob } from './useRunningImport';

/**
 * A read-only view of the import that is already running - opened from the
 * gallery notice. It watches the site's job row rather than driving the step
 * machine: the run belongs to whichever tab started it, and a second driver
 * would clobber its cursor.
 */
export function RunningImportModal({
  job,
  open,
  onClose,
}: {
  job: DemoJob | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="text-[22px] font-semibold leading-tight text-foreground">
          {__('Import in progress', 'jkd-toolkit')}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {__('The current status of the running import.', 'jkd-toolkit')}
        </DialogDescription>
        <ImportProgress percent={jobPercent(job)} step={job?.step ?? ''} log={job?.log ?? ''} />
      </DialogContent>
    </Dialog>
  );
}
