import { TriangleAlert } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Alert, AlertDescription } from '../../ui/alert';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

/** Control types that carry a per-option `extra.disabled` list. */
const CHOICE_TYPES = ['select', 'radio', 'choose', 'multi_select', 'select2'];

/**
 * The per-option disable list (`extra.disabled` = string[] of choice values).
 * A theme greys out a choice whose requirement is absent (e.g. "Elementor
 * Template" when Elementor is not active) while keeping it visible.
 */
export function disabledChoiceValues(control: ControlDef): string[] {
  return Array.isArray(control.extra?.disabled)
    ? (control.extra.disabled as unknown[]).map(String)
    : [];
}

/**
 * Flatten a stored value into the choice keys it holds. Covers the single key,
 * the multi_select list, and the per-breakpoint map a responsive control stores.
 */
function activeKeys(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String);
  }
  if (value !== null && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).flatMap(activeKeys);
  }
  if (value === null || value === undefined || value === '') {
    return [];
  }
  return [String(value)];
}

interface DisabledChoiceNoticeProps {
  control: ControlDef;
  value: unknown;
}

/**
 * Shown when the SAVED value points at a choice the theme has since disabled.
 * Without it the admin and the front-end disagree silently: the field keeps
 * displaying the old selection while the site already renders the fallback,
 * because `Theme::option()` gates that key on read.
 */
export function DisabledChoiceNotice({ control, value }: DisabledChoiceNoticeProps) {
  if (!CHOICE_TYPES.includes(control.type)) {
    return null;
  }

  const disabled = disabledChoiceValues(control);
  if (disabled.length === 0) {
    return null;
  }

  if (!activeKeys(value).some((key) => disabled.includes(key))) {
    return null;
  }

  return (
    <Alert variant="warning" icon={TriangleAlert} className="mt-2 py-1.5 text-xs">
      <AlertDescription className="text-xs leading-relaxed">
        {__(
          "This option isn't available right now, so your site uses the default instead. Your saved choice comes back when the option does.",
          'jkd-toolkit',
        )}
      </AlertDescription>
    </Alert>
  );
}
