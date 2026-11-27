<?php
/**
 * JkdToolkit core package bootstrap.
 *
 * Loaded via Composer's `files` autoload when a consumer requires
 * vendor/autoload.php. Registers two callbacks on the
 * `jkd-toolkit/register_modules` action:
 *
 *   1. Priority 10: shared bindings (links resolver, install-prompt notice,
 *      route registry, the shared Sanitizer/Emitter/IconPack registries).
 *   2. Priority 90: hooks the route registry to rest_api_init.
 *
 * When the test bootstrap defines `JKD_TOOLKIT_RUNNING_TESTS`, the production
 * wiring is NOT registered.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('core')) {
    return;
}

// i18n - load the PHP side of the `jkd-toolkit` text domain explicitly from
// every package that ships a languages dir: admin-shell (the whole app) first,
// then core (the free theme's subset). WordPress merges files of one domain and
// the first one loaded wins a shared string. `determine_locale()` (not
// get_locale()) honours the admin user's chosen locale.
add_action('init', static function (): void {
    $file = 'languages/jkd-toolkit-' . determine_locale() . '.mo';
    foreach (['jkd-toolkit-module-admin-shell', 'jkd-toolkit-core'] as $package) {
        $mo = \JkdToolkit\Bootstrap::packageDir($package) . $file;
        if (is_readable($mo)) {
            load_textdomain('jkd-toolkit', $mo);
        }
    }
});

// Front-end settings bridge. Sources contribute their `expose_to_js` buckets on
// the `jkd-toolkit/js_settings` filter; this pass prints the collected object
// next to every handle a theme registered via Theme::exposeSettingsTo(). Late
// priority so the theme's own handle exists by then; front-end only, since the
// admin SPA reads its data from `window.__JKD_TOOLKIT__` instead.
add_action('wp_enqueue_scripts', [\JkdToolkit\Frontend\SettingsBridge::class, 'flush'], 99);

// Orphaned cron reaper. Scheduled events outlive the module that queued them,
// so a deactivated consumer leaves events whose custom recurrence no longer
// resolves and WP-Cron logs `invalid_schedule` on every pass. Wired here (file
// scope, not register_modules) so it also runs when the config is invalid -
// the very case where the owning module is gone.
\JkdToolkit\Services\CronReaper::register();

// Uninstall registry. Each package's bootstrap.php pushes its cleanup callback
// into UninstallRegistry; Bootstrap::uninstall() fires this action and invokes
// every registered callback. This file owns the core cleanup:
//   * the single-row option `<slug>_settings`
//   * the install-prompt dismissal user meta
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry, \JkdToolkit\Config\ConfigManager $config): void {
        $registry->add('core', static function () use ($config): void {
            $slug = (string) $config->get('slug', '');
            if ($slug !== '') {
                delete_option($slug . '_settings');
            }

            if ($slug !== '') {
                delete_metadata('user', 0, \JkdToolkit\Admin\InstallPromptNotice::dismissMeta($config), '', true);
            }
        });
    },
    10,
    2,
);

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        /** @var \JkdToolkit\Config\ConfigManager $config */
        $config = $container->make(\JkdToolkit\Config\ConfigManager::class);

        // A development copy's vendor links into the toolkit sources; never let
        // WordPress update or replace it (its backup cleanup deletes through links).
        \JkdToolkit\Support\DevLinkGuard::register();

        // ----- Admin surfaces every build needs ---------------------------
        // Resource links from jkd.config.php, read by the welcome notice, the
        // theme page and the admin app alike.
        $container->singleton(
            \JkdToolkit\Admin\LinksResolver::class,
            static fn() => new \JkdToolkit\Admin\LinksResolver(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        // Native install-prompt notice on admin screens.
        $container->singleton(
            \JkdToolkit\Admin\InstallPromptNotice::class,
            static fn() => new \JkdToolkit\Admin\InstallPromptNotice($container),
        );
        if (function_exists('add_action')) {
            add_action('wp_ajax_' . \JkdToolkit\Admin\InstallPromptNotice::AJAX_ACTION, static function () use ($container): void {
                $container->make(\JkdToolkit\Admin\InstallPromptNotice::class)->handleDismiss();
            });
            add_action('admin_enqueue_scripts', static function (string $hookSuffix = '') use ($container): void {
                $container->make(\JkdToolkit\Admin\InstallPromptNotice::class)->enqueueAssets($hookSuffix);
            });
            add_action('admin_notices', static function () use ($container): void {
                $container->make(\JkdToolkit\Admin\InstallPromptNotice::class)->render();
            });
        }

        // ----- Shared control infrastructure -----------------------------
        // ControlDefinition + IconPackRegistry + Sanitizers/* + CssEmitters/* +
        // the value objects are core classes, shared control primitives consumed
        // by the Customizer, Theme Options, Fonts Library and Custom Fields, so
        // they are present in every build.

        $container->singleton(
            \JkdToolkit\Controls\IconPackRegistry::class,
            static fn() => \JkdToolkit\Controls\IconPackRegistry::getInstance()
        );

        // An icon-FONT pack delivers itself to the block-editor canvas. The canvas
        // is its own iframe, so a stylesheet enqueued for the editor page never
        // reaches it - a registered glyph rendered fine on the published page and
        // showed a tofu box while editing. Registering the pack with a `font_css`
        // is now all a theme does; it should not also have to know that this
        // particular pack is a font rather than SVG.
        \JkdToolkit\Controls\IconPackRegistry::getInstance()
            ->registerEditorFonts(\JkdToolkit\Runtime::version());

        $container->singleton(
            \JkdToolkit\Controls\Sanitizers\SanitizerRegistry::class,
            static fn() => \JkdToolkit\Controls\Sanitizers\SanitizerRegistry::createDefault(
                $container->make(\JkdToolkit\Controls\IconPackRegistry::class)
            )
        );

        $container->singleton(
            \JkdToolkit\Controls\Sanitizers\FieldPipeline::class,
            static fn() => new \JkdToolkit\Controls\Sanitizers\FieldPipeline(
                $container->make(\JkdToolkit\Controls\Sanitizers\SanitizerRegistry::class)
            )
        );

        $container->singleton(
            \JkdToolkit\Controls\CssEmitters\EmitterRegistry::class,
            static function () {
                $registry = new \JkdToolkit\Controls\CssEmitters\EmitterRegistry();
                $registry->register('dimensions', new \JkdToolkit\Controls\CssEmitters\DimensionsEmitter());
                $registry->register('typography', new \JkdToolkit\Controls\CssEmitters\TypographyEmitter());
                $registry->register('font_picker', new \JkdToolkit\Controls\CssEmitters\FontPickerEmitter());
                return $registry;
            }
        );

        // ----- REST controller -----------------------------------------

        // Route registry - modules push their route-registration callbacks
        // here from their own bootstrap.php; the orchestration block hooks
        // it to rest_api_init.
        $container->singleton(
            \JkdToolkit\Api\RestRouteRegistry::class,
            static fn() => new \JkdToolkit\Api\RestRouteRegistry()
        );

    },
    10,
    2,
);

/*
 * Registration callback - runs at priority 90, after every package's bindings
 * have landed in the container: hooks the route registry to rest_api_init.
 */
add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        /** @var \JkdToolkit\Core\HookManager $hooks */
        $hooks = $container->make(\JkdToolkit\Core\HookManager::class);

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->register($hooks);
    },
    90,
    2,
);
