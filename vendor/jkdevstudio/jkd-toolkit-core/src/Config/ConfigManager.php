<?php

declare(strict_types=1);

namespace JkdToolkit\Config;

class ConfigManager
{
    private const REQUIRED_FIELDS = ['slug', 'name', 'source_id'];

    /**
     * Theme slug must be a valid PHP identifier-ish token: lowercase ASCII,
     * starts with a letter, contains only letters/digits/underscores.
     * Used as the prefix for `<slug>_settings` and all `_<slug>_*` meta keys.
     */
    private const SLUG_PATTERN = '/^[a-z][a-z0-9_]*$/';

    /**
     * Sensitive config dot-paths that the open `jkd-toolkit/config` /
     * `jkd-toolkit/config.<key>` filters MUST NOT be able to change. They carry
     * edition authority. These keys travel ONLY through the dedicated
     * {@see registerProvider()} channel. A path also covers every key under it.
     * Packages add their own with {@see protectKeys()}.
     *
     * Protection: snapshot these keys before the open filter, restore them
     * after, so a drive-by `add_filter('jkd-toolkit/config')` cannot reach them.
     *
     * @var list<string>
     */
    private array $sensitiveKeys = ['edition'];

    /**
     * Type map for scalar config values - keyed by dot-path.
     * Values of the wrong type are silently replaced with the default.
     * Packages add their own with {@see addTypes()}.
     *
     * @var array<string, string>
     */
    private array $typeMap = [];

    /**
     * Defaults and overlay contributed by packages through
     * {@see addDefaults()} / {@see addOverlay()}.
     *
     * @var array<string, mixed>
     */
    private array $extraDefaults = [];
    /** @var array<string, mixed> */
    private array $extraOverlay = [];

    private array $config = [];
    private bool  $valid  = false;

    /**
     * Closures from jkd.config.php by dot-path, called on the first read after
     * `init` so `__()` in them is translated. Until then the path holds its
     * default.
     *
     * @var array<string, \Closure>
     */
    private array $lazy = [];
    /** @var array<string, mixed> */
    private array $defaultsUsed = [];
    /**
     * Overlays applied after the theme config, in order, re-applied over a
     * closure's value so they keep winning.
     *
     * @var list<array<string, mixed>>
     */
    private array $overlays = [];

    /**
     * @param string|null $configDir   Override for theme directory (for testing).
     * @param string|null $pluginDir   Override for plugin directory (for testing).
     * @param string      $bootContext Consumer boot context. 'lite' suppresses the
     *                                 missing-config admin notice (default '').
     */
    public function __construct(
        private readonly ?string $configDir = null,
        private readonly ?string $pluginDir = null,
        private readonly string $bootContext = '',
    ) {}

    /**
     * Load config from a file within the config directory.
     * In production the filename is always 'jkd.config.php'.
     */
    public function load(string $filename = 'jkd.config.php'): void
    {
        // Packages declare their keys here, before anything is read or merged.
        if (function_exists('do_action')) {
            do_action('jkd-toolkit/config/schema', $this);
        }

        $dir  = rtrim($this->configDir ?? get_template_directory(), '/');

        // The toolkit config file. The canonical (and only) name is `jkd.config.php`.
        $path = file_exists("$dir/$filename") ? "$dir/$filename" : null;

        if ($path === null) {
            $this->valid = false;
            // In the Lite context a missing config is expected, so suppress the
            // notice.
            if ($this->bootContext !== 'lite') {
                $this->scheduleAdminNotice("Toolkit: theme config file not found at <code>{$dir}/{$filename}</code>.");
            }
            return;
        }

        $data = require $path;

        if (!is_array($data)) {
            $this->valid = false;
            $this->scheduleAdminNotice('Toolkit: <code>jkd.config.php</code> must return an array.');
            return;
        }

        // Validate required fields are present and non-empty
        foreach (self::REQUIRED_FIELDS as $field) {
            if (empty($data[$field])) {
                $this->valid = false;
                $this->scheduleAdminNotice("Toolkit: required config field <code>{$field}</code> is missing or empty.");
                return;
            }
        }

        // Slug must match the strict identifier pattern - it becomes part of
        // every wp_option key and meta_key, so collisions/special chars would
        // poison storage.
        if (!is_string($data['slug']) || !preg_match(self::SLUG_PATTERN, $data['slug'])) {
            $this->valid = false;
            $this->scheduleAdminNotice(
                'Toolkit: <code>slug</code> must be lowercase ASCII, start with a letter, '
                . 'and contain only letters, digits, or underscores (e.g. <code>verba</code>).',
            );
            return;
        }

        $this->lazy = [];
        $data = $this->takeClosures($data, '');

        // Merge with structural defaults - deep merge so nested sections are
        // preserved. These are the consumer-overridable baseline.
        $defaults = array_replace_recursive($this->defaults(), $this->extraDefaults);
        $this->defaultsUsed = $defaults;

        $merged = array_replace_recursive($defaults, $data);

        // Config overlay: the open `jkd-toolkit/config` filter deep-merges on top
        // of the theme config. The overlay wins on key conflict.
        if (function_exists('apply_filters')) {
            // The open filter may overlay non-sensitive keys. Sensitive keys are
            // snapshotted and restored afterwards so code that hooks this filter
            // cannot elevate the edition.
            $sensitive = $this->snapshotSensitive($merged);
            $filtered  = apply_filters('jkd-toolkit/config', $merged);
            if (is_array($filtered)) {
                $merged = $filtered;
            }
            $this->restoreSensitive($merged, $sensitive);
        }

        // Authoritative toolkit overlay. Studio-owned base values (shared
        // brand, support and legal links) are applied after the consumer config and
        // the open filter, so a theme cannot redeclare or strip them.
        $this->overlays = [ToolkitConfig::default(), $this->extraOverlay];
        $merged = self::overlay(self::overlay($merged, ToolkitConfig::default()), $this->extraOverlay);

        $this->config = $merged;

        // Silently coerce wrong-type scalar values back to their defaults
        $this->coerceTypes($defaults);

        // Provider-overlay channel: hooks this action and calls
        // $cm->registerProvider([...]) to overlay config including sensitive
        // keys (the only way to set them).
        if (function_exists('do_action')) {
            do_action('jkd-toolkit/config/providers', $this);
        }

        $this->valid = true;
    }

    /**
     * Dedicated config-overlay channel. Unlike the open `jkd-toolkit/config`
     * filter (barred from sensitive keys), this method overlays config including
     * sensitive keys (edition and any path added with protectKeys()).
     *
     * The security boundary is deliberate-call, not caller-identity: a drive-by
     * `add_filter` cannot reach sensitive keys, but code that knowingly calls
     * this method can. Hook the `jkd-toolkit/config/providers` action (fired at
     * the end of {@see load()}) to call this.
     */
    public function registerProvider(array $overlay): void
    {
        $this->overlays[] = $overlay;
        $this->config = self::overlay($this->config, $overlay);
    }

    /**
     * Add dot-paths the open config filters cannot change. Call from the
     * `jkd-toolkit/config/schema` action, before {@see load()} reads anything.
     *
     * @param list<string> $paths
     */
    public function protectKeys(array $paths): void
    {
        $this->sensitiveKeys = array_values(array_unique([...$this->sensitiveKeys, ...$paths]));
    }

    /**
     * Add scalar type rules (dot-path => 'int' | 'string' | ...). A value of the
     * wrong type falls back to its default. Call from the
     * `jkd-toolkit/config/schema` action.
     *
     * @param array<string, string> $types
     */
    public function addTypes(array $types): void
    {
        $this->typeMap = [...$this->typeMap, ...$types];
    }

    /**
     * Add defaults under the loaded config: the theme's own values win. Call
     * from the `jkd-toolkit/config/schema` action.
     *
     * @param array<string, mixed> $defaults
     */
    public function addDefaults(array $defaults): void
    {
        $this->extraDefaults = array_replace_recursive($this->extraDefaults, $defaults);
    }

    /**
     * Add studio-owned values applied after the theme config and the open
     * filter, like config-default.php: a theme cannot redeclare them. Call from
     * the `jkd-toolkit/config/schema` action.
     *
     * @param array<string, mixed> $overlay
     */
    public function addOverlay(array $overlay): void
    {
        $this->extraOverlay = self::overlay($this->extraOverlay, $overlay);
    }

    /**
     * Deep merge where a list in the overlay replaces the base value whole.
     * array_replace_recursive() merges lists by index, so a theme's longer
     * `faq` or `socials` list would keep its trailing rows under the overlay.
     */
    private static function overlay(array $base, array $overlay): array
    {
        foreach ($overlay as $key => $value) {
            // A null default means "the studio has no value here", not "erase
            // the theme's": `links.support_forum` set in jkd.config.php used to
            // vanish under it.
            if ($value === null && array_key_exists($key, $base)) {
                continue;
            }
            $base[$key] = is_array($value) && !array_is_list($value) && is_array($base[$key] ?? null)
                ? self::overlay($base[$key], $value)
                : $value;
        }
        return $base;
    }

    public function isValid(): bool
    {
        return $this->valid;
    }

    /**
     * Resolve a config value by key (flat or dot-path).
     *
     * Consumers may override any non-sensitive config value via a granular
     * filter named `jkd-toolkit/config.<dot.path>` - applied on every read. The
     * filter receives the resolved value and must return a value of the same
     * logical type. Examples:
     *
     *   add_filter('jkd-toolkit/config.full_name', fn() => 'Verba - Blog Theme');
     *   add_filter('jkd-toolkit/config.links.support_forum', fn() => 'https://...');
     */
    public function get(string $key, mixed $default = null): mixed
    {
        $this->resolveClosures();

        if (!str_contains($key, '.')) {
            $value = $this->config[$key] ?? $default;
        } else {
            $parts  = explode('.', $key);
            $cursor = $this->config;
            $found  = true;

            foreach ($parts as $part) {
                if (!is_array($cursor) || !array_key_exists($part, $cursor)) {
                    $found = false;
                    break;
                }
                $cursor = $cursor[$part];
            }

            $value = $found ? $cursor : $default;
        }

        // Sensitive keys are never run through the open granular filter - they
        // can only change via the trusted registerProvider() channel.
        if (function_exists('apply_filters') && !$this->isSensitiveKey($key)) {
            $value = apply_filters('jkd-toolkit/config.' . $key, $value);
        }

        return $value;
    }

    public function all(): array
    {
        $this->resolveClosures();

        return $this->config;
    }

    /**
     * Pull every Closure out of the theme config into {@see $lazy}, so the
     * merge, the open filter and the type checks see the default instead.
     *
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function takeClosures(array $data, string $prefix): array
    {
        foreach ($data as $key => $value) {
            $path = $prefix . $key;
            if ($value instanceof \Closure) {
                $this->lazy[$path] = $value;
                unset($data[$key]);
            } elseif (is_array($value)) {
                $data[$key] = $this->takeClosures($value, $path . '.');
            }
        }
        return $data;
    }

    /**
     * Call the config closures once, on the first read after `init` began.
     * Each value is merged over its default and the overlays are applied on
     * top again, the same order a plain value goes through in {@see load()}.
     */
    private function resolveClosures(): void
    {
        if ($this->lazy === [] || !function_exists('did_action') || !did_action('init')) {
            return;
        }
        $lazy = $this->lazy;
        $this->lazy = [];

        foreach ($lazy as $path => $closure) {
            $value = $closure();
            if ($this->pathExists($this->defaultsUsed, $path)) {
                $default = $this->pathGet($this->defaultsUsed, $path);
                if (is_array($value) && is_array($default) && !array_is_list($value)) {
                    $value = array_replace_recursive($default, $value);
                }
            }
            foreach ($this->overlays as $overlay) {
                if (!$this->pathExists($overlay, $path)) {
                    continue;
                }
                $over = $this->pathGet($overlay, $path);
                if ($over === null) {
                    continue;
                }
                $value = is_array($over) && !array_is_list($over) && is_array($value)
                    ? self::overlay($value, $over)
                    : $over;
            }
            $this->pathSet($this->config, $path, $value);
        }

        $this->coerceTypes($this->defaultsUsed);
    }

    /**
     * Resolve the effective edition ('base' | 'pro').
     *
     * Edition is a sensitive key, settable only through the registerProvider()
     * channel; absent an overlay the value is whatever the theme declared
     * (default 'base'). Single source of truth for the effective edition - every
     * edition chokepoint reads it through here. Returns the raw edition string
     * that call sites compare inline (no is_pro()/is_free() API).
     */
    public function edition(): string
    {
        return (string) $this->get('edition', 'base');
    }

    /**
     * The theme's preview image: `preview_image` (a URL, or a path in the theme,
     * child theme first), else the theme screenshot. `./jkd switch` writes each
     * build's own preview to that path.
     */
    public function previewImage(): string
    {
        $url = $this->assetUrl('preview_image');
        if ($url !== '') {
            return $url;
        }
        $theme = wp_get_theme();

        return method_exists($theme, 'get_screenshot') ? (string) $theme->get_screenshot() : '';
    }

    /**
     * An image key of the config (`thumbnail`, `menu_icon`, `preview_image`) as
     * a URL: a URL or data URI as is, a path through the theme (child theme
     * first). '' when unset.
     */
    public function assetUrl(string $key): string
    {
        $value = trim((string) $this->get($key, ''));
        if ($value === '') {
            return '';
        }

        return preg_match('#^((https?:)?//|data:)#i', $value) === 1 ? $value : get_theme_file_uri(ltrim($value, '/'));
    }

    /**
     * The brand mark: `thumbnail`, else `menu_icon` when that is an image.
     *
     * `menu_icon` is the admin-menu icon of the app the companion and the Pro plugin
     * add. It lives in the theme's config, not in those plugins, so one companion
     * serves every theme; the free theme reads it only as this fallback.
     */
    public function logoUrl(): string
    {
        $url = $this->assetUrl('thumbnail');
        if ($url !== '' || str_starts_with(trim((string) $this->get('menu_icon', '')), 'dashicons-')) {
            return $url;
        }

        return $this->assetUrl('menu_icon');
    }

    /**
     * logoUrl() escaped for an <img src>. `data:` stays allowed: a common
     * menu_icon form, and an image source cannot run script.
     */
    public function logoSrc(): string
    {
        $url = $this->logoUrl();

        return $url === '' ? '' : esc_url($url, [...wp_allowed_protocols(), 'data']);
    }

    /**
     * The product display name: `name`, suffixed with " Pro" in the Pro edition.
     *
     * Single source of truth for the WP admin menu label and the SPA title brand,
     * driven purely by the effective edition.
     */
    public function displayName(): string
    {
        $name = (string) $this->get('name', '');
        if ($name === '') {
            $name = 'JKD Toolkit';
        }

        return $this->edition() === 'pro' ? $name . ' Pro' : $name;
    }

    /**
     * Whether a requested key is sensitive (exact match or under a sensitive
     * subtree such as `edition.x`).
     */
    private function isSensitiveKey(string $key): bool
    {
        foreach ($this->sensitiveKeys as $sensitive) {
            if ($key === $sensitive || str_starts_with($key, $sensitive . '.')) {
                return true;
            }
        }
        return false;
    }

    /**
     * Capture the current value (and existence) of every sensitive path so it
     * can be restored verbatim after the open `jkd-toolkit/config` filter runs.
     *
     * @return array<string, array{exists: bool, value: mixed}>
     */
    private function snapshotSensitive(array $config): array
    {
        $snap = [];
        foreach ($this->sensitiveKeys as $path) {
            $exists = $this->pathExists($config, $path);
            $snap[$path] = [
                'exists' => $exists,
                'value'  => $exists ? $this->pathGet($config, $path) : null,
            ];
        }
        return $snap;
    }

    /**
     * Restore sensitive paths from a snapshot - re-set ones that existed,
     * remove ones the filter introduced (untrusted code cannot add them).
     *
     * @param array<string, array{exists: bool, value: mixed}> $snap
     */
    private function restoreSensitive(array &$config, array $snap): void
    {
        foreach ($snap as $path => $info) {
            if ($info['exists']) {
                $this->pathSet($config, $path, $info['value']);
            } else {
                $this->pathUnset($config, $path);
            }
        }
    }

    private function pathExists(array $arr, string $path): bool
    {
        $cursor = $arr;
        foreach (explode('.', $path) as $part) {
            if (!is_array($cursor) || !array_key_exists($part, $cursor)) {
                return false;
            }
            $cursor = $cursor[$part];
        }
        return true;
    }

    private function pathGet(array $arr, string $path): mixed
    {
        $cursor = $arr;
        foreach (explode('.', $path) as $part) {
            $cursor = $cursor[$part];
        }
        return $cursor;
    }

    private function pathSet(array &$arr, string $path, mixed $value): void
    {
        $parts  = explode('.', $path);
        $last   = array_key_last($parts);
        $cursor = &$arr;
        foreach ($parts as $i => $part) {
            if ($i === $last) {
                $cursor[$part] = $value;
                return;
            }
            if (!isset($cursor[$part]) || !is_array($cursor[$part])) {
                $cursor[$part] = [];
            }
            $cursor = &$cursor[$part];
        }
    }

    private function pathUnset(array &$arr, string $path): void
    {
        $parts  = explode('.', $path);
        $last   = array_key_last($parts);
        $cursor = &$arr;
        foreach ($parts as $i => $part) {
            if ($i === $last) {
                unset($cursor[$part]);
                return;
            }
            if (!is_array($cursor[$part] ?? null)) {
                return;
            }
            $cursor = &$cursor[$part];
        }
    }

    /**
     * Walk the type map and replace any wrong-type scalar values with their defaults.
     * Array-type config keys are intentionally excluded - array_replace_recursive handles those.
     */
    private function coerceTypes(array $defaults): void
    {
        foreach ($this->typeMap as $dotPath => $expectedType) {
            // Resolve current value via dot-path
            $parts   = explode('.', $dotPath);
            $current = &$this->config;
            $default = $defaults;
            $valid   = true;

            foreach ($parts as $part) {
                if (!is_array($current) || !array_key_exists($part, $current)) {
                    $valid = false;
                    break;
                }
                $current = &$current[$part];
                $default = is_array($default) && array_key_exists($part, $default)
                    ? $default[$part]
                    : null;
            }

            if (!$valid) {
                continue;
            }

            $actualType = get_debug_type($current);

            if ($actualType !== $expectedType) {
                $current = $default;
            }
        }
    }

    /**
     * Structural, consumer-overridable config defaults. Studio-owned,
     * non-overridable values come from ToolkitConfig::default().
     *
     * @return array<string, mixed>
     */
    private function defaults(): array
    {
        return [
            'source_id'     => '',
            'name'          => '',
            'full_name'     => '',
            'thumbnail'     => '',
            'preview_image' => '',
            'menu_icon'     => '',
            // Sensitive: default 'base'; elevated to 'pro' via registerProvider().
            'edition'       => 'base',

            // Consumer-controllable resource links (per-product). Brand/studio
            // links are overlaid from ToolkitConfig::default().
            'links' => [
                'docs'    => null,
                'rate'    => null,   // theme's free listing; hidden when unset
            ],

            // Global Upgrade-to-Pro CTA - the consumer marketing layer.
            'upgrade_cta' => [
                'enabled'        => true,
                'label'          => 'Upgrade to Pro',
                'icon'           => 'Crown',
                'url'            => null,
                'direct_url'     => null,
                'price'          => '',
                'message'        => '',
                'banner'         => [
                    'title'    => '',
                    'subtitle' => '',
                    'image'    => '',
                    'features' => [],
                ],
            ],

            // Unified marketing comparison rows (feature + base/lite/pro tier
            // values + optional brief). Real rows live in each theme's config.
            'features' => [],
        ];
    }

    private function scheduleAdminNotice(string $message): void
    {
        add_action('admin_notices', static function () use ($message): void {
            echo '<div class="notice notice-error"><p>' . wp_kses_post($message) . '</p></div>';
        });
    }
}
