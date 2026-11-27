import { useMemo } from 'react';
import type { Breakpoint, ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { getResponsiveValue, isResponsiveValue, controlBreakpoints } from '../../utils/responsive';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { BreakpointPicker } from './shared/BreakpointPicker';
import { useSyncedBreakpoint } from './shared/useSyncedBreakpoint';
import { FontPickerControl } from './FontPickerControl';
import type { FontPickerValue } from './FontPickerControl';
import { useAppStore } from '@/store/appStore';

interface TypographyControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

type Field =
  | 'family'
  | 'size'
  | 'weight'
  | 'line_height'
  | 'letter_spacing'
  | 'text_transform'
  | 'font_style'
  | 'font_stretch'
  | 'font_variation_settings';

type NumericField = 'size' | 'line_height' | 'letter_spacing' | 'font_stretch';

interface TypographyValue {
  family: string;
  size: number;
  weight: string;
  line_height: number;
  letter_spacing: number;
  text_transform: string;
  font_style: string;
  font_stretch: number | string;
  font_variation_settings: string;
}

// The base 5 render by default; everything after them is opt-in - extra.fields is
// the EXACT set the control edits, stores and emits.
const BASE_FIELDS: Field[] = ['family', 'size', 'weight', 'line_height', 'letter_spacing'];
const SUPPORTED_FIELDS: Field[] = [
  ...BASE_FIELDS,
  'text_transform',
  'font_style',
  'font_stretch',
  'font_variation_settings',
];
const NUMERIC_FIELDS: NumericField[] = ['size', 'line_height', 'letter_spacing', 'font_stretch'];

// Subfields that are ONE value for the whole control. The family always is; the
// rest come from extra.shared_fields (mirrors TypographyValue::sharedFields).
const ALWAYS_SHARED: Field[] = ['family'];

const FIELD_LABELS: Record<Field, string> = {
  family: 'Family',
  size: 'Size',
  weight: 'Weight',
  line_height: 'Line height',
  letter_spacing: 'Letter spacing',
  text_transform: 'Text transform',
  font_style: 'Font style',
  font_stretch: 'Width',
  font_variation_settings: 'Variable axes',
};

const TEXT_TRANSFORMS = ['none', 'capitalize', 'uppercase', 'lowercase'];
const FONT_STYLES = ['normal', 'italic', 'oblique'];

// A named width (condensed / expanded / ...) is a CSS keyword, stored instead of
// a number and emitted without a unit.
const FONT_STRETCH_KEYWORDS = [
  'normal',
  'ultra-condensed',
  'extra-condensed',
  'condensed',
  'semi-condensed',
  'semi-expanded',
  'expanded',
  'extra-expanded',
  'ultra-expanded',
];

const DEFAULT_UNITS: Record<string, string> = {
  size: 'px',
  letter_spacing: 'em',
  line_height: '',
  font_stretch: '%',
};

function coerce(raw: unknown, defaults: TypographyValue): TypographyValue {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    family: typeof v.family === 'string' ? v.family : defaults.family,
    size: typeof v.size === 'number' ? v.size : defaults.size,
    weight: typeof v.weight === 'string' ? v.weight : defaults.weight,
    line_height: typeof v.line_height === 'number' ? v.line_height : defaults.line_height,
    letter_spacing:
      typeof v.letter_spacing === 'number' ? v.letter_spacing : defaults.letter_spacing,
    text_transform: typeof v.text_transform === 'string' ? v.text_transform : defaults.text_transform,
    font_style: typeof v.font_style === 'string' ? v.font_style : defaults.font_style,
    font_stretch:
      typeof v.font_stretch === 'number' || typeof v.font_stretch === 'string'
        ? v.font_stretch
        : defaults.font_stretch,
    font_variation_settings:
      typeof v.font_variation_settings === 'string'
        ? v.font_variation_settings
        : defaults.font_variation_settings,
  };
}

/** A stored axis value that is a CSS keyword rather than a number. */
function isKeyword(value: unknown): boolean {
  return typeof value === 'string' && value !== '' && Number.isNaN(Number(value));
}

/**
 * Convert a plain string family into a FontPickerValue. Wrapped in a synthetic
 * control def that only shows family (no variant/subsets picker) and offers the
 * "Inherit (global)" entry, so the family defaults to inheriting the global font
 * rather than an empty input.
 */
function familyToFontPickerValue(family: string): FontPickerValue {
  return { family, source: 'system', variant: '400', subsets: [] };
}

export function TypographyControl({ value, onChange, control }: TypographyControlProps) {
  const fontsDisabled = useAppStore((s) => s.disabledModules.includes('fonts_library'));
  const responsive = !!control.responsive;
  const breakpoints = controlBreakpoints(control);
  const [breakpoint, setBreakpoint] = useSyncedBreakpoint(breakpoints);

  const fonts = useMemo<Record<string, string[]>>(() => {
    const raw = control.extra?.fonts;
    if (!raw || typeof raw !== 'object') return {};
    const out: Record<string, string[]> = {};
    for (const [family, weights] of Object.entries(raw as Record<string, unknown>)) {
      out[family] = Array.isArray(weights) ? weights.map(String) : [];
    }
    return out;
  }, [control.extra]);

  const fields = useMemo<Field[]>(() => {
    const raw = control.extra?.fields;
    if (!Array.isArray(raw)) return BASE_FIELDS;
    const filtered = raw.filter((f): f is Field => SUPPORTED_FIELDS.includes(f as Field));
    return filtered.length === 0 ? BASE_FIELDS : filtered;
  }, [control.extra]);

  const shared = useMemo<Field[]>(() => {
    const raw = control.extra?.shared_fields;
    const declared = Array.isArray(raw)
      ? raw.filter((f): f is Field => SUPPORTED_FIELDS.includes(f as Field))
      : [];
    return [...ALWAYS_SHARED, ...declared.filter((f) => !ALWAYS_SHARED.includes(f))];
  }, [control.extra]);

  const units = useMemo<Record<string, string>>(() => {
    const raw = control.extra?.units;
    return {
      ...DEFAULT_UNITS,
      ...(raw && typeof raw === 'object' ? (raw as Record<string, string>) : {}),
    };
  }, [control.extra]);

  const defaults: TypographyValue = {
    family: '',
    size: 16,
    weight: '400',
    line_height: 1.5,
    letter_spacing: 0,
    text_transform: 'none',
    font_style: 'normal',
    font_stretch: 'normal',
    font_variation_settings: '',
    ...(control.default && typeof control.default === 'object' && !isResponsiveValue(control.default)
      ? (control.default as Record<string, unknown>)
      : {}),
  } as TypographyValue;

  // Read a breakpoint's resolved typography object. Non-responsive controls read
  // the flat value directly; responsive ones slice the per-breakpoint shape with
  // inheritance.
  const readTypo = (bp: Breakpoint): TypographyValue =>
    responsive
      ? coerce(getResponsiveValue(value, bp, control.default, breakpoints), defaults)
      : coerce(value, defaults);

  const active = readTypo(breakpoint);

  // A SHARED subfield is one value for the whole control, so it is read from the
  // widest slice whatever tab is open, and written to every breakpoint. The family
  // always is; extra.shared_fields adds the rest.
  const base = responsive ? readTypo(breakpoints[0]) : active;
  const read = <K extends keyof TypographyValue>(field: K): TypographyValue[K] =>
    shared.includes(field as Field) ? base[field] : active[field];
  const familyValue = read('family');
  const allowedWeights = fonts[familyValue] ?? ['400', '500', '600', '700'];

  // FontPicker synthetic control - shows only family, offers the Inherit entry.
  const fontPickerControl: ControlDef = {
    ...control,
    type: 'font_picker' as const,
    responsive: false,
    extra: {
      ...(control.extra ?? {}),
      inherit: true,
      allow_variants: false, // variant is handled by weight select below
      allow_subsets: false,
    },
  };

  // Rebuild the per-breakpoint object, touching only the legs the user already set
  // plus the widest and the `edited` one. An unset leg stays unset and keeps
  // following the next wider one, so a Desktop edit carries down until a narrower
  // breakpoint is changed by hand.
  // ponytail: a leg is stored whole, so once Tablet is edited it stops following
  // Desktop for its other subfields too; store partial legs if that bites.
  const buildAllBreakpoints = (
    transform: (t: TypographyValue, bp: Breakpoint) => TypographyValue,
    edited?: Breakpoint,
  ): Record<string, TypographyValue> => {
    const stored = isResponsiveValue(value) ? (value as Record<string, unknown>) : {};
    const out: Record<string, TypographyValue> = {};
    breakpoints.forEach((bp, i) => {
      if (i === 0 || bp === edited || bp in stored) out[bp] = transform(readTypo(bp), bp);
    });
    return out;
  };

  // Write one subfield: a shared one lands on every breakpoint, a per-breakpoint
  // one only on the active tab (or on the flat value).
  const update = (field: keyof TypographyValue, value: TypographyValue[keyof TypographyValue]) => {
    const next = { [field]: value } as Partial<TypographyValue>;
    if (!responsive) {
      onChange({ ...active, ...next });
      return;
    }
    if (shared.includes(field as Field)) {
      onChange(buildAllBreakpoints((t) => ({ ...t, ...next })));
      return;
    }
    onChange(buildAllBreakpoints((t, bp) => (bp === breakpoint ? { ...t, ...next } : t), breakpoint));
  };

  // Update the static family across ALL breakpoints. On a family change the
  // per-breakpoint weight is re-validated against the new family's allowed set.
  const updateFamily = (newFamily: string) => {
    const allowed = fonts[newFamily] ?? ['400', '500', '600', '700'];
    const validWeight = (w: string) => (allowed.includes(w) ? w : (allowed[0] ?? '400'));
    if (!responsive) {
      onChange({ ...active, family: newFamily, weight: validWeight(active.weight) });
      return;
    }
    onChange(buildAllBreakpoints((t) => ({ ...t, family: newFamily, weight: validWeight(t.weight) })));
  };

  const handleNumeric = (field: NumericField, raw: string) => {
    if (raw === '') {
      update(field, 0);
      return;
    }
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed)) {
      update(field, parsed);
    }
  };

  return (
    <div className="space-y-3">
      {/* Font family - static, rendered ABOVE the breakpoint tabs so switching
          devices never re-picks the typeface. */}
      {fields.includes('family') && !fontsDisabled && (
        <div>
          <label className="text-sm text-muted-foreground block mb-1">{FIELD_LABELS.family}</label>
          <FontPickerControl
            value={familyToFontPickerValue(familyValue)}
            onChange={(fp: FontPickerValue) => updateFamily(fp.family)}
            control={fontPickerControl}
          />
        </div>
      )}

      {/* Breakpoint switcher - drives every subfield BELOW it (size, weight, ...)
          while the family above stays untouched. */}
      {responsive && (
        <div className="flex justify-end">
          <BreakpointPicker active={breakpoint} onChange={setBreakpoint} breakpoints={breakpoints} />
        </div>
      )}

      {fields.includes('weight') && (
        <div className="grid grid-cols-3 items-center gap-3">
          <label className="text-sm text-muted-foreground">{FIELD_LABELS.weight}</label>
          <div className="col-span-2">
            <Select
              value={read('weight')}
              onValueChange={(v) => update('weight', v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allowedWeights.map((w) => (
                  <SelectItem key={w} value={w}>
                    {w}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {NUMERIC_FIELDS.map((field) =>
        fields.includes(field) ? (
          <div key={field} className="grid grid-cols-3 items-center gap-3">
            <label className="text-sm text-muted-foreground">{FIELD_LABELS[field]}</label>
            <div className="col-span-2 relative">
              <Input
                type={field === 'font_stretch' ? 'text' : 'number'}
                step={field === 'line_height' ? 0.1 : field === 'letter_spacing' ? 0.01 : 1}
                // font-stretch takes a percentage OR a named width, so the input
                // accepts both and only the number carries the unit.
                list={field === 'font_stretch' ? 'jkd-font-stretch-keywords' : undefined}
                value={read(field)}
                onChange={(e) =>
                  field === 'font_stretch' && FONT_STRETCH_KEYWORDS.includes(e.target.value)
                    ? update('font_stretch', e.target.value)
                    : handleNumeric(field, e.target.value)
                }
                className={units[field] && !isKeyword(read(field)) ? 'pr-10' : undefined}
              />
              {field === 'font_stretch' && (
                <datalist id="jkd-font-stretch-keywords">
                  {FONT_STRETCH_KEYWORDS.map((kw) => (
                    <option key={kw} value={kw} />
                  ))}
                </datalist>
              )}
              {units[field] && !isKeyword(read(field)) && (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-2xs text-muted-foreground">
                  {units[field]}
                </span>
              )}
            </div>
          </div>
        ) : null,
      )}

      {fields.includes('font_variation_settings') && (
        <div className="grid grid-cols-3 items-center gap-3">
          <label className="text-sm text-muted-foreground">
            {FIELD_LABELS.font_variation_settings}
          </label>
          <div className="col-span-2">
            <Input
              type="text"
              spellCheck={false}
              placeholder='"wdth" 85, "wght" 600'
              value={read('font_variation_settings')}
              onChange={(e) => update('font_variation_settings', e.target.value)}
            />
          </div>
        </div>
      )}

      {([
        ['text_transform', TEXT_TRANSFORMS] as const,
        ['font_style', FONT_STYLES] as const,
      ]).map(([field, options]) =>
        fields.includes(field) ? (
          <div key={field} className="grid grid-cols-3 items-center gap-3">
            <label className="text-sm text-muted-foreground">{FIELD_LABELS[field]}</label>
            <div className="col-span-2">
              <Select value={read(field)} onValueChange={(v) => update(field, v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {options.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        ) : null,
      )}
    </div>
  );
}
