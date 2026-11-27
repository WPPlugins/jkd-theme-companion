<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Support\UpdateTransient;

/**
 * Detects active banner conditions for the current user and manages dismissal.
 *
 * These notices surface as top-of-page alert banners on every page (via the
 * NoticeBar). When the notifications module is bound, {@see syncNotifications()}
 * also records update events in the permanent inbox (deduped).
 *
 * LICENSE STATE HAS NO ENTRY HERE. Every license banner (grace, blocked,
 * unverified, expired) is owned by the Pro License module, which pushes it
 * through the notifications inbox in LicenseModule::syncStatusNotice(). The SPA
 * merges BOTH sources into one banner list, so a condition mirrored here renders
 * the same warning twice - which is exactly what grace_period used to do.
 *
 * Conditions:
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

        // theme update - one banner, version-keyed, permanent-per-version dismiss.
        $theme = $this->themeUpdate();
        if ($theme !== null) {
            $n = $this->buildNotice(
                'theme_update:' . $theme['version'],
                'info',
                sprintf(
                    /* translators: 1: product name, 2: version number */
                    __('A new version of %1$s (%2$s) is available. Update it from Version Control.', 'jkd-toolkit'),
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
                    /* translators: 1: product name, 2: version number */
                    __('A new version of %1$s (%2$s) is available. Update it from Version Control.', 'jkd-toolkit'),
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
                /* translators: 1: product name, 2: version number */
                'title'  => sprintf(__('%1$s %2$s is available', 'jkd-toolkit'), $theme['name'], $theme['version']),
                'body'   => __('See what changed and install the update from Version Control whenever you are ready.', 'jkd-toolkit'),
                'key'    => 'theme_update_' . $theme['version'],
                'source' => 'version-control',
                'banner' => false,
                'action' => ['label' => __('View Update', 'jkd-toolkit'), 'url' => '#/version-control?tab=updates'],
            ]);
        }

        $plugin = $this->pluginUpdate();
        if ($plugin !== null) {
            \JkdToolkit\Notices::push([
                'type'   => 'info',
                /* translators: 1: product name, 2: version number */
                'title'  => sprintf(__('%1$s %2$s is available', 'jkd-toolkit'), $plugin['name'], $plugin['version']),
                'body'   => __('See what changed and install the update from Version Control whenever you are ready.', 'jkd-toolkit'),
                'key'    => 'plugin_update_' . $plugin['version'],
                'source' => 'version-control',
                'banner' => false,
                'action' => ['label' => __('View Update', 'jkd-toolkit'), 'url' => '#/version-control?tab=updates'],
            ]);
        }
    }

    /**
     * Dismiss a notice for the given user by storing the current timestamp.
     */
    public function dismiss(string $noticeId, int $userId): void
    {
        $key = self::metaKey($noticeId);
        if ($key === null) {
            return;
        }
        update_user_meta($userId, $key, time());
    }

    /**
     * The user-meta key a notice's dismissal lives under, or null for an id with
     * nothing usable left. The id comes from a request, so it is cleaned the
     * same way on write and on read.
     */
    private static function metaKey(string $noticeId): ?string
    {
        $clean = (string) preg_replace('/[^A-Za-z0-9_.:\-]/', '', $noticeId);

        return $clean === '' ? null : 'JkdToolkit_dismissed_' . $clean;
    }

    // -------------------------------------------------------------------------
    // Condition checks
    // -------------------------------------------------------------------------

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
        // The marketplace tier gets no updates through the toolkit, so no banner.
        if (!$this->companionActive() || (class_exists(\JkdToolkit\License::class) && \JkdToolkit\License::isMarketplaceTier())) {
            return null;
        }

        if (!function_exists('get_template')) {
            return null;
        }

        $template = (string) get_template();
        $new      = UpdateTransient::newVersion('update_themes', $template);
        if ($new === '') {
            return null;
        }

        $theme    = function_exists('wp_get_theme') ? wp_get_theme($template) : null;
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
        if (class_exists(\JkdToolkit\License::class) && \JkdToolkit\License::isMarketplaceTier()) {
            return null;
        }

        $file = $this->config !== null
            ? (string) $this->config->get('version_control.companion_plugin', '')
            : '';
        $new = UpdateTransient::newVersion('update_plugins', $file);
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
        return $name !== '' ? $name . ' Pro' : __('the companion plugin', 'jkd-toolkit');
    }

    // -------------------------------------------------------------------------
    // Notice building
    // -------------------------------------------------------------------------

    /**
     * Build a notice array, or null when it is currently dismissed.
     *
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
        bool $permanent = false,
        ?string $icon = null,
    ): ?array {
        $key       = self::metaKey($id);
        $dismissed = $key !== null ? get_user_meta($userId, $key, true) : '';
        if ($dismissed !== '' && is_numeric($dismissed)) {
            if ($permanent) {
                return null; // dismissed for this version, forever
            }
            if ((time() - (int) $dismissed) < self::RESHOW_AFTER) {
                return null; // still within the suppression window
            }
        }

        $notice = [
            'id'          => $id,
            'type'        => $type,
            'message'     => $message,
            'dismissable' => true,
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
