<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use JkdToolkit\License;
use JkdToolkit\Modules\PluginInstaller\PluginInstaller;
use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * Integrations module - collects descriptors from the
 * `jkd-toolkit/integrations/register` filter, derives card state, and toggles
 * enable/disable flags.
 *
 * No integrations are bundled with the toolkit - host code (Pro Core
 * plugin or theme) registers everything from outside. See
 * `docs/design/integrations.md` for the descriptor shape and state
 * machine.
 */
class IntegrationsModule implements ModuleInterface
{
    /**
     * Card state values returned by getStatus().
     */
    public const STATE_DEPENDENCY_MISSING  = 'dependency_missing';
    public const STATE_DEPENDENCY_INACTIVE = 'dependency_inactive';
    public const STATE_AVAILABLE           = 'available';
    public const STATE_INSTALLED           = 'installed';
    public const STATE_ACTIVE              = 'active';
    public const STATE_INACTIVE            = 'inactive';
    public const STATE_UNAVAILABLE         = 'unavailable';
    // Pro-only public-catalog integration with no free download - the SPA shows
    // an Upgrade / Required-license affordance rather than an Install button.
    public const STATE_GATED               = 'gated';
    // The installed integration declares a MINIMUM framework version this site
    // does not meet - it is built against APIs that are not here. Distinct from
    // `unavailable`, which means the integration's own runtime is missing.
    public const STATE_TOOLKIT_OUTDATED    = 'toolkit_outdated';

    private readonly IntegrationVerifier $verifier;

    public function __construct(
        private readonly IntegrationsRegistrar $registrar,
        private readonly IntegrationsStorage $storage,
        private readonly ?PluginInstaller $installer = null,
        ?IntegrationVerifier $verifier = null,
    ) {
        $this->verifier = $verifier ?? new IntegrationVerifier();
    }

    /**
     * Run buildRegistry at init:20 so plugin code can hook into
     * `jkd-toolkit/integrations/register` at init:15 or earlier. Detection
     * closures fire later, when getStatus() is called from the REST
     * endpoint - well past `plugins_loaded` / `init` of all third-party
     * plugins.
     */
    public function register(): void
    {
        add_action('init', [$this, 'buildRegistry'], 20);

        // WP core's Requires-Plugins resolver (WP_Plugin_Dependencies) asks
        // api.wordpress.org for every dependency slug declared in a plugin's
        // `Requires Plugins:` header. A commercial plugin like WPML is not on
        // wp.org, so that lookup 404s on every admin page load. We already know
        // which required plugins live off-directory (requires.plugin wporg=false),
        // so short-circuit plugins_api for them - no request, no 404, and the
        // dependency card resolves from the locally shipped metadata instead.
        add_filter('plugins_api', [$this, 'resolveOffsiteDependency'], 10, 3);
    }

    public function boot(): void {}

    /**
     * Populate the registrar from the declarative filter. Public so tests
     * can call it directly without firing the WP hook.
     */
    public function buildRegistry(): void
    {
        $entries = apply_filters('jkd-toolkit/integrations/register', []);
        if (!is_array($entries)) {
            return;
        }

        $collapsed = $this->collapseBySlug($entries);

        // An Envato licence does not cover integrations. The registry stays
        // EMPTY rather than being filtered later in the REST layer: every read
        // and every write - status, toggle, install, remove, update, the demo
        // exporter - resolves through the registrar, so an empty registry closes
        // all of them at once and no future endpoint can forget the check.
        //
        // The plugin files are captured on the way out, because the activation
        // guard below still needs to know which plugins were ours.
        if (License::isMarketplaceTier()) {
            $this->guardRestrictedPlugins($collapsed);
            return;
        }

        foreach ($collapsed as $entry) {
            $this->registrar->register($entry);
        }
    }

    /**
     * Refuse activation of OUR OWN integration plugins on the marketplace tier.
     *
     * Scoped to integrations we distribute (`install.source === hub`) and never
     * to a wp.org plugin. WooCommerce is listed as an integration and is also a
     * plugin the customer has every right to run on their own site - blocking it
     * would take away something we never sold them. A bridge plugin we ship is
     * ours to gate.
     *
     * @param list<array<string, mixed>> $entries
     */
    private function guardRestrictedPlugins(array $entries): void
    {
        if (!function_exists('add_action')) {
            return;
        }

        foreach ($entries as $entry) {
            $install = $entry['install'] ?? null;
            if (!is_array($install)) {
                continue;
            }
            if (($install['source'] ?? '') !== IntegrationDescriptor::INSTALL_SOURCE_HUB) {
                continue;
            }
            $base = $install['plugin_slug'] ?? ($install['package'] ?? null);
            if (!is_string($base) || $base === '') {
                continue;
            }

            add_action("activate_{$base}/{$base}.php", static function (): void {
                wp_die(
                    esc_html__(
                        'This plugin is part of the integrations that come with a license bought directly from us. An Envato license does not include them. Upgrade your license to use it.',
                        'jkd-toolkit'
                    ),
                    esc_html__('Not included with your license', 'jkd-toolkit'),
                    ['back_link' => true]
                );
            });
        }
    }

    /**
     * Collapse the filter entries to ONE per slug, preferring the locally authored
     * declaration over a Hub-catalogue one.
     *
     * The same integration legitimately arrives twice on the normal path: the
     * public Hub catalogue surfaces every catalogue slug, and an installed
     * integration plugin ALSO self-registers through the facade. Feeding both to
     * the registrar would fire its "registered more than once" notice on a
     * perfectly correct setup, and would leave the winner decided by filter
     * priority. Deciding it here makes the rule explicit and stable: product code
     * out-ranks a remote catalogue, and among equals the last registration wins.
     *
     * @param  array<int, mixed> $entries
     * @return list<array<string, mixed>>
     */
    private function collapseBySlug(array $entries): array
    {
        $bySlug = [];
        foreach ($entries as $entry) {
            if (!is_array($entry) || !isset($entry['slug']) || !is_string($entry['slug'])) {
                continue;
            }
            $slug = $entry['slug'];
            $seen = $bySlug[$slug] ?? null;

            // A remote entry never displaces a local one; anything else overwrites.
            if ($seen !== null && self::isLocal($seen) && !self::isLocal($entry)) {
                continue;
            }
            $bySlug[$slug] = $entry;
        }

        return array_values($bySlug);
    }

    /** @param array<string, mixed> $entry */
    private static function isLocal(array $entry): bool
    {
        return ($entry['origin'] ?? IntegrationsRegistrar::ORIGIN_LOCAL) !== IntegrationsRegistrar::ORIGIN_REMOTE;
    }

    /**
     * Clear the registry and rebuild it from the filter in the same request.
     *
     * buildRegistry() runs once at init:20 against whatever the descriptor
     * sources had at that moment. After a catalogue refresh (the REST refresh
     * endpoints) the sources have newer data, so the registry must be rebuilt
     * before getStatus() to reflect the refresh in the SAME response - otherwise
     * the freshly synced integrations only appear on the next page load.
     */
    public function rebuildRegistry(): void
    {
        $this->registrar->clear();
        $this->buildRegistry();
    }

    /**
     * `plugins_api` short-circuit for commercial / off-directory dependencies.
     *
     * WP core's dependency resolver calls plugins_api('plugin_information') for
     * each slug in a plugin's `Requires Plugins:` header. For a slug we know is
     * not on wp.org (declared via requires.plugin wporg=false), we return a
     * minimal info object so core skips the HTTP request entirely - killing the
     * 404 storm - and renders the dependency card from the metadata the
     * integration already ships (name + local logo).
     *
     * @param  mixed  $result The current filtered value (false = not handled yet).
     * @param  string $action The plugins_api action.
     * @param  object $args    The plugins_api arguments (carries ->slug).
     * @return mixed  A stdClass info object to short-circuit, or $result untouched.
     */
    public function resolveOffsiteDependency(mixed $result, string $action, object $args): mixed
    {
        if ($result !== false || $action !== 'plugin_information') {
            return $result;
        }
        $slug = isset($args->slug) && is_string($args->slug) ? $args->slug : '';
        if ($slug === '') {
            return $result;
        }

        $offsite = $this->offsitePluginMap();
        if (!isset($offsite[$slug])) {
            return $result;
        }

        return $this->syntheticPluginInformation($slug, $offsite[$slug]);
    }

    /**
     * Map of off-wp.org required-plugin slugs to their shipped display metadata,
     * collected from every registered descriptor.
     *
     * @return array<string, array{name:string,logo:?string}>
     */
    private function offsitePluginMap(): array
    {
        $map = [];
        foreach ($this->registrar->all() as $descriptor) {
            foreach ($descriptor->offsitePlugins() as $dep) {
                // First declaration wins; a later duplicate slug keeps the earlier
                // metadata (they describe the same plugin).
                $map[$dep['slug']] ??= ['name' => $dep['name'], 'logo' => $dep['logo']];
            }
        }
        return $map;
    }

    /**
     * Build the minimal `plugin_information` object WP core needs to render a
     * dependency card without hitting wp.org.
     *
     * @param array{name:string,logo:?string} $meta
     */
    private function syntheticPluginInformation(string $slug, array $meta): object
    {
        $logo  = is_string($meta['logo']) && $meta['logo'] !== '' ? $meta['logo'] : '';
        $icons = $logo !== '' ? ['default' => $logo, '1x' => $logo] : [];

        return (object) [
            'name'              => $meta['name'],
            'slug'              => $slug,
            'version'           => '',
            'author'            => '',
            'author_profile'    => '',
            'requires'          => '',
            'tested'            => '',
            'requires_php'      => '',
            'rating'            => 0,
            'ratings'           => [],
            'num_ratings'       => 0,
            'support_threads'   => 0,
            'support_threads_resolved' => 0,
            'active_installs'   => 0,
            'downloaded'        => 0,
            'last_updated'      => '',
            'added'             => '',
            'homepage'          => '',
            // Shown on the dependency card. Kept generic - it covers any
            // off-directory plugin, not just WPML.
            'short_description' => __('Get this plugin from its developer. It is not on WordPress.org.', 'jkd-toolkit'),
            'description'       => '',
            // No wp.org package: core must not offer a one-click install for a
            // plugin it cannot fetch.
            'download_link'     => '',
            'icons'             => $icons,
            'banners'           => [],
            'banners_rtl'       => [],
        ];
    }

    /**
     * Render-ready status list for every registered integration.
     *
     * State derivation (see docs/design/integrations.md §2):
     *
     * 1. If the integration has `requires` and any required plugin file
     *    is missing -> dependency_missing.
     * 2. Else if any required plugin file is present but inactive ->
     *    dependency_inactive.
     * 3. Else (deps satisfied) the type branches:
     *    a. built-in: detect() truthy -> active or inactive (driven by
     *       stored enabled flag); detect() falsy -> unavailable.
     *    b. external: detect() truthy -> active or inactive; detect()
     *       falsy AND our companion plugin file present -> installed;
     *       neither -> available.
     *
     * @return list<array<string, mixed>>
     */
    public function getStatus(): array
    {
        $stored  = $this->storage->getAll();
        $result  = [];

        // Hub catalogue confirm set. The Pro Hub layer answers this filter from
        // the Hub-cached catalogue; with no Pro layer present it returns null.
        $confirmed    = apply_filters('jkd-toolkit/integrations/hub_confirmed', null);
        $confirmedSet = is_array($confirmed) ? $confirmed : null;

        foreach ($this->registrar->all() as $descriptor) {
            // Offline derivation. A registered `external` integration the Hub
            // catalogue does NOT confirm is surfaced as offline (a locally-managed
            // toggle) instead of being dropped - this lets a theme develop + ship
            // an integration locally before it exists on the Hub. Once the Hub
            // confirms the slug it gets the full install/update flow. `built-in`
            // and public-catalog descriptors are never treated as offline.
            $offline = false;
            if ($descriptor->isExternal() && !$descriptor->isPublicCatalog()) {
                // A consumer wp.org-plugin integration is self-sufficient
                // (installable from wordpress.org), so it is NEVER subject to Hub
                // confirmation / offline derivation. Only Hub-source externals go
                // offline until the Hub catalogue confirms their slug.
                $isWpOrg = ($descriptor->install['source'] ?? null) === IntegrationDescriptor::INSTALL_SOURCE_WP_ORG;
                if (!$isWpOrg) {
                    $confirmedBySlug = $confirmedSet !== null
                        && array_key_exists($descriptor->slug, $confirmedSet);
                    $offline = !$confirmedBySlug;
                }
            }
            $result[] = $this->buildEntry($descriptor, $stored, $offline);
        }

        // Let the Pro Hub layer overlay extra per-entry data (e.g.
        // update_available + latest_version). No-op in base - the filter is
        // unhooked, so the list passes through unchanged.
        return apply_filters('jkd-toolkit/integrations/status', $result);
    }

    /**
     * Toggle a single integration on or off. Returns the full updated
     * status list, or null if slug isn't registered.
     *
     * @return list<array<string, mixed>>|null
     */
    public function toggle(string $slug, bool $enabled): ?array
    {
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null) {
            return null;
        }

        // A free public-catalog integration's toggle activates/deactivates ITS
        // plugin (it has no separate "enabled" flag - presence == active). A
        // built-in / theme-external integration keeps the stored enabled flag.
        if ($descriptor->isPublicCatalog() && !$descriptor->gated) {
            $file = $this->storage->getInstalledFile($slug);
            if ($file !== '' && $this->installer !== null) {
                $enabled ? $this->installer->activate($file) : $this->installer->deactivate($file);
            }
        } else {
            $this->storage->setEnabled($slug, $enabled);
        }

        return $this->getStatus();
    }

    /**
     * Install + activate a FREE public-catalog integration from its Hub download
     * URL, then remember the resulting plugin file. Returns the upgrader result.
     *
     * @return array{success:bool,plugin_file:?string,error:?string}
     */
    public function installPublic(string $slug): array
    {
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null || $this->installer === null) {
            return ['success' => false, 'plugin_file' => null, 'error' => 'Integration not installable.'];
        }
        if (!$descriptor->isPublicCatalog() || $descriptor->gated || $descriptor->downloadUrl === null) {
            return ['success' => false, 'plugin_file' => null, 'error' => 'Integration has no free download.'];
        }

        $result = $this->installer->installFromUrl($descriptor->downloadUrl, 'integration_' . $slug);
        if (!$result['success'] || $result['plugin_file'] === null) {
            return $result;
        }

        $this->storage->setInstalledFile($slug, $result['plugin_file']);
        $this->installer->activate($result['plugin_file']);

        return $result;
    }

    /**
     * Install + activate a consumer-declared wp.org-plugin integration
     * (`install.source = wp_org`) from the wordpress.org repository by slug. This
     * is the ONLY install path the base/Lite layer offers - Hub catalogue
     * integrations are gated and install only through the Pro authorized layer.
     * State is then derived from the conventional plugin file (no stored file).
     *
     * @return array{success:bool,plugin_file:?string,error:?string}
     */
    public function installWpOrg(string $slug): array
    {
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null || $this->installer === null) {
            return ['success' => false, 'plugin_file' => null, 'error' => 'Integration not installable.'];
        }

        $source     = $descriptor->install['source'] ?? null;
        $pluginSlug = $descriptor->install['plugin_slug'] ?? null;
        if ($source !== IntegrationDescriptor::INSTALL_SOURCE_WP_ORG || !is_string($pluginSlug) || $pluginSlug === '') {
            return ['success' => false, 'plugin_file' => null, 'error' => 'Integration has no wp.org install source.'];
        }

        $result = $this->installer->installFromSlug($pluginSlug, 'integration_' . $slug);
        if (!$result['success'] || $result['plugin_file'] === null) {
            return $result;
        }

        $this->installer->activate($result['plugin_file']);

        return $result;
    }

    /**
     * Deactivate + delete the plugin a public-catalog integration installed, and
     * forget the stored file. Returns an error message on failure, null on ok.
     */
    public function remove(string $slug): ?string
    {
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null) {
            return 'Integration not found.';
        }
        $file = $this->storage->getInstalledFile($slug);
        if ($file === '' || $this->installer === null) {
            $this->storage->clearInstalledFile($slug);
            return null;
        }

        $this->installer->deactivate($file);

        if (!function_exists('delete_plugins')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
            require_once ABSPATH . 'wp-admin/includes/file.php';
        }
        $deleted = delete_plugins([$file]);
        if (is_wp_error($deleted)) {
            return $deleted->get_error_message();
        }

        $this->storage->clearInstalledFile($slug);
        return null;
    }

    /**
     * @param array<string, bool> $stored
     * @return array<string, mixed>
     */
    private function buildEntry(IntegrationDescriptor $d, array $stored, bool $offline = false): array
    {
        $depState = $this->checkDependencies($d);

        // Verify the integration declaration. When we can resolve the integration
        // plugin's main file, it MUST declare itself via the
        // `JkdToolkit Integration: <slug>` header; a present-but-undeclared plugin
        // is an invalid integration (any plugin can be listed on the Hub, so the
        // slug alone is not proof). No resolvable file -> not yet installed ->
        // nothing to validate.
        $declarationFile = $this->resolveDeclarationFile($d);
        $invalid = $declarationFile !== null && !$this->verifier->verify($declarationFile, $d->slug);

        $base = [
            'slug'           => $d->slug,
            'name'           => $d->name,
            'description'    => $d->description,
            'version'        => $d->version,
            'color'          => $d->color,
            'type'           => $d->type,
            'requires'       => $d->requires,
            'guidelines_url' => $d->guidelinesUrl,
            'thumbnail'      => $d->thumbnail,
            'gated'          => $d->gated,
            'requires_toolkit' => $d->requiresToolkit,
            'offline'        => $offline,
            'invalid'        => $invalid,
            'dependencies'   => $depState['dependencies'],
        ];

        // An integration built against a newer framework cannot be trusted to run
        // here: its code calls APIs this build does not have. Reported before every
        // other state, because "active" would be a lie and "unavailable" would send
        // the user looking for a missing plugin.
        if (!$d->meetsToolkitRequirement()) {
            return [
                ...$base,
                'state'    => self::STATE_TOOLKIT_OUTDATED,
                'enabled'  => false,
                'detected' => false,
            ];
        }

        // Public-catalog integration (from the base PublicCatalogClient).
        if ($d->isPublicCatalog()) {
            if ($d->gated) {
                // Pro-only: no free download. The SPA shows Upgrade / Required-license.
                return [...$base, 'state' => self::STATE_GATED, 'enabled' => false, 'detected' => false];
            }
            // Free: installed state is tracked by the stored plugin file.
            $file   = $this->storage->getInstalledFile($d->slug);
            $pState = ($file !== '' && $this->installer !== null)
                ? $this->installer->pluginState($file)
                : PluginInstaller::STATE_MISSING;
            $state = match ($pState) {
                PluginInstaller::STATE_ACTIVE    => self::STATE_ACTIVE,
                PluginInstaller::STATE_INSTALLED => self::STATE_INACTIVE,
                default                          => self::STATE_AVAILABLE,
            };
            return [
                ...$base,
                'state'        => $state,
                'enabled'      => $state === self::STATE_ACTIVE,
                'detected'     => $state === self::STATE_ACTIVE,
                'plugin_file'  => $file,
                'download_url' => $d->downloadUrl,
            ];
        }

        if ($depState['state'] === self::STATE_DEPENDENCY_MISSING) {
            return [...$base, 'state' => self::STATE_DEPENDENCY_MISSING, 'enabled' => false, 'detected' => false];
        }
        if ($depState['state'] === self::STATE_DEPENDENCY_INACTIVE) {
            return [...$base, 'state' => self::STATE_DEPENDENCY_INACTIVE, 'enabled' => false, 'detected' => false];
        }

        $detected = (bool) ($d->detect)();

        // Offline (Hub does not list this slug) integration: derive state like a
        // built-in - toggle by the stored enabled flag when detected, unavailable
        // otherwise. No install/activate affordance; the UI shows an "Offline"
        // badge alongside the normal Enabled/Disabled status.
        if ($offline) {
            if (!$detected) {
                return [...$base, 'state' => self::STATE_UNAVAILABLE, 'enabled' => false, 'detected' => false];
            }
            $enabled = $stored[$d->slug] ?? true;
            return [...$base, 'state' => $enabled ? self::STATE_ACTIVE : self::STATE_INACTIVE, 'enabled' => $enabled, 'detected' => true];
        }

        if ($d->isExternal()) {
            if ($detected) {
                $enabled = $stored[$d->slug] ?? true;
                return [...$base, 'state' => $enabled ? self::STATE_ACTIVE : self::STATE_INACTIVE, 'enabled' => $enabled, 'detected' => true];
            }
            // External, deps satisfied, our companion plugin not active.
            $companionFile = $this->companionPluginFile($d);
            $installed     = $companionFile !== null && file_exists(WP_PLUGIN_DIR . '/' . $companionFile);

            return [
                ...$base,
                'state'           => $installed ? self::STATE_INSTALLED : self::STATE_AVAILABLE,
                'enabled'         => false,
                'detected'        => false,
                'companion_file'  => $companionFile,
            ];
        }

        // Built-in.
        if (!$detected) {
            return [...$base, 'state' => self::STATE_UNAVAILABLE, 'enabled' => false, 'detected' => false];
        }
        $enabled = $stored[$d->slug] ?? true;
        return [...$base, 'state' => $enabled ? self::STATE_ACTIVE : self::STATE_INACTIVE, 'enabled' => $enabled, 'detected' => true];
    }

    /**
     * Compute dependency state per `requires[]`. Cheap reads OK here -
     * runs only on REST/admin requests, not the hot path.
     *
     * @return array{state:string,dependencies:list<array<string,mixed>>}
     */
    private function checkDependencies(IntegrationDescriptor $d): array
    {
        if (!$d->hasRequires()) {
            return ['state' => 'ok', 'dependencies' => []];
        }

        $entries    = [];
        $worstState = 'ok';

        // Theme requirements (matched by slug = folder name / text-domain). A
        // theme can't be "active alongside" - it either IS the active theme (or
        // its parent) or it is not, so the only states are active / missing.
        if ($d->requires['theme'] !== []) {
            $activeSlugs = $this->activeThemeSlugs();
            foreach ($d->requires['theme'] as $dep) {
                $active = in_array($dep['slug'], $activeSlugs, true);
                if (!$active) {
                    $worstState = self::STATE_DEPENDENCY_MISSING;
                }
                $entries[] = [
                    'type'   => 'theme',
                    'slug'   => $dep['slug'],
                    'name'   => $dep['name'],
                    'status' => $active ? 'active' : 'missing',
                    // Only a declared logo - themes have no wp.org icon to resolve.
                    'icon'   => $dep['logo'] ?? null,
                ];
            }
        }

        // Plugin requirements (matched by stable wp.org slug = folder name).
        if ($d->requires['plugin'] !== []) {
            if (!function_exists('is_plugin_active') || !function_exists('get_plugins')) {
                require_once ABSPATH . 'wp-admin/includes/plugin.php';
            }

            $installed = [];
            foreach (array_keys(get_plugins()) as $pluginFile) {
                $folder = strtok($pluginFile, '/');
                if ($folder !== false && !isset($installed[$folder])) {
                    $installed[$folder] = $pluginFile;
                }
            }

            foreach ($d->requires['plugin'] as $dep) {
                $depSlug = $dep['slug'];
                $file    = $installed[$depSlug] ?? null;
                $active  = $file !== null && is_plugin_active($file);

                if ($file === null) {
                    $worstState = self::STATE_DEPENDENCY_MISSING;
                    $status     = 'missing';
                } elseif (!$active) {
                    if ($worstState !== self::STATE_DEPENDENCY_MISSING) {
                        $worstState = self::STATE_DEPENDENCY_INACTIVE;
                    }
                    $status = 'inactive';
                } else {
                    $status = 'active';
                }

                $entries[] = [
                    'type'   => 'plugin',
                    'slug'   => $depSlug,
                    'name'   => $dep['name'],
                    'status' => $status,
                    // Declared logo wins; otherwise resolve the wp.org icon (cached).
                    // Off-directory plugins (WPML) MUST declare a logo or fall back
                    // to a name avatar on the card.
                    'icon'   => $dep['logo'] ?? PluginIconResolver::resolve($depSlug, (string) ($d->version ?? '')),
                ];
            }
        }

        return ['state' => $worstState, 'dependencies' => $entries];
    }

    /**
     * Candidate slugs identifying the active theme: stylesheet + template
     * directory names (child + parent) and their text-domains. A theme
     * requirement is satisfied when its declared slug matches any of these.
     *
     * @return list<string>
     */
    private function activeThemeSlugs(): array
    {
        if (!function_exists('wp_get_theme')) {
            return [];
        }

        $slugs = [];
        $theme = wp_get_theme();

        $stylesheet = $theme->get_stylesheet();
        $template   = $theme->get_template();
        if (is_string($stylesheet) && $stylesheet !== '') {
            $slugs[] = $stylesheet;
        }
        if (is_string($template) && $template !== '') {
            $slugs[] = $template;
        }

        $domain = (string) $theme->get('TextDomain');
        if ($domain !== '') {
            $slugs[] = $domain;
        }

        $parent = $theme->parent();
        if ($parent) {
            $parentDomain = (string) $parent->get('TextDomain');
            if ($parentDomain !== '') {
                $slugs[] = $parentDomain;
            }
        }

        return array_values(array_unique($slugs));
    }

    /**
     * Resolve the ABSOLUTE path to the integration plugin's main file, when one
     * is locally present, so its declaration header can be verified. Returns null
     * when nothing is installed yet (nothing to validate).
     *
     * Sources, in order:
     *   1. A self-registered facade integration declares its own __FILE__.
     *   2. A public-catalogue integration we installed: the stored plugin file.
     *   3. A theme-declared external: its companion plugin file, when installed.
     */
    private function resolveDeclarationFile(IntegrationDescriptor $d): ?string
    {
        if ($d->declarationFile !== null && $d->declarationFile !== '') {
            return $d->declarationFile;
        }

        if (!defined('WP_PLUGIN_DIR')) {
            return null;
        }

        if ($d->isPublicCatalog()) {
            $file = $this->storage->getInstalledFile($d->slug);
            return $file !== '' ? WP_PLUGIN_DIR . '/' . $file : null;
        }

        $companion = $this->companionPluginFile($d);
        if ($companion !== null && file_exists(WP_PLUGIN_DIR . '/' . $companion)) {
            return WP_PLUGIN_DIR . '/' . $companion;
        }

        return null;
    }

    /**
     * Resolve the canonical plugin file path of the integration's
     * companion plugin from the install descriptor.
     */
    private function companionPluginFile(IntegrationDescriptor $d): ?string
    {
        if ($d->install === null) {
            return null;
        }
        $pluginSlug = $d->install['plugin_slug'] ?? null;
        if (!$pluginSlug) {
            return null;
        }
        // Convention: the companion plugin folder name equals its slug, and
        // its main file is folder/folder.php. Holds for every wp.org plugin
        // we'd reasonably ship; can be overridden in the future via an
        // optional descriptor key.
        return $pluginSlug . '/' . $pluginSlug . '.php';
    }
}
