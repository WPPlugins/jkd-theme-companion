<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * `post_object`: a post id (0 when empty), or with `extra.multiple` an ordered,
 * de-duplicated list of ids.
 */
final class PostObjectSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): int|array
    {
        if (!empty($def->extra['multiple'])) {
            $ids = [];
            foreach (is_array($value) ? $value : [] as $v) {
                $id = self::id($v);
                if ($id > 0) {
                    $ids[] = $id;
                }
            }

            return array_values(array_unique($ids));
        }

        return self::id(is_array($value) ? ($value[0] ?? 0) : $value);
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!empty($def->extra['multiple'])) {
            if (!is_array($value)) {
                return 'must be a list of post ids';
            }
            foreach ($value as $v) {
                if (!self::isId($v)) {
                    return 'must be a list of post ids';
                }
            }

            return null;
        }

        return $value === '' || $value === null || self::isId($value) ? null : 'must be a post id';
    }

    private static function id(mixed $value): int
    {
        return is_numeric($value) && (int) $value > 0 ? (int) $value : 0;
    }

    private static function isId(mixed $value): bool
    {
        return (is_int($value) || (is_string($value) && ctype_digit($value))) && (int) $value >= 0;
    }
}
