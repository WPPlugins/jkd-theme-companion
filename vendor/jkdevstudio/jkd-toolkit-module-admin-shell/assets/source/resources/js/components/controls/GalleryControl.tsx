import { useState } from 'react';
import { ImagePlus, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { previewBoxOf } from './ImageControl';

interface GalleryControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

interface AttachmentLite {
  id: number;
  url: string;
}

export function GalleryControl({ value, onChange, control }: GalleryControlProps) {
  const ids: number[] = Array.isArray(value)
    ? (value as unknown[]).filter((v): v is number => typeof v === 'number' && v > 0)
    : [];

  // Cache of attachment URLs picked up from wp.media. WP doesn't expose a sync
  // "get URL by ID" API in the SPA context, so we rely on what the user just
  // selected. IDs without a cached URL render as a numeric placeholder.
  const [previews, setPreviews] = useState<Record<number, string>>({});

  const max = typeof control.extra?.max === 'number' ? control.extra.max : Number.POSITIVE_INFINITY;
  const min = typeof control.extra?.min === 'number' ? control.extra.min : 0;

  // `preview_size` caps the TILE here: the grid lays out cells at the declared
  // size instead of splitting the column into a fixed number of stretched ones.
  const box = previewBoxOf(control);
  const gridStyle = box
    ? { gridTemplateColumns: `repeat(auto-fill, minmax(0, ${box.width}px))` }
    : undefined;

  const openPicker = () => {
    if (!window.wp?.media) {
      console.warn('WordPress Media Library (wp.media) is not available.');
      return;
    }

    const frame = window.wp.media({
      title: 'Select Images',
      multiple: 'add' as unknown as boolean,
      library: { type: 'image' },
      button: { text: 'Add to gallery' },
    });

    frame.on('select', () => {
      const collection = frame.state().get('selection') as unknown as {
        toJSON: () => Array<{ id: number; url: string }>;
      };
      const picked = collection.toJSON();
      const newIds = picked.map((a) => a.id).filter((id) => !ids.includes(id));
      const merged = [...ids, ...newIds].slice(0, max === Number.POSITIVE_INFINITY ? undefined : max);

      setPreviews((prev) => {
        const next = { ...prev };
        picked.forEach((a) => {
          next[a.id] = a.url;
        });
        return next;
      });

      onChange(merged);
    });

    frame.open();
  };

  const removeAt = (i: number) => {
    if (ids.length <= min) return;
    onChange(ids.filter((_, idx) => idx !== i));
  };

  const move = (i: number, direction: -1 | 1) => {
    const j = i + direction;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {ids.length > 0 && (
        <div
          className={cn('grid gap-2', !box && 'grid-cols-4 sm:grid-cols-5 md:grid-cols-6')}
          style={gridStyle}
        >
          {ids.map((id, i) => {
            const url = previews[id];
            return (
              <div
                key={`${id}-${i}`}
                className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
              >
                {url ? (
                  <img src={url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xs font-mono text-muted-foreground">
                    #{id}
                  </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      className="inline-flex h-7 w-7 items-center justify-center rounded bg-white/90 text-foreground hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                      aria-label="Move left"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === ids.length - 1}
                      className="inline-flex h-7 w-7 items-center justify-center rounded bg-white/90 text-foreground hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                      aria-label="Move right"
                    >
                      <ChevronRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAt(i)}
                      disabled={ids.length <= min}
                      className="inline-flex h-7 w-7 items-center justify-center rounded bg-red-500/90 text-white hover:bg-red-500 disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                      aria-label="Remove"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Button
        type="button"
        variant="dark"
        size="sm"
        iconLeft={ImagePlus}
        onClick={openPicker}
        disabled={ids.length >= max}
        className="w-fit"
      >
        {ids.length === 0 ? 'Add images' : 'Add more'}
      </Button>
    </div>
  );
}
