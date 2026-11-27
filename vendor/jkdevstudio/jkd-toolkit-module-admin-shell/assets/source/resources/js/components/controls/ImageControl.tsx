import { useState, useEffect } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { Button } from '../ui/button';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface WpAttachment {
  get: (key: string) => string | number;
  fetch: () => Promise<unknown> | { done: (cb: () => void) => void };
}

interface WpMediaFrame {
  open: () => void;
  on: (event: string, callback: () => void) => void;
  state: () => {
    get: (key: string) => {
      first: () => WpAttachment;
    };
  };
}

interface WpMedia {
  (args: {
    title?: string;
    multiple?: boolean;
    library?: { type?: string };
    button?: { text?: string };
  }): WpMediaFrame;
  attachment: (id: number) => WpAttachment;
}

declare global {
  interface Window {
    wp?: { media: WpMedia };
  }
}

interface ImageControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

/**
 * Pixel box a media preview may occupy, resolved server-side from the control's
 * `extra.preview_size` slug (registered image sizes live in PHP). Absent when the
 * field declares `full`, an unregistered slug, or nothing at all.
 */
export interface PreviewBox {
  width: number;
  height: number;
}

export function previewBoxOf(control: ControlDef): PreviewBox | null {
  const box = control.extra?.preview_box as Partial<PreviewBox> | undefined;
  if (!box || typeof box.width !== 'number' || typeof box.height !== 'number') {
    return null;
  }
  return { width: box.width, height: box.height };
}

export function ImageControl({ value, onChange, control }: ImageControlProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const box = previewBoxOf(control);

  const attachmentId = typeof value === 'number' ? value : 0;

  useEffect(() => {
    if (attachmentId <= 0) {
      setPreviewUrl('');
      return;
    }

    if (!window.wp?.media?.attachment) {
      return;
    }

    let cancelled = false;
    const att = window.wp.media.attachment(attachmentId);

    const apply = () => {
      if (cancelled) return;
      const url = att.get('url');
      if (typeof url === 'string' && url) {
        setPreviewUrl(url);
      }
    };

    const cached = att.get('url');
    if (typeof cached === 'string' && cached) {
      setPreviewUrl(cached);
      return;
    }

    const result = att.fetch();
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      (result as Promise<unknown>).then(apply).catch(() => {});
    } else if (result && typeof (result as { done?: (cb: () => void) => void }).done === 'function') {
      (result as { done: (cb: () => void) => void }).done(apply);
    }

    return () => {
      cancelled = true;
    };
  }, [attachmentId]);

  const openMediaLibrary = () => {
    if (!window.wp?.media) {
      console.warn('WordPress Media Library (wp.media) is not available.');
      return;
    }

    const frame = window.wp.media({
      title: 'Select Image',
      multiple: false,
      library: { type: 'image' },
      button: { text: 'Use this image' },
    });

    frame.on('select', () => {
      const attachment = frame.state().get('selection').first();
      const id = attachment.get('id') as number;
      const url = attachment.get('url') as string;
      onChange(id);
      setPreviewUrl(url);
    });

    frame.open();
  };

  const handleRemove = () => {
    onChange(0);
    setPreviewUrl('');
  };

  const hasImage = attachmentId > 0 || previewUrl !== '';

  // The declared box replaces the default 128px square outright (width AND
  // height), so the frame is exactly the size the author asked for.
  const boxStyle = box ? { width: box.width, height: box.height } : undefined;

  return (
    <div className="flex flex-col gap-3">
      {hasImage ? (
        // Outer wrapper has NO overflow clip - the -top-2 -right-2 remove
        // button must stay fully visible. Inner div clips the image only.
        // `preview_size` sizes the whole frame, border included, so a declared
        // `thumbnail` is a 150x150 box here and not a 150px file blown up into
        // the default 128px square.
        <div className="relative inline-flex w-32 h-32" style={boxStyle}>
          <div className="w-full h-full inline-flex items-center justify-center rounded-lg border border-border bg-muted/30 overflow-hidden">
            <img
              src={previewUrl}
              alt="Selected"
              className="max-w-full max-h-full object-contain"
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            size="icon-xs"
            onClick={handleRemove}
            aria-label="Remove image"
            className="absolute -top-2 -right-2 rounded-full z-10 shadow-sm"
          >
            <X />
          </Button>
        </div>
      ) : (
        <div
          className="w-32 h-32 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center gap-2"
          style={boxStyle}
        >
          <ImageIcon size={24} className="text-muted-foreground" />
          <span className="text-xs text-muted-foreground">No image</span>
        </div>
      )}
      <Button
        type="button"
        variant="dark"
        size="sm"
        iconLeft={ImageIcon}
        onClick={openMediaLibrary}
        className="w-fit"
      >
        {hasImage ? 'Change Image' : 'Select Image'}
      </Button>
    </div>
  );
}
