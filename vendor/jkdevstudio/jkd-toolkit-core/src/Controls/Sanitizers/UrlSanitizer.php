<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * Sanitizer for `url` controls - Elementor-style link object.
 *
 * Storage shape:
 *   [
 *     'url'         => string,   // esc_url_raw'd
 *     'is_external' => bool,
 *     'nofollow'    => bool,
 *   ]
 *
 * Accepts:
 *   - structured object as above (canonical),
 *   - bare string URL (treated as { url: string, is_external: false, nofollow: false }).
 *
 * `extra.url_format = 'string'` stores a bare string instead. Custom Fields,
 * the Customizer and block attributes render a plain URL input, so the object
 * would come back as an array the input cannot show.
 */
class UrlSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): array|string
    {
        if (self::isStringFormat($def)) {
            $url = is_array($value) ? ($value['url'] ?? '') : $value;
            return esc_url_raw(is_scalar($url) ? (string) $url : '');
        }

        if (is_string($value)) {
            return [
                'url'         => esc_url_raw($value),
                'is_external' => false,
                'nofollow'    => false,
            ];
        }

        if (!is_array($value)) {
            return $this->coerceDefault($def);
        }

        return [
            'url'         => esc_url_raw((string) ($value['url'] ?? '')),
            'is_external' => (bool) ($value['is_external'] ?? false),
            'nofollow'    => (bool) ($value['nofollow'] ?? false),
        ];
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (is_string($value)) {
            return null;
        }

        if (self::isStringFormat($def) && !is_array($value)) {
            return 'must be a string URL';
        }

        if (!is_array($value)) {
            return 'must be a string URL or an object { url, is_external, nofollow }';
        }

        if (array_key_exists('url', $value) && !is_string($value['url'])) {
            return 'url: must be a string';
        }

        foreach (['is_external', 'nofollow'] as $key) {
            if (array_key_exists($key, $value) && !is_bool($value[$key])) {
                return "{$key}: must be a boolean";
            }
        }

        return null;
    }

    public static function isStringFormat(ControlDefinition $def): bool
    {
        return ($def->extra['url_format'] ?? null) === 'string';
    }

    /**
     * @return array{url: string, is_external: bool, nofollow: bool}
     */
    private function coerceDefault(ControlDefinition $def): array
    {
        $default = is_array($def->default) ? $def->default : [];
        return [
            'url'         => esc_url_raw((string) ($default['url'] ?? '')),
            'is_external' => (bool) ($default['is_external'] ?? false),
            'nofollow'    => (bool) ($default['nofollow'] ?? false),
        ];
    }
}
