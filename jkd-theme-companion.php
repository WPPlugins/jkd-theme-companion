<?php
defined('ABSPATH') || exit;

/**
 * Plugin Name: JKD Theme Companion
 * Description: Free companion for WordPress themes by jkdevstudio. Adds demo import, integrations, the fonts library, import/export, translations and update feeds.
 * Version: 1.0.0
 * Requires at least: 6.0
 * Requires PHP: 8.1
 * Author: jkdevstudio
 * Author URI: https://jkdevstudio.com/
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: jkd-theme-companion
 */

// Everything this plugin puts in the global namespace is prefixed from its own
// slug (jkd-theme-companion). The one exception is the coordination option read
// below, which belongs to the framework, not to this plugin.
//
// Read the version from the header rather than declaring it twice: the release
// build stamps the header, and a second literal would silently drift from it and
// serve a stale stylesheet after an update.
if (!defined('JKD_THEME_COMPANION_VERSION')) {
    $jkd_theme_companion_data = get_file_data(__FILE__, ['Version' => 'Version']);
    define(
        'JKD_THEME_COMPANION_VERSION',
        $jkd_theme_companion_data['Version'] !== '' ? $jkd_theme_companion_data['Version'] : '1.0.0'
    );
}

// Generic companion: declares no slug or source_id of its own. The active theme
// owns jkd.config.php. This file requires the coordinator and registers
// itself as a candidate; the empty slug + 'lite' context lets ConfigManager derive
// the slug from the active theme and suppresses the missing-config notice (the
// standalone page below guides the user when no compatible theme is active).
$jkd_theme_companion_coordinator = __DIR__ . '/vendor/jkdevstudio/jkd-toolkit-core/coordinator.php';
if (!is_file($jkd_theme_companion_coordinator)) {
    add_action('admin_notices', static function (): void {
        echo '<div class="notice notice-error"><p>'
            . '<strong>JKD Theme Companion:</strong> dependencies are not installed.'
            . '</p></div>';
    });
} else {
    require_once $jkd_theme_companion_coordinator;
    jkd_toolkit_register_candidate([
        'autoload'  => __DIR__ . '/vendor/autoload.php',
        'slug'      => '',
        'context'   => 'lite',
        'vendorDir' => __DIR__ . '/vendor/',
        'vendorUrl' => plugins_url('vendor/', __FILE__),
    ]);
}

/**
 * Cross-plugin coordination flag, owned by the framework's Pro bridge - it sets
 * the same option and is the only reader. It therefore keeps the FRAMEWORK
 * prefix, not this plugin's: renaming it here would silently break the handshake
 * and the customer would never learn why Lite switched itself off.
 */
const JKD_THEME_COMPANION_DEACTIVATED_OPTION = 'jkd_toolkit_lite_auto_deactivated';

// Deactivate only when the Pro bridge module is loadable: that signals the Pro
// companion is present and already provides the full feature set, making this
// plugin redundant. Gating on the bridge (not the License module) keeps this
// plugin active next to a bundled theme. Runs after boot, at priority 6.
add_action('after_setup_theme', static function (): void {
    if (!class_exists(\JkdToolkit\Modules\ProBridge\ProBridgeModule::class) || !is_admin()) {
        return;
    }
    if (!class_exists(\JkdToolkit\Support\LitePlugin::class)) {
        return;
    }
    if (!function_exists('deactivate_plugins')) {
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
    }
    deactivate_plugins(\JkdToolkit\Support\LitePlugin::file());
    // One-shot flag the Pro layer's admin notice reads, so the customer learns
    // WHY Lite just deactivated (the Pro plugin already includes its feature set).
    if (function_exists('update_option')) {
        update_option(JKD_THEME_COMPANION_DEACTIVATED_OPTION, 1, false);
    }
}, 6);

// When no compatible theme is active the toolkit never boots, so surface a
// top-level admin page telling the user to install a compatible theme.
//
// The fallback page's outbound links point to the studio site (where the premium
// themes live, so they are not on the WordPress.org directory) and the customer
// account hub for people who already bought a theme.
if (!defined('JKD_THEME_COMPANION_THEMES_URL')) {
    define('JKD_THEME_COMPANION_THEMES_URL', 'https://jkdevstudio.com/');
}
if (!defined('JKD_THEME_COMPANION_HUB_URL')) {
    define('JKD_THEME_COMPANION_HUB_URL', 'https://hub.jkdevstudio.com/');
}

add_action('admin_menu', static function (): void {
    // When a compatible theme is active the admin-shell owns the menu; skip the
    // fallback page.
    if (class_exists(\JkdToolkit\Bootstrap::class) && \JkdToolkit\Bootstrap::isReady()) {
        return;
    }
    // Studio mark as a base64 data URI for the menu icon (falls back to a
    // dashicon if the asset is missing).
    $icon    = 'dashicons-screenoptions';
    $menuSvg = __DIR__ . '/assets/jkd-toolkit-logo-menu.svg';
    if (is_readable($menuSvg)) {
        // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_get_contents -- bundled, trusted local asset.
        $icon = 'data:image/svg+xml;base64,' . base64_encode((string) file_get_contents($menuSvg));
    }
    add_menu_page(
        __('JKD Theme Companion', 'jkd-theme-companion'),
        __('JKD Companion', 'jkd-theme-companion'),
        'manage_options',
        'jkd-theme-companion',
        'jkd_theme_companion_standalone_page',
        $icon,
        80,
    );
}, 9);

// Enqueue the standalone page's stylesheet (no inline <style>) - only on that page.
add_action('admin_enqueue_scripts', static function (string $hook): void {
    if ($hook !== 'toplevel_page_jkd-theme-companion') {
        return;
    }
    wp_enqueue_style(
        'jkd-theme-companion-standalone',
        plugins_url('assets/standalone.css', __FILE__),
        [],
        JKD_THEME_COMPANION_VERSION
    );
});

/** Public, unauthenticated catalogue of our themes. Sends nothing about the site. */
const JKD_THEME_COMPANION_CATALOG_URL = 'https://hub.jkdevstudio.com/api/v1/catalog';

/**
 * Transient holding the trimmed catalogue (a miss and an empty answer both cache).
 *
 * Versioned by design. The cached value is a shaped array, and a shape that
 * changes between plugin versions would otherwise be read back by the new code
 * and warn on every render until the cache expired - on live sites, for hours
 * after an update. A new version simply starts from a cold cache instead.
 */
function jkd_theme_companion_catalog_key(): string
{
    return 'jkd_theme_companion_catalog_' . JKD_THEME_COMPANION_VERSION;
}

/**
 * Themes to offer when the active theme is not one of ours.
 *
 * Ordering, in the order we would like it: hand-picked (`featured`) first, newest
 * first by `created_at` (on the Hub an item is created when it is released, so
 * that IS the release date). The public catalogue currently exposes NEITHER field,
 * so both passes are conditional and fall through to the order the API returned.
 * They are written now so that adding the fields on the Hub starts working here
 * with no client change. Deliberately never ordered by sales or rating - a
 * popularity ranking is a shop, and this is a dead end offering a way out of it.
 *
 * @return list<array{name: string, url: string, image: string, categories: list<string>}>
 */
function jkd_theme_companion_themes(int $limit = 6): array
{
    $cached = get_transient(jkd_theme_companion_catalog_key());
    if (is_array($cached)) {
        return array_slice($cached, 0, $limit);
    }

    $response = wp_remote_get(JKD_THEME_COMPANION_CATALOG_URL, [
        'timeout' => 8,
        'headers' => ['Accept' => 'application/json'],
    ]);

    if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) !== 200) {
        // Cache the failure briefly so an unreachable Hub cannot turn every page
        // load into an 8-second wait.
        set_transient(jkd_theme_companion_catalog_key(), [], HOUR_IN_SECONDS);
        return [];
    }

    $items = json_decode((string) wp_remote_retrieve_body($response), true);
    if (!is_array($items)) {
        set_transient(jkd_theme_companion_catalog_key(), [], HOUR_IN_SECONDS);
        return [];
    }

    $items = array_values(array_filter($items, static function ($item): bool {
        return is_array($item)
            && ($item['type'] ?? '') === 'wordpress-theme'
            && ($item['status'] ?? '') === 'published'
            && empty($item['excluded'])
            && !empty($item['product_url'])
            && !empty($item['name']);
    }));

    // Only narrow to hand-picked items when the Hub actually marks some; otherwise
    // the filter would empty the whole block.
    $picked = array_values(array_filter($items, static fn(array $i): bool => !empty($i['featured'])));
    if ($picked !== []) {
        $items = $picked;
    }

    if ($items !== [] && isset($items[0]['created_at'])) {
        usort($items, static fn(array $a, array $b): int => strcmp(
            (string) ($b['created_at'] ?? ''),
            (string) ($a['created_at'] ?? '')
        ));
    }

    $themes = array_map(static function (array $item): array {
        // Rendered verbatim: the Hub decides how a category reads. Title-casing it
        // here would turn a label like "eCommerce" into "ECommerce".
        $categories = array_values(array_filter(
            array_map(static fn($c): string => trim((string) $c), (array) ($item['categories'] ?? [])),
            static fn(string $c): bool => $c !== ''
        ));

        return [
            'name'       => (string) $item['name'],
            'url'        => (string) $item['product_url'],
            'image'      => (string) ($item['product_image'] ?? ''),
            'categories' => $categories,
        ];
    }, $items);

    set_transient(jkd_theme_companion_catalog_key(), $themes, 12 * HOUR_IN_SECONDS);

    return array_slice($themes, 0, $limit);
}

function jkd_theme_companion_standalone_page(): void
{
    $logo = '';
    $svg  = __DIR__ . '/assets/jkd-toolkit-logo.svg';
    if (is_readable($svg)) {
        // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_get_contents -- bundled, trusted local asset.
        $logo = (string) file_get_contents($svg);
    }
    ?>
    <div class="wrap">
        <h1 class="wp-heading-inline screen-reader-text"><?php esc_html_e('JKD Theme Companion', 'jkd-theme-companion'); ?></h1>
        <hr class="wp-header-end">
        <div class="jkd-theme-companion-standalone">
            <?php
            // Trusted bundled SVG asset, echoed verbatim (wp_kses would lowercase
            // the viewBox and break scaling).
            // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
            echo '<span class="jkd-theme-companion-standalone__mark">' . $logo . '</span>';
            ?>
            <h2 class="jkd-theme-companion-standalone__title"><?php esc_html_e('JKD Theme Companion', 'jkd-theme-companion'); ?></h2>
            <p class="jkd-theme-companion-standalone__text">
                <?php
                // Naming the active theme answers the obvious question - which theme
                // is it complaining about - without making the reader go and look.
                echo wp_kses(
                    sprintf(
                        /* translators: %s: name of the currently active theme, in bold. */
                        __('Your site is running %s. This plugin works only with jkdevstudio themes, so it has nothing to set up here. You can leave it activated. Install one of ours and the setup pages appear in the theme dashboard.', 'jkd-theme-companion'),
                        '<strong>' . esc_html(wp_get_theme()->get('Name')) . '</strong>'
                    ),
                    ['strong' => []]
                );
                ?>
            </p>
            <p class="jkd-theme-companion-standalone__actions">
                <a class="button button-primary" href="<?php echo esc_url(JKD_THEME_COMPANION_THEMES_URL); ?>" target="_blank" rel="noopener noreferrer">
                    <?php esc_html_e('Browse our themes', 'jkd-theme-companion'); ?>
                </a>
            </p>
            <p class="jkd-theme-companion-standalone__secondary">
                <a href="<?php echo esc_url(JKD_THEME_COMPANION_HUB_URL); ?>" target="_blank" rel="noopener noreferrer">
                    <?php esc_html_e('Already a customer? Sign in', 'jkd-theme-companion'); ?>
                </a>
            </p>
            <?php
            // Quiet, and only when the Hub actually answered. An empty catalogue,
            // an offline site or a slow Hub simply ends the page above.
            $jkd_theme_companion_picks = jkd_theme_companion_themes();
            if ($jkd_theme_companion_picks !== []) :
                ?>
                <div class="jkd-theme-companion-standalone__picks">
                    <h3 class="jkd-theme-companion-standalone__picks-title">
                        <?php esc_html_e('Themes this plugin works with', 'jkd-theme-companion'); ?>
                    </h3>
                    <ul class="jkd-theme-companion-standalone__grid">
                        <?php foreach ($jkd_theme_companion_picks as $jkd_theme_companion_pick) : ?>
                            <li>
                                <a href="<?php echo esc_url($jkd_theme_companion_pick['url']); ?>" target="_blank" rel="noopener noreferrer">
                                    <?php if ($jkd_theme_companion_pick['image'] !== '') : ?>
                                        <img
                                            src="<?php echo esc_url($jkd_theme_companion_pick['image']); ?>"
                                            alt=""
                                            loading="eager"
                                            decoding="async"
                                        >
                                    <?php else : ?>
                                        <?php
                                        // A theme with no preview still gets the slot, so its
                                        // title lines up with the card next to it instead of
                                        // riding to the top of the row.
                                        ?>
                                        <span class="jkd-theme-companion-standalone__pick-media" aria-hidden="true"></span>
                                    <?php endif; ?>
                                    <span class="jkd-theme-companion-standalone__pick-title">
                                        <?php echo esc_html($jkd_theme_companion_pick['name']); ?>
                                    </span>
                                    <?php
                                    // Optional: a payload cached by an earlier build has no
                                    // categories key, and a theme may simply have none set.
                                    $jkd_theme_companion_cats = $jkd_theme_companion_pick['categories'] ?? [];
                                    if ($jkd_theme_companion_cats !== []) :
                                        ?>
                                        <span class="jkd-theme-companion-standalone__pick-cats">
                                            <?php foreach ($jkd_theme_companion_cats as $jkd_theme_companion_cat) : ?>
                                                <span><?php echo esc_html($jkd_theme_companion_cat); ?></span>
                                            <?php endforeach; ?>
                                        </span>
                                    <?php endif; ?>
                                </a>
                            </li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>
        </div>
    </div>
    <?php
}

// Uninstall hook. Must be a plain named function (not a closure) because WP
// stores the callback name in the database.
register_uninstall_hook(__FILE__, 'jkd_theme_companion_uninstall');

function jkd_theme_companion_uninstall(): void
{
    // Leave nothing of our own behind. The framework's own purge below is gated
    // on a user preference and would never reach this flag.
    delete_option(JKD_THEME_COMPANION_DEACTIVATED_OPTION);

    $autoload = __DIR__ . '/vendor/autoload.php';
    if (!is_readable($autoload)) {
        return;
    }
    require_once $autoload;
    if (!class_exists(\JkdToolkit\Bootstrap::class)) {
        return;
    }
    \JkdToolkit\Bootstrap::uninstall($autoload);
}
