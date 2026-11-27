<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * Term-id sanitizer.
 *
 * extra:
 *   - taxonomy (string, required) - taxonomy slug used for term_exists() validation
 *   - multiple (bool, default false) - true returns list<int>, false returns int
 *
 * Storage shape: int (multiple=false) or list<int> (multiple=true).
 */
class TaxonomySanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): int|array
    {
        $multiple = (bool) ($def->extra['multiple'] ?? false);
        $taxonomy = (string) ($def->extra['taxonomy'] ?? '');

        if ($multiple) {
            if (!is_array($value)) return [];
            $ids = [];
            foreach ($value as $v) {
                $id = (int) $v;
                if ($id > 0 && term_exists($id, $taxonomy)) {
                    $ids[] = $id;
                }
            }
            return $ids;
        }

        $id = (int) (is_array($value) ? ($value[0] ?? 0) : $value);
        return $id > 0 && term_exists($id, $taxonomy) ? $id : 0;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        $multiple = (bool) ($def->extra['multiple'] ?? false);
        if ($multiple && !is_array($value)) {
            return 'must be a list of term ids';
        }
        if (!$multiple && (is_array($value) || (!is_int($value) && !is_string($value)))) {
            return 'must be a single term id (int or numeric string)';
        }
        return null;
    }
}
