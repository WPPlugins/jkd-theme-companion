<?php

declare(strict_types=1);

namespace JkdToolkit\Storage;

/**
 * Slug-aware user_meta facade.
 *
 * User meta has no "Custom Fields"-style metabox to hide from, so the leading
 * underscore convention does not apply - the prefix is plain `<slug>_<key>`.
 */
final class UserMetaStorage
{
    public function __construct(private readonly string $slug)
    {
    }

    public function get(int $userId, string $key, mixed $default = null): mixed
    {
        $raw = get_user_meta($userId, $this->fullKey($key), true);
        return ($raw === '' || $raw === null) ? $default : $raw;
    }

    public function set(int $userId, string $key, mixed $value): bool
    {
        return (bool) update_user_meta($userId, $this->fullKey($key), $value);
    }

    public function delete(int $userId, string $key): bool
    {
        return (bool) delete_user_meta($userId, $this->fullKey($key));
    }

    public function fullKey(string $key): string
    {
        return $this->slug . '_' . $key;
    }
}
