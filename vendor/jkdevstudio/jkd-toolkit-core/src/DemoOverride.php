<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Config\ConfigManager;

/**
 * Demo-only, opt-in query-param overrides for the theme read facades.
 *
 * When the Preferences toggle `demo_query_overrides` is ON (and only on the
 * frontend), the {@see Theme::option()}, {@see \JkdToolkit\Customizer::value()}
 * and {@see \JkdToolkit\Fields::get()} readers let a URL parameter override the
 * value they would otherwise return:
 *
 *   ?jkd_demo[to][main-copyright]=Hello   -> Theme::option('main-copyright')
 *   ?jkd_demo[cust][color_primary]=%23f00 -> Customizer::value('color_primary')
 *   ?jkd_demo[cf][subtitle]=Demo          -> Fields::get('subtitle')
 *
 * This exists to demo different customization values on a public demo site by
 * changing the URL - no login, no data edits. It is INTENTIONALLY a reflected
 * user-input feature: it only ever activates behind the explicit toggle
 * (default OFF), only on the frontend, and every value is coerced+sanitized to
 * its control's type. It must never be enabled on a production content site.
 *
 * Scope (locked): facade reads only (no CSS/cache), scalar controls only.
 * Composite/unknown control types are ignored - the facade returns its normal
 * stored/default value.
 */
final class DemoOverride
{
    /** Top-level query key. Carries no `.`/space, so it survives PHP $_GET key mangling. */
    private const PARAM = 'jkd_demo';

    /** @var list<string> Recognised system buckets. */
    private const SYSTEMS = ['to', 'cust', 'cf'];

    /** Request-scoped memo of the active decision (null = not computed). */
    private static ?bool $active = null;

    /**
     * Request-scoped memo of the parsed override map (null = not parsed).
     *
     * @var array<string, array<string, string>>|null system => (id => raw string)
     */
    private static ?array $params = null;

    /**
     * Coerced override for a control, or `null` when no valid override applies
     * (feature off, admin context, missing param, invalid value, or a
     * composite/unknown type). A `null` return is the caller's signal to keep
     * its normal stored/default value - overrides never resolve to `null`.
     *
     * @param string                $system  One of self::SYSTEMS.
     * @param string                $id      Control / field id.
     * @param string|null           $type    Control type (drives coercion).
     * @param array<string, string> $choices value => label, for select/radio validation.
     */
    public static function resolve(string $system, string $id, ?string $type, array $choices = []): mixed
    {
        if ($type === null || !self::isActive()) {
            return null;
        }

        $raw = self::rawParam($system, $id);
        if ($raw === null) {
            return null;
        }

        return self::coerce($raw, $type, $choices);
    }

    /**
     * True only on the frontend with the `demo_query_overrides` preference on.
     * Reads the Preferences option directly so it carries no dependency on the
     * (Lite/Pro-only) preferences module - absent module -> option absent -> off.
     */
    public static function isActive(): bool
    {
        if (self::$active !== null) {
            return self::$active;
        }

        if (function_exists('is_admin') && is_admin()) {
            return self::$active = false;
        }

        if (!Bootstrap::isBooted()) {
            return self::$active = false;
        }

        return self::$active = self::toggleEnabled();
    }

    /**
     * Clear request-scoped memos. Used in tests and after a blog switch.
     */
    public static function reset(): void
    {
        self::$active = null;
        self::$params = null;
    }

    private static function toggleEnabled(): bool
    {
        $container = Bootstrap::container();
        if ($container === null || !$container->has(ConfigManager::class)) {
            return false;
        }

        try {
            $config = $container->make(ConfigManager::class);
        } catch (\Throwable) {
            return false;
        }

        $namespace = (string) ($config->get('source_id') ?: $config->get('slug', 'jkd-toolkit'));
        if ($namespace === '') {
            return false;
        }

        $prefs = function_exists('get_option') ? get_option($namespace . '_preferences', []) : [];

        return is_array($prefs) && !empty($prefs['demo_query_overrides']);
    }

    private static function rawParam(string $system, string $id): ?string
    {
        if (self::$params === null) {
            self::$params = self::parseParams();
        }

        return self::$params[$system][$id] ?? null;
    }

    /**
     * @return array<string, array<string, string>>
     */
    private static function parseParams(): array
    {
        // Read-only demo switch keyed off the URL - no state mutation, so no nonce.
        // Unslashed here; each scalar value is sanitized per-type at read time in
        // coerce(), so the array itself is deliberately not sanitized at access.
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
        $raw = isset($_GET[self::PARAM]) ? wp_unslash($_GET[self::PARAM]) : null;
        if (!is_array($raw)) {
            return [];
        }

        $out = [];
        foreach (self::SYSTEMS as $system) {
            $bucket = $raw[$system] ?? null;
            if (!is_array($bucket)) {
                continue;
            }
            foreach ($bucket as $id => $value) {
                if (is_string($id) && is_scalar($value)) {
                    $out[$system][$id] = (string) $value;
                }
            }
        }

        return $out;
    }

    /**
     * Coerce a raw string to the control's scalar type, or return `null` to
     * signal "no override" (invalid value or a composite/unknown type).
     *
     * @param array<string, string> $choices
     */
    private static function coerce(string $raw, string $type, array $choices): mixed
    {
        return match ($type) {
            'toggle' => in_array(strtolower(trim($raw)), ['1', 'true', 'on', 'yes'], true),
            'number', 'range'    => self::coerceNumber($raw),
            'color'              => self::coerceColor($raw),
            'select', 'radio'    => self::coerceChoice($raw, $choices),
            'url'                => self::coerceUrl($raw),
            'text', 'textarea', 'date' => self::sanitizeText($raw),
            default              => null,
        };
    }

    private static function coerceNumber(string $raw): int|float|null
    {
        $raw = trim($raw);
        if (!is_numeric($raw)) {
            return null;
        }

        return str_contains($raw, '.') ? (float) $raw : (int) $raw;
    }

    private static function coerceColor(string $raw): ?string
    {
        $raw = trim($raw);
        if (function_exists('sanitize_hex_color')) {
            $hex = sanitize_hex_color($raw);

            return ($hex === null || $hex === '') ? null : $hex;
        }

        return preg_match('/^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/', $raw) === 1 ? $raw : null;
    }

    /**
     * @param array<string, string> $choices
     */
    private static function coerceChoice(string $raw, array $choices): ?string
    {
        $raw = self::sanitizeText($raw);

        // With a declared choice set, only a real option may win; otherwise the
        // override is dropped so a demo URL cannot inject an out-of-range value.
        if ($choices !== []) {
            return array_key_exists($raw, $choices) ? $raw : null;
        }

        return $raw;
    }

    private static function coerceUrl(string $raw): ?string
    {
        $url = function_exists('esc_url_raw') ? esc_url_raw($raw) : trim($raw);

        return $url === '' ? null : $url;
    }

    private static function sanitizeText(string $raw): string
    {
        return function_exists('sanitize_text_field') ? sanitize_text_field($raw) : trim($raw);
    }
}
