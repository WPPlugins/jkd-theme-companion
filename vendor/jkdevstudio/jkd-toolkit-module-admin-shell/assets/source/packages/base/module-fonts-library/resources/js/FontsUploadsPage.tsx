import { useState } from 'react';
import { Upload, FileType, Trash2 } from 'lucide-react';
import { jkdToast } from '@/lib/toast';
import { __, _n, sprintf } from '@wordpress/i18n';
import { useUploadFont } from './useFonts';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Field, FieldDescription, FieldError } from '@/components/ui/field';
import { UploadZone } from '@/components/ui/upload-zone';
import { RequirementsAlert } from '@packages/module-diagnostics/resources/js/RequirementsAlert';
import { cn } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Constants (mirror the FontUploadService limits in module-fonts-uploads)
// ---------------------------------------------------------------------------

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['woff2', 'woff', 'ttf', 'otf'] as const;
const ACCEPT_ATTR = ALLOWED_EXTS.map((e) => `.${e}`).join(',');
const MAX_FILES = 16; // about 10 weights per family, with headroom

const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

// Filename token -> font weight. We match the longest token first so that
// "ExtraBold" beats "Bold". Tokens are lowercased before lookup. There is no
// weight above 900 to pick, so "ExtraBlack" falls through to "black".
const WEIGHT_TOKENS: Array<[string, number]> = [
  ['extralight', 200],
  ['ultralight', 200],
  ['semibold', 600],
  ['demibold', 600],
  ['extrabold', 800],
  ['ultrabold', 800],
  ['black', 900],
  ['heavy', 900],
  ['bold', 700],
  ['medium', 500],
  ['regular', 400],
  ['normal', 400],
  ['light', 300],
  ['thin', 100],
  ['hairline', 100],
];

interface QueuedFile {
  id: string;
  file: File;
  weight: number;
  style: 'normal' | 'italic';
  error: string | null;
  status: 'pending' | 'uploading' | 'done' | 'failed';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function getExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

function validateFile(file: File): string | null {
  const ext = getExtension(file.name);
  if (!ALLOWED_EXTS.includes(ext as (typeof ALLOWED_EXTS)[number])) {
    return sprintf(__('Unsupported file type .%s', 'jkd-toolkit'), ext || '?');
  }
  if (file.size > MAX_SIZE_BYTES) {
    return sprintf(__('Exceeds %s', 'jkd-toolkit'), formatBytes(MAX_SIZE_BYTES));
  }
  if (file.size === 0) return __('Empty file', 'jkd-toolkit');
  return null;
}

/**
 * Best-effort guess of weight and style from a font filename.
 *
 * Designers ship variants named like `Inter-Bold-Italic.woff2`,
 * `Roboto-300italic.woff2`, or `Poppins-SemiBold.ttf`. The user can always
 * override in the row - this just gets them to the right starting point.
 */
function guessFromFilename(name: string): { weight: number; style: 'normal' | 'italic' } {
  const stem = name.replace(/\.[^.]+$/, '').toLowerCase();
  const style: 'normal' | 'italic' = /italic|oblique/.test(stem) ? 'italic' : 'normal';

  // Pure numeric token (e.g., "Inter-700.woff2", "Roboto-300italic.woff2").
  const numericMatch = stem.match(/(?:^|[^0-9])(\d{3})(?:[^0-9]|$)/);
  if (numericMatch) {
    const num = parseInt(numericMatch[1], 10);
    if (num >= 100 && num <= 900 && num % 100 === 0) {
      return { weight: num, style };
    }
  }

  // Word tokens - longest-match-wins.
  for (const [token, weight] of WEIGHT_TOKENS) {
    if (stem.includes(token)) {
      return { weight, style };
    }
  }

  return { weight: 400, style };
}

function uniqueId(): string {
  return Math.random().toString(36).slice(2, 11);
}

export default function FontsUploadsPage() {
  const uploadFont = useUploadFont();

  const [family, setFamily] = useState('');
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);

  const addFiles = (incoming: FileList | File[] | null) => {
    if (!incoming) return;
    const files = Array.from(incoming);
    if (files.length === 0) return;

    const remainingSlots = MAX_FILES - queue.length;
    if (remainingSlots <= 0) {
      jkdToast({ type: 'error', message: sprintf(__('Maximum %d files per upload.', 'jkd-toolkit'), MAX_FILES) });
      return;
    }

    const next: QueuedFile[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      const error = validateFile(file);
      const guess = error ? { weight: 400, style: 'normal' as const } : guessFromFilename(file.name);
      next.push({
        id: uniqueId(),
        file,
        weight: guess.weight,
        style: guess.style,
        error,
        status: error ? 'failed' : 'pending',
      });
    }
    setQueue((prev) => [...prev, ...next]);
  };

  const removeFromQueue = (id: string) => {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  };

  const updateRow = (id: string, patch: Partial<Pick<QueuedFile, 'weight' | 'style'>>) => {
    setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const clearQueue = () => setQueue([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFamilyError(null);

    const trimmedFamily = family.trim();
    if (!trimmedFamily) {
      setFamilyError(__('Family name is required.', 'jkd-toolkit'));
      return;
    }

    const eligible = queue.filter((q) => q.status === 'pending');
    if (eligible.length === 0) {
      jkdToast({ type: 'error', message: __('Add at least one valid font file.', 'jkd-toolkit') });
      return;
    }

    setBatchRunning(true);

    let successCount = 0;
    let failureCount = 0;

    // Upload sequentially so a single backend error doesn't tear down the rest;
    // each row tracks its own status so the user sees per-file progress.
    for (const item of eligible) {
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading' } : q)),
      );

      const fd = new FormData();
      fd.append('font_file', item.file);
      fd.append('family', trimmedFamily);
      fd.append('weight', String(item.weight));
      fd.append('style', item.style);

      try {
        await uploadFont.mutateAsync(fd);
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'done', error: null } : q)),
        );
        successCount++;
      } catch (err) {
        const message = err instanceof Error ? err.message : __('Upload failed', 'jkd-toolkit');
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'failed', error: message } : q,
          ),
        );
        failureCount++;
      }
    }

    setBatchRunning(false);

    if (failureCount === 0) {
      jkdToast({ type: 'success', message: sprintf(
          __('%s uploaded to "%s".', 'jkd-toolkit'),
          sprintf(_n('%d variant', '%d variants', successCount, 'jkd-toolkit'), successCount),
          trimmedFamily,
        ) });
      // Clear only the successful rows so the user can retry failures.
      setQueue((prev) => prev.filter((q) => q.status !== 'done'));
      if (queue.length === eligible.length) {
        setFamily('');
      }
    } else if (successCount > 0) {
      jkdToast({ type: 'warning', message: sprintf(
          __('%1$d variants uploaded, %2$d failed. Review the queue.', 'jkd-toolkit'),
          successCount,
          failureCount,
        ) });
    } else {
      jkdToast({ type: 'error', message: sprintf(
          _n('All %d variant failed to upload.', 'All %d variants failed to upload.', failureCount, 'jkd-toolkit'),
          failureCount,
        ) });
    }
  };


  const pendingCount = queue.filter((q) => q.status === 'pending').length;
  const failedCount = queue.filter((q) => q.status === 'failed').length;

  return (
    <div className="space-y-6">
      {/* Self-hosted font files are written to uploads/; warn when the dir is
          read-only or the host lacks the extensions/SSL fetching needs. */}
      <RequirementsAlert feature="fonts" className="max-w-card-action" />

      <Card className="max-w-card-action">
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Field>
              <Label htmlFor="font-family-name">{__('Family name', 'jkd-toolkit')}</Label>
              <Input
                id="font-family-name"
                type="text"
                value={family}
                onChange={(e) => {
                  setFamily(e.target.value);
                  if (familyError) setFamilyError(null);
                }}
                placeholder={__('e.g. My Brand Font', 'jkd-toolkit')}
                invalid={!!familyError}
              />
              <FieldError>{familyError}</FieldError>
              <FieldDescription>
                {__('One family name applies to every file you upload below. Each file gets its own weight and style.', 'jkd-toolkit')}
              </FieldDescription>
            </Field>

            <div>
              <Label className="mb-2">{__('Font files', 'jkd-toolkit')}</Label>
              <UploadZone
                icon={FileType}
                accept={ACCEPT_ATTR}
                multiple
                ariaLabel={__('Drop font files here, or press Enter to browse', 'jkd-toolkit')}
                onFiles={addFiles}
              >
                {__('Drop font files here, or click to browse', 'jkd-toolkit')}
                <span className="mt-1 block text-muted-foreground/70">
                  {sprintf(
                    __('%1$s - up to %2$d files - max %3$s each', 'jkd-toolkit'),
                    ALLOWED_EXTS.join(', '),
                    MAX_FILES,
                    formatBytes(MAX_SIZE_BYTES),
                  )}
                </span>
              </UploadZone>
            </div>

            {queue.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  {__('Queue', 'jkd-toolkit')} <span className="opacity-50">({queue.length})</span>
                  {failedCount > 0 && (
                    <span className="ml-2 text-sm font-normal text-destructive">
                      ({sprintf(_n('%d failed', '%d failed', failedCount, 'jkd-toolkit'), failedCount)})
                    </span>
                  )}
                </p>

                <ul className="jkd-slab divide-y divide-border rounded-lg bg-white">
                  {queue.map((item) => (
                    <li
                      key={item.id}
                      className={cn(
                        'flex flex-wrap items-center gap-2 px-3 py-2.5 sm:flex-nowrap sm:gap-3',
                        item.status === 'done' && 'bg-emerald-50/40',
                        item.status === 'failed' && 'bg-destructive/5',
                      )}
                    >
                      <FileType
                        size={16}
                        className={cn(
                          'shrink-0',
                          item.status === 'done'
                            ? 'text-emerald-500'
                            : item.status === 'failed'
                              ? 'text-destructive'
                              : 'text-muted-foreground',
                        )}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-foreground">
                          {item.file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatBytes(item.file.size)}
                          {item.error && (
                            <>
                              {' - '}
                              <span className="text-destructive">{item.error}</span>
                            </>
                          )}
                          {item.status === 'uploading' && (
                            <span className="ml-1 text-muted-foreground">{`- ${__('uploading...', 'jkd-toolkit')}`}</span>
                          )}
                          {item.status === 'done' && (
                            <span className="ml-1 text-emerald-600">{`- ${__('uploaded', 'jkd-toolkit')}`}</span>
                          )}
                        </p>
                      </div>

                      <Select
                        value={String(item.weight)}
                        onValueChange={(v) => updateRow(item.id, { weight: Number(v) })}
                        disabled={item.status !== 'pending' || batchRunning}
                      >
                        <SelectTrigger
                          className="w-[88px] h-9"
                          aria-label={sprintf(__('Weight for %s', 'jkd-toolkit'), item.file.name)}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {WEIGHTS.map((w) => (
                            <SelectItem key={w} value={String(w)}>
                              {w}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={item.style}
                        onValueChange={(v) =>
                          updateRow(item.id, { style: v as 'normal' | 'italic' })
                        }
                        disabled={item.status !== 'pending' || batchRunning}
                      >
                        <SelectTrigger
                          className="w-[100px] h-9"
                          aria-label={sprintf(__('Style for %s', 'jkd-toolkit'), item.file.name)}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">{__('Normal', 'jkd-toolkit')}</SelectItem>
                          <SelectItem value="italic">{__('Italic', 'jkd-toolkit')}</SelectItem>
                        </SelectContent>
                      </Select>

                      <button
                        type="button"
                        onClick={() => removeFromQueue(item.id)}
                        disabled={batchRunning && item.status === 'uploading'}
                        aria-label={sprintf(__('Remove %s from queue', 'jkd-toolkit'), item.file.name)}
                        className="text-muted-foreground hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center gap-3">
              <Button
                type="submit"
                variant="primary"
                size="default"
                iconLeft={Upload}
                loading={batchRunning}
                disabled={!family.trim() || pendingCount === 0 || batchRunning}
              >
                {pendingCount > 1
                  ? sprintf(__('Upload %d files', 'jkd-toolkit'), pendingCount)
                  : __('Upload font', 'jkd-toolkit')}
              </Button>
              {queue.length > 0 && (
                <Button
                  type="button"
                  variant="dark"
                  size="default"
                  iconLeft={Trash2}
                  onClick={clearQueue}
                  disabled={batchRunning}
                >
                  {__('Clear queue', 'jkd-toolkit')}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
