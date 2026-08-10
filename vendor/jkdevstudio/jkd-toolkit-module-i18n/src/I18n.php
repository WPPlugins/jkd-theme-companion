<?php

declare(strict_types=1);

namespace JkdToolkit;

/**
 * Translation-plugin detection facade.
 *
 * Shared by the per-plugin packages (module-i18n-wpml / module-i18n-polylang
 * descriptors + provider gates) and the `i18n_plugin` bootstrap payload.
 * Timing-safe (constant/class checks only), so cheap to call.
 */
final class I18n
{
    public static function wpmlActive(): bool
    {
        return defined('ICL_SITE_ID') || class_exists('SitePress');
    }

    public static function polylangActive(): bool
    {
        return defined('POLYLANG_VERSION');
    }
}
