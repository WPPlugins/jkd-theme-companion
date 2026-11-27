import { useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface UploadZoneProps {
  /** Context icon (CloudUpload for data files, FileType for fonts, ...). */
  icon: LucideIcon;
  /** Called with the dropped/selected files (already reset for re-selection). */
  onFiles: (files: FileList | null) => void;
  /** `accept` attribute for the hidden input (e.g. ".json", ".woff2,.ttf"). */
  accept?: string;
  multiple?: boolean;
  ariaLabel: string;
  /** Text content (the prompt + optional hint lines). */
  children: React.ReactNode;
  /** Extra classes - e.g. `flex-1` to fill a card height. */
  className?: string;
}

/**
 * The single drag-and-drop upload surface for the admin SPA.
 *
 * Every uploader (data import, font files, ...) shares ONE look here - dashed
 * border, neutral hover/drag states, centered icon + prompt. Only the icon and
 * the copy differ per context (passed in by the caller). Never hand-roll
 * another dashed dropzone; compose this.
 */
export function UploadZone({
  icon: Icon,
  onFiles,
  accept,
  multiple = false,
  ariaLabel,
  children,
  className,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const browse = () => inputRef.current?.click();

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        onFiles(e.dataTransfer.files);
      }}
      onClick={browse}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          browse();
        }
      }}
      className={cn(
        'flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 text-center transition-colors cursor-pointer',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        dragActive
          ? 'border-foreground/40 bg-muted'
          : 'border-border hover:border-foreground/30 hover:bg-muted/50',
        className
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          onFiles(e.target.files);
          // Allow the same file to be re-selected after removal.
          e.target.value = '';
        }}
      />
      <Icon size={32} className="text-muted-foreground opacity-50" aria-hidden />
      <div className="text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
