<?php
/**
 * module-i18n-polylang bootstrap.
 *
 * The Polylang half of the translation bridge. Registers Polylang as a built-in
 * integration and, when Polylang is active and the integration is toggled on,
 * binds {@see \JkdToolkit\Modules\I18n\Polylang\PolylangConfigProvider} which writes
 * a physical wpml-config.xml (via {@see \JkdToolkit\Modules\I18n\ConfigXmlWriter})
 * from the keys collected by the shared
 * {@see \JkdToolkit\Modules\I18n\TranslationSources} (module-i18n).
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('i18n-polylang')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        $enabled = !class_exists(\JkdToolkit\Theme::class) || (bool) \JkdToolkit\Theme::setting('integrations.polylang', true);

        if ($enabled && class_exists(\JkdToolkit\I18n::class) && \JkdToolkit\I18n::polylangActive()) {
            (new \JkdToolkit\Modules\I18n\Polylang\PolylangConfigProvider(
                new \JkdToolkit\Modules\I18n\TranslationSources(),
                new \JkdToolkit\Modules\I18n\ConfigXmlWriter(),
            ))->register();
        }
    },
    10,
    2,
);

// Register Polylang as a built-in integration so it appears on the
// Integrations page with an on/off toggle.
add_filter(
    'jkd-toolkit/integrations/register',
    /**
     * @param array<int, array<string, mixed>> $entries
     * @return array<int, array<string, mixed>>
     */
    static function (array $entries): array {
        // Ship the Polylang brand image locally as the card `thumbnail` (a local
        // fallback for a built-in the Hub carries no preview for).
        $base  = \JkdToolkit\Bootstrap::packageUrl('jkd-toolkit-module-i18n-polylang');
        $image = $base !== '' ? $base . 'assets/polylang.png' : null;

        $entries[] = [
            'slug'           => 'polylang',
            'name'           => 'Polylang',
            'description'    => __('Connect your theme\'s translatable content to Polylang.', 'jkd-toolkit'),
            'color'          => 'emerald',
            'type'           => 'built-in',
            // The site's translation layer, not demo content: never offered
            // as a demo requirement.
            'system'         => true,
            'thumbnail'      => $image,
            'detect'         => static fn(): bool => class_exists(\JkdToolkit\I18n::class) && \JkdToolkit\I18n::polylangActive(),
            'requires'       => ['plugin' => [['slug' => 'polylang', 'name' => 'Polylang']]],
            'guidelines_url' => 'https://polylang.pro/documentation/support/developers/the-wpml-config-xml-file/',
        ];
        return $entries;
    },
);

// Uninstall: the signature option and the generated wpml-config.xml.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry): void {
        $registry->add('i18n-polylang', [\JkdToolkit\Modules\I18n\Polylang\PolylangConfigProvider::class, 'uninstall']);
    },
    10,
    2,
);
