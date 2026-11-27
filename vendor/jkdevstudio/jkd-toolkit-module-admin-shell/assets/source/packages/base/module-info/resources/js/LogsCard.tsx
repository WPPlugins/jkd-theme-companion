import { useMemo, useState } from 'react';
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

/**
 * One parsed record. The writer's format is
 * `[YYYY-mm-dd HH:ii:ss] [LEVEL] message | {json context}` - see
 * `LogService::log()`. A line that does not match is kept whole as its own
 * record rather than dropped: an un-parsed line is still evidence.
 */
interface LogRecord {
  time: string;
  level: 'ERROR' | 'WARNING' | 'INFO' | 'OTHER';
  message: string;
  /** Pretty-printed when it parsed as JSON, verbatim when it did not. */
  context: string;
}

const LINE = /^\[([^\]]+)\]\s*\[([A-Z]+)\]\s*([\s\S]*)$/;

function parseLine(raw: string): LogRecord {
  const match = LINE.exec(raw.trim());
  if (!match) {
    return { time: '', level: 'OTHER', message: raw.trim(), context: '' };
  }

  const [, time, rawLevel, rest] = match;
  const level =
    rawLevel === 'ERROR' || rawLevel === 'WARNING' || rawLevel === 'INFO' ? rawLevel : 'OTHER';

  // The context is appended after a ` | ` separator as JSON. Split on the LAST
  // one: a message may legitimately contain a pipe, the separator is emitted
  // once, and losing half a message is worse than showing an odd context.
  const cut = rest.lastIndexOf(' | ');
  const message = cut === -1 ? rest : rest.slice(0, cut);
  const context = cut === -1 ? '' : rest.slice(cut + 3);

  return { time, level, message: message.trim(), context: formatContext(context.trim()) };
}

const LEVEL_BADGE: Record<LogRecord['level'], 'error' | 'warning' | 'info' | 'brand'> = {
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
  OTHER: 'brand',
};

/** Pretty-print the context JSON; leave it alone when it is not JSON. */
function formatContext(context: string): string {
  if (context === '') return '';
  try {
    return JSON.stringify(JSON.parse(context), null, 2);
  } catch {
    return context;
  }
}

/**
 * The log as RECORDS, not as a wall of text.
 *
 * The raw file is one long line per entry with the timestamp, level, message and
 * a JSON context run together; wrapped in a narrow modal that reads as porridge,
 * and the thing a reader is actually scanning for - which entries are errors, and
 * what the context of one was - is the hardest part to find. Each record now
 * carries its level as a badge, its timestamp in a dim mono column, the message
 * as prose, and the context as pretty-printed JSON underneath.
 */
function LogViewer({ lines }: { lines: string[] }) {
  const [level, setLevel] = useState<'ALL' | LogRecord['level']>('ALL');

  const records = useMemo(
    // Newest first: the reason someone opens this is almost always "what just
    // happened".
    () => [...lines].reverse().map(parseLine),
    [lines]
  );

  const counts = useMemo(() => {
    const out = { ERROR: 0, WARNING: 0, INFO: 0, OTHER: 0 } as Record<LogRecord['level'], number>;
    for (const record of records) out[record.level]++;
    return out;
  }, [records]);

  const shown = level === 'ALL' ? records : records.filter((r) => r.level === level);

  if (lines.length === 0) {
    return (
      <div className="jkd-slab rounded-lg bg-muted/30 py-10 text-center text-sm text-muted-foreground">
        {__('No log entries yet.', 'jkd-toolkit')}
      </div>
    );
  }

  const filters: Array<{ id: 'ALL' | LogRecord['level']; label: string; count: number }> = [
    { id: 'ALL', label: __('All', 'jkd-toolkit'), count: records.length },
    { id: 'ERROR', label: __('Errors', 'jkd-toolkit'), count: counts.ERROR },
    { id: 'WARNING', label: __('Warnings', 'jkd-toolkit'), count: counts.WARNING },
    { id: 'INFO', label: __('Info', 'jkd-toolkit'), count: counts.INFO },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {filters
          .filter((f) => f.id === 'ALL' || f.count > 0)
          .map((f) => (
            <Button
              key={f.id}
              type="button"
              size="sm"
              variant={level === f.id ? 'primary' : 'ghost'}
              onClick={() => setLevel(f.id)}
            >
              {f.label}
              <span className="opacity-70">{f.count}</span>
            </Button>
          ))}
      </div>

      {/* min-w-0 + overflow-wrap:anywhere: the dialog is a grid, so an unbroken
          file path in a record would otherwise set its min width and push
          the cards past the dialog edge. */}
      <div className="max-h-[60vh] min-w-0 overflow-y-auto overflow-x-hidden rounded-lg">
        <div className="flex flex-col gap-1.5">
          {shown.map((record, idx) => (
            <div
              key={idx}
              className={cn(
                'jkd-slab [--slab-depth:1px] rounded-lg bg-background px-3 py-2',
                record.level === 'ERROR' && '[--slab-edge:var(--edge-badge-error)]',
                record.level === 'WARNING' && '[--slab-edge:var(--edge-badge-warning)]'
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={LEVEL_BADGE[record.level]} size="sm">
                  {record.level === 'OTHER' ? __('Other', 'jkd-toolkit') : record.level}
                </Badge>
                {record.time && (
                  <span className="font-mono text-2xs text-muted-foreground">{record.time}</span>
                )}
              </div>

              <p className="mt-1.5 text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">
                {record.message}
              </p>

              {record.context && (
                <pre className="mt-1.5 whitespace-pre-wrap rounded-md bg-muted/50 px-2 py-1.5 font-mono text-2xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                  {record.context}
                </pre>
              )}
            </div>
          ))}

          {shown.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {__('No records match this filter.', 'jkd-toolkit')}
            </p>
          )}
        </div>
      </div>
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
      const { filename, blob } = await fetchLogDownload();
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
        {/* The record count sits beside the error/warning tallies, so it takes a
            tone of its own rather than the neutral grey that read as "disabled"
            next to two coloured siblings. */}
        <Badge variant="info" size="sm">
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
              <DialogTitle>{__('Log details', 'jkd-toolkit')}</DialogTitle>
              <DialogDescription>
                {sprintf(
                  /* translators: 1: shown record count, 2: total record count, 3: log file path */
                  __('The newest %1$s of %2$s records. Saved in %3$s.', 'jkd-toolkit'),
                  String(lines.length),
                  String(summary.total),
                  summary.path
                )}
              </DialogDescription>
            </DialogHeader>
            <LogViewer lines={lines} />
          </DialogContent>
        </Dialog>

        <Button variant="dark" size="sm" onClick={onDownload} disabled={downloading}>
          <Download />
          {__('Download', 'jkd-toolkit')}
        </Button>
      </div>
    </>
  );
}
