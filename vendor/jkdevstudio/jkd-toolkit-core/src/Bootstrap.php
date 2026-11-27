<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Core\Container;
use JkdToolkit\Core\HookManager;
use JkdToolkit\Core\ModuleManager;
use JkdToolkit\Core\UninstallRegistry;

/**
 * Toolkit bootstrap - single entry point for JkdToolkit module wiring.
 *
 * Bootstrap does NOT own service/module wiring directly. Each package's
 * bootstrap.php attaches to the `jkd-toolkit/register_modules` action and
 * registers its own services + modules. The same Bootstrap drives both
 * theme and Companion plugin consumers; the first init() call wins, and
 * {@see self::beginModule()} makes each module's wiring run exactly once
 * regardless of how many vendor trees contain it.
 *
 * Lifecycle:
 *   1. Each consumer's loader requires coordinator.php and registers a
 *      candidate (its vendor/autoload.php).
 *   2. On after_setup_theme:1 the coordinator requires every candidate's
 *      autoload.php newest-first. Composer's autoload.files runs every
 *      jkdevstudio/jkd-toolkit-module-X/bootstrap.php - each registers a
 *      callback on the `jkd-toolkit/register_modules` action.
 *   3. The coordinator calls Bootstrap::init() with the newest candidate.
 *      Bootstrap creates Container + ModuleManager, loads ConfigManager,
 *      halts on invalid config.
 *   4. Fires `jkd-toolkit/register_modules` - every package's bootstrap.php
 *      callback registers DI bindings + modules.
 *   5. ModuleManager::boot() runs register() then boot() on each module.
 *
 * The slug arg is not read: ConfigManager loads `<theme_root>/jkd.config.php`
 * itself.
 */
final class Bootstrap
{
    private static ?Container $container = null;
    private static ?ModuleManager $manager = null;
    private static bool $booted = false;
    /**
     * True only after init() ran AND the config was valid AND modules booted.
     * Distinct from $booted (which flips on the first init() call regardless of
     * config validity). Consumers needing "the toolkit actually came up with
     * a usable config" - e.g. JKD Theme Companion deciding whether to show its
     * standalone placeholder page - must read isReady(), not isBooted().
     */
    private static bool $ready = false;
    private static string $vendorDir = '';
    private static string $vendorUrl = '';
    /**
     * Every active consumer's vendor root (dir + matching public URL), so a
     * package hosted in a NON-elected consumer's vendor still resolves to its
     * real location. The coordinator registers these for all candidates before
     * init(); empty in a single-consumer / direct-init context (falls back to
     * the elected $vendorDir/$vendorUrl).
     *
     * @var list<array{dir:string,url:string}>
     */
    private static array $vendors = [];
    /** @var array<string, true> Module ids already claimed this request. */
    private static array $claimed = [];

    /**
     * Boot the toolkit. Idempotent - second call is a no-op, so theme
     * and Companion plugin can both call this from their entrypoints without
     * coordination.
     *
     * @param string $slug      Theme slug. Not read: ConfigManager loads
     *                          jkd.config.php from the active template
     *                          directory itself.
     * @param string $vendorDir Absolute filesystem path to the consumer's
     *                          Composer vendor/ directory (trailing slash).
     *                          The fallback for packageDir() when no
     *                          registered vendor holds the package.
     * @param string $vendorUrl Public URL corresponding to vendorDir
     *                          (trailing slash). The fallback for
     *                          packageUrl().
     * @param string $bootContext Consumer boot context, threaded into
     *                          ConfigManager. 'lite' suppresses the
     *                          missing-config admin notice so JKD Theme Companion (a
     *                          generic plugin runnable on any theme) shows only
     *                          its standalone page instead of an error.
     */
    public static function init(string $slug = '', string $vendorDir = '', string $vendorUrl = '', string $bootContext = ''): void
    {
        if (self::$booted) {
            return;
        }
        self::$booted = true;

        self::$vendorDir = $vendorDir !== '' ? rtrim($vendorDir, '/\\') . '/' : '';
        self::$vendorUrl = $vendorUrl !== '' ? rtrim($vendorUrl, '/') . '/' : '';

        self::$container = new Container();
        self::$manager   = new ModuleManager();

        self::$container->singleton(ConfigManager::class, fn() => new ConfigManager(null, null, $bootContext));
        /** @var ConfigManager $config */
        $config = self::$container->make(ConfigManager::class);
        $config->load();

        if (!$config->isValid()) {
            return;
        }

        self::$container->singleton(HookManager::class, fn() => new HookManager());
        $bootedManager = self::$manager;
        self::$container->singleton(ModuleManager::class, fn() => $bootedManager);

        if (function_exists('do_action')) {
            do_action('jkd-toolkit/register_modules', self::$manager, self::$container);
        }

        self::$manager->boot();

        self::$ready = true;
    }

    /**
     * Anti-double-init guard. Returns true the FIRST time a module id is seen
     * this request and false on every subsequent call.
     *
     * A package's bootstrap.php registers a `jkd-toolkit/register_modules` callback
     * at Composer autoload time. When the SAME package ships in two consumers
     * with separate vendor/ trees (e.g. the base theme AND a companion plugin
     * that connects every module), that callback can be attached - and run -
     * more than once, double-registering DI bindings, modules, REST routes and
     * filters. Each module guards its callback body with:
     *
     *   if (!\JkdToolkit\Bootstrap::claimModule('<module_id>')) { return; }
     *
     * so its wiring runs exactly once regardless of how many consumers load it.
     */
    public static function claimModule(string $id): bool
    {
        if (isset(self::$claimed[$id])) {
            return false;
        }
        self::$claimed[$id] = true;
        return true;
    }

    /**
     * Single gate every module bootstrap.php opens with:
     *
     *   if (!\JkdToolkit\Bootstrap::beginModule('<module_id>')) { return; }
     *   add_action('jkd-toolkit/register_modules', $callback, 10, 2);
     *
     * Returns false (so the file returns early and registers nothing) when the
     * unit-test harness is active, when WordPress is not loaded, or when another
     * vendor tree already claimed this module id. Otherwise claims the id and
     * returns true. Folds the test guard, the WP-context guard and
     * {@see self::claimModule()} into one call.
     */
    public static function beginModule(string $id): bool
    {
        if (defined('JKD_TOOLKIT_RUNNING_TESTS') && JKD_TOOLKIT_RUNNING_TESTS) {
            return false;
        }
        if (!function_exists('add_action')) {
            return false;
        }
        return self::claimModule($id);
    }

    /**
     * Module slugs the theme switched off through `jkd-toolkit/disabled_modules`
     * (the `available_modules` keys, e.g. `fonts_library`, `theme_options`).
     * Read during `jkd-toolkit/register_modules`, so the filter has to be added
     * from functions.php, not from a later hook.
     *
     * @return list<string>
     */
    public static function disabledModules(): array
    {
        $list = function_exists('apply_filters') ? apply_filters('jkd-toolkit/disabled_modules', []) : [];

        return is_array($list) ? array_values(array_filter($list, 'is_string')) : [];
    }

    public static function moduleDisabled(string $slug): bool
    {
        return in_array($slug, self::disabledModules(), true);
    }

    public static function container(): ?Container
    {
        return self::$container;
    }

    public static function manager(): ?ModuleManager
    {
        return self::$manager;
    }

    public static function isBooted(): bool
    {
        return self::$booted;
    }

    /**
     * True only when the toolkit booted with a valid config (modules
     * registered + booted). JKD Theme Companion shows its standalone placeholder page
     * when this is false (e.g. a non-JkdToolkit theme is active).
     */
    public static function isReady(): bool
    {
        return self::$ready;
    }

    public static function vendorDir(): string
    {
        return self::$vendorDir;
    }

    public static function vendorUrl(): string
    {
        return self::$vendorUrl;
    }

    /**
     * Register the vendor roots (filesystem dir + matching public URL) of every
     * active consumer. The coordinator calls this with all election candidates
     * before init(), so a package physically present only in a non-elected
     * consumer's vendor (e.g. a bundled-only / Pro-only module hosted in the
     * theme or Companion vendor while JKD Theme Companion won the election) still
     * resolves to its real location via {@see packageDir()} / {@see packageUrl()}.
     *
     * @param list<array{dir?:string,url?:string}> $pairs
     */
    public static function registerVendors(array $pairs): void
    {
        foreach ($pairs as $p) {
            $dir = isset($p['dir']) ? rtrim((string) $p['dir'], '/\\') . '/' : '';
            $url = isset($p['url']) ? rtrim((string) $p['url'], '/') . '/' : '';
            if ($dir !== '' || $url !== '') {
                self::$vendors[] = ['dir' => $dir, 'url' => $url];
            }
        }

        self::restackAutoloaders(array_column(self::$vendors, 'dir'));
    }

    /**
     * Put the newest vendor's Composer autoloader first in the SPL stack.
     *
     * Composer registers every loader with prepend=true, and the coordinator
     * requires the autoloads newest-first, so the OLDEST ends up answering first.
     * Classes loaded during boot came from the newest (its bootstrap files ran
     * before any other loader existed), but everything loaded later - the asset
     * manager, a REST controller, a service built on first use - came from the
     * oldest copy, running against the newest core. An old Companion on a new
     * theme then enqueued a stale manifest path and every page was blank.
     *
     * Lives here, not in the coordinator, because the coordinator that runs is
     * whichever consumer loaded first (a plugin, before the theme), so an old
     * Companion's copy would keep the bug alive; this class always comes from the
     * newest vendor, and every coordinator ever shipped calls registerVendors().
     *
     * @param list<string> $dirs Vendor dirs, newest first.
     */
    private static function restackAutoloaders(array $dirs): void
    {
        if (!method_exists(\Composer\Autoload\ClassLoader::class, 'getRegisteredLoaders')) {
            return;
        }

        $loaders = [];
        foreach (\Composer\Autoload\ClassLoader::getRegisteredLoaders() as $vendorDir => $loader) {
            $loaders[rtrim((string) (realpath($vendorDir) ?: $vendorDir), '/\\')] = $loader;
        }

        // Oldest first, each re-registered on top, so the newest finishes on top.
        foreach (array_reverse($dirs) as $dir) {
            $key = rtrim((string) (realpath($dir) ?: $dir), '/\\');
            if (isset($loaders[$key])) {
                $loaders[$key]->unregister();
                $loaders[$key]->register(true);
            }
        }
    }

    /**
     * Filesystem path of a specific JkdToolkit package. Searches every registered
     * consumer vendor for the one that actually contains the package; falls back
     * to the elected vendor. `packageDir('jkd-toolkit-module-admin-shell')` ->
     * `<vendorDir>jkdevstudio/jkd-toolkit-module-admin-shell/`.
     *
     * The newest vendor that has the package wins. With $widest the vendor that
     * carries the most of the toolkit wins instead ({@see vendorsByReach()}):
     * the built admin app is the one thing whose CONTENT differs per consumer,
     * so it is read from the consumer that built in the most pages.
     */
    public static function packageDir(string $package, bool $widest = false): string
    {
        $rel = 'jkdevstudio/' . $package . '/';

        foreach ($widest ? self::vendorsByReach() : self::$vendors as $v) {
            if ($v['dir'] !== '' && is_dir($v['dir'] . $rel)) {
                return $v['dir'] . $rel;
            }
        }

        return self::$vendorDir === '' ? '' : self::$vendorDir . $rel;
    }

    /**
     * Public URL of a specific JkdToolkit package - mirror of packageDir(). Returns
     * the URL of the consumer vendor that actually contains the package (matched
     * by filesystem presence), so cross-vendor assets never 404; falls back to
     * the elected vendor URL.
     */
    public static function packageUrl(string $package, bool $widest = false): string
    {
        $rel = 'jkdevstudio/' . $package . '/';

        foreach ($widest ? self::vendorsByReach() : self::$vendors as $v) {
            if ($v['url'] !== '' && $v['dir'] !== '' && is_dir($v['dir'] . $rel)) {
                return $v['url'] . $rel;
            }
        }

        return self::$vendorUrl === '' ? '' : self::$vendorUrl . $rel;
    }

    /**
     * The registered vendors, the one that carries the most of the toolkit
     * first: a Pro plugin's, then the companion's, then a theme's. Read off the
     * vendor itself (which bridge package it holds) and not off the coordinator's
     * candidate list, because the coordinator that ran may come from an older
     * consumer and say nothing about it. Ties keep the newest-first order.
     *
     * @return list<array{dir: string, url: string}>
     */
    private static function vendorsByReach(): array
    {
        $reach = static function (string $dir): int {
            $bridge = $dir . 'jkdevstudio/jkd-toolkit-module-';

            return $dir === '' ? 0 : (is_dir($bridge . 'pro-bridge') ? 2 : (is_dir($bridge . 'lite-bridge') ? 1 : 0));
        };

        $vendors = self::$vendors;
        usort($vendors, static fn(array $a, array $b): int => $reach($b['dir']) <=> $reach($a['dir']));

        return $vendors;
    }

    /**
     * Cleanup entry point - called from the PLUGIN consumers' uninstall hooks
     * (the companion and the Pro plugin, `register_uninstall_hook`) when
     * JkdToolkit state should be purged. A theme has no uninstall hook: when it
     * is deleted it is no longer the active theme, so its code does not run.
     * `switch_theme` is not a trigger either - it would wipe the data on a
     * temporary switch.
     *
     * Loads ConfigManager (needed for the slug used by per-source_id
     * option keys), fires `jkd-toolkit/register_uninstall` so each package's
     * bootstrap.php pushes its cleanup callback into UninstallRegistry,
     * then invokes every registered callback. Idempotent and sandboxed -
     * a thrown callback exception is logged but does not block the rest.
     *
     * Scope of cleanup:
     *   - WP options written by the toolkit.
     *   - WP transients and cron events that other packages register for cleanup.
     *
     * Out of scope (left to the consumer):
     *   - Pages / posts / media imported via demo-import.
     *   - User capabilities or roles (none created by JkdToolkit).
     *
     * @param string $autoload Path to vendor/autoload.php - required
     *                         because uninstall runs in a context where
     *                         plugins may not be loaded.
     */
    public static function uninstall(string $autoload = ''): void
    {
        if ($autoload !== '' && is_readable($autoload)) {
            require_once $autoload;
        }

        $config = new ConfigManager();
        $config->load();

        // Respect the "Remove all data on uninstall" preference (base, default
        // OFF). When off, deleting the plugin preserves JkdToolkit data so a
        // reinstall restores the setup. The explicit Danger Zone reset is a
        // separate path that always purges, regardless of this flag.
        $namespace = (string) ($config->get('source_id') ?: $config->get('slug', 'jkd-toolkit'));
        $prefs     = function_exists('get_option') ? get_option($namespace . '_preferences', []) : [];
        if (!is_array($prefs) || empty($prefs['cleanup_on_uninstall'])) {
            return;
        }

        self::purge($config);
    }

    /**
     * Run every module's cleanup, then delete the preferences row. That row goes
     * LAST: it holds the switch uninstall reads, and no module owns it.
     * Shared by uninstall and Preferences > Reset Data.
     *
     * @return list<string> the cleanup callbacks that ran
     */
    public static function purge(ConfigManager $config): array
    {
        $registry = new UninstallRegistry();

        if (function_exists('do_action')) {
            do_action('jkd-toolkit/register_uninstall', $registry, $config);
        }

        $registry->fire();

        $namespace = (string) ($config->get('source_id') ?: $config->get('slug', 'jkd-toolkit'));
        if (function_exists('delete_option')) {
            delete_option($namespace . '_preferences');
        }

        return $registry->keys();
    }

    /**
     * Test-only reset. Production code MUST NOT call this - Bootstrap is
     * single-shot per request by design.
     *
     * @internal
     */
    public static function reset(): void
    {
        self::$container = null;
        self::$manager   = null;
        self::$booted    = false;
        self::$ready     = false;
        self::$vendorDir = '';
        self::$vendorUrl = '';
        self::$vendors   = [];
        self::$claimed   = [];
    }
}
