<?php

declare(strict_types=1);

namespace JkdToolkit\Frontend;

/**
 * Collects the settings a theme marked `expose_to_js` and prints them as ONE
 * object next to a script handle the consumer chooses.
 *
 * Without this, a theme that needs a single boolean in JS has to hand its whole
 * settings table to `wp_localize_script` - which inlines every stored value into
 * the source of every page, uncached, including the ones an admin never meant to
 * publish. Exposure is therefore a property of the control (`expose_to_js`,
 * opt-in only) and the collecting, filtering and printing happen here.
 *
 * Sources contribute one bucket each through `jkd-toolkit/js_settings`:
 * `options` (Theme Options), `customizer`, `fields` (Custom Fields, resolved for
 * the queried object). Empty buckets are dropped; when nothing is exposed
 * nothing is printed at all.
 *
 * The payload is memoized per request. Its inputs are the registered control
 * definitions (already in memory) and the `<slug>_settings` row (already in the
 * WP object cache), so there is no generation step worth a transient.
 */
final class SettingsBridge
{
    /**
     * Script handle => JS object name, in registration order.
     *
     * @var array<string, string>
     */
    private static array $targets = [];

    /** @var array<string, array<string, mixed>>|null Per-request payload memo. */
    private static ?array $payload = null;

    /** Whether {@see flush()} has already run for this request. */
    private static bool $flushed = false;

    /**
     * Print the exposed settings before $handle as `var $objectName = {...};`.
     *
     * Registering after the flush pass has run (a theme enqueueing late) prints
     * immediately instead of silently doing nothing.
     */
    public static function exposeTo(string $handle, string $objectName): void
    {
        if ($handle === '' || !self::isValidObjectName($objectName)) {
            return;
        }

        self::$targets[$handle] = $objectName;

        if (self::$flushed) {
            self::emit($handle, $objectName);
        }
    }

    /**
     * Print every registered target. Hooked to `wp_enqueue_scripts` late enough
     * that the consumer's own handle is registered.
     */
    public static function flush(): void
    {
        self::$flushed = true;

        foreach (self::$targets as $handle => $objectName) {
            self::emit($handle, $objectName);
        }
    }

    /**
     * The collected payload, keyed by source bucket. Memoized per request.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function payload(): array
    {
        if (self::$payload !== null) {
            return self::$payload;
        }

        $buckets = function_exists('apply_filters')
            ? (array) apply_filters('jkd-toolkit/js_settings', [])
            : [];

        $out = [];
        foreach ($buckets as $bucket => $values) {
            if (!is_array($values) || $values === []) {
                continue;
            }
            $out[(string) $bucket] = $values;
        }

        return self::$payload = $out;
    }

    /**
     * Drop the registered targets and the memoized payload. Test seam.
     */
    public static function reset(): void
    {
        self::$targets = [];
        self::$payload = null;
        self::$flushed = false;
    }

    /**
     * Attach the payload to one handle. Nothing is printed when no source
     * exposed anything - a theme that marked no control pays zero bytes.
     */
    private static function emit(string $handle, string $objectName): void
    {
        if (!function_exists('wp_add_inline_script') || !function_exists('wp_json_encode')) {
            return;
        }

        $payload = self::payload();
        if ($payload === []) {
            return;
        }

        // JSON_HEX_TAG: `wp_add_inline_script` prints its data raw inside a
        // <script> block, and an HTML parser ends that block at a literal
        // `</script` no matter what JS context it sits in. A stored value carrying
        // one would break out of the tag; hex-escaping `<`/`>` (and `&`, so an
        // entity cannot reassemble them) makes the payload inert as markup while
        // staying valid JSON.
        wp_add_inline_script(
            $handle,
            'var ' . $objectName . ' = ' . wp_json_encode($payload, JSON_HEX_TAG | JSON_HEX_AMP) . ';',
            'before',
        );
    }

    /**
     * The object name is written into a script tag verbatim, so it has to be a
     * plain JS identifier - never a caller-supplied expression.
     */
    private static function isValidObjectName(string $name): bool
    {
        return preg_match('/^[A-Za-z_$][A-Za-z0-9_$]*$/', $name) === 1;
    }
}
