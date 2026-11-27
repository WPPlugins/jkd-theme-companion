<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Cross-request snapshot of what a lazily built registry produces for the
 * FRONT END, so a page view does not run the consumer's `register` callbacks.
 *
 * Theme Options and Blocks both register through a filter whose callbacks cost
 * tens of milliseconds on a large theme, and a front-end page pays that only to
 * learn a control's type and default, or a block's attribute schema. That
 * answer changes when code changes, not per request, so it is kept in a
 * transient and each registry decides what part of itself goes in.
 *
 * Freshness is the {@see stamp()} (toolkit + theme version + active plugins and their file times,
 * since integrations register only while their plugin is active, + whether the
 * license is active, since a Pro plugin may register its fields only then) plus an
 * explicit flush from Preferences > Advanced. Off under JKD_TOOLKIT_DEV, like
 * the CSS caches, so an author editing controls sees them at once.
 */
final class RegistrySnapshot
{
    private const TTL = 86400;

    /** @var \Closure(string): mixed */
    private \Closure $get;

    /** @var \Closure(string, mixed, int): void */
    private \Closure $set;

    /** @var \Closure(string): void */
    private \Closure $delete;

    public function __construct(
        private readonly string $key,
        private readonly string $stamp,
        private readonly bool $enabled,
        ?\Closure $get = null,
        ?\Closure $set = null,
        ?\Closure $delete = null,
    ) {
        $this->get    = $get    ?? static fn(string $k) => get_transient($k);
        $this->set    = $set    ?? static function (string $k, $v, int $ttl): void { set_transient($k, $v, $ttl); };
        $this->delete = $delete ?? static function (string $k): void { delete_transient($k); };
    }

    /** A snapshot for $key, stamped for the running code, on when not in dev. */
    public static function forKey(string $key): self
    {
        return new self($key, self::stamp(), !(defined('JKD_TOOLKIT_DEV') && JKD_TOOLKIT_DEV));
    }

    public static function stamp(): string
    {
        $theme   = function_exists('wp_get_theme') ? wp_get_theme() : null;
        $plugins = function_exists('get_option') ? (array) get_option('active_plugins', []) : [];
        if (function_exists('is_multisite') && is_multisite()) {
            $plugins = array_merge($plugins, array_keys((array) get_site_option('active_sitewide_plugins', [])));
        }

        return md5(implode('|', [
            \JkdToolkit\Runtime::version(),
            $theme ? $theme->get_stylesheet() . '@' . $theme->get('Version') : '',
            $theme && $theme->parent() ? (string) $theme->parent()->get('Version') : '',
            // An update replaces the plugin's files, so the file time changes; reading each Version header would parse every active plugin on each page view.
            implode(',', array_map(static function ($file): string {
                $path = defined('WP_PLUGIN_DIR') ? WP_PLUGIN_DIR . '/' . $file : '';

                return $file . '@' . ($path !== '' && is_file($path) ? (int) filemtime($path) : 0);
            }, $plugins)),
            \JkdToolkit\License::isActive() ? 'licensed' : '',
        ]));
    }

    /**
     * Whether this request should read from (or take) a snapshot: a front-end
     * page view. Admin screens, AJAX and WP-CLI build the real registry.
     */
    public static function isFrontEndRequest(): bool
    {
        return !is_admin()
            && !(function_exists('wp_doing_ajax') && wp_doing_ajax())
            && !(defined('WP_CLI') && WP_CLI);
    }

    public function enabled(): bool
    {
        return $this->enabled;
    }

    /** @return array<array-key, mixed>|null */
    public function load(): ?array
    {
        if (!$this->enabled) {
            return null;
        }

        $stored = ($this->get)($this->key);

        return is_array($stored) && ($stored['stamp'] ?? null) === $this->stamp && is_array($stored['data'] ?? null)
            ? $stored['data']
            : null;
    }

    /**
     * Take the snapshot at `shutdown`, when every registration has run - never
     * earlier, or it would hold a registry that was still filling up. $collect
     * runs only then. Skipped for a REST request (only known after routing) and
     * after a fatal error, which can leave a registry stopped halfway.
     *
     * @param callable(): array<array-key, mixed> $collect
     */
    public function saveOnShutdown(callable $collect): void
    {
        if (!$this->enabled) {
            return;
        }

        add_action('shutdown', function () use ($collect): void {
            $error = error_get_last();
            if (defined('REST_REQUEST') || ($error !== null && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true))) {
                return;
            }

            $this->save($collect());
        });
    }

    /** @param array<array-key, mixed> $data */
    public function save(array $data): void
    {
        if (!$this->enabled) {
            return;
        }

        // A closure a theme left in a default or an `extra` cannot be stored.
        // Skip the snapshot rather than store half of one; that site keeps building.
        try {
            serialize($data);
        } catch (\Throwable) {
            return;
        }

        ($this->set)($this->key, ['stamp' => $this->stamp, 'data' => $data], self::TTL);
    }

    public function flush(): void
    {
        ($this->delete)($this->key);
    }
}
