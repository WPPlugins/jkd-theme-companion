<?php
/**
 * module-i18n bootstrap - shared translation-bridge core.
 *
 * Owns the SHARED pieces of the WPML/Polylang bridge:
 *   - {@see \JkdToolkit\Modules\I18n\TranslationSources} - collects the translatable
 *     keys that Custom Fields + Theme Options register, via three filters:
 *       jkd-toolkit/i18n/custom_fields       => [ meta_key => action ]  (post-level)
 *       jkd-toolkit/i18n/custom_term_fields  => [ meta_key => action ]
 *       jkd-toolkit/i18n/admin_texts         => [ option => [ namespace => [keys] ] ]
 *   - the plugin-detection facade {@see \JkdToolkit\I18n} (`wpmlActive()` /
 *     `polylangActive()`).
 *   - the `i18n_plugin` bootstrap payload that names the live translator for the
 *     Theme Options i18n badge.
 *
 * The actual delivery providers + the built-in integration descriptors live in
 * the per-plugin packages module-i18n-wpml and module-i18n-polylang, which
 * depend on this one for TranslationSources + the detection helpers.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('i18n')) {
    return;
}

// Surface the active translation plugin to the SPA so the Theme Options i18n
// badge can name the live translator (and hide entirely when neither plugin is
// active). Detection (via JkdToolkit\I18n) mirrors the providers: WPML through its
// core constant/class, Polylang via POLYLANG_VERSION.
add_filter(
    'jkd-toolkit/admin/bootstrap_data',
    /**
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    static function (array $data): array {
        $wpmlOn = (bool) \JkdToolkit\Theme::setting('integrations.wpml', true)
            && \JkdToolkit\I18n::wpmlActive();
        $pllOn  = (bool) \JkdToolkit\Theme::setting('integrations.polylang', true)
            && \JkdToolkit\I18n::polylangActive();

        $data['i18n_plugin'] = $wpmlOn ? 'wpml' : ($pllOn ? 'polylang' : null);

        return $data;
    },
);

// The translation status as a core Ability, registered through the shared
// AbilityRegistry like every other module's, plus the Customizer admin-texts.
add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        $container->singleton(
            \JkdToolkit\Abilities\I18nAbilities::class,
            static fn() => new \JkdToolkit\Abilities\I18nAbilities(),
        );
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                $container->make(\JkdToolkit\Abilities\I18nAbilities::class)->register();
            }
        );

        // Register translatable Customizer strings for WPML/Polylang. Customizer values
        // live in the `customizer.*` container of `<slug>_settings`, so they register
        // under that namespace - SEPARATE from Theme Options' `options.*`. Priority 11
        // runs AFTER the Theme Options contributor (10, which array_merges and would
        // otherwise replace `<slug>_settings`); the nested assignment here preserves the
        // `options` namespace it set.
        add_filter(
            'jkd-toolkit/i18n/admin_texts',
            static function ($texts) use ($container): array {
                $texts = is_array($texts) ? $texts : [];
                $slug  = (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '');
                if ($slug === '' || !$container->has(\JkdToolkit\Services\CustomizerService::class)) {
                    return $texts;
                }
                $ids = $container->make(\JkdToolkit\Services\CustomizerService::class)->translatableIds();
                if ($ids === []) {
                    return $texts;
                }
                $key = $slug . '_settings';
                if (!isset($texts[$key]) || !is_array($texts[$key])) {
                    $texts[$key] = [];
                }
                $texts[$key]['customizer'] = $ids;
                return $texts;
            },
            11,
        );
    },
    10,
    2,
);
