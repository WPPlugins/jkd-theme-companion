<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ChoiceGate;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `select2` controls (searchable dropdown).
 *
 * One control type, two storage shapes gated on `extra.multiple`:
 *   - multiple = true  -> `list<string>` of selected choice keys (like multi_select).
 *   - multiple = false -> single `string` choice key ('' when unset/invalid).
 *
 * Choices are read through ControlDefinition::resolvedChoices() so `select2`
 * controls that resolve their options lazily via `choices_callback` validate
 * against the real, callback-produced option set on save/import. The callback
 * runs only on these admin write paths - never on the front-end read path.
 *
 * AJAX remote controls (search_callback set) have an UNBOUNDED option set that
 * can't be enumerated on save, so their values are trusted as opaque string keys
 * (cleaned, de-duplicated, capped) rather than filtered against a choice list.
 */
class Select2Sanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): array|string
    {
        return $this->isMultiple($def)
            ? $this->sanitizeMultiple($value, $def)
            : $this->sanitizeSingle($value, $def);
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        $remote  = $def->hasSearchCallback();
        $allowed = $remote ? [] : $this->allowedKeys($def);

        if ($this->isMultiple($def)) {
            if (!is_array($value)) {
                return 'must be a list of choice keys';
            }

            foreach ($value as $i => $key) {
                if (!is_string($key) && !is_int($key)) {
                    return "[{$i}]: must be a string";
                }
                if (!$remote && !in_array((string) $key, $allowed, strict: true)) {
                    return "[{$i}]: \"{$key}\" is not in choices";
                }
            }

            $min = $this->resolveBound($def, 'min');
            if ($min !== null && count($value) < $min) {
                return "must have at least {$min} item(s)";
            }

            $max = $this->resolveBound($def, 'max');
            if ($max !== null && count($value) > $max) {
                return "must have at most {$max} item(s)";
            }

            return null;
        }

        if (!is_string($value) && !is_int($value)) {
            return 'must be a string';
        }
        if ((string) $value === '') {
            return null;
        }
        if (!$remote && !in_array((string) $value, $allowed, strict: true)) {
            return 'must be one of: ' . implode(', ', $allowed);
        }

        return null;
    }

    /**
     * @return list<string>
     */
    private function sanitizeMultiple(mixed $value, ControlDefinition $def): array
    {
        if (!is_array($value)) {
            return $this->coerceMultipleDefault($def);
        }

        $remote  = $def->hasSearchCallback();
        $allowed = $remote ? [] : $this->allowedKeys($def);
        $max     = $this->resolveBound($def, 'max');

        $out  = [];
        $seen = [];

        foreach ($value as $key) {
            if (!is_string($key) && !is_int($key)) {
                continue;
            }
            $key = (string) $key;

            // Remote controls trust the key (unbounded set); static ones filter it.
            // Either way a disabled key is dropped - `extra.disabled` is a static
            // list, so it applies even where the choice set cannot be enumerated.
            if (!$remote && !in_array($key, $allowed, strict: true)) {
                continue;
            }
            if ($remote && ChoiceGate::isDisabled($def, $key)) {
                continue;
            }
            if (isset($seen[$key])) {
                continue;
            }

            $out[]      = $key;
            $seen[$key] = true;

            if ($max !== null && count($out) >= $max) {
                break;
            }
        }

        return $out;
    }

    private function sanitizeSingle(mixed $value, ControlDefinition $def): string
    {
        if ($def->hasSearchCallback()) {
            // Remote: trust the value as an opaque key (theme guards on read),
            // except when the theme has disabled that exact key.
            if (ChoiceGate::isDisabled($def, $value)) {
                return ChoiceGate::readFallback($def);
            }

            return (is_string($value) || is_int($value)) ? (string) $value : '';
        }

        $allowed = $this->allowedKeys($def);

        if ((is_string($value) || is_int($value)) && in_array((string) $value, $allowed, strict: true)) {
            return (string) $value;
        }

        $default = $def->default;
        if ((is_string($default) || is_int($default)) && in_array((string) $default, $allowed, strict: true)) {
            return (string) $default;
        }

        return '';
    }

    /**
     * @return list<string>
     */
    private function coerceMultipleDefault(ControlDefinition $def): array
    {
        $default = $def->default;
        if (!is_array($default)) {
            return [];
        }

        return array_values(array_filter(
            array_map(fn($v) => is_string($v) || is_int($v) ? (string) $v : null, $default),
            fn($v) => $v !== null,
        ));
    }

    /**
     * Allowed choice keys, normalized to strings, minus anything the theme
     * disabled (`extra.disabled`). Remote controls have an unbounded set and pass
     * [] instead, so they check the disabled list on its own.
     *
     * @return list<string>
     */
    private function allowedKeys(ControlDefinition $def): array
    {
        return ChoiceGate::withoutDisabled(
            $def,
            array_map('strval', array_keys($def->resolvedChoices())),
        );
    }

    private function isMultiple(ControlDefinition $def): bool
    {
        return (bool) ($def->extra['multiple'] ?? false);
    }

    private function resolveBound(ControlDefinition $def, string $key): ?int
    {
        $v = $def->extra[$key] ?? null;
        return is_int($v) && $v >= 0 ? $v : null;
    }
}
