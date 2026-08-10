import { useState } from 'react';
import { ScrollText, Eye, Download } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { jkdToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { useLogs, fetchLogDownload, type LogsData } from './useLogs';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function formatModified(ts: number | null): string {
  if (!ts) return '';
  return new Date(ts * 1000).toLocaleString();
}

/** Color a raw log line by its level marker. */
function lineClass(line: string): string {
  if (line.includes('] [ERROR]')) return 'text-red-600 dark:text-red-400 font-medium';
  if (line.includes('] [WARNING]')) return 'text-amber-600 dark:text-amber-500';
  return 'text-muted-foreground';
}

function LogViewer({ lines }: { lines: string[] }) {
  if (lines.length === 0) {
    return (
      <div className="rounded-lg border bg-muted/30 py-10 text-center text-sm text-muted-foreground">
        {__('The log is empty.', 'jkd-toolkit')}
      </div>
    );
  }
  return (
    <div className="max-h-[60vh] overflow-auto rounded-lg border bg-muted/30 p-3 font-mono text-xs leading-relaxed">
      {[...lines].reverse().map((line, idx) => (
        <div key={idx} className={cn('whitespace-pre-wrap break-words', lineClass(line))}>
          {line}
        </div>
      ))}
    </div>
  );
}

/**
 * System Info "Logs" card - a compact summary of the toolkit log file (record
 * count, error/warning tallies, size, last write) with a detail modal that
 * shows the recent records and a download button for the full file.
 *
 * BASE: the log is a local diagnostic file, so this card shows in every edition.
 */
export default function LogsCard() {
  const { data, loading, error } = useLogs();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { filename, content } = await fetchLogDownload();
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      jkdToast({ type: 'error', message: __('Could not download the log.', 'jkd-toolkit') });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ScrollText size={16} className="text-muted-foreground" aria-hidden />
          {__('Logs', 'jkd-toolkit')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
        )}

        {!loading && error && <p className="text-sm text-muted-foreground">{error}</p>}

        {!loading && !error && data && <LogsBody data={data} downloading={downloading} onDownload={handleDownload} />}
      </CardContent>
    </Card>
  );
}

function LogsBody({
  data,
  downloading,
  onDownload,
}: {
  data: LogsData;
  downloading: boolean;
  onDownload: () => void;
}) {
  const { summary, lines } = data;

  if (!summary.exists || summary.total === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {__('No log entries yet.', 'jkd-toolkit')}
      </p>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" size="sm">
          {sprintf(
            /* translators: %s: number of log records */
            __('%s records', 'jkd-toolkit'),
            String(summary.total)
          )}
        </Badge>
        {summary.errors > 0 && (
          <Badge variant="destructive" size="sm">
            {sprintf(/* translators: %s: number of errors */ __('%s errors', 'jkd-toolkit'), String(summary.errors))}
          </Badge>
        )}
        {summary.warnings > 0 && (
          <Badge variant="warning" size="sm">
            {sprintf(
              /* translators: %s: number of warnings */
              __('%s warnings', 'jkd-toolkit'),
              String(summary.warnings)
            )}
          </Badge>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {formatBytes(summary.size)}
        {summary.modified ? ` - ${sprintf(/* translators: %s: date/time */ __('updated %s', 'jkd-toolkit'), formatModified(summary.modified))}` : ''}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm">
              <Eye />
              {__('View details', 'jkd-toolkit')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>{__('Toolkit log', 'jkd-toolkit')}</DialogTitle>
              <DialogDescription>
                {sprintf(
                  /* translators: 1: shown record count, 2: total record count */
                  __('Showing the most recent %1$s of %2$s records (%3$s).', 'jkd-toolkit'),
                  String(lines.length),
                  String(summary.total),
                  summary.path
                )}
              </DialogDescription>
            </DialogHeader>
            <LogViewer lines={lines} />
          </DialogContent>
        </Dialog>

        <Button variant="secondary" size="sm" onClick={onDownload} disabled={downloading}>
          <Download />
          {__('Download', 'jkd-toolkit')}
        </Button>
      </div>
    </>
  );
}
