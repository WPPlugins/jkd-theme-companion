import { useEffect, useRef, useState } from 'react';
import { Slider } from '../ui/slider';
import { cn } from '../../lib/utils';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface RangeControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

function isFloatStep(step: number | null): boolean {
  return step !== null && step % 1 !== 0;
}

function decimalsForStep(step: number | null): number {
  if (step === null || step % 1 === 0) return 0;
  const str = step.toString();
  const dotIndex = str.indexOf('.');
  return dotIndex >= 0 ? str.length - dotIndex - 1 : 0;
}

/**
 * The slider's numeric readout, editable in place.
 *
 * Dragging is fine for "a bit more", useless for "exactly 320", so the number
 * doubles as the input for it. Two deliberate choices:
 *
 *  - It is a TEXT input, not `type="number"`. A number input paints spinner
 *    arrows that have no business next to a slider (the slider IS the stepper),
 *    and hiding them takes a vendor-prefixed rule per browser that WP admin's
 *    own form CSS then fights over.
 *  - The typed value is clamped AND snapped to the control's step, because the
 *    slider cannot represent anything else - a stored 302 on a step of 5 would
 *    silently become 300 the next time the thumb moved.
 */
function EditableValue({
  value,
  display,
  units,
  min,
  max,
  step,
  isFloat,
  decimals,
  onCommit,
}: {
  value: number;
  display: string;
  units?: string;
  min: number;
  max: number;
  step: number;
  isFloat: boolean;
  decimals: number;
  onCommit: (next: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(display);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    const parsed = parseFloat(draft.replace(',', '.'));
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(max, Math.max(min, parsed));
    const snapped = min + Math.round((clamped - min) / step) * step;
    const next = isFloat ? parseFloat(snapped.toFixed(decimals)) : Math.round(snapped);
    if (next !== value) onCommit(next);
  };

  // ONE shell for both states, at a FIXED height, with the unit outside the
  // swap. Rendering the button and the input as two separate rows let their
  // intrinsic metrics differ (an <input> does not lay out like text), so the row
  // grew and twitched the moment the number was clicked. Now only the middle
  // element changes; the box around it does not move.
  const shell = 'flex h-6 w-12 shrink-0 items-center justify-end gap-0.5 text-sm leading-6 tabular-nums';
  const inner = 'h-6 border-0 bg-transparent p-0 text-right text-sm leading-6 text-foreground tabular-nums shadow-none outline-none';

  return (
    <span className={shell}>
      {editing ? (
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          // Opts out of reset.css's native-control block (35px, slab border,
          // focus edge). Those rules are ID-scoped !important, so no class here
          // could take them back off - and this is text inside a row, not a
          // field of its own.
          data-bare
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              setDraft(display);
              setEditing(false);
            }
          }}
          className={cn(inner, 'w-full min-w-0 focus:outline-none focus-visible:outline-none')}
          aria-label={units ? `Value in ${units}` : 'Value'}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft(display);
            setEditing(true);
          }}
          title="Click to type a value"
          className={cn(
            inner,
            // No chrome: it is a number you can click into, not a control. The
            // keyboard outline stays - `:focus-visible` does not fire on a mouse
            // click, so nobody clicking the number ever sees a box.
            'cursor-text hover:text-foreground focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring'
          )}
        >
          {display}
        </button>
      )}
      {units && <span className="text-xs text-muted-foreground">{units}</span>}
    </span>
  );
}

export function RangeControl({ value, onChange, control }: RangeControlProps) {
  const isFloat = isFloatStep(control.step);
  const numValue = typeof value === 'number' ? value : control.min ?? 0;
  const min = control.min ?? 0;
  const max = control.max ?? 100;
  const step = control.step ?? 1;
  const decimals = decimalsForStep(control.step);
  const display = isFloat ? numValue.toFixed(decimals) : `${Math.round(numValue)}`;

  return (
    <div className="flex items-center gap-1.5">
      <Slider
        value={[numValue]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(isFloat ? v : Math.round(v))}
        className="flex-1"
      />
      <EditableValue
        value={numValue}
        display={display}
        units={control.units ?? undefined}
        min={min}
        max={max}
        step={step}
        isFloat={isFloat}
        decimals={decimals}
        onCommit={onChange}
      />
    </div>
  );
}
