<?php

declare(strict_types=1);

namespace JkdToolkit\Storage;

/**
 * Slug-aware post_meta facade.
 *
 * Wraps WordPress `*_post_meta` calls with an `_<slug>_<key>` prefix so that
 * data is namespaced per theme and hidden from the "Custom Fields" metabox
 * (leading underscore is the WordPress convention for hidden meta).
 */
final class PostMetaStorage
{
    public function __construct(private readonly string $slug)
    {
    }

    public function get(int $postId, string $key, mixed $default = null): mixed
    {
        $raw = get_post_meta($postId, $this->fullKey($key), true);
        return ($raw === '' || $raw === null) ? $default : $raw;
    }

    public function set(int $postId, string $key, mixed $value): bool
    {
        return (bool) update_post_meta($postId, $this->fullKey($key), $value);
    }

    public function delete(int $postId, string $key): bool
    {
        return (bool) delete_post_meta($postId, $this->fullKey($key));
    }

    public function fullKey(string $key): string
    {
        return '_' . $this->slug . '_' . $key;
    }
}
