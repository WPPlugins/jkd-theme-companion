<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Core\Container;
use JkdToolkit\Support\LitePlugin;

/**
 * Native WP admin notice nudging a freemium site (License module absent) to
 * install the Lite companion, shown in WordPress's standard notice zone on every
 * admin screen except JkdToolkit's own (the SPA renders its in-app alert there).
 *
 * The bundled / licensed "install the Pro plugin" nudge is owned by the License
 * module's CompanionNotice, so this notice never touches that case.
 *
 * Per-user dismissible.
 */
final class InstallPromptNotice
{
    private const DISMISS_ARG  = 'jkd_toolkit_install_notice_dismiss';
    private const DISMISS_META = 'jkd_toolkit_install_notice_dismissed_';

    public function __construct(private readonly Container $container) {}

    /** Persist a per-user, per-kind dismissal from the notice's dismiss link. */
    public function handleDismiss(): void
    {
        if (!isset($_GET[self::DISMISS_ARG])) {
            return;
        }
        $nonce = isset($_GET['_wpnonce']) ? sanitize_key(wp_unslash($_GET['_wpnonce'])) : '';
        if (!wp_verify_nonce($nonce, self::DISMISS_ARG)) {
            return;
        }
        $kind = sanitize_key(wp_unslash($_GET[self::DISMISS_ARG]));
        if ($kind === 'lite') {
            update_user_meta(get_current_user_id(), self::DISMISS_META . $kind, '1');
        }
    }

    /** Render the prompt for the current state, or nothing. */
    public function render(): void
    {
        $spec = $this->resolve();
        if ($spec === null) {
            return;
        }

        $dismissUrl = wp_nonce_url(
            add_query_arg(self::DISMISS_ARG, $spec['kind']),
            self::DISMISS_ARG
        );

        echo '<div class="notice notice-info"><p>'
            . esc_html($spec['message'])
            . ' <a href="' . esc_url($spec['url']) . '" class="button button-primary" style="margin-left:6px;">'
            . esc_html($spec['label'])
            . '</a> <a href="' . esc_url($dismissUrl) . '" style="margin-left:6px;">'
            . esc_html__('Dismiss', 'jkd-toolkit')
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

        // The JkdToolkit SPA renders its own in-app alert, so skip our own admin
        // screens to avoid a duplicate prompt.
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
        if (get_user_meta(get_current_user_id(), self::DISMISS_META . $kind, true)) {
            return null;
        }

        // One-click install + activate (the same round-trip every other surface
        // uses); the native install-only screen stays as the fallback.
        $url     = LitePlugin::installActivateUrl() ?: LitePlugin::installUrl();
        $onDisk  = LitePlugin::state() === LitePlugin::STATE_INSTALLED;

        return [
            'kind'    => 'lite',
            'message' => $onDisk
                ? __('JKD Theme Companion is installed but not active. Activate it to add demo import, integrations, fonts and more.', 'jkd-toolkit')
                : __('Install the free JKD Theme Companion plugin to add demo import, integrations, fonts and more.', 'jkd-toolkit'),
            'label'   => $onDisk
                ? __('Activate JKD Theme Companion', 'jkd-toolkit')
                : __('Install JKD Theme Companion', 'jkd-toolkit'),
            'url'     => $url,
        ];
    }

    /** Whether the freemium Lite prompt applies right now ('lite' or none). */
    private function kind(): ?string
    {
        // Bundled / Pro builds carry the License module; the Pro plugin nudge is
        // owned there by CompanionNotice, so this prompt stays silent.
        if (AvailableModulesRegistry::isAvailable($this->container, 'license')) {
            return null;
        }
        if (AvailableModulesRegistry::isAvailable($this->container, 'lite_bridge')) {
            return null; // Lite companion already active.
        }
        if (LitePlugin::isActive()) {
            return null;
        }
        return 'lite';
    }
}
