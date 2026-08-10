<?php

declare(strict_types=1);

namespace JkdToolkit\Storage;

/**
 * Slug-aware term_meta facade.
 *
 * Term meta follows the post-meta convention of a leading underscore for
 * keys that should not be edited via generic UI, so the prefix is `_<slug>_<key>`.
 */
final class TermMetaStorage
{
    public function __construct(private readonly string $slug)
    {
    }

    public function get(int $termId, string $key, mixed $default = null): mixed
    {
        $raw = get_term_meta($termId, $this->fullKey($key), true);
        return ($raw === '' || $raw === null) ? $default : $raw;
    }

    public function set(int $termId, string $key, mixed $value): bool
    {
        return (bool) update_term_meta($termId, $this->fullKey($key), $value);
    }

    public function delete(int $termId, string $key): bool
    {
        return (bool) delete_term_meta($termId, $this->fullKey($key));
    }

    public function fullKey(string $key): string
    {
        return '_' . $this->slug . '_' . $key;
    }
}
