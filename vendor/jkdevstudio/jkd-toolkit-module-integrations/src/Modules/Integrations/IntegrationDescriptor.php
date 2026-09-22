<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use Closure;

/**
 * Immutable descriptor for one registered integration.
 *
 * Built from the array entries returned by the `jkd-toolkit/integrations/register`
 * filter, after `IntegrationsRegistrar::normalize()` has validated and
 * coerced types. Consumed by `IntegrationsModule::getStatus()` to render
 * cards and by `IntegrationsInstaller` to drive the install/activate flow.
 *
 * The detect closure must be timing-safe (class_exists / defined /
 * did_action - never file_exists or is_plugin_active on plugin paths) so
 * that it can run at init:20 without slowing the request hot path.
 */
final class IntegrationDescriptor
{
    public const TYPE_BUILT_IN = 'built-in';
    public const TYPE_EXTERNAL = 'external';

    public const INSTALL_SOURCE_WP_ORG = 'wp_org';
    public const INSTALL_SOURCE_HUB    = 'hub';

    /**
     * @param array{theme:list<array{slug:string,name:string,logo:?string}>,plugin:list<array{slug:string,name:string,logo:?string,wporg:bool}>} $requires
     * @param array{source:string,plugin_slug?:string,package?:string}|null $install
     */
    public function __construct(
        public readonly string $slug,
        public readonly string $name,
        public readonly string $description,
        public readonly string $color,
        public readonly string $type,
        public readonly Closure $detect,
        public readonly array $requires = ['theme' => [], 'plugin' => []],
        public readonly ?array $install = null,
        public readonly ?string $guidelinesUrl = null,
        public readonly ?string $thumbnail = null,
        public readonly bool $gated = false,
        public readonly ?string $downloadUrl = null,
        // The integration's own current version, detected natively from its
        // plugin `Version` header at registration. The Hub-reported latest
        // version is overlaid separately by the Pro update layer.
        public readonly ?string $version = null,
        // Absolute path to the plugin's main file when the integration
        // self-registers via the facade. Used to verify the integration's
        // declaration header (`JkdToolkit Integration: <slug>`). Null for
        // descriptors whose plugin file the module resolves itself (public
        // catalogue / theme-declared external companions).
        public readonly ?string $declarationFile = null,
        // The MINIMUM framework version this integration works against, declared
        // by the integration itself (`Requires JkdToolkit:` header or the
        // `requires_toolkit` arg). An integration is built against the framework's
        // APIs, so shipping one that needs a newer framework to a site running an
        // older one breaks the site - the same problem a plugin's `Requires at
        // least` exists to prevent.
        public readonly ?string $requiresToolkit = null,
        // Listed, but NOT part of THIS licence - Hub's per-row answer for a
        // marketplace key. Deliberately separate from `gated`, which means
        // something else entirely: "no free download here, it installs through
        // the Pro layer". The public baseline marks every catalogue row `gated`
        // before the Hub has said anything, so reading entitlement off it made a
        // catalogue that had not synced yet look like a licence that covers
        // nothing. Only the Hub overlay ever sets this one, so an absent
        // catalogue withholds nothing.
        public readonly bool $withheld = false,
        // Framework plumbing rather than demo content: the translation layer and
        // anything else a site is configured with, not something a demo brings.
        // Kept out of the demo-export requirement picker.
        public readonly bool $system = false,
    ) {}

    /**
     * Whether the running framework satisfies this integration's minimum.
     *
     * FAILS OPEN when nothing is declared: most integrations declare no minimum,
     * and treating silence as "incompatible" would hide every one of them.
     */
    public function meetsToolkitRequirement(?string $running = null): bool
    {
        if ($this->requiresToolkit === null || $this->requiresToolkit === '') {
            return true;
        }

        return version_compare($running ?? \JkdToolkit\Runtime::version(), $this->requiresToolkit, '>=');
    }

    /**
     * The companion plugin's main file, relative to `WP_PLUGIN_DIR`.
     *
     * Convention: the plugin folder equals the integration's install slug and its
     * main file is `<folder>/<folder>.php`. This is the ONE place that convention
     * is encoded - the install, status and update layers all resolve through here,
     * so a descriptor whose `install` shape changes cannot leave one of them behind.
     *
     * Returns null when the integration declares no install descriptor (a built-in,
     * or a public-catalogue entry that installs from a download URL).
     */
    public function pluginFile(): ?string
    {
        if ($this->install === null) {
            return null;
        }

        $base = $this->install['plugin_slug'] ?? ($this->install['package'] ?? null);

        return is_string($base) && $base !== '' ? "{$base}/{$base}.php" : null;
    }

    public function isExternal(): bool
    {
        return $this->type === self::TYPE_EXTERNAL;
    }

    /**
     * True when the integration declares any required theme or plugin.
     */
    public function hasRequires(): bool
    {
        return $this->requires['theme'] !== [] || $this->requires['plugin'] !== [];
    }

    /**
     * Required plugins that are NOT on WordPress.org (commercial / off-directory,
     * e.g. WPML). These are the slugs WP core's Requires-Plugins resolver can
     * never resolve - the framework short-circuits the wp.org lookup for them.
     *
     * @return list<array{slug:string,name:string,logo:?string,wporg:bool}>
     */
    public function offsitePlugins(): array
    {
        return array_values(array_filter(
            $this->requires['plugin'],
            static fn(array $dep): bool => ($dep['wporg'] ?? true) === false,
        ));
    }

    /**
     * A Hub public-catalog integration (from PublicCatalogSource). In base/Lite
     * these are ALWAYS gated - a wp.org plugin cannot install external code, so
     * Hub integrations install only through the Pro authorized layer. It carries
     * no theme-declared `install` descriptor; its installed state (in Pro) is
     * tracked by the stored plugin file rather than a detect() closure. Free
     * wp.org-hosted integrations are a SEPARATE thing the consumer declares via
     * Integrations::registerWpPlugin() (install.source = wp_org, installable in Lite).
     */
    public function isPublicCatalog(): bool
    {
        return $this->downloadUrl !== null || $this->gated;
    }
}
