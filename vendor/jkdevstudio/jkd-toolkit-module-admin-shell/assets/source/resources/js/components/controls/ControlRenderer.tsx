import type { ReactNode } from 'react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { __ } from '@wordpress/i18n';
import { cn } from '../../lib/utils';
import { evaluateCondition } from '../../utils/conditions';
import { resolveResponsive, controlBreakpoints } from '../../utils/responsive';
import { Languages, RotateCcw, Lock } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { HintLink } from '../ui/hint-link';
import { ResponsiveWrapper } from './ResponsiveWrapper';
import { DisabledChoiceNotice } from './shared/DisabledChoiceNotice';
import { TextControl } from './TextControl';
import { SecretControl } from './SecretControl';
import { TextareaControl } from './TextareaControl';
import { ColorControl } from './ColorControl';
import { ImageControl } from './ImageControl';
import { ToggleControl } from './ToggleControl';
import { SelectControl } from './SelectControl';
import { NumberControl } from './NumberControl';
import { RangeControl } from './RangeControl';
import { RadioControl } from './RadioControl';
import { IconPickerControl } from './IconPickerControl';
import { DimensionsControl } from './DimensionsControl';
import { TypographyControl } from './TypographyControl';
import { RepeaterControl } from './RepeaterControl';
import { MultiSelectControl } from './MultiSelectControl';
import { Select2Control } from './Select2Control';
import { GalleryControl } from './GalleryControl';
import { UrlControl } from './UrlControl';
import { ChooseControl } from './ChooseControl';
import { DateControl } from './DateControl';
import { CodeControl } from './CodeControl';
import { FontPickerControl } from './FontPickerControl';
import { EditorControl } from './EditorControl';
import { NoticeControl } from './NoticeControl';
import { HeadingControl } from './HeadingControl';
import { ButtonControl } from './ButtonControl';

interface ControlRendererProps {
  control: ControlDef;
  value: unknown;
  onChange: (value: unknown) => void;
  /**
   * Full map of all control values in the current section. Used to evaluate the
   * control's `condition` so it can be hidden reactively when its parent value
   * disqualifies it.
   */
  allValues?: Record<string, unknown>;
}

// Control types backed by the WP Media Library - an attachment id with no
// meaningful "default" to reset to, so the reset-to-default affordance is hidden.
const MEDIA_CONTROL_TYPES = ['image', 'gallery'];

/**
 * Order-insensitive structural comparison. A stored object (dimensions,
 * typography, a responsive triple) can come back with its keys in a different
 * order than the declared default, which a JSON.stringify compare would read as
 * a difference and light up the reset button on an untouched field.
 */
function isSameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const aKeys = Object.keys(a as Record<string, unknown>);
  const bKeys = Object.keys(b as Record<string, unknown>);
  if (aKeys.length !== bKeys.length) return false;

  return aKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      isSameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
  );
}

export function ControlRenderer({
  control,
  value,
  onChange,
  allValues,
}: ControlRendererProps) {
  // Active translation plugin (null when neither WPML nor Polylang is active) -
  // drives whether the i18n badge shows and which translator it names.
  const i18nPlugin = useAppStore((s) => s.i18nPlugin);

  // Per-field "reset to default": shown only when the field actually differs from
  // its declared default. Skipped for media controls (an attachment id has no real
  // default) and when no default is declared. Comparison is structural.
  //
  // A responsive control is compared as a resolved per-breakpoint map on both
  // sides, so a partial or scalar stored value still matches its default. The
  // reset writes the whole control back, every breakpoint at once.
  const isAtDefault = control.responsive
    ? isSameValue(
        resolveResponsive(value, control.default, controlBreakpoints(control)),
        resolveResponsive(undefined, control.default, controlBreakpoints(control)),
      )
    : isSameValue(value, control.default);

  const showReset =
    !control.readonly &&
    !MEDIA_CONTROL_TYPES.includes(control.type) &&
    control.default !== undefined &&
    !isAtDefault;

  // Conditional visibility - evaluated against allValues. If allValues isn't
  // provided (legacy callers), fall back to a single-control map so simple
  // self-referential conditions still work.
  const visible = evaluateCondition(control.condition, allValues ?? { [control.id]: value });

  if (!visible) {
    return null;
  }

  // Notice is value-less and full-width: it carries no label/input split, so it
  // renders OUTSIDE the standard control grid. Its `condition` is already
  // evaluated above, so a notice can show/hide reactively like any other field.
  if (control.type === 'notice') {
    return <NoticeControl control={control} />;
  }

  // Heading is value-less and full-width too: a decorative section title that
  // separates blocks of settings inside one group. Same reactive-condition and
  // outside-the-grid treatment as notice.
  if (control.type === 'heading') {
    return <HeadingControl control={control} />;
  }

  // Button is value-less and interactive: it triggers a server-side action and
  // shows the handler's live messages/progress rather than editing a value, so it
  // renders full-width outside the label/input grid (like notice/heading). Its
  // `condition` is already evaluated above, so it can show/hide reactively.
  if (control.type === 'button') {
    return <ButtonControl control={control} />;
  }

  const renderInput = (bpValue: unknown, bpOnChange: (next: unknown) => void): ReactNode => {
    switch (control.type) {
      case 'text':
        return <TextControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'password':
        return <SecretControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'textarea':
        return <TextareaControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'color':
        return <ColorControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'image':
        return <ImageControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'toggle':
        return <ToggleControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'select':
        return <SelectControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'number':
        return <NumberControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'range':
        return <RangeControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'radio':
        return <RadioControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'icon_picker':
        return <IconPickerControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'dimensions':
        return <DimensionsControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'typography':
        return <TypographyControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'repeater':
        return <RepeaterControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'multi_select':
        return <MultiSelectControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'select2':
        return <Select2Control value={bpValue} onChange={bpOnChange} control={control} />;
      case 'gallery':
        return <GalleryControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'url':
        return <UrlControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'choose':
        return <ChooseControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'date':
        return <DateControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'code':
        return <CodeControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'editor':
        return <EditorControl value={bpValue} onChange={bpOnChange} control={control} />;
      case 'font_picker':
        return (
          <FontPickerControl
            value={bpValue}
            onChange={(v) => bpOnChange(v)}
            control={control}
          />
        );
      default:
        return (
          <span className="text-sm text-muted-foreground">
            Unsupported control type: {control.type}
          </span>
        );
    }
  };

  // Typography is the one responsive control that drives its OWN breakpoint tabs
  // (the font family stays static across breakpoints while size/weight/... vary),
  // so it is NEVER wrapped by the generic ResponsiveWrapper - it receives the full
  // value + onChange and slices breakpoints internally.
  const body = control.responsive && control.type !== 'typography' ? (
    <ResponsiveWrapper control={control} value={value} onChange={onChange}>
      {(bpValue, bpOnChange) => renderInput(bpValue, bpOnChange)}
    </ResponsiveWrapper>
  ) : (
    renderInput(value, onChange)
  );

  // `extra.layout => 'full'` stacks the control UNDER its label + description
  // instead of beside them; declared per control (see ThemeOptionsGroup::add()).
  const fullWidth = String(control.extra?.layout ?? '') === 'full';

  return (
    // Control rows run full-width with a symmetric 50/50 split: the label +
    // description column on the left, the input column on the right. The
    // sm:gap-12 (48px) gives extra breathing room between the two halves
    // (~+15px over the previous gap-8) so dense fields don't crowd labels.
    // The id is the anchor a `?control=` deep-link (global search) scrolls to.
    <div
      id={`jkd-control-${control.id}`}
      className={cn(
        'py-5 border-t border-border first:border-t-0 first:pt-0',
        fullWidth
          ? 'flex flex-col gap-4'
          : 'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-12',
      )}
    >
      <div>
        {/* min-h-6 reserves the icon-button row height (24px) whether or not the
            reset affordance is present, so the description below never shifts
            down when the reset button appears/disappears. */}
        <div className="flex min-h-6 items-center gap-2">
          <Label className="block leading-snug select-text">{control.label}</Label>
          {control.translatable && i18nPlugin && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex shrink-0">
                  <Badge variant="info" size="sm" className="gap-1 cursor-default">
                    <Languages className="h-3 w-3" />
                    i18n
                  </Badge>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {__('This value can be translated per language.', 'jkd-toolkit')}
              </TooltipContent>
            </Tooltip>
          )}
          {showReset && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                  onClick={() => onChange(control.default)}
                >
                  <RotateCcw size={13} />
                  <span className="sr-only">{__('Reset to default', 'jkd-toolkit')}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{__('Reset this field to its default value', 'jkd-toolkit')}</TooltipContent>
            </Tooltip>
          )}
        </div>
        {control.description && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {control.description}
          </p>
        )}
        {control.hint_url && (
          <HintLink url={control.hint_url} text={control.hint_text} className="mt-2" />
        )}
        {control.readonly && control.readonly_note && (
          <div className="mt-2 flex items-start gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
            <Lock className="mt-0.5 h-3 w-3 shrink-0" />
            <span className="leading-relaxed">{control.readonly_note}</span>
          </div>
        )}
      </div>
      {/* A locked scalar shows its value but blocks edits. The disabled fieldset
          neutralizes native inputs; pointer-events-none covers the div-based
          controls (color/icon pickers). The save path is the real guard. */}
      <div>
        {control.readonly ? (
          <fieldset disabled className="m-0 min-w-0 border-0 p-0 opacity-70 pointer-events-none">
            {body}
          </fieldset>
        ) : (
          body
        )}
        <DisabledChoiceNotice control={control} value={value} />
      </div>
    </div>
  );
}
