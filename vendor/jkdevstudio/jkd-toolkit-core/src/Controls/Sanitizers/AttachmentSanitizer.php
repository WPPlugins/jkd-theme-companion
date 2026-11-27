<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * `image`, `media` and `file`: one attachment id, 0 when empty.
 *
 * A negative number is not an id (absint() would turn -3 into the unrelated 3).
 * `extra.extensions` / `extra.mime` restrict the attachment's MIME type; a
 * disallowed attachment is stored as 0.
 */
final class AttachmentSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): int
    {
        $id = is_numeric($value) && (int) $value > 0 ? (int) $value : 0;

        if ($id === 0) {
            return 0;
        }

        $allowed = self::allowedMimes($def);
        if ($allowed === []) {
            return $id;
        }

        $mime = function_exists('get_post_mime_type') ? strtolower((string) get_post_mime_type($id)) : '';

        return in_array($mime, $allowed, true) ? $id : 0;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if ($value === '' || $value === null) {
            return null;
        }

        if (is_bool($value) || !is_numeric($value) || (int) $value < 0 || (string) (int) $value !== (string) $value) {
            return 'must be an attachment id (a non-negative integer)';
        }

        if ((int) $value > 0 && $this->sanitize($value, $def) === 0) {
            return 'attachment type is not allowed';
        }

        return null;
    }

    /** @return list<string> */
    private static function allowedMimes(ControlDefinition $def): array
    {
        $mimes = [];

        foreach ((array) ($def->extra['mime'] ?? []) as $mime) {
            $mime = strtolower(trim((string) $mime));
            if ($mime !== '') {
                $mimes[$mime] = true;
            }
        }

        $extensions = [];
        foreach ((array) ($def->extra['extensions'] ?? []) as $ext) {
            $ext = strtolower(ltrim(trim((string) $ext), '.'));
            if ($ext !== '') {
                $extensions[] = $ext;
            }
        }

        if ($extensions !== [] && function_exists('wp_get_mime_types')) {
            foreach (wp_get_mime_types() as $pattern => $mime) {
                if (array_intersect(explode('|', (string) $pattern), $extensions) !== []) {
                    $mimes[strtolower((string) $mime)] = true;
                }
            }
        }

        return array_keys($mimes);
    }
}
