<?php

declare(strict_types=1);

namespace JkdToolkit\Assets;

use JkdToolkit\Admin\AvailableModulesRegistry;
use JkdToolkit\Admin\DismissalService;
use JkdToolkit\Admin\LinksResolver;
use JkdToolkit\Bootstrap;
use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Core\HookManager;
use JkdToolkit\Controls\IconPackRegistry;
use JkdToolkit\Services\ItemInfoService;

class AssetManager
{
    private array $manifest = [];
    private bool $manifestLoaded = false;

    public function __construct(
        private readonly ConfigManager     $config,
        private readonly ?ItemInfoService  $itemInfo = null,
        private readonly ?IconPackRegistry $iconPackRegistry = null,
        private readonly ?LinksResolver    $linksResolver = null,
        private readonly ?DismissalService $dismissal = null,
    ) {}

    public function register(HookManager $hooks): void
    {
        $hooks->action('admin_enqueue_scripts', [$this, 'enqueue']);
        $hooks->action('admin_head', [$this, 'printVitePreamble']);
        $hooks->filter('script_loader_tag', [$this, 'addModuleType'], 10, 2);
    }

    public function printVitePreamble(): void
    {
        if (!$this->isViteDevMode() || !wp_script_is('jkd-toolkit-app', 'enqueued')) {
            return;
        }

        // WordPress serves the admin shell without Vite's transformIndexHtml(),
        // which normally installs this preamble before React-refresh modules.
        echo <<<'HTML'
<script type="module">
import RefreshRuntime from 'http://localhost:5173/@react-refresh';
RefreshRuntime.injectIntoGlobalHook(window);
window.$RefreshReg$ = () => {};
window.$RefreshSig$ = () => type => type;
window.__vite_plugin_react_preamble_installed__ = true;
</script>
HTML;
    }

    public function addModuleType(string $tag, string $handle): string
    {
        if ($handle === 'jkd-toolkit-app' || $handle === 'jkd-toolkit-vite-client') {
            return str_replace('<script ', '<script type="module" ', $tag);
        }
        return $tag;
    }

    public function enqueue(string $hookSuffix): void
    {
        if (!str_contains($hookSuffix, 'jkd-toolkit')) {
            return;
        }

        if ($this->isViteDevMode()) {
            // Vite's internal client and source-module routes must be requested
            // without WordPress's ?ver query. The query bypasses Vite's client
            // substitution and makes esbuild reject TSX with "Invalid loader
            // value: 0". HMR handles cache invalidation in dev mode.
            wp_enqueue_script(
                'jkd-toolkit-vite-client',
                'http://localhost:5173/@vite/client',
                [],
                null,
                false
            );
            wp_enqueue_script(
                'jkd-toolkit-app',
                'http://localhost:5173/resources/js/main.tsx',
                ['wp-i18n'],
                null,
                true
            );
        } else {
            $this->loadManifest();

            $jsFile   = $this->manifest['resources/js/main.tsx']['file'] ?? null;
            $cssFile  = $this->manifest['resources/js/main.tsx']['css'][0] ?? null;
            $distUrl  = $this->shellAssetsUrl() . 'dist/';

            // Asset filenames are hash-free, so cache-busting rides the enqueue
            // ?ver query. Use the built manifest's mtime so every rebuild busts
            // the cache; fall back to the version.
            $manifestPath = self::manifestPath();
            $mtime = is_file($manifestPath) ? (int) filemtime($manifestPath) : 0;
            $ver = $mtime > 0 ? (string) $mtime : \JkdToolkit\Runtime::version('');

            if ($jsFile && $distUrl !== 'dist/') {
                wp_enqueue_script('jkd-toolkit-app', $distUrl . $jsFile, ['wp-i18n'], $ver, true);
            }

            if ($cssFile && $distUrl !== 'dist/') {
                wp_enqueue_style('jkd-toolkit-style', $distUrl . $cssFile, [], $ver);
            }
        }

        // Icon-FONT pack stylesheets, so an icon_picker value chosen from a `font`
        // pack renders as `<i class>` inside the SPA (Theme Options). The shared
        // registry rule (same one the Customizer + Custom Fields use); a no-op when
        // no font pack is registered.
        $this->iconPackRegistry?->enqueueJkdToolkitAdminFonts(
            defined('JKD_TOOLKIT_VERSION') ? (string) JKD_TOOLKIT_VERSION : '1.0.0'
        );

        // Attach the SPA's JS translations to the single `jkd-toolkit-app` handle.
        // Every lazy chunk reads the same global wp.i18n instance, so one merged
        // `jkd-toolkit-<locale>-jkd-toolkit-app.json` (in the admin-shell package's
        // languages dir) covers strings across all chunks.
        if (wp_script_is('jkd-toolkit-app', 'registered') || wp_script_is('jkd-toolkit-app', 'enqueued')) {
            wp_set_script_translations(
                'jkd-toolkit-app',
                'jkd-toolkit',
                Bootstrap::packageDir('jkd-toolkit-module-admin-shell', true) . 'languages'
            );
        }

        // Load TinyMCE + Quicktags so the `editor` Theme Options control can boot
        // wp.editor on the React side. Cheap no-op when no editor control renders.
        if (function_exists('wp_enqueue_editor')) {
            wp_enqueue_editor();
        }

        $this->localizeBootstrapData();
    }

    private function localizeBootstrapData(): void
    {
        // Technical tier identifier - direct mirror of config `edition`. Lands in
        // window.__JKD_TOOLKIT__ as `tier` so SPA code can gate on it directly.
        $edition = $this->config->edition();
        $tier    = $edition === 'base' ? 'base' : 'pro';

        // The single rule for the marketing layer, shared by every element below:
        // the marketing/upsell layer shows exclusively when the License module is
        // absent. It keys on module presence, NOT edition - when the License
        // module is present (even with edition='base' until a Companion is active)
        // the UI is past marketing and the real hub_url must ship.
        $availableModules  = $this->resolveAvailableModules();
        $hasLicenseModule  = !empty($availableModules['license']);

        $resourceLinks = $this->linksResolver?->resolve() ?? ['links' => []];

        $bootstrap = [
            'nonce'         => wp_create_nonce('wp_rest'),
            'rest_url'      => rest_url('jkd-toolkit/v1/'),
            // Site front-end URL - the demo-import success screen links here
            // ("View website") so the customer can see freshly imported content.
            'home_url'      => home_url('/'),
            // Tier - technical identifier ('base' | 'pro').
            'tier'          => $tier,
            // Hub origin exposed so the License OAuth postMessage listener can
            // verify event.origin before trusting any payload from the activation
            // popup. Empty string when the License module is absent.
            'hub_url'       => $hasLicenseModule ? \JkdToolkit\Support\Hub::URL : '',
            'plugin_url'    => $this->shellAssetsUrl(),
            'version'       => \JkdToolkit\Runtime::version(''),
            'source_id'     => $this->config->get('source_id', ''),
            // Brand title for the SPA - `name` suffixed with " Pro" in the Pro
            // edition (via ConfigManager::displayName()).
            'theme_name'    => $this->config->displayName(),
            // Bare product name (no " Pro" suffix) - the SPA composes labels like
            // "{base} Theme" / "{base} Pro Plugin" from this.
            'theme_base_name' => (string) $this->config->get('name', ''),
            'theme_full_name' => (string) $this->config->get('full_name', '') !== ''
                ? (string) $this->config->get('full_name', '')
                : (string) $this->config->get('name', ''),
            'theme_slug'    => get_template(),
            'theme_version' => (string) wp_get_theme()->get('Version'),
            // Small theme mark for the sidebar header / banner.
            'theme_thumbnail' => $this->resolveThumbnail(),
            // Large wide preview screenshot for the welcome banner.
            'theme_preview_image' => $this->resolveThemeLogo((string) $this->config->get('preview_image', '')),
            // Welcome Banner payload: theme screenshot (with `preview_image`
            // config override) + style.css name/description.
            'welcome' => $this->resolveWelcome(),
            // Map of module slug -> bool for modules loaded in the active vendor
            // tree. The React sidebar uses it to hide nav entries whose backing
            // PHP module isn't loaded.
            'available_modules' => $availableModules,
            // Modules the theme switched off: hidden everywhere, never shown locked.
            'disabled_modules' => Bootstrap::disabledModules(),
            'itemInfo'      => $this->itemInfo?->getAll() ?? [],
            // Resource link set powering the Dashboard Resources list.
            'resourceLinks' => $resourceLinks,
            // Per-page Knowledge Base URLs (page-key => url) from the
            // `knowledge_base` config block. Empty map when unconfigured.
            'knowledgeBase' => $this->resolveKnowledgeBase(),
            // Unified 3-tier feature list driving the Free vs Pro table and the
            // Upgrade-page list. Marketing layer, so emitted only when the License
            // module is absent (null otherwise).
            'features'      => $hasLicenseModule ? null : $this->offer()->features(),
            // Only packs with real icon data - the React-only `lucide` pack has no
            // front-end representation, so it is never offered in the picker.
            'icon_packs'    => $this->iconPackRegistry?->getRenderablePacks() ?? [],
            // Global Upgrade-to-Pro CTA - single source for every Upgrade surface.
            // Marketing layer, so emitted only when the License module is absent
            // (null otherwise).
            'upgradeCta'    => $hasLicenseModule ? null : $this->offer()->cta(),
            // Keys of the promo surfaces the current user dismissed; shipped in
            // every edition so any dismissible surface can hide without a round-trip.
            'dismissed'     => $this->dismissal?->dismissed(get_current_user_id()) ?? [],
            // Upgrade FAQ from UpgradeOffer::faq() (each row {q, a}). Marketing layer, so emitted
            // only when the License module is absent (null otherwise).
            'faq'           => $hasLicenseModule ? null : $this->offer()->faq(),
            // Lite companion state - the Upgrade page uses it to switch its CTA
            // (Install / Activate / Already installed); emitted in every edition.
            // install_url is the one-click install+activate round-trip ('' without
            // cap); fallback_url is the manual path (native install screen /
            // Plugins screen) the SPA offers when that round-trip fails.
            'lite'          => [
                'state'        => \JkdToolkit\Support\LitePlugin::state(),
                'install_url'  => \JkdToolkit\Support\LitePlugin::installActivateUrl(),
                'fallback_url' => $this->liteFallbackUrl(),
            ],
            // Pro Companion plugin presence on disk so the dashboard CTAs can
            // prioritise activating an already-present Pro plugin. Emitted in
            // every edition; 'missing' when no `<slug>-pro` plugin is on disk.
            'pro_plugin'    => [
                'state'        => \JkdToolkit\Support\ProPlugin::state((string) $this->config->get('slug', '')),
                'activate_url' => \JkdToolkit\Support\ProPlugin::activateUrl((string) $this->config->get('slug', '')),
            ],
            // Renew-support CTA - surfaced on the License page once the premium
            // support period lapses. Emitted in every edition.
            'renewSupport'  => $this->resolveRenewSupport(),
            // Purchase URL (upgrade_cta.url) surfaced on the License page as a
            // secondary "Buy a license" CTA. Emitted in every edition; empty when
            // no URL is configured (which hides the CTA).
            'purchaseUrl'   => $this->offer()->purchaseUrl(),
            // Locked Pro-feature teasers from the `jkd-toolkit/pro_teasers` filter.
            // Marketing layer, so emitted only when the License module is absent
            // (null otherwise).
            'proTeasers'    => $hasLicenseModule ? null : $this->resolveProTeasers(),
            // Native-WP theme update signal (read from the update_themes
            // transient - no Hub call). Drives the "version available" notice on
            // the Version Control page.
            'themeUpdate'   => $this->resolveThemeUpdate(),
            // WP Customizer URL the "Customize" Quick Action tile opens.
            'customize_url' => function_exists('admin_url') ? admin_url('customize.php') : '',
            // Edition badge shown in the sidebar header. With no License module:
            // "Lite" when the Lite companion is active, else "Free". With the
            // License module: "Pro" when edition is 'pro', else no badge. Themes
            // override via `jkd-toolkit/dashboard/edition_badge` (return null to hide).
            'editionBadge' => apply_filters(
                'jkd-toolkit/dashboard/edition_badge',
                !$hasLicenseModule
                    ? (!empty($availableModules['lite_bridge'])
                        ? ['label' => 'Lite', 'variant' => 'lite']
                        : ['label' => 'Free', 'variant' => 'info'])
                    : ($edition === 'pro' ? ['label' => 'Pro', 'variant' => 'brand'] : null)
            ),
            'is_dev'        => defined('JKD_TOOLKIT_DEV') && JKD_TOOLKIT_DEV,
            // Site-admin-only actions (manage_options) hide their control for others.
            'site_admin'    => current_user_can('manage_options'),
        ];

        // Let modules enrich the bootstrap payload without the base shell
        // depending on them (e.g. the License module seeds license status so the
        // SPA has it on first paint, avoiding a locked-UI flash).
        $bootstrap = apply_filters('jkd-toolkit/admin/bootstrap_data', $bootstrap);

        wp_localize_script('jkd-toolkit-app', '__JKD_TOOLKIT__', $bootstrap);
    }

    /**
     * The per-page Knowledge Base URL map, from the `kb_<page>` keys of the
     * `links` config block. Only a fixed allowlist of page keys is honoured;
     * non-string / empty values are dropped. Emitted as
     * `window.__JKD_TOOLKIT__.knowledgeBase`, which drives the link under the
     * subtitle of each listed page.
     *
     * @return array<string, string>
     */
    private function resolveKnowledgeBase(): array
    {
        $links = $this->config->get('links', []);
        if (!is_array($links)) {
            return [];
        }

        $allowed = ['license', 'tools', 'version_control', 'integrations', 'ai', 'fonts_library', 'demo_import', 'envato_limits'];
        $out = [];
        foreach ($allowed as $key) {
            $val = $links['kb_' . $key] ?? null;
            if (is_string($val) && trim($val) !== '') {
                $out[$key] = trim($val);
            }
        }
        return $out;
    }

    /** The upsell data (CTA, Free vs Pro rows, FAQ, purchase URL) the free Theme Page reads too. */
    private function offer(): \JkdToolkit\Support\UpgradeOffer
    {
        return new \JkdToolkit\Support\UpgradeOffer($this->config);
    }

    /**
     * Resolve the renew-support CTA config into a frontend-ready shape.
     *
     * Mirrors UpgradeOffer::cta() but simpler: the License page Renew button
     * hides when `url` is empty/null; `message` is the copy for the "premium
     * support expired" block. Emitted in every edition.
     *
     * @return array{enabled:bool,label:string,url:string|null,message:string}
     */
    private function resolveRenewSupport(): array
    {
        $url = $this->config->get('renew_support.url', null);
        $url = is_string($url) ? trim($url) : null;

        // The default points at the customer's licence in the Hub cabinet, which
        // is per-product - so it carries the same `{source_id}` placeholder the
        // upgrade link does. No id, no cabinet page to land on.
        if ($url !== null && str_contains($url, '{source_id}')) {
            $sourceId = (string) $this->config->get('source_id', '');
            $url      = $sourceId === '' ? null : str_replace('{source_id}', rawurlencode($sourceId), $url);
        }

        return [
            'enabled' => (bool) $this->config->get('renew_support.enabled', true),
            'label'   => (string) $this->config->get('renew_support.label', 'Renew support'),
            // ONE destination, ours. The marketplace variant was removed with
            // the rest of the Envato links: support is ours to provide, and a
            // renewal CTA pointing at a marketplace download page taught the
            // customer the opposite.
            'url'     => $url === '' ? null : $url,
            'message' => trim((string) $this->config->get('renew_support.message', '')),
        ];
    }

    /**
     * Resolve the hardcoded Welcome Banner payload.
     *
     * Reads:
     *   - screenshot URL: `preview_image` config override, else
     *                     wp_get_theme()->get_screenshot()
     *   - theme name:     wp_get_theme()->get('Name') or config `name`
     *   - description:    wp_get_theme()->get('Description') from style.css
     *   - start_url:      always '#/theme-options' (hardcoded entry point)
     *
     * @return array{screenshot:string,name:string,description:string,start_url:string}
     */
    private function resolveWelcome(): array
    {
        $theme = function_exists('wp_get_theme') ? wp_get_theme() : null;

        $previewOverride = (string) $this->config->get('preview_image', '');
        if ($previewOverride !== '') {
            $screenshot = $this->resolveThemeLogo($previewOverride);
        } elseif ($theme !== null && method_exists($theme, 'get_screenshot')) {
            $screenshot = (string) $theme->get_screenshot();
        } else {
            $screenshot = '';
        }

        $name = $theme !== null && method_exists($theme, 'get')
            ? (string) $theme->get('Name')
            : '';
        if ($name === '') {
            $name = (string) $this->config->get('name', '');
        }

        $description = $theme !== null && method_exists($theme, 'get')
            ? (string) $theme->get('Description')
            : '';

        return [
            'screenshot'  => $screenshot,
            'name'        => $name,
            'description' => $description,
            'start_url'   => '#/theme-options',
        ];
    }

    /**
     * Resolve the locked Pro-feature teaser list, collected from the
     * `jkd-toolkit/pro_teasers` filter. The SPA reads it on the shared upgrade
     * screen (ProFeatureScreen), which falls back to a teaser's label when it has
     * no built-in details for the locked feature.
     *
     * Entry shape: { id, label?, icon?, order?, accessible?, requires?, subItems? }.
     * Every key is normalized and shipped; only `id` and `label` are read today.
     *
     * @return list<array{id:string,label:string,icon:string,order:int,accessible:bool,requires:?string,subItems:list<array{label:string,icon:?string}>}>
     */
    private function resolveProTeasers(): array
    {
        if (!function_exists('apply_filters')) {
            return [];
        }

        $raw = apply_filters('jkd-toolkit/pro_teasers', []);
        if (!is_array($raw)) {
            return [];
        }

        $out  = [];
        $seen = [];
        foreach ($raw as $entry) {
            if (!is_array($entry)) {
                continue;
            }
            $id = isset($entry['id']) && is_string($entry['id']) ? trim($entry['id']) : '';
            if ($id === '' || isset($seen[$id])) {
                continue;
            }
            $seen[$id] = true;
            $out[] = [
                'id'         => $id,
                'label'      => isset($entry['label']) && is_string($entry['label']) ? $entry['label'] : ucfirst($id),
                'icon'       => isset($entry['icon']) && is_string($entry['icon']) ? $entry['icon'] : 'Lock',
                'order'      => isset($entry['order']) && is_int($entry['order']) ? $entry['order'] : 50,
                'accessible' => !empty($entry['accessible']),
                'requires'   => isset($entry['requires']) && is_string($entry['requires']) ? $entry['requires'] : null,
                'subItems'   => $this->normalizeTeaserSubItems($entry['subItems'] ?? []),
            ];
        }

        usort($out, static fn(array $a, array $b): int => $a['order'] <=> $b['order']);

        return $out;
    }

    /**
     * Normalize a teaser's locked sub-item list. Each entry: { label, icon? }.
     * Entries missing a label are dropped.
     *
     * @param  mixed $raw
     * @return list<array{label:string,icon:?string}>
     */
    private function normalizeTeaserSubItems(mixed $raw): array
    {
        if (!is_array($raw)) {
            return [];
        }
        $out = [];
        foreach ($raw as $entry) {
            if (!is_array($entry)) {
                continue;
            }
            $label = isset($entry['label']) && is_string($entry['label']) ? trim($entry['label']) : '';
            if ($label === '') {
                continue;
            }
            $out[] = [
                'label' => $label,
                'icon'  => isset($entry['icon']) && is_string($entry['icon']) ? $entry['icon'] : null,
            ];
        }
        return $out;
    }

    /**
     * Resolve the native-WordPress theme update signal from the `update_themes`
     * site transient (no Hub call). Always "no update" on the marketplace tier.
     *
     * @return array{update_available:bool,current_version:string,new_version:string}|null
     */
    private function resolveThemeUpdate(): ?array
    {
        if (!function_exists('wp_get_theme')) {
            return null;
        }

        $template   = function_exists('get_template') ? (string) get_template() : '';
        $current    = (string) wp_get_theme($template)->get('Version');
        // The marketplace tier gets no updates through the toolkit, so none is advertised.
        $newVersion = \JkdToolkit\License::isMarketplaceTier()
            ? ''
            : \JkdToolkit\Support\UpdateTransient::newVersion('update_themes', $template);

        $available = $newVersion !== '' && $current !== '' && version_compare($current, $newVersion, '<');

        return [
            'update_available' => $available,
            'current_version'  => $current,
            'new_version'      => $available ? $newVersion : $current,
        ];
    }

    /**
     * Map of module slug -> bool indicating whether the backing PHP module
     * (or its key service) is registered in the active container. Slugs
     * match the React sidebar's `requires` keys.
     *
     * @return array<string, bool>
     */
    private function resolveAvailableModules(): array
    {
        $container = Bootstrap::container();
        if ($container === null) {
            return [];
        }
        return AvailableModulesRegistry::resolve($container);
    }

    /**
     * Resolve the theme thumbnail to an absolute URL.
     */
    private function resolveThumbnail(): string
    {
        return $this->resolveThemeLogo((string) $this->config->get('thumbnail', ''));
    }

    /**
     * Resolve the theme logo config value to an absolute URL.
     * Accepts: empty string (use fallback), absolute URL, or path relative to the parent theme root.
     */
    private function resolveThemeLogo(string $value): string
    {
        $value = trim($value);

        if ($value === '') {
            return '';
        }

        if (preg_match('#^(https?:)?//#i', $value) === 1) {
            return $value;
        }

        return trailingslashit(get_template_directory_uri()) . ltrim($value, '/');
    }

    /**
     * Manual path for when the one-click Lite install fails: the native
     * plugin-install screen while the companion is missing, the Plugins screen
     * (where it can be activated by hand) once it is on disk. '' without the
     * capability.
     */
    private function liteFallbackUrl(): string
    {
        $slug = \JkdToolkit\Support\LitePlugin::SLUG;
        if (\JkdToolkit\Support\LitePlugin::state() === \JkdToolkit\Support\LitePlugin::STATE_MISSING) {
            if (!current_user_can('install_plugins')) {
                return '';
            }

            return html_entity_decode(
                wp_nonce_url(admin_url('update.php?action=install-plugin&plugin=' . $slug), 'install-plugin_' . $slug),
                ENT_QUOTES
            );
        }

        return current_user_can('activate_plugins') ? admin_url('plugins.php') : '';
    }

    /**
     * Public URL of this package's assets/ directory. Reads
     * Bootstrap::packageUrl() so the URL stays correct whether the package is
     * symlinked or installed into a vendor/ tree. `__FILE__` can't be used because
     * it is realpath-resolved and a symlinked vendor path collapses outside wp-content.
     *
     * The assets come from the consumer that carries the most of the toolkit
     * (Pro plugin, else the companion, else the bundled theme), not from the
     * newest vendor.
     */
    private function shellAssetsUrl(): string
    {
        $base = Bootstrap::packageUrl('jkd-toolkit-module-admin-shell', true);
        return $base === '' ? '' : $base . 'assets/';
    }

    public static function manifestPath(): string
    {
        return Bootstrap::packageDir('jkd-toolkit-module-admin-shell', true) . 'assets/dist/manifest.json';
    }

    /**
     * True when the SPA cannot boot because the built manifest is absent and the
     * Vite dev server is not in use - the mount node would otherwise stay empty.
     */
    public static function isBuildMissing(): bool
    {
        return !(defined('JKD_TOOLKIT_DEV') && JKD_TOOLKIT_DEV) && !is_file(self::manifestPath());
    }

    private function loadManifest(): void
    {
        if ($this->manifestLoaded) {
            return;
        }

        $manifestPath = self::manifestPath();

        if ($manifestPath && file_exists($manifestPath)) {
            $this->manifest = \JkdToolkit\Support\Filesystem::readJson($manifestPath) ?? [];
        }

        $this->manifestLoaded = true;
    }

    /**
     * Vite dev server (HMR) is in use when the JKD_TOOLKIT_DEV constant is true
     * AND the dev server answers on 127.0.0.1:5173. Otherwise the built manifest
     * is used.
     */
    private function isViteDevMode(): bool
    {
        if (!defined('JKD_TOOLKIT_DEV') || !JKD_TOOLKIT_DEV) {
            return false;
        }
        // JKD_TOOLKIT_DEV alone pointed the admin at localhost:5173 even when Vite
        // was not running, which left a blank admin. Use the dev server only when
        // it answers; otherwise fall back to the built dist assets.
        // `jkd-toolkit/admin/vite_running` answers for the probe (true / false); null
        // keeps the probe. Tests use it, so they do not depend on a local Vite.
        $forced = apply_filters('jkd-toolkit/admin/vite_running', null);
        if (is_bool($forced)) {
            return $forced;
        }
        static $running = null;
        if ($running === null) {
            // A refused connection warns even under `@` and lands in error_get_last(),
            // which makes wp-admin add the `php-error` body class and shift the menu.
            // A handler that returns true keeps the warning out of error_get_last().
            set_error_handler(static fn(): bool => true);
            $socket = fsockopen('127.0.0.1', 5173, $errno, $errstr, 0.15);
            restore_error_handler();
            $running = is_resource($socket);
            if ($running) {
                fclose($socket);
            }
        }
        return $running;
    }
}
