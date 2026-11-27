<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use JkdToolkit\License;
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
    // The Hub knows this product's integrations and this one is not among them:
    // it was not built for the active theme. Locked off, whatever the toggle says.
    public const STATE_UNSUPPORTED         = 'unsupported';

    private readonly IntegrationVerifier $verifier;

    /** confirmedSet() per request; the runtime read gate asks for it on every flag read. */
    private ?array $confirmedMemo = null;
    private bool $confirmedResolved = false;

    public function __construct(
        private readonly IntegrationsRegistrar $registrar,
        private readonly IntegrationsStorage $storage,
        private readonly ?ManagedPluginInstaller $installer = null,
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

        // The marketplace tier no longer loses the whole registry: Hub marks the
        // integrations it ships to Envato keys too, and answers a withheld one
        // per ROW - which the Pro catalogue overlay stores as `withheld` on the
        // descriptor. The registry carries every row; `withheld` is what the
        // card, the REST guards and the activation guard below all read.
        if (License::isMarketplaceTier()) {
            $this->guardRestrictedPlugins(array_filter(
                $collapsed,
                static fn(array $entry): bool => (bool) ($entry['withheld'] ?? false),
            ));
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
        $this->confirmedResolved = false;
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

        $confirmedSet = $this->confirmedSet();

        foreach ($this->registrar->all() as $descriptor) {
            // A Hub-source external the Hub catalogue does NOT confirm: unsupported
            // when the Hub has answered for this product (the integration is not
            // linked to it), offline when the Hub never answered - a locally
            // managed toggle, so an unreachable Hub never switches a site off.
            $unconfirmed = $this->needsHubConfirmation($descriptor)
                && !($confirmedSet !== null && array_key_exists($descriptor->slug, $confirmedSet));
            $result[] = $this->buildEntry(
                $descriptor,
                $stored,
                $unconfirmed && $confirmedSet === null,
                $unconfirmed && $confirmedSet !== null,
            );
        }

        // Let the Pro Hub layer overlay extra per-entry data (e.g.
        // update_available + latest_version). No-op in base - the filter is
        // unhooked, so the list passes through unchanged.
        return apply_filters('jkd-toolkit/integrations/status', $result);
    }

    /**
     * Whether the Hub says this integration is not made for the active theme.
     * Read by the toggle, the REST guard, demo import and the runtime read gate
     * on `integrations.<slug>`, so a locked integration stays off on every path.
     */
    public function isUnsupported(string $slug): bool
    {
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null || !$this->needsHubConfirmation($descriptor)) {
            return false;
        }
        $confirmed = $this->confirmedSet();

        return $confirmed !== null && !array_key_exists($slug, $confirmed);
    }

    /**
     * Slugs the Hub links to this product, or null while it has never answered.
     * The public catalogue (and the Pro catalogue on top) answer this filter.
     *
     * @return array<string, mixed>|null
     */
    private function confirmedSet(): ?array
    {
        if (!$this->confirmedResolved) {
            $confirmed               = apply_filters('jkd-toolkit/integrations/hub_confirmed', null);
            $this->confirmedMemo     = is_array($confirmed) ? $confirmed : null;
            $this->confirmedResolved = true;
        }

        return $this->confirmedMemo;
    }

    /**
     * Only a Hub-distributed external answers to the catalogue. A built-in is
     * product code, a public-catalogue entry IS the catalogue, and a wp.org
     * integration installs from wordpress.org on its own.
     */
    private function needsHubConfirmation(IntegrationDescriptor $d): bool
    {
        return $d->isExternal()
            && !$d->isPublicCatalog()
            && ($d->install['source'] ?? null) !== IntegrationDescriptor::INSTALL_SOURCE_WP_ORG;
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

        // The tier check lives HERE, not only on the REST route's permission
        // callback: an ability (`jkd-toolkit/integrations-toggle`, reachable over
        // the abilities route, MCP and AI tool calling) and WP-CLI both call this
        // method directly and would otherwise walk past a guard the REST door
        // enforces.
        if ($this->registrar->isWithheld($slug) || $this->isUnsupported($slug)) {
            return null;
        }

        $this->storage->setEnabled($slug, $enabled);

        return $this->getStatus();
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
            return ['success' => false, 'plugin_file' => null, 'error' => __('This integration cannot be installed.', 'jkd-toolkit')];
        }

        $source     = $descriptor->install['source'] ?? null;
        $pluginSlug = $descriptor->install['plugin_slug'] ?? null;
        if ($source !== IntegrationDescriptor::INSTALL_SOURCE_WP_ORG || !is_string($pluginSlug) || $pluginSlug === '') {
            return ['success' => false, 'plugin_file' => null, 'error' => __('This integration cannot be installed from WordPress.org.', 'jkd-toolkit')];
        }

        $result = $this->installer->installFromSlug($pluginSlug, 'integration_' . $slug);
        if (!$result['success'] || $result['plugin_file'] === null) {
            return $result;
        }

        return $this->activateInstalled($result);
    }

    /**
     * Activate what an install just put on disk. A plugin that installs but
     * refuses to activate is a failure the caller must see, not a green tick.
     *
     * @param  array{success:bool,plugin_file:?string,error:?string} $result
     * @return array{success:bool,plugin_file:?string,error:?string}
     */
    private function activateInstalled(array $result): array
    {
        $error = $this->installer->activate((string) $result['plugin_file']);
        if ($error === null) {
            return $result;
        }

        return [
            'success'     => false,
            'plugin_file' => $result['plugin_file'],
            'error'       => sprintf(
                /* translators: %s: the reason activation failed. */
                __('The plugin was installed but could not be activated: %s', 'jkd-toolkit'),
                $error
            ),
        ];
    }

    /**
     * What a demo pack needs to know about every registered integration: where it
     * installs from and what it depends on, so the pack can say so on a site that
     * has never heard of it, plus its state here.
     *
     * @return array<string, array{slug:string,name:string,type:string,thumbnail:?string,source:?string,plugin_slug:?string,requires:list<array{slug:string,name:string,wporg:bool,status:string}>,state:string,system:bool}>
     */
    public function demoRequirementRows(): array
    {
        $states = [];
        foreach ($this->getStatus() as $row) {
            $states[(string) $row['slug']] = (string) $row['state'];
        }

        $rows = [];
        foreach ($this->registrar->all() as $d) {
            $source = $d->install['source'] ?? null;
            if ($source === null && $d->isPublicCatalog()) {
                $source = IntegrationDescriptor::INSTALL_SOURCE_HUB;
            }

            $pluginSlug = $d->install['plugin_slug'] ?? ($d->install['package'] ?? null);

            // Where each required plugin stands ON THIS SITE. Carried so a caller
            // can show the dependency under the integration instead of leaving the
            // user to find out at activation time that it was never installed.
            // ExportService strips it before the pack is written: a source-site
            // status means nothing on the target.
            $depStatus = [];
            foreach ($this->checkDependencies($d)['dependencies'] as $dep) {
                $depStatus[(string) $dep['slug']] = (string) $dep['status'];
            }

            $rows[$d->slug] = [
                'slug'        => $d->slug,
                'name'        => $d->name,
                'type'        => $d->type,
                'thumbnail'   => $d->thumbnail,
                'source'      => is_string($source) ? $source : null,
                'plugin_slug' => is_string($pluginSlug) && $pluginSlug !== '' ? $pluginSlug : null,
                'requires'    => array_map(
                    static fn(array $dep): array => [
                        'slug'   => (string) $dep['slug'],
                        'name'   => (string) $dep['name'],
                        'wporg'  => ($dep['wporg'] ?? true) !== false,
                        'status' => $depStatus[(string) $dep['slug']] ?? 'missing',
                    ],
                    array_values($d->requires['plugin']),
                ),
                'state'       => $states[$d->slug] ?? self::STATE_UNAVAILABLE,
                'system'      => $d->system,
            ];
        }

        return $rows;
    }

    /**
     * Bring one integration to working order on this site: install what it needs
     * from wordpress.org, install it from wherever it is distributed, and switch
     * it on. What cannot be done automatically comes back as the reason, so the
     * caller can tell the user instead of reporting a green tick.
     *
     * Hub-distributed packages install through the Pro layer, which answers
     * `jkd-toolkit/integrations/install_package`; without it they are refused.
     * `$mayInstall` is the caller's capability answer: on a multisite network a
     * site Administrator may activate but not install, and this method must not
     * become the way around that.
     *
     * `pending` means a dependency was just activated: call again on a later
     * request, once WordPress has loaded that plugin the normal way. Activating a
     * second plugin in the same request as a first one can fatal (a plugin loaded
     * after `init` has half its components missing).
     *
     * `active` means it already was; `activated` means this call brought it up.
     *
     * @return array{status:'active'|'activated'|'pending'|'failed', error:?string}
     */
    public function ensureActive(string $slug, bool $mayInstall = true): array
    {
        $fail = static fn(string $error): array => ['status' => 'failed', 'error' => $error];
        $ok   = ['status' => 'activated', 'error' => null];

        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null) {
            return $fail('This integration is not available for this site.');
        }
        if ($this->registrar->isWithheld($slug)) {
            return $fail('This integration is not included with your license.');
        }

        $state = null;
        foreach ($this->getStatus() as $row) {
            if (($row['slug'] ?? '') === $slug) {
                $state = (string) $row['state'];
                break;
            }
        }

        switch ($state) {
            case self::STATE_ACTIVE:
                return ['status' => 'active', 'error' => null];
            case self::STATE_TOOLKIT_OUTDATED:
                return $fail('This integration needs a newer version of the toolkit.');
            case self::STATE_UNSUPPORTED:
                return $fail('This integration does not work with your theme.');
            case self::STATE_GATED:
                return $fail('This integration installs with the Pro plugin and an active license.');
            case self::STATE_INACTIVE:
                $this->storage->setEnabled($slug, true);
                return $ok;
            case self::STATE_DEPENDENCY_MISSING:
            case self::STATE_DEPENDENCY_INACTIVE:
                $error = $this->ensureDependencies($descriptor, $mayInstall);
                if ($error === self::DEPENDENCY_ACTIVATED) {
                    return ['status' => 'pending', 'error' => null];
                }
                if ($error !== null) {
                    return $fail($error);
                }
                break;
            case self::STATE_UNAVAILABLE:
                return $fail('This integration needs its plugin, which is not installed.');
        }

        // Dependencies are in place: bring the integration itself up.
        if (!$descriptor->isExternal()) {
            $this->storage->setEnabled($slug, true);
            return $ok;
        }

        $error = $this->ensureExternalActive($descriptor, $mayInstall);

        return $error === null ? $ok : $fail($error);
    }

    /** ensureDependencies() activated a plugin: stop, the rest waits for the next request. */
    private const DEPENDENCY_ACTIVATED = "\0dependency_activated";

    /**
     * Install or activate the first plugin the integration requires that is not
     * active. Returns null when every one already is, DEPENDENCY_ACTIVATED after
     * bringing one up, or the reason it could not.
     */
    private function ensureDependencies(IntegrationDescriptor $d, bool $mayInstall): ?string
    {
        foreach ($this->checkDependencies($d)['dependencies'] as $dep) {
            if ($dep['status'] === 'active') {
                continue;
            }
            if ($dep['type'] !== 'plugin') {
                /* translators: %s: theme name. */
                return sprintf(__('This integration needs the %s theme.', 'jkd-toolkit'), $dep['name']);
            }
            if ($this->installer === null) {
                /* translators: %s: plugin name. */
                return sprintf(__('This integration needs %s, which cannot be installed from here.', 'jkd-toolkit'), $dep['name']);
            }

            $offsite = array_column($d->offsitePlugins(), null, 'slug');
            $file    = $this->installedPluginFile($dep['slug']);

            if ($file === null) {
                if (isset($offsite[$dep['slug']])) {
                    /* translators: %s: plugin name. */
                    return sprintf(__('This integration needs %s. Install it yourself, then run the import again.', 'jkd-toolkit'), $dep['name']);
                }
                if (!$mayInstall) {
                    /* translators: %s: plugin name. */
                    return sprintf(__('This integration needs %s. Ask a network administrator to install it.', 'jkd-toolkit'), $dep['name']);
                }
                $result = $this->installer->installFromSlug($dep['slug'], 'integration_dep_' . $dep['slug']);
                if (!$result['success'] || $result['plugin_file'] === null) {
                    /* translators: 1: plugin name, 2: the reason. */
                    return sprintf(__('%1$s could not be installed: %2$s', 'jkd-toolkit'), $dep['name'], (string) $result['error']);
                }
                $file = $result['plugin_file'];
            }

            $error = $this->installer->activate($file);
            if ($error !== null) {
                /* translators: 1: plugin name, 2: the reason. */
                return sprintf(__('%1$s could not be activated: %2$s', 'jkd-toolkit'), $dep['name'], $error);
            }

            return self::DEPENDENCY_ACTIVATED;
        }

        return null;
    }

    /** Install the external integration's own plugin if needed, then activate it. */
    private function ensureExternalActive(IntegrationDescriptor $d, bool $mayInstall): ?string
    {
        if ($this->installer === null) {
            return __('Plugins cannot be installed from here.', 'jkd-toolkit');
        }

        if ($d->isPublicCatalog()) {
            return __('This integration installs with the Pro plugin and an active license.', 'jkd-toolkit');
        }

        // The folder, not `<slug>/<slug>.php`: a wordpress.org plugin's main file is
        // not necessarily named after it.
        $pluginSlug = $d->install['plugin_slug'] ?? ($d->install['package'] ?? null);
        $file       = is_string($pluginSlug) && $pluginSlug !== '' ? $this->installedPluginFile($pluginSlug) : null;
        if ($file === null) {
            if (!$mayInstall) {
                return __('Ask a network administrator to install this integration.', 'jkd-toolkit');
            }
            $source = $d->install['source'] ?? null;
            if ($source === IntegrationDescriptor::INSTALL_SOURCE_WP_ORG) {
                $result = $this->installWpOrg($d->slug);
                if (!$result['success']) {
                    return (string) $result['error'];
                }
                $this->storage->setEnabled($d->slug, true);
                return null;
            }

            $result = apply_filters('jkd-toolkit/integrations/install_package', null, $d);
            if (!is_array($result)) {
                return __('This integration installs with the Pro plugin and an active license.', 'jkd-toolkit');
            }
            if (empty($result['success']) || empty($result['plugin_file'])) {
                return (string) ($result['error'] ?? __('The integration could not be installed.', 'jkd-toolkit'));
            }
            $file = (string) $result['plugin_file'];
        }

        $error = $this->installer->activate($file);
        if ($error !== null) {
            return $error;
        }
        $this->storage->setEnabled($d->slug, true);

        return null;
    }

    private function installedPluginFile(string $slug): ?string
    {
        if (!function_exists('get_plugins')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        foreach (array_keys(get_plugins()) as $file) {
            if (strtok((string) $file, '/') === $slug) {
                return (string) $file;
            }
        }

        return null;
    }

    /**
     * Delete an external integration's own plugin while it is off. Returns an
     * error message on failure, null on success.
     */
    public function remove(string $slug): ?string
    {
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null) {
            return __('Integration not found.', 'jkd-toolkit');
        }
        // Same reason as toggle(): the abilities and CLI callers do not pass
        // through the REST permission callback.
        if ($this->registrar->isWithheld($slug)) {
            return __('This integration is not included with an Envato license.', 'jkd-toolkit');
        }
        // Only the integration's own plugin, and only an external one: a built-in
        // lives in the theme and has nothing to delete.
        $file  = $descriptor->isExternal() ? $this->companionPluginFile($descriptor) : null;
        $state = $file !== null ? \JkdToolkit\Support\PluginState::of($file) : \JkdToolkit\Support\PluginState::MISSING;
        if ($file === null || $this->installer === null || $state === \JkdToolkit\Support\PluginState::MISSING) {
            return __('This integration is not installed.', 'jkd-toolkit');
        }
        // WordPress's own rule: a plugin is deleted only while it is off.
        if ($state === \JkdToolkit\Support\PluginState::ACTIVE) {
            return __('Turn this integration off before you remove it.', 'jkd-toolkit');
        }

        if (!function_exists('delete_plugins')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
            require_once ABSPATH . 'wp-admin/includes/file.php';
        }
        $deleted = delete_plugins([$file]);
        if (is_wp_error($deleted)) {
            return $deleted->get_error_message();
        }

        return null;
    }

    /**
     * @param array<string, bool> $stored
     * @return array<string, mixed>
     */
    private function buildEntry(IntegrationDescriptor $d, array $stored, bool $offline = false, bool $unsupported = false): array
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
            // Two different sentences on the card: `gated` is "installs through
            // the Pro layer", `withheld` is "not part of your licence".
            'withheld'       => $d->withheld,
            'requires_toolkit' => $d->requiresToolkit,
            'offline'        => $offline,
            'invalid'        => $invalid,
            'dependencies'   => $depState['dependencies'],
        ];

        // Nothing else about the card matters: no install, no toggle, no update.
        if ($unsupported) {
            return [...$base, 'state' => self::STATE_UNSUPPORTED, 'enabled' => false, 'detected' => false];
        }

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

        // Public-catalog integration (from the base PublicCatalogClient): always
        // gated here. The SPA shows Upgrade / Required-license.
        if ($d->isPublicCatalog()) {
            return [...$base, 'state' => self::STATE_GATED, 'enabled' => false, 'detected' => false];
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
     *   2. A theme-declared external: its companion plugin file, when installed.
     */
    private function resolveDeclarationFile(IntegrationDescriptor $d): ?string
    {
        if ($d->declarationFile !== null && $d->declarationFile !== '') {
            return $d->declarationFile;
        }

        if (!defined('WP_PLUGIN_DIR')) {
            return null;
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
        // ONE resolver, the descriptor's own: it reads `plugin_slug` OR the Hub
        // `package` key. Re-deriving the path here from `plugin_slug` alone made
        // every Hub-catalogue integration (which carries only `package`) look
        // never-installed - the plugin sat on disk, inactive, and the card still
        // offered Install.
        return $d->pluginFile();
    }
}
