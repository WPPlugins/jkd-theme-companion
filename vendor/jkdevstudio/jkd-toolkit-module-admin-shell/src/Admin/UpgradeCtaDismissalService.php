<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

/**
 * Per-user dismissal of the global Upgrade-to-Pro Promo Bar.
 *
 * Stores a single unix timestamp in user_meta. When that timestamp is in the
 * future the bar is suppressed for that user. Default dismissal window: 48
 * hours. After expiry the bar resurfaces - by design (the user's "not now"
 * shouldn't become "never").
 *
 * There is only ONE call-to-action (the global upgrade CTA), so a single
 * timestamp per user is enough.
 */
final class UpgradeCtaDismissalService
{
    public const META_KEY    = 'jkd_toolkit_upgrade_cta_dismissed_until';
    public const DISMISS_TTL = 48 * 3600; // 48 hours in seconds

    public function markDismissed(int $userId): void
    {
        if ($userId <= 0) {
            return;
        }
        update_user_meta($userId, self::META_KEY, time() + self::DISMISS_TTL);
    }

    /**
     * Unix timestamp at which the dismissal expires, or null if not currently
     * dismissed (either never dismissed, or dismissal already expired).
     */
    public function dismissedUntil(int $userId): ?int
    {
        if ($userId <= 0) {
            return null;
        }
        $raw = get_user_meta($userId, self::META_KEY, true);
        if ($raw === '' || $raw === false || $raw === null) {
            return null;
        }
        $ts = (int) $raw;
        return $ts > time() ? $ts : null;
    }

    public function isDismissed(int $userId): bool
    {
        return $this->dismissedUntil($userId) !== null;
    }
}
