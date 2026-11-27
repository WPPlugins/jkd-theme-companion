<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * The URL of the toolkit's admin page. With the admin app on the site (the
 * companion, a bundled theme or Pro carry it) that is a top-level page whose
 * routes live in the hash. The free theme on its own has only its PHP page under
 * Appearance: an Upgrade route maps to that page's Upgrade tab, any other route
 * to the page itself.
 */
final class AdminUrl
{
    public const SLUG = 'jkd-toolkit';

    /** Whether the admin app (module-admin-shell) is on the site. */
    public static function hasApp(): bool
    {
        return class_exists(\JkdToolkit\Admin\AdminPage::class);
    }

    public static function url(string $hash = ''): string
    {
        return self::hasApp()
            ? admin_url('admin.php?page=' . self::SLUG) . $hash
            : self::themePageUrl($hash);
    }

    /** The free theme page: Free vs Pro opens its Compare view, an Upgrade route its Upgrade tab. */
    public static function themePageUrl(string $hash = ''): string
    {
        $url = admin_url('themes.php?page=' . self::SLUG);
        if ($hash === '#/free-vs-pro') {
            return $url . '&tab=compare';
        }

        return $hash === '#/upgrade' || str_starts_with($hash, '#/upgrade/') ? $url . '&tab=upgrade' : $url;
    }
}
