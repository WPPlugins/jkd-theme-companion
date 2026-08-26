<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Frontend\SettingsBridge;
use JkdToolkit\Modules\ThemeOptions\ChoiceGate;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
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
     * Per-request memo of the Theme Options control definitions.
     *
     * @var array<string, ControlDefinition>
     */
    private static array $optionDefs = [];

    /**
     * Drop the per-request memos. Test seam - production never needs it, since a
     * request registers its controls once.
     */
    public static function resetCaches(): void
    {
        self::$slugs      = [];
        self::$optionDefs = [];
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
            // once. Reads still go through a fresh OptionStorage::get() (WP-cached).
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
     * Resolve a Theme Options control definition by id (or null). Memoized per
     * request; degrades to null before boot or when the Theme Options module is
     * absent.
     */
    private static function optionDefinition(string $id): ?ControlDefinition
    {
        if (!Bootstrap::isBooted()) {
            return null;
        }

        if (!class_exists(ThemeOptionsManager::class)) {
            return null;
        }

        // Memoize the map, but RE-FETCH while empty: a theme may call option()
        // during boot - before `jkd-toolkit/theme_options/register` has populated the
        // manager - and we must not cache that empty snapshot for the request.
        if (self::$optionDefs === []) {
            try {
                self::$optionDefs = ThemeOptionsManager::getInstance()->getAllDefinitions();
            } catch (\Throwable $e) {
                self::$optionDefs = [];
            }
        }

        $def = self::$optionDefs[$id] ?? null;
        return $def instanceof ControlDefinition ? $def : null;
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
