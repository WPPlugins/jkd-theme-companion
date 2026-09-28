<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Frontend\SettingsBridge;
use JkdToolkit\Modules\ThemeOptions\Breakpoints;
use JkdToolkit\Modules\ThemeOptions\ChoiceGate;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\ResponsiveDefaults;
use JkdToolkit\Modules\ThemeOptions\ThemeOptionsManager;
use JkdToolkit\Modules\ThemeOptions\TypographyValue;
use JkdToolkit\Services\SecretService;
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
 * touching the container. Called BEFORE `after_setup_theme:5` (e.g. an early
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
     * When no value is stored for the id, the control's REGISTERED default is
     * returned (so a theme reads its declared default even before the first
     * Theme Options save seeds the storage row). The caller-supplied $default is
     * used only when the id is not a registered control (or JkdToolkit hasn't
     * booted yet). This matches every other read path - the CSS generator
     * ({@see CssOutputGenerator}), the SPA's effectiveValues(), and the
     * Customizer reader all resolve `$def->default` when a value is absent.
     *
     * @param string $id      Control id as registered via `jkd-toolkit/theme_options/register`.
     * @param mixed  $default Returned when the id is not a registered control.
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
     * Whether a stored value counts as "not set" for a control that declared
     * `empty_is_unset`. Only strings qualify: a `0`, an empty array or a `false`
     * are values a control can legitimately hold, and turning those into the
     * default is a different (and much more surprising) rule.
     */
    private static function isUnsetEmpty(mixed $stored, ControlDefinition $def): bool
    {
        return !empty($def->extra['empty_is_unset'])
            && is_string($stored)
            && trim($stored) === '';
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
     * Turn one control's STORED value into the value a theme reads. Shared by
     * option() and options() so the single and batched paths cannot disagree.
     */
    private static function resolveOption(string $id, mixed $stored, mixed $default): mixed
    {
        $def = self::optionDefinition($id);

        // Demo query-param override wins over stored AND default (frontend + toggle
        // only; scalar + choice-list controls - responsive/composite/unknown types
        // resolve to null here).
        $override = DemoOverride::resolve(
            'to',
            $id,
            $def?->type,
            $def?->choices ?? [],
            (bool) ($def?->extra['multiple'] ?? false),
            (bool) $def?->responsive,
        );
        if ($override !== null) {
            return $override;
        }

        // Composite controls hand themes a COMPLETE value. For `typography` that
        // means the full per-subfield array (defaults resolved), even when the
        // stored value is partial or absent - so a theme can read
        // JkdToolkit\Theme::option('headings')['size'] etc. without null-guarding.
        if ($def !== null && $def->type === 'typography') {
            return TypographyValue::resolve(
                is_array($stored) ? $stored : null,
                $def,
            );
        }

        // Secret controls store an encrypted blob; hand the theme the DECRYPTED
        // plaintext (this is the only path that ever decrypts - the SPA gets a
        // masked sentinel). Undecryptable/empty -> the control default, then $default.
        if ($def !== null && $def->type === 'password') {
            $secret = self::secretService();
            $plain  = ($secret !== null && is_string($stored) && $stored !== '')
                ? $secret->decrypt($stored)
                : null;

            if ($plain !== null) {
                return $plain;
            }

            return is_string($def->default) && $def->default !== '' ? $def->default : $default;
        }

        // A choice key can be valid at save time and dead later: the theme disables
        // it (`extra.disabled`) once its precondition goes away - a page-builder
        // option after that builder is deactivated. Storage still holds the key, so
        // gate it here rather than hand theme code a selection whose backing code
        // is gone. Read-only: the stored key survives, so restoring the
        // precondition restores the selection with no re-save.
        // `empty_is_unset`: a text field the user cleared says "use the default",
        // not "render nothing". Without it every consumer wraps every read in a
        // trim-and-fall-back helper, in the one place the framework cannot see it.
        // Emptiness is decided AFTER trimming; a value that survives is returned
        // exactly as stored.
        if ($def !== null && self::isUnsetEmpty($stored, $def)) {
            return $def->default;
        }

        // Storage keeps only the legs the user set; hand the theme every leg.
        if ($def !== null && $def->responsive && is_array($stored) && Breakpoints::isResponsiveShape($stored)) {
            $stored = ResponsiveDefaults::resolve($stored, $def->default, $def->activeBreakpoints());
        }

        if ($stored !== null && $def !== null) {
            return ChoiceGate::gateRead($stored, $def);
        }

        if ($stored !== null) {
            return $stored;
        }

        // No stored value yet: fall back to the control's registered default
        // (parity with the CSS / SPA / Customizer readers). A repeater declared
        // with default rows therefore returns those rows before the first save -
        // previously it returned the caller default until a save persisted the
        // declared defaults into storage.
        if ($def !== null) {
            return $def->default;
        }

        return $default;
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

            // Read gate for Theme Options: a control behind an inactive license
            // gate must not surface its stored value. The License module
            // subscribes to read_values; base installs have no subscriber so this
            // is a pass-through. Only the flat `options.*` namespace participates.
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

    /**
     * Resolve a Theme Options control definition by id (or null). Degrades to
     * null before boot or when the Theme Options module is absent.
     */
    private static function optionDefinition(string $id): ?ControlDefinition
    {
        if (!Bootstrap::isBooted()) {
            return null;
        }

        if (!class_exists(ThemeOptionsManager::class)) {
            return null;
        }

        // Ask the manager, which memoizes the map once the registry is FINAL (and
        // on the front end serves it from a stored snapshot without building).
        //
        // This used to keep a memo of its own, refreshed only "while empty". That
        // is the wrong condition: a read before the theme's own registration has
        // run gets a NON-empty map - the integrations register at plugin load,
        // the theme's controls come later - and the guard then held that partial
        // snapshot for the whole request. Every type-aware read for the missing
        // controls silently degraded: a demo override resolved with a null type
        // and returned null, choice validation had no choices to check, and
        // typography/secret handling never fired.
        //
        // The manager is the one place that knows whether the schema is done, so
        // the caching decision lives there rather than being re-guessed here.
        try {
            return ThemeOptionsManager::getInstance()->readDefinition($id);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Resolve the shared SecretService from the container, or null before boot.
     * Used by option() to decrypt `password` controls for theme code.
     */
    private static function secretService(): ?SecretService
    {
        if (!Bootstrap::isBooted()) {
            return null;
        }

        $container = Bootstrap::container();
        if ($container === null || !$container->has(SecretService::class)) {
            return null;
        }

        try {
            return $container->make(SecretService::class);
        } catch (\Throwable $e) {
            return null;
        }
    }
}
