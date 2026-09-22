<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use Closure;
use InvalidArgumentException;

/**
 * Registry of all integrations declared via the
 * `jkd-toolkit/integrations/register` filter.
 *
 * Instance-scoped (NOT a singleton - owned by IntegrationsModule). Holds
 * normalized `IntegrationDescriptor`s keyed by slug. Last-write-wins on
 * duplicate slugs with a `_doing_it_wrong()` notice.
 *
 * The filter signature is:
 *
 *     add_filter('jkd-toolkit/integrations/register', function (array $entries): array {
 *         $entries[] = [
 *             'slug'        => '...',
 *             'name'        => '...',
 *             'description' => '...',
 *             'color'       => '...',
 *             'type'        => 'built-in' | 'external',
 *             'detect'      => fn(): bool => class_exists('...'),
 *             // optional:
 *             'requires'    => [['slug' => 'contact-form-7', 'name' => 'Contact Form 7']],
 *             'install'     => ['source' => 'wp_org', 'plugin_slug' => '...'],
 *             'guidelines_url' => 'https://...',
 *         ];
 *         return $entries;
 *     });
 */
class IntegrationsRegistrar
{
    /**
     * Origin of a filter entry - who authored its display metadata.
     *
     * This is the seam the whole metadata-ownership rule turns on. A LOCAL entry
     * is declared in product code (a theme's filter, or an integration plugin
     * self-registering through the {@see \JkdToolkit\Integrations} facade): its
     * name/description/thumbnail ship with the code, are translatable through the
     * product's text domain, and work offline - so the product owns them and the
     * Hub overlay must not replace them. A REMOTE entry was sourced from a Hub
     * catalogue: it is only a stand-in for an integration the product has never
     * heard of, so the authorized Hub catalogue owns it outright.
     *
     * Entries carry `origin` only in the filter-array phase; it never reaches the
     * descriptor. Absent = LOCAL, so a plain `add_filter` in a theme is local by
     * default and needs to declare nothing.
     */
    public const ORIGIN_LOCAL  = 'local';
    public const ORIGIN_REMOTE = 'remote';

    /** @var array<string, IntegrationDescriptor> */
    private array $integrations = [];

    /**
     * Register one entry from the filter payload.
     *
     * @param array<string, mixed> $entry
     */
    public function register(array $entry): void
    {
        try {
            $descriptor = $this->normalize($entry);
        } catch (InvalidArgumentException $e) {
            if (function_exists('_doing_it_wrong')) {
                _doing_it_wrong(
                    __METHOD__,
                    esc_html($e->getMessage()),
                    'JkdToolkit 1.0',
                );
            }
            return;
        }

        if (
            isset($this->integrations[$descriptor->slug])
            && function_exists('_doing_it_wrong')
        ) {
            _doing_it_wrong(
                __METHOD__,
                sprintf(
                    'Integration slug "%s" was registered more than once. Last-write-wins.',
                    esc_html($descriptor->slug),
                ),
                'JkdToolkit 1.0',
            );
        }

        $this->integrations[$descriptor->slug] = $descriptor;
    }

    /**
     * @return array<string, IntegrationDescriptor>
     */
    public function all(): array
    {
        return $this->integrations;
    }

    /**
     * Drop every registered descriptor so the registry can be rebuilt from the
     * filter in the same request (used after a catalogue refresh).
     */
    public function clear(): void
    {
        $this->integrations = [];
    }

    /**
     * Is this integration listed but NOT part of the current licence?
     *
     * Hub marks per ROW which integrations a marketplace key may download; the Pro
     * catalogue overlay stores that answer as `withheld` on the descriptor. THE
     * one place that rule lives - every write path (toggle / install / remove /
     * update) and the activation guard read it from here.
     *
     * It reads `withheld`, NOT `gated`. `gated` means "no free download, this
     * installs through the Pro layer", and the public baseline stamps it on every
     * catalogue row before the Hub has said a word - so an install whose catalogue
     * had not synced yet answered "your licence covers none of these", which is
     * both false and the opposite of how every other tier check here fails.
     */
    public function isWithheld(string $slug): bool
    {
        return \JkdToolkit\License::isMarketplaceTier() && (bool) $this->get($slug)?->withheld;
    }

    public function get(string $slug): ?IntegrationDescriptor
    {
        return $this->integrations[$slug] ?? null;
    }

    /**
     * Validate + coerce one filter entry. Throws on hard violations.
     *
     * @param array<string, mixed> $entry
     */
    private function normalize(array $entry): IntegrationDescriptor
    {
        foreach (['slug', 'name', 'description', 'color', 'type', 'detect'] as $required) {
            if (!array_key_exists($required, $entry)) {
                throw new InvalidArgumentException(esc_html("Integration descriptor is missing required key '{$required}'."));
            }
        }

        $slug = (string) $entry['slug'];
        if (preg_match('/^[a-z][a-z0-9_-]*$/', $slug) !== 1) {
            throw new InvalidArgumentException(esc_html("Integration slug '{$slug}' must match /^[a-z][a-z0-9_-]*$/."));
        }

        $type = (string) $entry['type'];
        if (!in_array($type, [IntegrationDescriptor::TYPE_BUILT_IN, IntegrationDescriptor::TYPE_EXTERNAL], true)) {
            throw new InvalidArgumentException(esc_html("Integration '{$slug}': type must be 'built-in' or 'external'."));
        }

        $detect = $entry['detect'];
        if (!$detect instanceof Closure) {
            throw new InvalidArgumentException(esc_html("Integration '{$slug}': detect must be a Closure."));
        }

        $requires = $this->normalizeRequires($slug, $entry['requires'] ?? []);

        // Public-catalog integrations (from the base PublicCatalogClient) carry a
        // FREE `download_url` or are Pro-`gated`; they have NO theme-declared
        // `install` descriptor (the base layer installs from the URL, and the
        // installed state is tracked by the stored plugin file).
        $gated       = !empty($entry['gated']);
        // Set ONLY by the Pro Hub overlay, from Hub's per-row answer. See
        // IntegrationDescriptor::$withheld for why it is not `gated`.
        $withheld    = !empty($entry['withheld']);
        $downloadUrl = null;
        if (isset($entry['download_url']) && is_string($entry['download_url']) && $entry['download_url'] !== '') {
            $downloadUrl = function_exists('esc_url_raw') ? esc_url_raw($entry['download_url']) : $entry['download_url'];
        }
        $isPublicCatalog = $gated || $downloadUrl !== null;

        $install = $isPublicCatalog
            ? null
            : $this->normalizeInstall($slug, $type, $entry['install'] ?? null);

        $thumbnail = null;
        if (isset($entry['thumbnail']) && is_string($entry['thumbnail']) && $entry['thumbnail'] !== '') {
            $thumbnail = function_exists('esc_url_raw')
                ? esc_url_raw($entry['thumbnail'])
                : $entry['thumbnail'];
        }

        // Native version detected from the integration plugin header (or passed
        // explicitly). Surfaced as the integration's current version.
        $version = null;
        if (isset($entry['version']) && is_string($entry['version']) && $entry['version'] !== '') {
            $version = function_exists('sanitize_text_field')
                ? sanitize_text_field($entry['version'])
                : $entry['version'];
        }

        // Absolute path to the self-registering plugin's main file (the facade
        // passes __FILE__). It is a server path, not user input - kept verbatim
        // so the module can read its declaration header.
        $declarationFile = null;
        if (isset($entry['declaration_file']) && is_string($entry['declaration_file']) && $entry['declaration_file'] !== '') {
            $declarationFile = $entry['declaration_file'];
        }

        // The minimum framework version the integration declares. Kept as the raw
        // string: version_compare reads it, and a normalization pass here would
        // only invent a second spelling of the same thing.
        $requiresToolkit = null;
        if (isset($entry['requires_toolkit']) && is_string($entry['requires_toolkit']) && trim($entry['requires_toolkit']) !== '') {
            $requiresToolkit = trim($entry['requires_toolkit']);
        }

        return new IntegrationDescriptor(
            slug: $slug,
            name: (string) $entry['name'],
            description: (string) $entry['description'],
            color: (string) $entry['color'],
            type: $type,
            detect: $detect,
            requires: $requires,
            install: $install,
            guidelinesUrl: isset($entry['guidelines_url']) ? (string) $entry['guidelines_url'] : null,
            thumbnail: $thumbnail,
            gated: $gated,
            downloadUrl: $downloadUrl,
            version: $version,
            declarationFile: $declarationFile,
            requiresToolkit: $requiresToolkit,
            withheld: $withheld,
            system: !empty($entry['system']),
        );
    }

    /**
     * Normalize the `requires` declaration into separate theme + plugin lists.
     *
     * Two input shapes are accepted:
     *   - Structured: `['theme' => <themes>, 'plugin' => <plugins>]` (both optional).
     *   - Flat list:  `[['slug'=>..,'name'=>..], ...]` - treated as `plugin`
     *     requirements (the common case, kept ergonomic).
     *
     * A theme requirement detects by SLUG (the theme folder name / text-domain),
     * so a theme entry may be a bare string, a list of strings, or `{slug,name}`
     * objects. A plugin requirement is always `{slug,name}` (the wp.org slug).
     *
     * @param mixed $raw
     * @return array{theme:list<array{slug:string,name:string,logo:?string}>,plugin:list<array{slug:string,name:string,logo:?string}>}
     */
    private function normalizeRequires(string $slug, mixed $raw): array
    {
        $out = ['theme' => [], 'plugin' => []];
        if (!is_array($raw) || $raw === []) {
            return $out;
        }

        // Structured form is signalled by a 'theme' or 'plugin' string key; any
        // other array is a flat list of plugin requirements (back-compat-free
        // shorthand for the common case).
        $structured = array_key_exists('theme', $raw) || array_key_exists('plugin', $raw);
        $themeRaw   = $structured ? ($raw['theme'] ?? []) : [];
        $pluginRaw  = $structured ? ($raw['plugin'] ?? []) : $raw;

        $out['theme']  = $this->normalizeThemeRequires($slug, $themeRaw);
        $out['plugin'] = $this->normalizePluginRequires($slug, $pluginRaw);

        return $out;
    }

    /**
     * @param mixed $raw
     * @return list<array{slug:string,name:string,logo:?string,wporg:bool}>
     */
    private function normalizePluginRequires(string $slug, mixed $raw): array
    {
        if (!is_array($raw)) {
            return [];
        }

        $out = [];
        foreach ($raw as $dep) {
            if (!is_array($dep) || !isset($dep['slug'], $dep['name'])) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': every plugin 'requires' entry must have 'slug' and 'name'.")
                );
            }
            $depSlug = (string) $dep['slug'];
            // The wp.org plugin slug == its plugin folder name; the actual main
            // file is resolved at status time, so it can be named anything.
            if (!preg_match('/^[a-z0-9][a-z0-9_-]*$/', $depSlug)) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': requires.plugin slug '{$depSlug}' must be a wp.org plugin slug (/^[a-z0-9][a-z0-9_-]*$/).")
                );
            }
            $out[] = [
                'slug' => $depSlug,
                'name' => (string) $dep['name'],
                // Optional custom logo URL - overrides wp.org icon resolution.
                // Required for off-directory plugins (WPML) and built-ins that
                // ship a local logo asset.
                'logo' => $this->normalizeLogo($dep['logo'] ?? null),
                // Whether the plugin lives on WordPress.org. Default true (the
                // common case). Set false for commercial / off-directory plugins
                // (WPML): the framework then short-circuits the wp.org lookup that
                // WP core's Requires-Plugins resolver would otherwise 404 on.
                'wporg' => !array_key_exists('wporg', $dep) || (bool) $dep['wporg'],
            ];
        }
        return $out;
    }

    /**
     * Sanitize an optional `logo` URL on a requires entry.
     */
    private function normalizeLogo(mixed $raw): ?string
    {
        if (!is_string($raw) || $raw === '') {
            return null;
        }
        return function_exists('esc_url_raw') ? esc_url_raw($raw) : $raw;
    }

    /**
     * A theme requirement is matched by the theme SLUG (folder name / text-domain).
     * Accepts a bare slug string, a list of slug strings, or `{slug,name}` objects.
     *
     * @param mixed $raw
     * @return list<array{slug:string,name:string,logo:?string}>
     */
    private function normalizeThemeRequires(string $slug, mixed $raw): array
    {
        if (is_string($raw)) {
            $raw = $raw === '' ? [] : [$raw];
        }
        if (!is_array($raw)) {
            return [];
        }

        $out = [];
        foreach ($raw as $dep) {
            if (is_string($dep)) {
                $dep = ['slug' => $dep, 'name' => $dep];
            }
            if (!is_array($dep) || !isset($dep['slug'])) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': every theme 'requires' entry must be a slug string or have a 'slug'.")
                );
            }
            $depSlug = (string) $dep['slug'];
            // A theme slug is its directory name (stylesheet/template) or text-domain.
            if (!preg_match('/^[a-z0-9][a-z0-9_-]*$/', $depSlug)) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': requires.theme slug '{$depSlug}' must be a theme slug (/^[a-z0-9][a-z0-9_-]*$/).")
                );
            }
            $out[] = [
                'slug' => $depSlug,
                'name' => (string) ($dep['name'] ?? $depSlug),
                'logo' => $this->normalizeLogo($dep['logo'] ?? null),
            ];
        }
        return $out;
    }

    /**
     * @param mixed $raw
     * @return array{source:string,plugin_slug?:string,package?:string}|null
     */
    private function normalizeInstall(string $slug, string $type, mixed $raw): ?array
    {
        if ($type === IntegrationDescriptor::TYPE_BUILT_IN) {
            if ($raw !== null) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': 'install' is only valid for 'external' type.")
                );
            }
            return null;
        }

        // type === external from here on.
        if (!is_array($raw)) {
            throw new InvalidArgumentException(
                esc_html("Integration '{$slug}': external type requires an 'install' descriptor.")
            );
        }

        $source = isset($raw['source']) ? (string) $raw['source'] : '';
        if (!in_array($source, [IntegrationDescriptor::INSTALL_SOURCE_WP_ORG, IntegrationDescriptor::INSTALL_SOURCE_HUB], true)) {
            throw new InvalidArgumentException(
                esc_html("Integration '{$slug}': install.source must be 'wp_org' or 'hub'.")
            );
        }

        $out = ['source' => $source];

        if ($source === IntegrationDescriptor::INSTALL_SOURCE_WP_ORG) {
            if (empty($raw['plugin_slug']) || !is_string($raw['plugin_slug'])) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': install.plugin_slug is required for wp_org source.")
                );
            }
            $out['plugin_slug'] = sanitize_key($raw['plugin_slug']);
        } else {
            // hub
            if (empty($raw['package']) || !is_string($raw['package'])) {
                throw new InvalidArgumentException(
                    esc_html("Integration '{$slug}': install.package is required for hub source.")
                );
            }
            $out['package'] = (string) $raw['package'];
        }

        return $out;
    }
}
