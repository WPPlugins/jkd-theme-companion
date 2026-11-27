<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Frontend\SettingsBridge;
use JkdToolkit\Storage\OptionStorage;

/**
 * Theme-side read API for JkdToolkit storage.
 *
 * Stateless static readers so theme code can pull settings without knowing
 * about Bootstrap, the DI container, or storage classes:
 *
 *   JkdToolkit\Theme::option('main-copyright');                 // single Theme Option
 *   JkdToolkit\Theme::option('non-existent', 'fallback');       // with default
 *   JkdToolkit\Theme::options(['header-layout', 'sticky']);     // many, one storage hit
 *   JkdToolkit\Theme::setting('fonts.library');                 // any dot-path
 *   JkdToolkit\Theme::setting('fonts.library.geist.variants');  // nested
 *   JkdToolkit\Theme::config('source_id');                      // jkd.config.php
 *
 * Read-only by design - writes go through the admin SPA (`POST
 * /wp-json/jkd-toolkit/v1/theme-options`) so sanitization runs.
 *
 * The one non-reader is exposeSettingsTo(), which hands the settings a theme
 * marked `expose_to_js` to a front-end script handle - see {@see SettingsBridge}.
 *
 * Lifecycle safety: every reader hard-checks `Bootstrap::isBooted()` before
 * touching the container. Called BEFORE `after_setup_theme:1` (e.g. an early
 * filter) the readers degrade gracefully and return the supplied default. No
 * exceptions, no silent corruption.
 */
final class Theme
{
    /**
     * Per-request slug memo, keyed PER BLOG: the slug is immutable for the life of
     * a REQUEST only on single-site. `switch_to_blog()` swaps the options table
     * without touching PHP statics, so one flat memo would keep site A's slug and
     * then read site A's `<slug>_settings` row inside site B's options table.
     *
     * @var array<int, string> blog id => slug
     */
    private static array $slugs = [];

    /**
     * Drop the per-request memos. Test seam - production never needs it, since a
     * request registers its controls once.
     */
    public static function resetCaches(): void
    {
        self::$slugs = [];
    }

    /**
     * Read a single Theme Option value by id.
     *
     * With the Theme Options module present (its `OptionResolver` answers
     * `jkd-toolkit/theme_options/resolve_option`), a missing value reads as the
     * control's REGISTERED default, so a theme reads its declared default even
     * before the first save seeds the storage row, and the caller-supplied
     * $default is used only when the id is not a registered control (or
     * JkdToolkit hasn't booted yet). Without that module (the free theme on its
     * own) the read is the stored value, else $default.
     *
     * @param string $id      Control id as registered via `jkd-toolkit/theme_options/register`.
     * @param mixed  $default Returned when the id is not a registered control, or
     *                        when nothing is stored and no subscriber resolves it.
     */
    public static function option(string $id, mixed $default = null): mixed
    {
        return self::resolveOption($id, self::setting('options.' . $id, null), $default);
    }

    /**
     * Read an id-valued option as an `int`.
     *
     * The control's type is known at registration and lost at the read boundary,
     * so every caller re-established it - `(int) preg_replace('/[^0-9]/', '', $raw)`
     * is the line this exists to delete. A `post_object`, or a `select` whose keys
     * are ids, comes back an int without anyone asking.
     *
     * `$default` stands when the value is absent, empty, or not a number at all
     * (an array, a slug); it is NOT a "0 means default" rule - a stored 0 is a
     * stored 0.
     */
    public static function optionInt(string $id, int $default = 0): int
    {
        return self::toInt(self::option($id, null), $default);
    }

    /**
     * Read an option as a `bool`.
     *
     * A `toggle` already stores a real boolean, but a checkbox that arrived from an
     * import, a REST payload or a legacy row can be `'1'` / `'on'` / `'yes'` /
     * `'false'`. All of them are settled here, once, instead of in every template.
     */
    public static function optionBool(string $id, bool $default = false): bool
    {
        $value = self::option($id, null);

        if (is_bool($value)) {
            return $value;
        }
        if (is_int($value) || is_float($value)) {
            return (bool) $value;
        }
        if (is_string($value)) {
            $v = strtolower(trim($value));
            if ($v === '') {
                return $default;
            }

            return !in_array($v, ['0', 'false', 'no', 'off'], true);
        }

        return $default;
    }

    /**
     * Read an option as a `string`. A number is stringified; anything with no
     * single sensible text form (an array, a bool - where `'1'` and `''` would
     * both be lies) falls back to `$default`.
     */
    public static function optionString(string $id, string $default = ''): string
    {
        $value = self::option($id, null);

        if (is_string($value)) {
            return $value;
        }

        return (is_int($value) || is_float($value)) ? (string) $value : $default;
    }

    /**
     * Read an option as an array - a `multi_select`, a `gallery`, a `repeater`'s
     * rows.
     *
     * A single stored scalar is wrapped rather than dropped: a control narrowed
     * from `multi_select` to `select` (or the other way) leaves exactly that in
     * storage, and one value is a list of one, not a failure. An empty string is
     * nothing, not a list containing nothing.
     *
     * @param  array<mixed> $default
     * @return array<mixed>
     */
    public static function optionList(string $id, array $default = []): array
    {
        $value = self::option($id, null);

        if (is_array($value)) {
            return $value;
        }
        if ($value === null || $value === '') {
            return $default;
        }

        return is_scalar($value) ? [$value] : $default;
    }

    /**
     * Several id-valued options in ONE storage hit, each coerced like
     * {@see optionInt()}.
     *
     * @param  list<string>          $ids
     * @return array<string, int>
     */
    public static function optionInts(array $ids, int $default = 0): array
    {
        $out = [];
        foreach (self::options($ids, null) as $id => $value) {
            $out[$id] = self::toInt($value, $default);
        }

        return $out;
    }

    /**
     * Numbers only - a numeric string counts, an array or a slug does not. A bool
     * is deliberately excluded: `true` is not the id 1, and a caller that means a
     * flag wants {@see optionBool()}.
     */
    private static function toInt(mixed $value, int $default): int
    {
        if (is_int($value)) {
            return $value;
        }
        if (is_float($value)) {
            return (int) $value;
        }
        if (is_string($value) && is_numeric(trim($value))) {
            return (int) (float) trim($value);
        }

        return $default;
    }

    /**
     * Read several Theme Options in ONE storage hit.
     *
     * option() resolves per key, so ten reads in a template are ten storage
     * lookups and ten passes of the `read_values` filter. This reads the whole
     * `options` namespace once and resolves each id off that snapshot - same
     * rules, same results, one hit.
     *
     * @param  list<string>        $ids     Control ids to read.
     * @param  mixed               $default Returned for ids that are not registered controls.
     * @return array<string, mixed>         id => value, in the requested order.
     */
    public static function options(array $ids, mixed $default = null): array
    {
        $stored = self::setting('options', []);
        $stored = is_array($stored) ? $stored : [];

        $out = [];
        foreach ($ids as $id) {
            $id       = (string) $id;
            $out[$id] = self::resolveOption($id, $stored[$id] ?? null, $default);
        }

        return $out;
    }

    /**
     * Hand the settings a theme marked `expose_to_js` to a front-end script.
     *
     * Prints ONE object - `var <objectName> = { options: {...}, customizer: {...},
     * fields: {...} };` - before $handle, carrying only the marked controls.
     * Buckets with nothing in them are dropped, and a theme that marked nothing
     * gets no output at all.
     *
     * @param string $handle     A registered script handle (e.g. the theme's main bundle).
     * @param string $objectName Global JS object name; must be a plain identifier.
     */
    public static function exposeSettingsTo(string $handle, string $objectName = 'jkdSettings'): void
    {
        SettingsBridge::exposeTo($handle, $objectName);
    }

    /**
     * One option read, shared by option() and options() so the single and
     * batched paths cannot disagree: the stored value, else the caller's
     * default, passed through `jkd-toolkit/theme_options/resolve_option`.
     *
     * Filter arguments: ($value, $id, $stored, $default). `$value` is the stored
     * value or, when nothing is stored, `$default`; `$stored` is the raw stored
     * value (null when absent); `$default` is the caller's fallback. The Theme
     * Options module answers it with the control's own rules; with no
     * subscriber the read is exactly stored-or-default.
     */
    private static function resolveOption(string $id, mixed $stored, mixed $default): mixed
    {
        $value = $stored ?? $default;

        return function_exists('apply_filters')
            ? apply_filters('jkd-toolkit/theme_options/resolve_option', $value, $id, $stored, $default)
            : $value;
    }

    /**
     * Read any value from the theme's `<slug>_settings` single-row store by
     * dot-path. Empty $path returns the full row as an associative array.
     *
     * @param string $path    Dot-separated key path (e.g. "fonts.library.geist.variants").
     * @param mixed  $default Returned when the path does not resolve.
     */
    public static function setting(string $path = '', mixed $default = null): mixed
    {
        if (!Bootstrap::isBooted()) {
            return $default;
        }

        $container = Bootstrap::container();
        if ($container === null) {
            return $default;
        }

        try {
            // Memoize the slug so a template calling option() many times pays for it
            // once. Reads go through OptionStorage, which memoizes the row per request.
            $blogId = function_exists('get_current_blog_id') ? (int) get_current_blog_id() : 0;
            if (!isset(self::$slugs[$blogId])) {
                $config               = $container->make(ConfigManager::class);
                self::$slugs[$blogId] = (string) $config->get('slug', '');
            }

            $slug = self::$slugs[$blogId];
            if ($slug === '') {
                return $default;
            }

            $storage = new OptionStorage($slug);
            $value   = $storage->get($path, '', $default);

            // Read gate for an integration's on/off switch: a subscriber can force a
            // switch off, whatever is stored.
            if (str_starts_with($path, 'integrations.') && function_exists('apply_filters')) {
                return apply_filters('jkd-toolkit/integrations/read_enabled', $value, substr($path, 13));
            }

            // Read gate for Theme Options: a subscriber can withhold stored values
            // (it receives and returns an id => value map); with none this is a
            // pass-through. Only the flat `options.*` namespace participates.
            if (function_exists('apply_filters')) {
                if ($path === 'options' && is_array($value)) {
                    return (array) apply_filters('jkd-toolkit/theme_options/read_values', $value);
                }
                if (str_starts_with($path, 'options.')) {
                    $id = substr($path, 8);
                    if ($id !== '' && !str_contains($id, '.')) {
                        $filtered = (array) apply_filters('jkd-toolkit/theme_options/read_values', [$id => $value]);
                        return array_key_exists($id, $filtered) ? $filtered[$id] : $default;
                    }
                }
            }

            return $value;
        } catch (\Throwable $e) {
            return $default;
        }
    }

    /**
     * Read a value from the theme's jkd.config.php (loaded once at boot).
     *
     * @param string $key     Dot-separated config key (e.g. "links.docs").
     * @param mixed  $default Returned when the key does not exist.
     */
    public static function config(string $key, mixed $default = null): mixed
    {
        if (!Bootstrap::isBooted()) {
            return $default;
        }

        $container = Bootstrap::container();
        if ($container === null) {
            return $default;
        }

        try {
            return $container->make(ConfigManager::class)->get($key, $default);
        } catch (\Throwable $e) {
            return $default;
        }
    }
}
