<?php
/**
 * module-i18n-wpml bootstrap.
 *
 * The WPML half of the translation bridge. Registers WPML as a built-in
 * integration and, when WPML is active and the integration is toggled on,
 * binds {@see \JkdToolkit\Modules\I18n\Wpml\WpmlConfigProvider} which feeds the
 * keys collected by the shared {@see \JkdToolkit\Modules\I18n\TranslationSources}
 * (module-i18n) into WPML via the `wpml_config_array` filter.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('i18n-wpml')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        $enabled = !class_exists(\JkdToolkit\Theme::class) || (bool) \JkdToolkit\Theme::setting('integrations.wpml', true);

        if ($enabled && class_exists(\JkdToolkit\I18n::class) && \JkdToolkit\I18n::wpmlActive()) {
            (new \JkdToolkit\Modules\I18n\Wpml\WpmlConfigProvider(
                new \JkdToolkit\Modules\I18n\TranslationSources(),
            ))->register();
        }
    },
    10,
    2,
);

// Register WPML as a built-in integration so it appears on the
// Integrations page with an on/off toggle.
add_filter(
    'jkd-toolkit/integrations/register',
    /**
     * @param array<int, array<string, mixed>> $entries
     * @return array<int, array<string, mixed>>
     */
    static function (array $entries): array {
        // WPML is commercial (not on wp.org), so no preview resolves from the Hub -
        // this built-in ships its own brand image locally and declares it as the
        // card `thumbnail` (a local fallback for a Hub-less built-in).
        $base  = \JkdToolkit\Bootstrap::packageUrl('jkd-toolkit-module-i18n-wpml');
        $image = $base !== '' ? $base . 'assets/wpml.png' : null;

        $entries[] = [
            'slug'           => 'wpml',
            'name'           => 'WPML',
            'description'    => __('Connect your theme\'s translatable content to WPML.', 'jkd-toolkit'),
            'color'          => 'blue',
            'type'           => 'built-in',
            // The site's translation layer, not demo content: never offered
            // as a demo requirement.
            'system'         => true,
            'thumbnail'      => $image,
            'detect'         => static fn(): bool => class_exists(\JkdToolkit\I18n::class) && \JkdToolkit\I18n::wpmlActive(),
            // WPML is commercial and not on wp.org: mark it wporg=false so the
            // framework suppresses WP core's Requires-Plugins wp.org lookup (a
            // guaranteed 404), and ship the logo locally for the card.
            'requires'       => ['plugin' => [['slug' => 'sitepress-multilingual-cms', 'name' => 'WPML', 'wporg' => false, 'logo' => $image]]],
            'guidelines_url' => 'https://wpml.org/documentation/support/language-configuration-files/',
        ];
        return $entries;
    },
);
