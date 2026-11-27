import { __ } from '@wordpress/i18n';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ImportProgress } from './DemoImportModal';
import { displaySteps } from './useDemoPack';
import { jobPercent, type DemoJob } from './useRunningImport';
import { StopImport } from './StopImport';

/**
 * A view of the import that is already running - opened from the gallery
 * notice. It watches the site's job row rather than driving the step machine:
 * the run belongs to whichever tab started it, and a second driver would clobber
 * its cursor. Stopping goes through the server, so the driving tab stops too.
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
        {/* The checklist is rebuilt from the selection the job carries, so this
            view lists exactly what the tab that started the run lists. A job
            from an older build has none, and falls back to the generic set. */}
        <ImportProgress
          percent={jobPercent(job)}
          step={job?.step ?? ''}
          log={job?.log ?? ''}
          steps={displaySteps(job?.selection ?? null, job?.selection?.requirement_count ?? 0)}
        />
        <StopImport onStopped={onClose} />
      </DialogContent>
    </Dialog>
  );
}
