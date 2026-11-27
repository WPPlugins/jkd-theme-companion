import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { ApiError, apiFetch } from '@/api/client';
import { jkdToast } from '@/lib/toast';

/**
 * Stops the running import, after asking. The server marks the job cancelled and
 * releases the lock; whichever tab drives the steps sees that on its next call
 * and stops too. Nothing is undone - what already arrived stays on the site.
 */
export function StopImport({ onStopped }: { onStopped?: () => void }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [stopping, setStopping] = useState(false);

  const stop = async () => {
    setStopping(true);
    try {
      await apiFetch('demo/cancel', { method: 'POST' });
    } finally {
      setStopping(false);
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ['demo-job'] });
      onStopped?.();
    }
  };

  if (!confirming) {
    return (
      <Button variant="danger-soft" size="sm" className="self-start" onClick={() => setConfirming(true)}>
        {__('Stop import', 'jkd-toolkit')}
      </Button>
    );
  }

  return (
    <InlineConfirm
      title={__('Stop the import?', 'jkd-toolkit')}
      body={__('Anything already imported stays on your site.', 'jkd-toolkit')}
      cancelLabel={__('Keep importing', 'jkd-toolkit')}
      confirmLabel={__('Stop import', 'jkd-toolkit')}
      confirmVariant="destructive"
      busy={stopping}
      onCancel={() => setConfirming(false)}
      onConfirm={stop}
    />
  );
}

/**
 * Removes what an unfinished import added, after asking. A run whose driver is
 * gone still reads `running` on the server for a couple of minutes, and a
 * rollback refuses a running job - so the run is stopped first; the stop is a
 * no-op for a job that already ended.
 */
export function RollbackImport({ onDone }: { onDone?: () => void }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const rollBack = async () => {
    setBusy(true);
    try {
      await apiFetch('demo/cancel', { method: 'POST' });
      // A step that was mid-flight when the stop landed still holds the run for
      // up to a few seconds; the rollback is refused (409) until it lets go.
      for (let attempt = 0; ; attempt++) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await apiFetch('demo/rollback', { method: 'POST' });
          break;
        } catch (err) {
          if (!(err instanceof ApiError) || err.status !== 409 || attempt >= 20) throw err;
          // eslint-disable-next-line no-await-in-loop
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
      jkdToast({ type: 'success', message: __('The import was removed.', 'jkd-toolkit') });
      onDone?.();
    } catch (e) {
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('The import could not be removed.', 'jkd-toolkit'),
      });
    } finally {
      setBusy(false);
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ['demo-job'] });
      queryClient.invalidateQueries({ queryKey: ['demo-catalog'] });
    }
  };

  if (!confirming) {
    return (
      <Button variant="danger-soft" size="sm" className="self-start" onClick={() => setConfirming(true)}>
        {__('Undo import', 'jkd-toolkit')}
      </Button>
    );
  }

  return (
    <InlineConfirm
      title={__('Undo this import?', 'jkd-toolkit')}
      body={__('The posts, pages and images it added are deleted, and anything it replaced is put back.', 'jkd-toolkit')}
      cancelLabel={__('Keep it', 'jkd-toolkit')}
      confirmLabel={__('Undo import', 'jkd-toolkit')}
      confirmVariant="destructive"
      busy={busy}
      onCancel={() => setConfirming(false)}
      onConfirm={rollBack}
    />
  );
}

/** A yes/no question asked in place, inside the dialog that raised it. */
export function InlineConfirm({
  title,
  body,
  cancelLabel,
  confirmLabel,
  confirmVariant = 'primary',
  busy = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  body: string;
  cancelLabel: string;
  confirmLabel: string;
  confirmVariant?: 'primary' | 'destructive';
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-3 rounded-lg border p-3" role="alertdialog" aria-label={title}>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="dark" size="sm" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button variant={confirmVariant} size="sm" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
