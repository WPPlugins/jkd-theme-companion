<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Bootstrap;
use JkdToolkit\Core\HookManager;
use JkdToolkit\Config\ConfigManager;

class AdminPage
{
    /**
     * Startup route passed to the React SPA via a data attribute on the
     * mount node. Defaults to `/` (Dashboard). Submenu callbacks call
     * {@see setStartupRoute()} before {@see renderPage()} so the SPA boots
     * straight into the matching route without a hash redirect.
     */
    private string $startupRoute = '/';

    /** Memoized result of {@see resolveMenuIcon()} for the current request. */
    private ?string $resolvedIcon = null;

    public function __construct(
        private readonly ConfigManager $config
    ) {}

    public function setStartupRoute(string $route): void
    {
        $this->startupRoute = $route !== '' ? $route : '/';
    }

    public function register(HookManager $hooks): void
    {
        $hooks->action('admin_menu', [$this, 'addMenuPage']);
        $hooks->action('admin_enqueue_scripts', [$this, 'renderMenuIconStyle']);
    }

    public function addMenuPage(): void
    {
        // The WP-menu label is `name`, suffixed with " Pro" in the Pro edition,
        // driven by ConfigManager::displayName().
        $label = $this->config->displayName();

        // Unread count as WP's own menu bubble - the same markup Comments and
        // Updates use, so it inherits the admin colour scheme and the collapsed
        // -menu placement for free. Whoever answers the filter owns the number
        // (module-notifications does); with no answer the label is untouched,
        // which is what a build without an inbox should show.
        $unread = (int) apply_filters('jkd-toolkit/admin/menu_bubble_count', 0);
        $menuLabel = $unread > 0
            ? $label . sprintf(
                ' <span class="update-plugins count-%1$d"><span class="plugin-count">%1$d</span></span>',
                $unread
            )
            : $label;

        add_menu_page(
            $label,
            $menuLabel,
            'edit_theme_options',
            'jkd-toolkit',
            [$this, 'renderPage'],
            $this->resolvedMenuIcon(),
            59
        );
    }

    /**
     * Resolve and memoize the menu icon for the current request - shared by
     * {@see addMenuPage()} (the registered icon) and {@see renderMenuIconStyle()}
     * (the mask CSS), so both always use the same source SVG.
     */
    private function resolvedMenuIcon(): string
    {
        if ($this->resolvedIcon === null) {
            $this->resolvedIcon = $this->resolveMenuIcon((string) $this->config->get('menu_icon', ''));
        }

        return $this->resolvedIcon;
    }

    /**
     * Resolve the `menu_icon` config value into the form `add_menu_page()` accepts.
     *
     * Accepted inputs (in priority order):
     *   - empty string                 -> 'dashicons-admin-appearance'.
     *   - 'dashicons-<slug>'           -> returned verbatim (WP handles dashicons natively).
     *   - 'data:image/svg+xml;...'     -> returned verbatim.
     *   - absolute http(s) or // URL   -> returned verbatim.
     *   - relative path                -> resolved against parent theme root. `.svg`
     *                                    files are read and inlined as a data URI so
     *                                    `fill="currentColor"` paths inherit the WP
     *                                    admin sidebar's active/hover color. Non-SVG
     *                                    relative paths are returned as an absolute URL.
     *
     * Returns 'dashicons-admin-generic' only as a last-resort safety net (theme passed
     * a relative path that does not exist on disk).
     */
    private function resolveMenuIcon(string $value): string
    {
        $value = trim($value);

        // 1. Theme passed no icon.
        if ($value === '') {
            return 'dashicons-admin-appearance';
        }

        // 2. Pass-through forms WP understands directly.
        if (str_starts_with($value, 'data:image/svg+xml;base64,')) {
            $svg = \JkdToolkit\Support\Base64::decode(substr($value, 26));

            return $svg !== null ? self::svgDataUri($svg) : $value;
        }
        if (
            str_starts_with($value, 'dashicons-')
            || str_starts_with($value, 'data:')
            || preg_match('#^(https?:)?//#i', $value) === 1
        ) {
            return $value;
        }

        // 3. Treat anything else as a path relative to the parent theme root.
        $themeDir = function_exists('get_template_directory') ? trailingslashit(get_template_directory()) : '';
        $relative = ltrim($value, '/');
        $diskPath = $themeDir . $relative;

        if ($themeDir === '' || !file_exists($diskPath)) {
            return 'dashicons-admin-generic';
        }

        if (str_ends_with(strtolower($diskPath), '.svg')) {
            $svg = \JkdToolkit\Support\Filesystem::read($diskPath);
            if ($svg !== null) {
                return self::svgDataUri($svg);
            }
        }

        return trailingslashit(get_template_directory_uri()) . $relative;
    }

    /**
     * The SVG as a data URI, sized to the 20x20 menu box.
     *
     * WordPress draws an SVG menu icon 20px wide at its own aspect ratio
     * (`background-size: 20px auto`), so a tall mark (Grafton's is 25x45) ran 36px
     * high over the neighbouring items wherever the mask style did not land. A square
     * 20x20 root with the viewBox fitted inside caps it, whatever the file declares.
     */
    public static function svgDataUri(string $svg): string
    {
        if (preg_match('/<svg\b[^>]*>/i', $svg, $m, PREG_OFFSET_CAPTURE) === 1) {
            [$tag, $at] = $m[0];
            $fitted     = $tag;
            // Without a viewBox the drawing would not scale into the new box, only crop.
            if (preg_match('/\sviewBox\s*=/i', $fitted) !== 1
                && preg_match('/\swidth\s*=\s*["\']?([\d.]+)/i', $fitted, $w) === 1
                && preg_match('/\sheight\s*=\s*["\']?([\d.]+)/i', $fitted, $h) === 1) {
                $fitted = substr_replace($fitted, ' viewBox="0 0 ' . $w[1] . ' ' . $h[1] . '"', 4, 0);
            }
            $fitted = (string) preg_replace('/\s(?:width|height)\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $fitted);
            $fitted = substr_replace($fitted, ' width="20" height="20"', 4, 0);
            $svg    = substr_replace($svg, $fitted, $at, strlen($tag));
        }

        return 'data:image/svg+xml;base64,' . \JkdToolkit\Support\Base64::encode($svg);
    }

    public function renderPage(): void
    {
        $templatePath = Bootstrap::packageDir('jkd-toolkit-module-admin-shell') . 'templates/admin-shell.php';

        if ($templatePath !== '' && file_exists($templatePath)) {
            // Exposed to the template via PHP's caller-scope inclusion -
            // `require` inherits this method's local variables.
            $startupRoute = $this->startupRoute;
            require $templatePath;
            return;
        }

        echo '<div class="notice notice-error"><p>';
        echo esc_html__('The dashboard could not load.', 'jkd-toolkit');
        echo '</p></div>';
    }


    /**
     * Render the JkdToolkit menu icon as a CSS mask filled with the menu link's
     * own `currentColor`, instead of a baked-in `background-image` SVG. This lets
     * an icon authored with `fill="currentColor"` inherit the admin color scheme
     * and hover/current transitions (a `background-image` SVG would render black
     * and flash dark on load). Inlined in <head> so it applies on first paint.
     *
     * Only data-URI SVG icons are masked. Dashicons recolor themselves; external
     * raster URLs cannot be masked and are left to WordPress.
     */
    public function renderMenuIconStyle(): void
    {
        $icon = $this->resolvedMenuIcon();

        if (!str_starts_with($icon, 'data:image/svg+xml')) {
            return;
        }

        $mask = 'url("' . $icon . '") no-repeat center / contain';

        // Attach to the core `admin-menu` stylesheet (always enqueued in wp-admin,
        // printed in <head>) via wp_add_inline_style - no inline <style> tag, and
        // the rule still applies on first paint. The icon is an internal validated
        // data:image/svg+xml URI, emitted verbatim into the CSS mask.
        $css =
            // Flex-center whatever the menu image holds, so the masked ::before
            // stays centered even when WP injects its own <svg>/<img>.
            '#adminmenu #toplevel_page_jkd-toolkit .wp-menu-image{background-image:none !important;display:flex;align-items:center;justify-content:center;}'
            . '#adminmenu #toplevel_page_jkd-toolkit .wp-menu-image svg,'
            . '#adminmenu #toplevel_page_jkd-toolkit .wp-menu-image img{width:20px;height:20px;margin:0 auto;}'
            . '#adminmenu #toplevel_page_jkd-toolkit .wp-menu-image::before{'
            . 'content:"";display:block;width:20px;height:20px;margin:0 auto;'
            . 'background-color:currentColor;'
            . '-webkit-mask:' . $mask . ';mask:' . $mask . ';'
            . '}';

        wp_add_inline_style('admin-menu', $css);
    }
}
