import { useNavigate } from 'react-router';
import { __ } from '@wordpress/i18n';
import { Library } from 'lucide-react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { useFontsLibrary } from '@packages/module-fonts-library/resources/js/useFonts';
import type { FontLibraryItem } from '@packages/module-fonts-library/resources/js/useFonts';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import { useFontPreview } from '@/lib/useFontPreview';
import { useAppStore } from '@/store/appStore';

export interface FontPickerValue {
  family: string;
  source: string;
  variant: string;
  subsets: string[];
}

interface FontPickerControlProps {
  value: unknown;
  onChange: (value: FontPickerValue) => void;
  control: ControlDef;
}

function coerce(raw: unknown): FontPickerValue {
  if (raw && typeof raw === 'object') {
    const v = raw as Record<string, unknown>;
    return {
      family:  typeof v.family  === 'string' ? v.family.trim()  : '',
      source:  typeof v.source  === 'string' ? v.source  : 'system',
      variant: typeof v.variant === 'string' ? v.variant : '400',
      subsets: Array.isArray(v.subsets) ? v.subsets.map(String) : [],
    };
  }
  return { family: '', source: 'system', variant: '400', subsets: [] };
}

function sourceLabel(source: string): string {
  const map: Record<string, string> = {
    google:    'Google Fonts',
    typekit:   'Typekit',
    custom:    'Custom',
    system:    'System',
    wordpress: 'WordPress',
  };
  return map[source] ?? source.charAt(0).toUpperCase() + source.slice(1);
}

export function FontPickerControl({ value, onChange, control }: FontPickerControlProps) {
  const navigate = useNavigate();
  // No library to pick from when the theme switched the Fonts Library off.
  const fontsDisabled = useAppStore((s) => s.disabledModules.includes('fonts_library'));
  const { data, isLoading, isError } = useFontsLibrary(!fontsDisabled);
  const current = coerce(value);

  const allowedSources: string[] | undefined = Array.isArray(control.extra?.sources)
    ? control.extra.sources as string[]
    : undefined;

  const libraryItems: FontLibraryItem[] = data?.items ?? [];
  const nativeItems: FontLibraryItem[] = data?.native ?? [];
  const filteredLibrary = allowedSources
    ? libraryItems.filter((f) => allowedSources.includes(f.source))
    : libraryItems;
  // Native WordPress fonts (Appearance > Fonts) are ALWAYS offered, in their own
  // "WordPress" group, regardless of an `extra.sources` restriction.
  const filteredItems = [...filteredLibrary, ...nativeItems];

  useFontPreview(filteredItems);

  const grouped = filteredItems.reduce<Record<string, FontLibraryItem[]>>((acc, f) => {
    if (!acc[f.source]) acc[f.source] = [];
    acc[f.source].push(f);
    return acc;
  }, {});

  // Opt-in "Inherit" entry (used by the typography control): an explicit first
  // option that maps to an EMPTY family, so the trigger reads "Inherit (global)"
  // instead of a blank placeholder and the element falls back to the site's
  // global font via the CSS cascade until the user picks a concrete family.
  const allowInherit = control.extra?.inherit === true;
  const INHERIT_VALUE = '__inherit__';
  const selectValue = allowInherit && current.family === '' ? INHERIT_VALUE : current.family;

  const handleFamilyChange = (family: string) => {
    if (allowInherit && family === INHERIT_VALUE) {
      onChange({ family: '', source: 'system', variant: '400', subsets: [] });
      return;
    }
    const fam = filteredItems.find((f) => f.family === family);
    onChange({
      family,
      source:  fam?.source ?? 'system',
      variant: '400',
      subsets: [],
    });
  };

  if (fontsDisabled) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-2/3 rounded-lg" />
      </div>
    );
  }

  if (isError) {
    return <p className="text-xs text-destructive">Failed to load fonts library.</p>;
  }

  if (filteredItems.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 p-4 rounded-lg border border-dashed border-border bg-muted/30">
        <div className="inline-flex items-center gap-1.5 text-sm text-foreground">
          <Library size={14} aria-hidden="true" className="text-muted-foreground" />
          No fonts in your site library yet
        </div>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => navigate('/fonts/catalog')}
          className="h-auto p-0"
        >
          Add fonts to library
        </Button>
      </div>
    );
  }

  const previewText =
    (control.extra?.preview_text as string | undefined) ??
    'The quick brown fox jumps over the lazy dog. 0123456789 - Pack my box with five dozen liquor jugs.';

  return (
    <div className="flex flex-col gap-3">
      <Select value={selectValue} onValueChange={handleFamilyChange}>
        <SelectTrigger className="w-full" aria-label="Select font family">
          <SelectValue placeholder="- Select font -" />
        </SelectTrigger>
        <SelectContent>
          {allowInherit && (
            <SelectItem value={INHERIT_VALUE}>
              {__('Inherit (global)', 'jkd-toolkit')}
            </SelectItem>
          )}
          {Object.entries(grouped).map(([src, families]) => (
            <SelectGroup key={src}>
              <SelectLabel>{sourceLabel(src)}</SelectLabel>
              {families.map((f) => (
                <SelectItem
                  key={f.family}
                  value={f.family}
                  style={{ fontFamily: `'${f.family}', sans-serif` }}
                >
                  {f.family}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>

      {current.family && (
        <div className="space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">
            {__('Font Preview:', 'jkd-toolkit')}
          </span>
          <div
            className="px-3 py-2.5 bg-muted/40 rounded-lg border border-border text-sm leading-relaxed text-foreground overflow-hidden"
            style={{ fontFamily: `'${current.family}', sans-serif` }}
          >
            {previewText}
          </div>
        </div>
      )}

      <Button
        type="button"
        variant="link"
        size="sm"
        onClick={() => navigate('/fonts')}
        className="h-auto p-0 text-muted-foreground hover:text-foreground self-start underline underline-offset-2"
      >
        Manage library
      </Button>
    </div>
  );
}
