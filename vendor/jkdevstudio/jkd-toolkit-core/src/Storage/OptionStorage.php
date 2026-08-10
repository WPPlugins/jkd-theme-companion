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
 */
final class OptionStorage
{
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
        $stored = get_option($this->rootKey(), []);

        return is_array($stored) ? $stored : [];
    }

    /**
     * @param array<string, mixed> $root
     */
    private function writeRoot(array $root): bool
    {
        return update_option($this->rootKey(), $root, autoload: 'no');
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
