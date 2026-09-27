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

    public const HUB_URL = 'https://hub.jkdevstudio.com';

    /**
     * Sensitive config dot-paths that the open `jkd-toolkit/config` /
     * `jkd-toolkit/config.<key>` filters MUST NOT be able to change. They carry
     * licensing / edition authority. These keys travel ONLY through the
     * dedicated {@see registerProvider()} channel. `license` is matched as a
     * whole subtree (license.*).
     *
     * Protection: snapshot these keys before the open filter, restore them
     * after, so a drive-by `add_filter('jkd-toolkit/config')` cannot reach them.
     */
    private const SENSITIVE_KEYS = [
        'edition',
        'license',                    // entire subtree (license.*)
        'version_control.companion_plugin',
    ];

    /**
     * Type map for scalar config values - keyed by dot-path.
     * Values of the wrong type are silently replaced with the default.
     */
    private const TYPE_MAP = [
        'license.verify_interval'        => 'int',
        'license.grace_period'           => 'int',
        'version_control.check_interval' => 'int',
        'version_control.companion_plugin'     => 'string',
    ];

    private array $config = [];
    private bool  $valid  = false;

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

        // Merge with structural defaults - deep merge so nested sections are
        // preserved. These are the consumer-overridable baseline.
        $defaults = $this->defaults();

        $merged = array_replace_recursive($defaults, $data);

        // Config overlay: the open `jkd-toolkit/config` filter deep-merges on top
        // of the theme config. The overlay wins on key conflict.
        if (function_exists('apply_filters')) {
            // The open filter may overlay non-sensitive keys. Sensitive keys are
            // snapshotted and restored afterwards so code that hooks this filter
            // cannot nullify a license or elevate the edition.
            $sensitive = $this->snapshotSensitive($merged);
            $filtered  = apply_filters('jkd-toolkit/config', $merged);
            if (is_array($filtered)) {
                $merged = $filtered;
            }
            $this->restoreSensitive($merged, $sensitive);
        }

        // Authoritative toolkit overlay. Studio-owned base values (socials,
        // shared brand/support links) are applied after the consumer config and
        // the open filter, so a theme cannot redeclare or strip them.
        $merged = self::overlay($merged, ToolkitConfig::default());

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
     * sensitive keys (license.*, version_control.companion_plugin, edition).
     *
     * The security boundary is deliberate-call, not caller-identity: a drive-by
     * `add_filter` cannot reach sensitive keys, but code that knowingly calls
     * this method can. Hook the `jkd-toolkit/config/providers` action (fired at
     * the end of {@see load()}) to call this.
     */
    public function registerProvider(array $overlay): void
    {
        $this->config = self::overlay($this->config, $overlay);
    }

    /**
     * Deep merge where a list in the overlay replaces the base value whole.
     * array_replace_recursive() merges lists by index, so a theme's longer
     * `faq` or `socials` list would keep its trailing rows under the overlay.
     */
    private static function overlay(array $base, array $overlay): array
    {
        foreach ($overlay as $key => $value) {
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
        return $this->config;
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
     * The Pro plugin's product name: `name` suffixed with " Pro" in every
     * edition (unlike displayName(), which appends " Pro" only once the Pro
     * edition is active). User-facing label for the per-theme Pro plugin in
     * setup prompts. Falls back to a bare "Pro" when no theme name is set.
     */
    public function proName(): string
    {
        $name = (string) $this->get('name', '');

        return $name !== '' ? $name . ' Pro' : 'Pro';
    }

    /**
     * Whether a requested key is sensitive (exact match or under a sensitive
     * subtree such as `license.status`).
     */
    private function isSensitiveKey(string $key): bool
    {
        foreach (self::SENSITIVE_KEYS as $sensitive) {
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
        foreach (self::SENSITIVE_KEYS as $path) {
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
     * Walk TYPE_MAP and replace any wrong-type scalar values with their defaults.
     * Array-type config keys are intentionally excluded - array_replace_recursive handles those.
     */
    private function coerceTypes(array $defaults): void
    {
        foreach (self::TYPE_MAP as $dotPath => $expectedType) {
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
                'docs'    => null,   // Hub item-info fallback
                'rate'    => null,   // theme's free listing; hidden when unset
                'roadmap' => null,   // Hub item-info fallback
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

            // Marketing FAQ items. Real entries live in each theme's config.
            'faq' => [],

            'license' => [
                'verify_interval' => 86400,   // 24h
                'grace_period'    => 259200,  // 72h
            ],

            'version_control' => [
                'companion_plugin' => '',
                'check_interval'   => 43200,  // 12h
            ],

            'demo_import' => [
                'settings'   => [
                    'php_time_limit' => 0,
                    'batch_size'     => 20,
                ],
            ],
        ];
    }

    private function scheduleAdminNotice(string $message): void
    {
        add_action('admin_notices', static function () use ($message): void {
            echo '<div class="notice notice-error"><p>' . wp_kses_post($message) . '</p></div>';
        });
    }
}
