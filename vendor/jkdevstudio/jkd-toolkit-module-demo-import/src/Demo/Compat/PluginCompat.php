<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Compat;

use JkdToolkit\Demo\Remap\IdMap;

/**
 * The declarations a demo import needs from the plugins most demos are built on.
 *
 * The importer itself names no plugin: it reaches builders through structure and
 * everything else through `skip_meta`, `id_options` and the `complete` action. Those
 * seams stay the way in for everything else. The few plugins nearly every demo uses
 * are declared here once, by the toolkit, so a demo that uses them does not arrive
 * broken until each theme rediscovers the same fix.
 */
final class PluginCompat
{
    public static function register(): void
    {
        add_filter('jkd-toolkit/demo_import/skip_meta', [self::class, 'skipMeta']);
        add_filter('jkd-toolkit/demo_import/id_options', [self::class, 'idOptions']);
        add_action('jkd-toolkit/demo_import/complete', [self::class, 'afterImport']);
    }

    /**
     * Render caches built on the SOURCE site. Elementor keeps a page's generated
     * CSS state and element HTML in post meta; shipped, they tell the target site
     * its CSS is current while the file it points at does not exist there.
     *
     * @param  array<int, string> $patterns
     * @return array<int, string>
     */
    public static function skipMeta(mixed $patterns): array
    {
        return [
            ...(array) $patterns,
            '/^_elementor_css$/',
            '/^_elementor_element_cache$/',
            '/^_elementor_page_assets$/',
        ];
    }

    /**
     * Options that hold a post id into the demo's content: Elementor's active kit
     * (the site-wide colours, fonts and layout every Elementor page reads), and the
     * WooCommerce shop pages.
     *
     * @param  array<string, string> $options
     * @return array<string, string>
     */
    public static function idOptions(mixed $options): array
    {
        return (array) $options + [
            'elementor_active_kit'          => IdMap::POSTS,
            'woocommerce_shop_page_id'      => IdMap::POSTS,
            'woocommerce_cart_page_id'      => IdMap::POSTS,
            'woocommerce_checkout_page_id'  => IdMap::POSTS,
            'woocommerce_myaccount_page_id' => IdMap::POSTS,
            'woocommerce_terms_page_id'     => IdMap::POSTS,
        ];
    }

    /**
     * Elementor prints each page from a CSS file generated for that post on that
     * site. The imported pages have new ids and no files, and whatever state
     * travelled in their meta is the demo site's - so the layout arrives unstyled
     * until something regenerates it. Clearing the cache makes Elementor build each
     * file again on the next view.
     */
    public static function afterImport(): void
    {
        if (class_exists('\Elementor\Plugin') && isset(\Elementor\Plugin::$instance->files_manager)) {
            \Elementor\Plugin::$instance->files_manager->clear_cache();
        }
    }
}
