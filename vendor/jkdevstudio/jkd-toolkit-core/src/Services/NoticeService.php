<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;

/**
 * Detects active banner conditions for the current user and manages dismissal.
 *
 * These notices surface as top-of-page alert banners on every page (via the
 * NoticeBar). When the notifications module is bound, {@see syncNotifications()}
 * also records update events in the permanent inbox (deduped).
 *
 * Conditions:
 *  - license_grace            (warning) - grace period; non-dismissable.
 *  - hub_error                (error)   - Hub unreachable; non-dismissable.
 *  - theme_update:<version>   (info)    - a newer theme version (native
 *                                         update_themes transient); dismissable
 *                                         permanently per version.
 *  - plugin_update:<version>  (info)    - a newer companion-plugin version (native
 *                                         update_plugins transient); same rules.
 *
 * Theme + plugin updates produce separate banners. Both are gated on the Pro
 * Companion being active ({@see companionActive()}).
 */
final class NoticeService
{
    /** Seconds before a dismissed (non-permanent) notice re-appears (3 days). */
    private const RESHOW_AFTER = 259200;

    public function __construct(
        private readonly string $sourceId,
        private readonly ?ConfigManager $config = null,
    ) {}

    // -------------------------------------------------------------------------
    // Public API
    // -------------------------------------------------------------------------

    /**
     * Return all active (non-dismissed or re-show-eligible) notices for the user.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getActiveNotices(int $userId): array
    {
        $notices = [];

        // license_grace - non-dismissable, shown for the whole grace period.
        if ($this->isInGracePeriod()) {
            $notices[] = $this->buildNotice(
                'license_grace',
                'warning',
                'License verification is failing. Re-verify before the grace period ends to avoid losing access.',
                '#/license',
                $userId,
                dismissable: false,
            );
        }

        // hub_error - non-dismissable, shown until the connection recovers.
        if ($this->hasHubError()) {
            $notices[] = $this->buildNotice(
                'hub_error',
                'error',
                'Unable to connect to the licensing server.',
                null,
                $userId,
                dismissable: false,
            );
        }

        // theme update - one banner, version-keyed, permanent-per-version dismiss.
        $theme = $this->themeUpdate();
        if ($theme !== null) {
            $n = $this->buildNotice(
                'theme_update:' . $theme['version'],
                'info',
                sprintf(
                    'A new version of %s (%s) is available. Update it from Version Control.',
                    $theme['name'],
                    $theme['version'],
                ),
                '#/version-control?tab=updates',
                $userId,
                permanent: true,
                icon: 'ArrowDownCircle',
            );
            if ($n !== null) {
                $notices[] = $n;
            }
        }

        // companion plugin update - separate banner, same rules.
        $plugin = $this->pluginUpdate();
        if ($plugin !== null) {
            $n = $this->buildNotice(
                'plugin_update:' . $plugin['version'],
                'info',
                sprintf(
                    'A new version of %s (%s) is available. Update it from Version Control.',
                    $plugin['name'],
                    $plugin['version'],
                ),
                '#/version-control?tab=updates',
                $userId,
                permanent: true,
                icon: 'ArrowDownCircle',
            );
            if ($n !== null) {
                $notices[] = $n;
            }
        }

        return $notices;
    }

    /**
     * Record update events in the permanent notifications inbox (deduped by
     * version key). No-op when the notifications module is absent. Call on
     * admin_init.
     */
    public function syncNotifications(): void
    {
        if (!class_exists(\JkdToolkit\Notices::class)) {
            return;
        }

        $theme = $this->themeUpdate();
        if ($theme !== null) {
            \JkdToolkit\Notices::push([
                'type'   => 'info',
                'title'  => sprintf('%s %s is available', $theme['name'], $theme['version']),
                'body'   => 'See what changed and install the update from Version Control whenever you are ready.',
                'key'    => 'theme_update_' . $theme['version'],
                'source' => 'version-control',
                'banner' => false,
                'action' => ['label' => 'View Update', 'url' => '#/version-control?tab=updates'],
            ]);
        }

        $plugin = $this->pluginUpdate();
        if ($plugin !== null) {
            \JkdToolkit\Notices::push([
                'type'   => 'info',
                'title'  => sprintf('%s %s is available', $plugin['name'], $plugin['version']),
                'body'   => 'See what changed and install the update from Version Control whenever you are ready.',
                'key'    => 'plugin_update_' . $plugin['version'],
                'source' => 'version-control',
                'banner' => false,
                'action' => ['label' => 'View Update', 'url' => '#/version-control?tab=updates'],
            ]);
        }
    }

    /**
     * Dismiss a notice for the given user by storing the current timestamp.
     */
    public function dismiss(string $noticeId, int $userId): void
    {
        update_user_meta($userId, 'JkdToolkit_dismissed_' . $noticeId, time());
    }

    /**
     * Return true if the user has any active (non-suppressed) notices.
     */
    public function hasActiveNotices(int $userId): bool
    {
        return count($this->getActiveNotices($userId)) > 0;
    }

    /**
     * Highest-severity dot color for the admin menu badge: 'red' if any error.
     */
    public function getNoticeColor(int $userId): string
    {
        foreach ($this->getActiveNotices($userId) as $notice) {
            if ($notice['type'] === 'error') {
                return 'red';
            }
        }

        return 'amber';
    }

    // -------------------------------------------------------------------------
    // Condition checks
    // -------------------------------------------------------------------------

    private function isInGracePeriod(): bool
    {
        $license = get_option('JkdToolkit_license_' . $this->sourceId, []);
        return is_array($license) && ($license['status'] ?? '') === 'grace_period';
    }

    private function hasHubError(): bool
    {
        return (bool) get_transient('JkdToolkit_hub_error_' . $this->sourceId);
    }

    /**
     * Whether the Pro Companion plugin is active. `version_control.companion_plugin`
     * is a sensitive config key set only by the Companion's registerProvider()
     * (which runs only while the plugin is active), so its presence is the
     * authoritative companion-active signal here.
     */
    private function companionActive(): bool
    {
        return $this->config !== null
            && (string) $this->config->get('version_control.companion_plugin', '') !== '';
    }

    /**
     * The newer theme version from the native update_themes transient, or null.
     *
     * @return array{version: string, name: string}|null
     */
    private function themeUpdate(): ?array
    {
        if (!$this->companionActive()) {
            return null;
        }

        if (!function_exists('get_site_transient') || !function_exists('get_template')) {
            return null;
        }

        $updates    = get_site_transient('update_themes');
        $stylesheet = (string) get_template();
        $response   = is_object($updates) && isset($updates->response) && is_array($updates->response)
            ? $updates->response
            : [];

        $entry = $response[$stylesheet] ?? null;
        $new   = is_array($entry) ? (string) ($entry['new_version'] ?? '') : '';
        if ($new === '') {
            return null;
        }

        $theme    = function_exists('wp_get_theme') ? wp_get_theme() : null;
        $current  = $theme !== null ? (string) $theme->get('Version') : '';
        if ($current !== '' && !version_compare($current, $new, '<')) {
            return null;
        }

        // Display label: the theme's bare product name suffixed with " Theme"
        // (e.g. "Verba" -> "Verba Theme"). Fall back to the WP header only when
        // config has no name.
        $name = $this->config !== null ? (string) $this->config->get('name', '') : '';
        if ($name === '') {
            $name = $theme !== null ? (string) $theme->get('Name') : '';
        }
        return ['version' => $new, 'name' => $name !== '' ? $name . ' Theme' : 'your theme'];
    }

    /**
     * The newer companion-plugin version from the native update_plugins
     * transient, or null. The companion plugin file comes from config
     * (`version_control.companion_plugin`); without it there is no plugin banner.
     *
     * @return array{version: string, name: string}|null
     */
    private function pluginUpdate(): ?array
    {
        $file = $this->config !== null
            ? (string) $this->config->get('version_control.companion_plugin', '')
            : '';
        if ($file === '' || !function_exists('get_site_transient')) {
            return null;
        }

        $updates  = get_site_transient('update_plugins');
        $response = is_object($updates) && isset($updates->response) && is_array($updates->response)
            ? $updates->response
            : [];

        $entry = $response[$file] ?? null;
        // update_plugins entries are stdClass; tolerate an array shape too.
        $new = is_object($entry)
            ? (string) ($entry->new_version ?? '')
            : (is_array($entry) ? (string) ($entry['new_version'] ?? '') : '');
        if ($new === '') {
            return null;
        }

        return ['version' => $new, 'name' => $this->companionName()];
    }

    /**
     * The Companion display label: the theme's bare product name suffixed with
     * " Pro" (e.g. "Verba" -> "Verba Pro"). The short `name`, not the long
     * marketing `full_name`.
     */
    private function companionName(): string
    {
        $name = $this->config !== null ? (string) $this->config->get('name', '') : '';
        return $name !== '' ? $name . ' Pro' : 'the companion plugin';
    }

    // -------------------------------------------------------------------------
    // Notice building
    // -------------------------------------------------------------------------

    /**
     * Build a notice array, or null when it is currently dismissed.
     *
     * - dismissable=false skips the suppression check (always shows).
     * - permanent=true means "once dismissed, never re-show" (used by
     *   version-keyed update notices: a newer version is a new id and reappears).
     * - otherwise a dismissed notice re-appears after RESHOW_AFTER.
     *
     * @return array<string, mixed>|null
     */
    private function buildNotice(
        string $id,
        string $type,
        string $message,
        ?string $actionUrl,
        int $userId,
        bool $dismissable = true,
        bool $permanent = false,
        ?string $icon = null,
    ): ?array {
        if ($dismissable) {
            $dismissed = get_user_meta($userId, 'JkdToolkit_dismissed_' . $id, true);
            if ($dismissed !== '' && is_numeric($dismissed)) {
                if ($permanent) {
                    return null; // dismissed for this version, forever
                }
                if ((time() - (int) $dismissed) < self::RESHOW_AFTER) {
                    return null; // still within the suppression window
                }
            }
        }

        $notice = [
            'id'          => $id,
            'type'        => $type,
            'message'     => $message,
            'dismissable' => $dismissable,
        ];
        if ($actionUrl !== null) {
            $notice['action_url'] = $actionUrl;
        }
        if ($icon !== null) {
            $notice['icon'] = $icon;
        }

        return $notice;
    }
}
