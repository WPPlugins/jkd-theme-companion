<?php

declare(strict_types=1);

namespace JkdToolkit;

/**
 * Public theme/plugin-facing facade for the Integrations module.
 *
 * Ships with the Integrations module, so the class exists exactly when that
 * module is present - an external integration plugin self-registers from its own
 * bootstrap without touching the container.
 *
 * {@see self::register()} also registers the plugin's `templates/` folder with
 * {@see Templates}: the integration prints a template with
 * `Templates::render('<plugin folder>', 'path/file.php', $args)`, and a child
 * theme overrides it from `<child>/<plugin folder>/path/file.php`.
 */
final class Integrations
{
    /**
     * Register an EXTERNAL integration straight from a plugin's own header
     * comment block. The integration's name / slug / short description are read
     * from the plugin file's metadata (the native WordPress plugin header), so a
     * product plugin declares them once, in one place.
     *
     * Recognised headers:
     *   Plugin Name            -> name
     *   Description            -> description
     *   Version                -> version  (the integration's own version, read natively)
     *   JkdToolkit Integration -> the declaration that proves this plugin is a
     *                             registered integration; its value is the slug it
     *                             claims. Without it the integration is flagged
     *                             INVALID in the UI. Also used as a slug fallback.
     *   Integration Slug       -> slug     (falls back to the declaration, then folder)
     *   Integration Color      -> color    (Tailwind hue; defaults to "gray")
     *   Requires JkdToolkit    -> requires_toolkit - the MINIMUM framework version
     *                             this build works against. An integration is built
     *                             on framework APIs, so an update built against a
     *                             newer framework reaching a site on an older one
     *                             breaks it; declaring the floor lets the framework
     *                             withhold that update instead.
     *
     * The thumbnail is resolved through the per-integration filter
     * `jkd-toolkit/integrations/thumbnail/{slug}` (or the `thumbnail` arg); for
     * Hub-served integrations the Pro layer overlays the locally-cached Hub image.
     *
     * Registration is unconditional - the integration is just declared. Whether
     * it surfaces as a Hub integration or an "offline" one is derived later: if
     * its slug is in the Hub-cached catalogue it gets the install/update flow,
     * otherwise it is treated as offline (a locally-managed toggle). This lets a
     * theme develop + ship an integration locally before it exists on the Hub.
     *
     * The integration version is detected natively from the plugin's `Version`
     * header (overridable via the `version` arg); the Hub-reported latest version
     * is overlaid later by the Pro update layer.
     *
     * This registration is LOCAL, so it OWNS the integration's presentation: the
     * name, description, thumbnail and colour declared here are what the user
     * sees, whether or not the Hub catalogue also lists this slug. The Hub owns
     * only distribution (the install package, licensing, the latest version). It
     * fills a presentation field only when this declaration leaves it empty.
     *
     * @param string $pluginFile Absolute path to the plugin's main file (__FILE__).
     * @param array{
     *     detect?: \Closure,
     *     slug?: string,
     *     name?: string,
     *     description?: string,
     *     version?: string,
     *     requires_toolkit?: string,
     *     color?: string,
     *     thumbnail?: string,
     *     type?: string,
     *     requires?: array{theme?: string|list<string|array{slug:string,name:string}>, plugin?: list<array{slug:string,name:string}>}|list<array{slug:string,name:string}>,
     *     guidelines_url?: string,
     *     install?: array{source:string,plugin_slug?:string,package?:string}
     * } $args
     */
    public static function register(string $pluginFile, array $args = []): void
    {
        if (!function_exists('add_filter')) {
            return;
        }

        // Every file in the plugin's templates/ folder, overridable from
        // <child>/<plugin folder>/ and printed with Templates::render().
        $templates = dirname($pluginFile) . '/templates';
        if (is_dir($templates)) {
            Templates::register(basename(dirname($pluginFile)), $templates, null, (string) ($args['name'] ?? ''));
        }

        add_filter(
            'jkd-toolkit/integrations/register',
            static function (array $entries) use ($pluginFile, $args): array {
                $header = ['Name' => '', 'Description' => '', 'Version' => '', 'Declaration' => '', 'Slug' => '', 'Color' => ''];
                if (function_exists('get_file_data') && is_readable($pluginFile)) {
                    $header = get_file_data($pluginFile, [
                        'Name'        => 'Plugin Name',
                        'Description' => 'Description',
                        'Version'     => 'Version',
                        // The declaration that proves the plugin is a registered
                        // integration; its value is the slug it claims to be.
                        'Declaration' => \JkdToolkit\Modules\Integrations\IntegrationVerifier::DECLARATION_HEADER,
                        'Slug'        => 'Integration Slug',
                        'Color'       => 'Integration Color',
                        // The framework version this build of the integration was
                        // written against. Read like WP's own `Requires at least`,
                        // and for the same reason: an update built on newer APIs
                        // reaching an older framework breaks the site.
                        'RequiresToolkit' => 'Requires JkdToolkit',
                    ]);
                }

                // Slug resolution: explicit arg, then the dedicated slug header,
                // then the declaration header (it carries the slug), then folder.
                $slug = (string) (
                    $args['slug']
                    ?? ($header['Slug'] !== '' ? $header['Slug'] : null)
                    ?? ($header['Declaration'] !== '' ? $header['Declaration'] : null)
                    ?? basename(dirname($pluginFile))
                );
                $slug = function_exists('sanitize_key') ? sanitize_key($slug) : strtolower($slug);
                if ($slug === '') {
                    return $entries;
                }

                $thumbnail = $args['thumbnail'] ?? null;
                if ($thumbnail === null && function_exists('apply_filters')) {
                    $thumbnail = apply_filters("jkd-toolkit/integrations/thumbnail/{$slug}", null);
                }

                // Version is detected natively from the plugin header so the
                // integration carries its own current version even before the Hub
                // knows about it; callers may override it explicitly.
                $version = $args['version'] ?? ($header['Version'] !== '' ? $header['Version'] : null);

                $type = (string) ($args['type'] ?? 'external');

                $requiresToolkit = $args['requires_toolkit']
                    ?? ($header['RequiresToolkit'] !== '' ? $header['RequiresToolkit'] : null);

                $entry = [
                    'slug'           => $slug,
                    'name'           => (string) ($args['name'] ?? $header['Name'] ?? $slug),
                    'description'    => (string) ($args['description'] ?? $header['Description'] ?? ''),
                    // The plugin's OWN, untranslated `Plugin Name`. Not for display -
                    // it is the string the Hub catalogue entry for this slug is
                    // supposed to match, and comparing it (rather than the possibly
                    // translated display name) is what lets the Pro overlay flag a
                    // real rename without false-positiving on every localized site.
                    'identity_name'  => is_string($header['Name'] ?? null) ? $header['Name'] : '',
                    'version'        => is_string($version) && $version !== '' ? $version : null,
                    'requires_toolkit' => is_string($requiresToolkit) && $requiresToolkit !== '' ? $requiresToolkit : null,
                    'color'          => (string) ($args['color'] ?? ($header['Color'] !== '' ? $header['Color'] : 'gray')),
                    'type'           => $type,
                    // The registering plugin is loaded, so its runtime is present.
                    // Callers override with a sharper signal when they have one.
                    'detect'         => $args['detect'] ?? static fn(): bool => true,
                    'requires'       => $args['requires'] ?? [],
                    'guidelines_url' => $args['guidelines_url'] ?? null,
                    'thumbnail'      => is_string($thumbnail) ? $thumbnail : null,
                    // The module verifies the declaration header against this file.
                    'declaration_file' => $pluginFile,
                ];

                // External integrations declare a Hub package (the slug by
                // default). The Hub catalogue, when it lists the slug, drives the
                // install/update flow; until then getStatus() surfaces it offline.
                if ($type === 'external') {
                    $entry['install'] = $args['install'] ?? ['source' => 'hub', 'package' => $slug];
                }

                $entries[] = $entry;

                return $entries;
            },
            20,
        );
    }

    /**
     * Register an integration that IS a free wordpress.org-hosted plugin, declared
     * by the consumer (theme) - the plugin need NOT be installed yet. Unlike
     * register(), this takes no plugin file: the integration is installable from
     * the wp.org repository by slug (`install.source = wp_org`), so it can be
     * installed even in JKD Theme Companion (Lite). Hub catalogue integrations, by
     * contrast, are gated and install only through the Pro authorized layer.
     *
     * @param string $slug The integration slug (also the wp.org plugin slug unless
     *                     `plugin_slug` is given). Matches /^[a-z][a-z0-9_-]*$/.
     * @param array{
     *     name?: string,
     *     description?: string,
     *     color?: string,
     *     version?: string,
     *     thumbnail?: string,
     *     plugin_slug?: string,
     *     detect?: \Closure,
     *     requires?: array{theme?: string|list<string|array{slug:string,name:string}>, plugin?: list<array{slug:string,name:string}>}|list<array{slug:string,name:string}>,
     *     guidelines_url?: string,
     *     requires_toolkit?: string
     * } $args
     */
    public static function registerWpPlugin(string $slug, array $args = []): void
    {
        if (!function_exists('add_filter')) {
            return;
        }

        add_filter(
            'jkd-toolkit/integrations/register',
            static function (array $entries) use ($slug, $args): array {
                $slug = function_exists('sanitize_key') ? sanitize_key($slug) : strtolower($slug);
                if ($slug === '') {
                    return $entries;
                }

                $pluginSlug = isset($args['plugin_slug']) && is_string($args['plugin_slug']) && $args['plugin_slug'] !== ''
                    ? $args['plugin_slug']
                    : $slug;

                $thumbnail = $args['thumbnail'] ?? null;
                if ($thumbnail === null && function_exists('apply_filters')) {
                    $thumbnail = apply_filters("jkd-toolkit/integrations/thumbnail/{$slug}", null);
                }

                $version         = $args['version'] ?? null;
                $requiresToolkit = $args['requires_toolkit'] ?? null;

                $entries[] = [
                    'slug'           => $slug,
                    'name'           => (string) ($args['name'] ?? $slug),
                    'description'    => (string) ($args['description'] ?? ''),
                    'color'          => (string) ($args['color'] ?? 'gray'),
                    'type'           => 'external',
                    // A wp.org-plugin integration is "active" when a plugin whose
                    // folder == its slug is active. The main-file name can be
                    // anything, so we resolve it from the folder rather than
                    // assuming `<slug>/<slug>.php`. Callers may still pass a
                    // sharper class_exists() closure.
                    'detect'         => $args['detect'] ?? static function () use ($pluginSlug): bool {
                        if (!function_exists('get_plugins') && defined('ABSPATH')) {
                            require_once ABSPATH . 'wp-admin/includes/plugin.php';
                        }
                        if (!function_exists('get_plugins') || !function_exists('is_plugin_active')) {
                            return false;
                        }
                        foreach (array_keys(get_plugins()) as $pluginFile) {
                            if (strtok($pluginFile, '/') === $pluginSlug) {
                                return is_plugin_active($pluginFile);
                            }
                        }
                        return false;
                    },
                    'requires'       => $args['requires'] ?? [],
                    'guidelines_url' => $args['guidelines_url'] ?? null,
                    'thumbnail'      => is_string($thumbnail) ? $thumbnail : null,
                    'version'        => is_string($version) && $version !== '' ? $version : null,
                    'requires_toolkit' => is_string($requiresToolkit) && $requiresToolkit !== '' ? $requiresToolkit : null,
                    'install'        => ['source' => 'wp_org', 'plugin_slug' => $pluginSlug],
                ];

                return $entries;
            },
            20,
        );
    }
}
