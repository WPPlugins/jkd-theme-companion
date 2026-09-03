<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Resolves a repeater sub-field's option set.
 *
 * A sub-field is a raw array inside `extra.fields`; it never becomes a
 * {@see ControlDefinition}, and `resolvedChoices()` - the ONE place a
 * `choices_callback` is ever invoked - is a method on that class. So a sub-field
 * declaring a callback silently kept whatever was baked in at registration: a
 * post created after the schema was built was simply missing from the picker,
 * and a row saved with such a value lost it, because the save path validates
 * against the same frozen list.
 *
 * This turns the sub-field into the thing the resolver needs for exactly as long
 * as it takes to ask. The callback contract is the top-level one - a callable
 * taking no arguments and returning `{value => label}` or a list of
 * `{value, label}` records - so an author moves a picker into a repeater without
 * rewriting it.
 *
 * The callback may sit at the sub-field's top level or inside its `extra`; both
 * are what an author writes without thinking about it.
 */
final class SubFieldChoices
{
    /**
     * The sub-field with its `choices` resolved and the callable removed.
     *
     * Callables are dropped because the result travels to the SPA as JSON, where a
     * closure is not a value - leaving one in means either a serialization error
     * or a silently truncated payload. A `search_callback` leaves `remote => true`
     * behind so the row's picker knows to fetch rather than filter.
     *
     * @param  array<string, mixed> $subField
     * @return array<string, mixed>
     */
    public static function apply(array $subField): array
    {
        // Resolve BEFORE stripping: the resolution needs the callable that the
        // strip is about to remove.
        $choices = self::callback($subField, 'choices_callback') === null
            ? null
            : self::toDefinition($subField)->resolvedChoices();

        // A remote `select2` sub-field says so in its payload, the way a top-level
        // one does - the row's picker fetches matches instead of filtering a set
        // it was never given.
        $remote = self::callback($subField, 'search_callback') !== null;

        unset($subField['choices_callback'], $subField['search_callback'], $subField['resolve_callback']);
        if (isset($subField['extra']) && is_array($subField['extra'])) {
            unset(
                $subField['extra']['choices_callback'],
                $subField['extra']['search_callback'],
                $subField['extra']['resolve_callback'],
            );
        }

        if ($remote) {
            $subField['extra'] = is_array($subField['extra'] ?? null) ? $subField['extra'] : [];
            $subField['extra']['remote'] = true;
        }

        if ($choices !== null) {
            $subField['choices'] = $choices;
        }

        return $subField;
    }

    /**
     * Every sub-field of a control, resolved. Returns the list untouched when the
     * control declares none, so callers can pipe `extra.fields` through it blind.
     *
     * @param  mixed $fields The raw `extra.fields` value.
     * @return list<array<string, mixed>>
     */
    public static function applyAll(mixed $fields): array
    {
        if (!is_array($fields)) {
            return [];
        }

        $out = [];
        foreach ($fields as $subField) {
            $out[] = is_array($subField) ? self::apply($subField) : $subField;
        }

        return $out;
    }


    /**
     * The sub-field as a real {@see ControlDefinition}.
     *
     * A sub-field is a raw array, and everything that wants to treat one like a
     * control - resolving its choices, sanitizing a row value, answering a remote
     * search for it - needs the same conversion. Keeping it here means the four
     * callers agree on which keys carry over and where a callable may live.
     *
     * @param array<string, mixed> $subField
     */
    public static function toDefinition(array $subField, string $fallbackType = 'select'): ControlDefinition
    {
        $extra = is_array($subField['extra'] ?? null) ? $subField['extra'] : [];

        return new ControlDefinition(
            id:              (string) ($subField['id'] ?? 'sub'),
            type:            (string) ($subField['type'] ?? $fallbackType),
            label:           (string) ($subField['label'] ?? ''),
            default:         $subField['default'] ?? null,
            choices:         is_array($subField['choices'] ?? null) ? $subField['choices'] : [],
            extra:           $extra,
            choicesCallback: self::callback($subField, 'choices_callback'),
            searchCallback:  self::callback($subField, 'search_callback'),
            resolveCallback: self::callback($subField, 'resolve_callback'),
        );
    }


    /**
     * A callable declared at the sub-field's top level or inside its `extra`.
     * Authors write it both ways without thinking about it.
     *
     * @param array<string, mixed> $subField
     */
    public static function callback(array $subField, string $key = 'choices_callback'): ?callable
    {
        foreach ([$subField[$key] ?? null, $subField['extra'][$key] ?? null] as $candidate) {
            if (is_callable($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
