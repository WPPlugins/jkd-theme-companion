<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Support\Contracts\NotificationsManagerInterface;

/**
 * Local notification manager.
 *
 * A site-level, append-only store of notifications that any module pushes via
 * the `\JkdToolkit\Notices::push()` helper. Purely local: no Hub call, no cron.
 *
 * Storage split:
 *   - Notifications themselves are site-level: a single `jkd_toolkit_notifications`
 *     option holding the newest {@see self::MAX} entries (oldest dropped).
 *   - read / banner-dismissed state is per-user (`user_meta`), so the unread
 *     badge and banner are personal while the message set is shared.
 *
 * Two surfaces feed off the same store:
 *   - the inbox page ({@see all()}) shows the full history with a read flag;
 *   - the top NoticeBar ({@see bannerItems()}) shows only `banner` entries the
 *     user hasn't dismissed, mapped to the shape the banner consumes.
 */
final class NotificationsService implements NotificationsManagerInterface
{
    /** Site-level history store. */
    private const OPTION = 'jkd_toolkit_notifications';

    /** Per-user read-id set. */
    private const META_READ = 'jkd_toolkit_notifications_read';

    /** Per-user banner-dismissed-id set. */
    private const META_DISMISSED = 'jkd_toolkit_notifications_dismissed';

    /** History cap - oldest entries beyond this are dropped on push. */
    private const MAX = 50;

    /** @var list<string> */
    private const TYPES = ['info', 'success', 'warning', 'error'];

    // -------------------------------------------------------------------------
    // Write API (NotificationsManagerInterface)
    // -------------------------------------------------------------------------

    public function push(array $args): bool
    {
        $type  = $this->normalizeType($args['type'] ?? 'info');
        $title = isset($args['title']) ? sanitize_text_field((string) $args['title']) : '';
        $body  = isset($args['body']) ? sanitize_textarea_field((string) $args['body']) : '';

        if ($title === '' && $body === '') {
            return false; // nothing to show
        }

        $key = isset($args['key']) && (string) $args['key'] !== ''
            ? sanitize_text_field((string) $args['key'])
            : md5($type . '|' . $title . '|' . $body);

        $store = $this->store();
        foreach ($store as $existing) {
            if (($existing['key'] ?? '') === $key) {
                return false; // anti-duplicate: same key already present
            }
        }

        $entry = [
            'id'         => substr(md5($key), 0, 12),
            'key'        => $key,
            'type'       => $type,
            'title'      => $title,
            'body'       => $body,
            // Optional Lucide icon name (resolved client-side); empty = none.
            'icon'       => isset($args['icon']) ? sanitize_text_field((string) $args['icon']) : '',
            'action'     => $this->normalizeAction($args['action'] ?? null),
            'banner'     => !empty($args['banner']),
            'source'     => isset($args['source']) ? sanitize_text_field((string) $args['source']) : '',
            'created_at' => time(),
        ];

        array_unshift($store, $entry);
        if (count($store) > self::MAX) {
            $store = array_slice($store, 0, self::MAX);
        }
        update_option(self::OPTION, $store, false);

        return true;
    }

    public function clear(string $key): void
    {
        $key   = sanitize_text_field($key);
        $store = $this->store();
        $kept  = array_values(array_filter(
            $store,
            static fn(array $e): bool => ($e['key'] ?? '') !== $key
        ));

        if (count($kept) !== count($store)) {
            update_option(self::OPTION, $kept, false);
        }
    }

    // -------------------------------------------------------------------------
    // Read API (module REST layer)
    // -------------------------------------------------------------------------

    /**
     * Full inbox history for $userId, newest-first, each tagged with `read`.
     *
     * @return list<array<string, mixed>>
     */
    public function all(int $userId): array
    {
        $read  = $this->readIds($userId);
        $items = [];
        foreach ($this->store() as $entry) {
            $entry['read'] = in_array($entry['id'] ?? '', $read, true);
            $items[]       = $entry;
        }
        return $items;
    }

    /**
     * Banner-flagged, not-yet-dismissed entries mapped to the `{id, type,
     * message, action_url?}` shape the existing NoticeBar already renders.
     *
     * @return list<array<string, mixed>>
     */
    public function bannerItems(int $userId): array
    {
        $dismissed = $this->dismissedIds($userId);
        $items     = [];
        foreach ($this->store() as $entry) {
            if (empty($entry['banner']) || in_array($entry['id'] ?? '', $dismissed, true)) {
                continue;
            }

            $message = ($entry['title'] ?? '') !== '' ? (string) $entry['title'] : (string) ($entry['body'] ?? '');
            $item    = [
                'id'      => $entry['id'],
                'type'    => $entry['type'] ?? 'info',
                'message' => $message,
            ];
            if (!empty($entry['action']['url'])) {
                $item['action_url'] = $entry['action']['url'];
            }
            $items[] = $item;
        }
        return $items;
    }

    public function unreadCount(int $userId): int
    {
        $read  = $this->readIds($userId);
        $count = 0;
        foreach ($this->store() as $entry) {
            if (!in_array($entry['id'] ?? '', $read, true)) {
                $count++;
            }
        }
        return $count;
    }

    /**
     * @param list<string> $ids
     */
    public function markRead(int $userId, array $ids): void
    {
        $ids = array_values(array_filter(array_map('strval', $ids), static fn(string $id): bool => $id !== ''));
        if ($ids === []) {
            return;
        }
        $read = array_values(array_unique([...$this->readIds($userId), ...$ids]));
        update_user_meta($userId, self::META_READ, $read);
    }

    public function markAllRead(int $userId): void
    {
        $ids = array_values(array_map('strval', array_column($this->store(), 'id')));
        update_user_meta($userId, self::META_READ, $ids);
    }

    public function dismissBanner(int $userId, string $id): void
    {
        $id = sanitize_text_field($id);
        if ($id === '') {
            return;
        }
        $dismissed = array_values(array_unique([...$this->dismissedIds($userId), $id]));
        update_user_meta($userId, self::META_DISMISSED, $dismissed);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /** @return list<array<string, mixed>> */
    private function store(): array
    {
        $store = get_option(self::OPTION, []);
        return is_array($store) ? array_values($store) : [];
    }

    /** @return list<string> */
    private function readIds(int $userId): array
    {
        $meta = get_user_meta($userId, self::META_READ, true);
        return is_array($meta) ? array_values(array_map('strval', $meta)) : [];
    }

    /** @return list<string> */
    private function dismissedIds(int $userId): array
    {
        $meta = get_user_meta($userId, self::META_DISMISSED, true);
        return is_array($meta) ? array_values(array_map('strval', $meta)) : [];
    }

    private function normalizeType(mixed $type): string
    {
        $type = is_string($type) ? strtolower($type) : 'info';
        return in_array($type, self::TYPES, true) ? $type : 'info';
    }

    /**
     * @param mixed $action
     * @return array{label: string, url: string}|null
     */
    private function normalizeAction(mixed $action): ?array
    {
        if (!is_array($action)) {
            return null;
        }
        $url = isset($action['url']) ? esc_url_raw((string) $action['url']) : '';
        if ($url === '') {
            return null;
        }
        $label = isset($action['label']) && (string) $action['label'] !== ''
            ? sanitize_text_field((string) $action['label'])
            : __('View', 'jkd-toolkit');

        return ['label' => $label, 'url' => $url];
    }
}
