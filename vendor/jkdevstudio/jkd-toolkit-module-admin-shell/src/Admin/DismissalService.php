<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

/**
 * Per-user list of dismissed promo surfaces.
 *
 * One list per user, kept for good: a banner that comes back after a while is a
 * nag, so a dismissal never expires. The key comes from the browser, so it is
 * validated against a strict pattern and the list is capped, which keeps a
 * hostile client from growing the user meta without limit.
 */
final class DismissalService
{
    public const META_KEY = 'jkd_toolkit_dismissed';

    private const MAX_KEYS    = 50;
    private const KEY_PATTERN = '/^[a-z0-9][a-z0-9-]{0,39}$/';

    public function dismiss(int $userId, string $key): bool
    {
        if ($userId <= 0 || preg_match(self::KEY_PATTERN, $key) !== 1) {
            return false;
        }

        $list = $this->dismissed($userId);
        if (!in_array($key, $list, true)) {
            $list[] = $key;
        }
        update_user_meta($userId, self::META_KEY, array_slice($list, -self::MAX_KEYS));

        return true;
    }

    /** @return list<string> */
    public function dismissed(int $userId): array
    {
        if ($userId <= 0) {
            return [];
        }
        $raw = get_user_meta($userId, self::META_KEY, true);

        return is_array($raw) ? array_values(array_filter($raw, 'is_string')) : [];
    }
}
