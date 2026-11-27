<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Bootstrap;
use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Core\Container;
use JkdToolkit\Core\HookManager;

/**
 * Registers WordPress submenu pages under the JkdToolkit top-level menu.
 *
 * Each sub-page corresponds to a top-level area of the admin SPA (Dashboard,
 * Theme Options, Fonts, Demo Import). All
 * submenus mount the SAME React bundle - the submenu callback injects a
 * `data-startup-route` attribute on the mount node so the SPA boots into
 * the matching route without a redirect or flash.
 *
 * Sub-pages can be registered by modules via the `jkd-toolkit/admin/subpages`
 * filter. Defaults are produced in {@see defaultSubPages()}. Entries are
 * gated by `requires` (PHP module presence) and `show_if` (custom
 * callable) and sorted by `order` before WordPress sees them.
 *
 * The Dashboard sub-page reuses the parent slug so the top-level menu item
 * itself opens Dashboard - matches how WP renders the first
 * submenu by convention.
 */
class SubPageRegistry
{
    public const PARENT_SLUG = 'jkd-toolkit';

    /** @var list<array{slug:string,page_title:string,menu_title:string,capability:string,startup_route:string,order:int,requires:?string,show_if:?callable,enabled:bool,id:string}>|null */
    private ?array $resolved = null;

    public function __construct(
        private readonly AdminPage $adminPage,
        private readonly ConfigManager $config,
        private readonly Container $container
    ) {}

    public function register(HookManager $hooks): void
    {
        // Priority 11 - after AdminPage::addMenuPage (priority 10) added the
        // parent menu, so add_submenu_page can resolve the parent slug.
        $hooks->action('admin_menu', [$this, 'registerSubPages'], 11);
        // Tint the "Upgrade" submenu with the user's WP admin colour scheme
        // accent so it stands out.
        $hooks->action('admin_enqueue_scripts', [$this, 'printUpgradeMenuAccent']);
    }

    /**
     * Print an inline style colouring the Upgrade submenu link with the current
     * admin colour scheme's accent. No-op when the License module is present (the
     * Upgrade submenu is not registered then).
     */
    public function printUpgradeMenuAccent(): void
    {
        if (AvailableModulesRegistry::isAvailable($this->container, 'license')) {
            return;
        }

        $accent = $this->adminSchemeAccent();
        $href   = self::PARENT_SLUG . '-upgrade';

        // The trailing right-arrow (U+2192) is injected as a CSS-only affordance
        // so the PHP menu label stays pure ASCII. The href-based selector matches
        // the Upgrade submenu link whoever registers the entry. Attached to the
        // core `admin-menu` stylesheet via wp_add_inline_style.
        $css = sprintf(
            '#adminmenu a[href*="page=%1$s"]{color:%2$s !important;font-weight:600;}#adminmenu a[href*="page=%1$s"]:hover,#adminmenu a[href*="page=%1$s"]:focus{color:%2$s !important;filter:brightness(1.15);}#adminmenu a[href*="page=%1$s"] .wp-menu-name::after,#adminmenu a[href*="page=%1$s"]::after{content:" \2192";}',
            esc_attr($href),
            esc_attr($accent)
        );

        wp_add_inline_style('admin-menu', $css);
    }

    /**
     * The current user's WP admin colour scheme accent (the lighter "icon"
     * colour reads well on the dark menu). Falls back to the default blue.
     */
    private function adminSchemeAccent(): string
    {
        global $_wp_admin_css_colors;

        $scheme = get_user_option('admin_color');
        if (!is_string($scheme) || $scheme === '') {
            $scheme = 'fresh';
        }

        $colors = isset($_wp_admin_css_colors[$scheme]->colors) && is_array($_wp_admin_css_colors[$scheme]->colors)
            ? $_wp_admin_css_colors[$scheme]->colors
            : [];

        // Index 3 is the lighter accent (e.g. #72aee6 for "fresh"); index 2 the
        // stronger highlight. Either reads as the scheme's accent.
        return (string) ($colors[3] ?? $colors[2] ?? '#72aee6');
    }

    public function registerSubPages(): void
    {
        if (!function_exists('add_submenu_page')) {
            return;
        }

        foreach ($this->resolveSubPages() as $subPage) {
            $route   = $subPage['startup_route'];
            $adminPage = $this->adminPage;

            // The Dashboard sub-page reuses the parent slug. add_menu_page()
            // already hooked AdminPage::renderPage to that page hook; a second
            // rendering callback would render the SPA mount node twice (duplicate
            // `<div id="jkd-toolkit-app">`). Pass an empty callback so WP only
            // renames the auto-created first submenu item to "Dashboard"; the
            // parent menu's renderPage (route '/') does the rendering.
            if ($subPage['slug'] === self::PARENT_SLUG) {
                add_submenu_page(
                    self::PARENT_SLUG,
                    $subPage['page_title'],
                    $subPage['menu_title'],
                    $subPage['capability'],
                    $subPage['slug'],
                    ''
                );
                continue;
            }

            add_submenu_page(
                self::PARENT_SLUG,
                $subPage['page_title'],
                $subPage['menu_title'],
                $subPage['capability'],
                $subPage['slug'],
                static function () use ($adminPage, $route): void {
                    $adminPage->setStartupRoute($route);
                    $adminPage->renderPage();
                }
            );
        }
    }

    /**
     * Resolve the startup route for the currently active WP admin page (from
     * $_GET['page']). Returns '/' when no JkdToolkit sub-page is active.
     */
    public function getActiveStartupRoute(): string
    {
        // The strict pattern and the exact slug lookup below are the real guard.
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only page read for routing, no state change.
        $page = isset($_GET['page']) && is_string($_GET['page']) ? sanitize_text_field(wp_unslash($_GET['page'])) : '';
        if (!preg_match('/^[A-Za-z0-9_-]+$/', $page)) {
            return '/';
        }

        foreach ($this->resolveSubPages() as $subPage) {
            if ($subPage['slug'] === $page) {
                return $subPage['startup_route'];
            }
        }

        return '/';
    }

    /**
     * @return list<array{slug:string,page_title:string,menu_title:string,capability:string,startup_route:string,order:int,requires:?string,show_if:?callable,enabled:bool,id:string}>
     */
    public function resolveSubPages(): array
    {
        if ($this->resolved !== null) {
            return $this->resolved;
        }

        $defaults = $this->defaultSubPages();
        $filtered = function_exists('apply_filters')
            ? apply_filters('jkd-toolkit/admin/subpages', $defaults, $this->container)
            : $defaults;

        if (!is_array($filtered)) {
            $filtered = $defaults;
        }

        $normalized = [];
        foreach ($filtered as $id => $entry) {
            if (!is_string($id) || !is_array($entry)) {
                continue;
            }

            $normalizedEntry = $this->normalize($id, $entry);
            if ($normalizedEntry === null) {
                continue;
            }

            if (!$this->isVisible($normalizedEntry)) {
                continue;
            }

            $normalized[] = $normalizedEntry;
        }

        usort($normalized, static fn(array $a, array $b): int => $a['order'] <=> $b['order']);

        $this->resolved = $normalized;
        return $this->resolved;
    }

    /**
     * Test seam - reset cached resolution so tests can re-run with different
     * filters. Production callers never need this.
     */
    public function reset(): void
    {
        $this->resolved = null;
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function defaultSubPages(): array
    {
        return [
            'dashboard' => [
                'menu_title'    => __('Dashboard', 'jkd-toolkit'),
                'startup_route' => '/',
                'order'         => 10,
                // Always visible. Must keep the lowest order so it is the first
                // submenu: it reuses the parent slug, so WP renders it as the
                // top-level's own entry ("Dashboard"). A lower-order sibling would
                // push it down and WP would re-add the parent label as a phantom
                // first item.
            ],
            'theme-options' => [
                'menu_title'    => __('Theme Options', 'jkd-toolkit'),
                'startup_route' => '/theme-options',
                'order'         => 30,
                // Visible in both editions: opens the real editor when
                // module-theme-options is present, otherwise the gated placeholder.
                // Gone entirely when the theme switched the module off.
                'show_if'       => fn($container = null): bool =>
                    !Bootstrap::moduleDisabled('theme_options')
                    && (AvailableModulesRegistry::isAvailable($this->container, 'theme_options')
                        || $this->config->edition() === 'base'),
            ],
            'fonts' => [
                'menu_title'    => __('Fonts Library', 'jkd-toolkit'),
                'startup_route' => '/fonts',
                'order'         => 40,
                // Visible in both editions: real Fonts Library when its module is
                // present, the gated placeholder otherwise.
                // Gone entirely when the theme switched the module off.
                'show_if'       => fn($container = null): bool =>
                    !Bootstrap::moduleDisabled('fonts_library')
                    && (AvailableModulesRegistry::isAvailable($this->container, 'fonts_library')
                        || $this->config->edition() === 'base'),
            ],
            'demo-import' => [
                'menu_title'    => __('Demo Import', 'jkd-toolkit'),
                'startup_route' => '/demo-import',
                'order'         => 50,
                // Visible in both editions: opens the real importer when
                // module-demo-import is present, otherwise a locked placeholder
                // scope.
                'show_if'       => fn($container = null): bool =>
                    AvailableModulesRegistry::isAvailable($this->container, 'demo_import')
                    || $this->config->edition() === 'base',
            ],
            // The "Upgrade" submenu is registered by the optional module-upgrade
            // package via the `jkd-toolkit/admin/subpages` filter, not hardcoded
            // here. Submenu visibility is driven by module presence (and edition
            // for demo-import); hide a submenu by not shipping its module.
        ];
    }

    /**
     * @param array<string, mixed> $entry
     * @return array{slug:string,page_title:string,menu_title:string,capability:string,startup_route:string,order:int,requires:?string,show_if:?callable,enabled:bool,id:string}|null
     */
    private function normalize(string $id, array $entry): ?array
    {
        $sanitizedId = preg_replace('/[^a-z0-9_-]/', '', strtolower($id));
        if (!is_string($sanitizedId) || $sanitizedId === '') {
            return null;
        }

        // Dashboard reuses the parent slug - `jkd-toolkit` (no suffix). WordPress
        // routes the parent menu callback there by convention.
        $slug = $sanitizedId === 'dashboard'
            ? self::PARENT_SLUG
            : self::PARENT_SLUG . '-' . $sanitizedId;

        $menuTitle = isset($entry['menu_title']) && is_string($entry['menu_title'])
            ? $entry['menu_title']
            : ucfirst($sanitizedId);

        $startupRoute = isset($entry['startup_route']) && is_string($entry['startup_route'])
            ? $entry['startup_route']
            : '/' . $sanitizedId;

        return [
            'id'            => $sanitizedId,
            'slug'          => $slug,
            'page_title'    => isset($entry['page_title']) && is_string($entry['page_title']) ? $entry['page_title'] : $menuTitle,
            'menu_title'    => $menuTitle,
            'capability'    => isset($entry['capability']) && is_string($entry['capability']) ? $entry['capability'] : 'edit_theme_options',
            'startup_route' => $startupRoute,
            'order'         => isset($entry['order']) && is_int($entry['order']) ? $entry['order'] : 50,
            'requires'      => isset($entry['requires']) && is_string($entry['requires']) ? $entry['requires'] : null,
            'show_if'       => isset($entry['show_if']) && is_callable($entry['show_if']) ? $entry['show_if'] : null,
            'enabled'       => !array_key_exists('enabled', $entry) || (bool) $entry['enabled'],
        ];
    }

    /**
     * @param array{slug:string,page_title:string,menu_title:string,capability:string,startup_route:string,order:int,requires:?string,show_if:?callable,enabled:bool,id:string} $entry
     */
    private function isVisible(array $entry): bool
    {
        if (!$entry['enabled']) {
            return false;
        }

        if ($entry['requires'] !== null && !AvailableModulesRegistry::isAvailable($this->container, $entry['requires'])) {
            return false;
        }

        if ($entry['show_if'] !== null) {
            return (bool) ($entry['show_if'])($this->container);
        }

        return true;
    }
}
