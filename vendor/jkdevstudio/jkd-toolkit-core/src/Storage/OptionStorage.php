<?php

declare(strict_types=1);

namespace JkdToolkit\Storage;

/**
 * Single-row wp_options facade for a theme's namespaced settings.
 *
 * All data lives in one autoload:no row keyed by `<slug>_settings`. Within
 * that row, callers address data via a two-part path:
 *
 *   - `$namespace` - module bucket (may itself be a dot-path, e.g. `fonts.library`)
 *   - `$path`      - further dot-path within the bucket; empty operates on the
 *                    whole namespace.
 *
 * Existing siblings at any level are preserved on writes. Corrupted (non-array)
 * roots are silently treated as empty and overwritten on the next write.
 *
 * Single-option storage is required by WordPress.org theme review guidelines.
 *
 * The decoded row is memoized for the request, shared by every instance. An
 * autoload:no option is stored serialized in the object cache, so each
 * get_option() unserializes the whole row again - with a ~150 KB row and a few
 * thousand reads per page that alone cost most of a second. The memo is keyed
 * per blog (switch_to_blog) and dropped on any add/update/delete of the option,
 * whoever writes it.
 */
final class OptionStorage
{
    /** @var array<string, array<string, mixed>> "<blog>:<option>" => decoded row */
    private static array $memo = [];

    /** @var array<string, true> options whose write hooks are already attached */
    private static array $watched = [];

    public function __construct(private readonly string $slug)
    {
    }

    public function get(string $namespace, string $path = '', mixed $default = null): mixed
    {
        $root = $this->readRoot();
        $full = $this->fullPath($namespace, $path);

        return $this->dotGet($root, $full, $default);
    }

    public function set(string $namespace, string $path, mixed $value): bool
    {
        $root = $this->readRoot();
        $full = $this->fullPath($namespace, $path);

        if ($full === '') {
            $root = is_array($value) ? $value : [];
        } else {
            $this->dotSet($root, $full, $value);
        }

        return $this->writeRoot($root);
    }

    /**
     * @return array<string, mixed>
     */
    public function namespaceAll(string $namespace): array
    {
        $value = $this->get($namespace, '', []);

        return is_array($value) ? $value : [];
    }

    public function delete(string $namespace, string $path = ''): bool
    {
        $root = $this->readRoot();
        $full = $this->fullPath($namespace, $path);

        if ($full === '') {
            return $this->writeRoot([]);
        }

        $this->dotUnset($root, $full);

        return $this->writeRoot($root);
    }

    public function rootKey(): string
    {
        return $this->slug . '_settings';
    }

    // -------------------------------------------------------------------------
    // Internals
    // -------------------------------------------------------------------------

    /**
     * @return array<string, mixed>
     */
    private function readRoot(): array
    {
        $key  = $this->rootKey();
        $memo = self::memoKey($key);
        if (array_key_exists($memo, self::$memo)) {
            return self::$memo[$memo];
        }

        $stored = get_option($key, []);
        $root   = is_array($stored) ? $stored : [];

        self::watch($key);
        self::$memo[$memo] = $root;

        return $root;
    }

    /** Drop the memoized row for $option on the current blog. */
    public static function forget(string $option): void
    {
        unset(self::$memo[self::memoKey($option)]);
    }

    /** Drop every memoized row and hook marker (tests reset WP state between cases). */
    public static function flushMemo(): void
    {
        self::$memo    = [];
        self::$watched = [];
    }

    private static function memoKey(string $option): string
    {
        $blog = function_exists('get_current_blog_id') ? (int) get_current_blog_id() : 0;

        return $blog . ':' . $option;
    }

    private static function watch(string $option): void
    {
        if (isset(self::$watched[$option]) || !function_exists('add_action')) {
            return;
        }
        self::$watched[$option] = true;

        $forget = static function () use ($option): void {
            self::forget($option);
        };
        add_action('add_option_' . $option, $forget);
        add_action('update_option_' . $option, $forget);
        add_action('delete_option_' . $option, $forget);
    }

    /**
     * @param array<string, mixed> $root
     */
    private function writeRoot(array $root): bool
    {
        $written = update_option($this->rootKey(), $root, autoload: 'no');
        self::forget($this->rootKey());

        return $written;
    }

    private function fullPath(string $namespace, string $path): string
    {
        if ($namespace === '') {
            return $path;
        }
        if ($path === '') {
            return $namespace;
        }
        return $namespace . '.' . $path;
    }

    /**
     * @param array<string, mixed> $source
     */
    private function dotGet(array $source, string $path, mixed $default): mixed
    {
        if ($path === '') {
            return $source;
        }

        $cursor = $source;
        foreach (explode('.', $path) as $key) {
            if (!is_array($cursor) || !array_key_exists($key, $cursor)) {
                return $default;
            }
            $cursor = $cursor[$key];
        }

        return $cursor;
    }

    /**
     * @param array<string, mixed> $source
     */
    private function dotSet(array &$source, string $path, mixed $value): void
    {
        $keys   = explode('.', $path);
        $last   = array_pop($keys);
        $cursor = &$source;

        foreach ($keys as $key) {
            if (!isset($cursor[$key]) || !is_array($cursor[$key])) {
                $cursor[$key] = [];
            }
            $cursor = &$cursor[$key];
        }

        $cursor[$last] = $value;
    }

    /**
     * @param array<string, mixed> $source
     */
    private function dotUnset(array &$source, string $path): void
    {
        $keys   = explode('.', $path);
        $last   = array_pop($keys);
        $cursor = &$source;

        foreach ($keys as $key) {
            if (!isset($cursor[$key]) || !is_array($cursor[$key])) {
                return;
            }
            $cursor = &$cursor[$key];
        }

        unset($cursor[$last]);
    }
}
