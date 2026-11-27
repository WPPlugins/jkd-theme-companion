<?php

declare(strict_types=1);

namespace JkdToolkit\Controls;

/**
 * The `extra.disabled` gate for choice-based controls.
 *
 * A theme marks a choice key non-selectable when its precondition is absent (an
 * "Elementor Template" option while Elementor is inactive). Greying the option out
 * in the admin UI is not enough on its own: a value saved WHILE the precondition
 * held stays in storage after it goes away, and the theme then reads a key whose
 * backing code is gone. This gate is what keeps that stale key from reaching
 * theme code.
 *
 * Two surfaces consume it:
 *   - write (the `select`/`radio`, `choose`, `multi_select` and `select2`
 *     sanitizers) - a disabled key is subtracted from the allowed set, so the
 *     programmatic writers cannot store one behind the SPA's back.
 *   - read (Theme Options' `OptionResolver` behind {@see \JkdToolkit\Theme::option()},
 *     the Customizer's value reads and {@see CssOutputGenerator}) - a stored key
 *     that has SINCE been disabled resolves to the fallback instead.
 *
 * The read gate never writes. Storage keeps the original key, so restoring the
 * precondition (reactivating the plugin) restores the user's selection without a
 * re-save. That reversibility is the reason this is a read-time gate and not a
 * migration.
 *
 * The read helpers deliberately touch only the STATIC `$choices` map and never
 * call resolvedChoices(): that would fire a lazy `choices_callback` on the
 * front-end, which the callback contract forbids. `extra.disabled` itself is a
 * plain registration-time list, so the membership test stays free.
 */
final class ChoiceGate
{
    /**
     * Control types whose stored value is ONE choice key. A `select2` is here on
     * its single-value shape only - in `extra.multiple` mode it stores a list
     * instead ({@see expectsList()}).
     *
     * Public because it is the canonical answer to "is this a choice control",
     * and callers outside this class need it: a reader that coerces a raw query
     * string knows only the type name.
     *
     * @var list<string>
     */
    public const SCALAR_TYPES = ['select', 'radio', 'choose', 'select2'];

    /**
     * Control types whose stored value is ALWAYS a list of choice keys, whatever
     * their extras say.
     *
     * @var list<string>
     */
    public const LIST_TYPES = ['multi_select'];

    /**
     * The normalized `extra.disabled` list: choice keys the theme wants visible
     * but non-selectable.
     *
     * @return list<string>
     */
    public static function disabledKeys(ControlDefinition $def): array
    {
        $raw = $def->extra['disabled'] ?? null;
        if (!is_array($raw)) {
            return [];
        }

        return array_values(array_unique(array_map('strval', $raw)));
    }

    public static function isDisabled(ControlDefinition $def, mixed $key): bool
    {
        if (!is_string($key) && !is_int($key)) {
            return false;
        }

        return in_array((string) $key, self::disabledKeys($def), strict: true);
    }

    /**
     * Whether this control participates in the gate at all. A control with no
     * `extra.disabled` list is left completely alone, which keeps the read path
     * free for the overwhelming majority of options.
     */
    public static function applies(ControlDefinition $def): bool
    {
        return in_array($def->type, self::SCALAR_TYPES, strict: true)
            || in_array($def->type, self::LIST_TYPES, strict: true);
    }

    /**
     * Whether the stored value is a list of keys rather than a single key.
     */
    public static function expectsList(ControlDefinition $def): bool
    {
        if (in_array($def->type, self::LIST_TYPES, strict: true)) {
            return true;
        }

        return $def->type === 'select2' && (bool) ($def->extra['multiple'] ?? false);
    }

    /**
     * Subtract the disabled keys from an allowed-key set. The write-path helper:
     * every choice sanitizer already validates against an allowed list, so
     * narrowing that list reuses each sanitizer's own fallback behavior instead of
     * duplicating it.
     *
     * @param  list<string> $allowed
     * @return list<string>
     */
    public static function withoutDisabled(ControlDefinition $def, array $allowed): array
    {
        $disabled = self::disabledKeys($def);
        if ($disabled === []) {
            return $allowed;
        }

        return array_values(array_diff($allowed, $disabled));
    }

    /**
     * Resolve what a scalar control reads as once its stored key is disabled:
     * the registered default, else the first still-selectable static choice, else
     * an empty string. Mirrors the chain in {@see Sanitizers\ChooseSanitizer} so a
     * gated read and a re-save agree on the same value.
     */
    public static function readFallback(ControlDefinition $def): string
    {
        $default = $def->default;
        if ((is_string($default) || is_int($default)) && !self::isDisabled($def, $default)) {
            return (string) $default;
        }

        foreach (array_keys($def->choices) as $key) {
            if (!self::isDisabled($def, $key)) {
                return (string) $key;
            }
        }

        return '';
    }

    /**
     * Apply the gate to a stored value on the read path.
     *
     * Scalar controls resolve to {@see readFallback()}; list controls drop the
     * disabled members and keep the rest (one unavailable entry should not discard
     * a whole selection). A responsive control stores a per-breakpoint map, so each
     * breakpoint value is gated on its own.
     */
    public static function gateRead(mixed $stored, ControlDefinition $def): mixed
    {
        if (!self::applies($def) || self::disabledKeys($def) === []) {
            return $stored;
        }

        if ($def->responsive && is_array($stored) && !self::expectsList($def)) {
            $out = [];
            foreach ($stored as $breakpoint => $value) {
                $out[$breakpoint] = self::gateValue($value, $def);
            }

            return $out;
        }

        return self::gateValue($stored, $def);
    }

    private static function gateValue(mixed $value, ControlDefinition $def): mixed
    {
        if (self::expectsList($def)) {
            if (!is_array($value)) {
                return $value;
            }

            return array_values(array_filter(
                $value,
                static fn(mixed $key): bool => !self::isDisabled($def, $key),
            ));
        }

        return self::isDisabled($def, $value) ? self::readFallback($def) : $value;
    }
}
