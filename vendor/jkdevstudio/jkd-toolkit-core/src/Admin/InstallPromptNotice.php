<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Core\Container;
use JkdToolkit\Support\LitePlugin;

/**
 * Native WP admin notice nudging a site to install the companion plugin, shown
 * in WordPress's standard notice zone on every admin screen except the
 * toolkit's own page (it offers the companion itself).
 *
 * It shows only for the free theme on its own (the admin app is absent) and
 * stays silent once the companion is active.
 *
 * Per-user dismissible.
 */
final class InstallPromptNotice
{
    public function __construct(private readonly Container $container) {}

    /** User meta holding the close, on the theme slug (wp.org wants every name the theme writes prefixed). */
    public static function dismissMeta(\JkdToolkit\Config\ConfigManager $config): string
    {
        return (string) $config->get('slug', '') . '_install_notice_dismissed';
    }

    /** admin-ajax action that stores the close of WordPress's own close button. */
    public const AJAX_ACTION = 'jkd_toolkit_install_notice_dismiss';

    /** Store the close for the current user. Hooked on `wp_ajax_` + AJAX_ACTION. */
    public function handleDismiss(): void
    {
        check_ajax_referer(self::AJAX_ACTION);
        update_user_meta(get_current_user_id(), self::dismissMeta($this->container->make(\JkdToolkit\Config\ConfigManager::class)), '1');
        wp_send_json_success();
    }

    /** Load the close script only where the notice shows. Hooked on `admin_enqueue_scripts`. */
    public function enqueueAssets(string $hookSuffix = ''): void
    {
        if ($this->resolve() === null) {
            return;
        }
        wp_enqueue_script(
            'jkd-toolkit-install-notice',
            \JkdToolkit\Bootstrap::packageUrl('jkd-toolkit-core') . 'assets/js/install-notice.js',
            [],
            defined('JKD_TOOLKIT_VERSION') ? (string) JKD_TOOLKIT_VERSION : '1.0.0',
            true
        );
    }

    /** Render the prompt for the current state, or nothing. */
    public function render(): void
    {
        $spec = $this->resolve();
        if ($spec === null) {
            return;
        }

        // `is-dismissible`: WordPress adds its own close button; install-notice.js
        // stores the close through admin-ajax.
        echo '<div class="notice notice-info is-dismissible" id="jkd-toolkit-install-notice"'
            . ' data-action="' . esc_attr(self::AJAX_ACTION) . '"'
            . ' data-nonce="' . esc_attr(wp_create_nonce(self::AJAX_ACTION)) . '"><p>'
            . esc_html($spec['message'])
            . ' <a href="' . esc_url($spec['url']) . '" class="button button-primary">'
            . esc_html($spec['label'])
            . '</a></p></div>';
    }

    /**
     * @return array{kind:string,message:string,label:string,url:string}|null
     */
    private function resolve(): ?array
    {
        if (!current_user_can('install_plugins')) {
            return null;
        }

        // The toolkit page offers the companion itself, so skip it to avoid a
        // duplicate prompt.
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only screen check, no state change.
        $page = isset($_GET['page']) ? sanitize_key(wp_unslash($_GET['page'])) : '';
        if (str_starts_with($page, 'jkd-toolkit')) {
            return null;
        }

        // Don't stack on top of the onboarding welcome banner (same notice zone
        // and it carries its own install / activate buttons). Defer while it is
        // showing.
        if ($this->container->has(\JkdToolkit\Services\WelcomeBannerService::class)
            && $this->container->make(\JkdToolkit\Services\WelcomeBannerService::class)->isVisible()) {
            return null;
        }

        $kind = $this->kind();
        if ($kind === null) {
            return null;
        }
        if (get_user_meta(get_current_user_id(), self::dismissMeta($this->container->make(\JkdToolkit\Config\ConfigManager::class)), true)) {
            return null;
        }

        // One-click install + activate (the same round-trip every other surface
        // uses). It is empty only without install_plugins, where the native
        // install screen would be refused too.
        $url     = LitePlugin::installActivateUrl();
        $onDisk  = LitePlugin::state() === LitePlugin::STATE_INSTALLED;

        return [
            'kind'    => 'lite',
            'message' => $onDisk
                ? __('JKD Theme Companion is installed but not active. Activate it to add a fonts library, starter demos, settings backup, translation support and more.', 'jkd-toolkit')
                : __('Install the free JKD Theme Companion plugin to add a fonts library, starter demos, settings backup, translation support and more.', 'jkd-toolkit'),
            'label'   => $onDisk
                ? __('Activate JKD Theme Companion', 'jkd-toolkit')
                : __('Install JKD Theme Companion', 'jkd-toolkit'),
            'url'     => $url,
        ];
    }

    /** Whether the companion prompt applies right now ('lite' or none). */
    private function kind(): ?string
    {
        // With the admin app present the app carries its own prompts.
        if (class_exists(\JkdToolkit\Admin\AdminPage::class) || LitePlugin::isActive()) {
            return null;
        }

        return 'lite';
    }
}
