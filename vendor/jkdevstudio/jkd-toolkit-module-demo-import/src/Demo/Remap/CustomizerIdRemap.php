<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Remap;

use JkdToolkit\Controls\Breakpoints;

/**
 * Translates the attachment / page ids a demo pack's Customizer values carry into
 * the ids those objects received on this site.
 *
 * Answers `jkd-toolkit/demo_import/remap_values`. Only a field whose TYPE proves
 * the value is an id is touched: `image` / `media` / `file` hold an attachment id,
 * `gallery` a list of them, `dropdown_pages` a page id. Repeater rows are walked
 * sub-field by sub-field (`image` / `media`, and the shared sanitizer's
 * `post_object`), a responsive value leg by leg. Any other field is left alone
 * unless it declares what it holds with `extra.remap` (`posts` | `terms` |
 * `attachments`), the opt-in Theme Options and Custom Fields read too.
 *
 * An id the import did not bring over is DROPPED (emptied, or removed from a list),
 * never kept: on a populated site the source id resolves to someone else's content.
 * The remapper is typed loosely so the class can be tested without the importer.
 */
final class CustomizerIdRemap
{
    private const ID_TYPES = [
        'image'          => 'attachments',
        'media'          => 'attachments',
        'file'           => 'attachments',
        'gallery'        => 'attachments',
        'dropdown_pages' => 'posts',
        'post_object'    => 'posts',
    ];

    /**
     * @param array<string, mixed>                $values   field id => stored value
     * @param array<string, array<string, mixed>> $fields   CustomizerService::fields()
     * @param object                              $remapper \JkdToolkit\Demo\Remap\IdRemapper
     * @return array<string, mixed>
     */
    public static function values(array $values, array $fields, object $remapper): array
    {
        foreach ($values as $id => $value) {
            $field = $fields[$id] ?? null;
            if (!is_array($field)) {
                continue;
            }
            $surface = 'customizer:' . $id;
            $type    = (string) ($field['type'] ?? '');

            $values[$id] = $type === 'repeater'
                ? self::rows($value, (array) ($field['fields'] ?? []), $remapper, $surface)
                : self::value($value, $type, (array) ($field['extra'] ?? []), $remapper, $surface);
        }

        return $values;
    }

    private static function rows(mixed $rows, array $subFields, object $remapper, string $surface): mixed
    {
        if (!is_array($rows)) {
            return $rows;
        }

        foreach ($subFields as $sub) {
            $key = is_array($sub) ? (string) ($sub['key'] ?? '') : '';
            if ($key === '') {
                continue;
            }
            foreach ($rows as $i => $row) {
                if (is_array($row) && array_key_exists($key, $row)) {
                    $rows[$i][$key] = self::value(
                        $row[$key],
                        (string) ($sub['type'] ?? ''),
                        is_array($sub['extra'] ?? null) ? $sub['extra'] : [],
                        $remapper,
                        $surface,
                    );
                }
            }
        }

        return $rows;
    }

    /**
     * @param array<string, mixed> $extra
     */
    private static function value(mixed $value, string $type, array $extra, object $remapper, string $surface): mixed
    {
        $namespace = $extra['remap'] ?? self::ID_TYPES[$type] ?? null;
        if (!in_array($namespace, ['posts', 'terms', 'attachments'], true)) {
            return $value;
        }

        if (is_array($value) && Breakpoints::isResponsiveShape($value)) {
            foreach ($value as $breakpoint => $leg) {
                $value[$breakpoint] = self::ids($leg, $namespace, $remapper, $surface);
            }

            return $value;
        }

        return self::ids($value, $namespace, $remapper, $surface);
    }

    /**
     * One id or a list of ids, each kept in the shape it was stored in.
     */
    private static function ids(mixed $value, string $namespace, object $remapper, string $surface): mixed
    {
        if ($value === null) {
            return null;
        }
        if (!is_array($value)) {
            return self::id($value, $namespace, $remapper, $surface) ?? (is_int($value) ? 0 : '');
        }

        $out = [];
        foreach ($value as $item) {
            $mapped = self::id($item, $namespace, $remapper, $surface);
            if ($mapped !== null) {
                $out[] = $mapped;
            }
        }

        return $out;
    }

    /**
     * The target id (int or numeric string, matching the input), null when the
     * reference is dropped. A value that is not a positive id is returned as is.
     */
    private static function id(mixed $value, string $namespace, object $remapper, string $surface): mixed
    {
        $numeric = is_int($value) || (is_string($value) && ctype_digit($value));
        if (!$numeric || (int) $value <= 0) {
            return $value;
        }

        $target = $remapper->id((int) $value, $namespace, $surface);
        if ($target === null) {
            return null;
        }

        return is_int($value) ? $target : (string) $target;
    }
}
