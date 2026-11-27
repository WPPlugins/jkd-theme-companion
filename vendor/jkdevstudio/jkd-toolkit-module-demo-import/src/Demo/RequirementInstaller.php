<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Modules\PluginInstaller\PluginInstaller;

/**
 * Install + activate the wordpress.org plugins a pack declares as required.
 *
 * A demo built on a page builder imports into a site that renders none of its
 * pages, and a pack's taxonomies belong to plugins that must be active BEFORE
 * the terms are written - `wp_insert_term` on an unregistered taxonomy is
 * skipped outright. So this runs ahead of the import, from the modal's
 * requirements step and from `wp jkd-toolkit demo requirements --install` alike;
 * both call the same method rather than each carrying its own upgrader dance.
 *
 * Capability checks belong to the CALLER: the import's requirements step checks
 * `install_plugins` / `activate_plugins` for the current user, while WP-CLI
 * runs as the site owner by definition.
 */
final class RequirementInstaller
{
    public function __construct(private readonly ?PluginInstaller $installer = null) {}

    /** Whether this build can install a plugin at all. */
    public function isAvailable(): bool
    {
        return $this->installer !== null;
    }

    /**
     * Bring one plugin to active, installing it from wordpress.org when it is
     * missing. Returns the plugin's status and the reason it is not active.
     *
     * @return array{slug: string, status: string, error: ?string}
     */
    public function activate(string $slug): array
    {
        $slug = sanitize_key($slug);
        if ($slug === '' || $this->installer === null) {
            return ['slug' => $slug, 'status' => 'not_installed', 'error' => __('No installer is available on this site.', 'jkd-toolkit')];
        }

        $file = $this->pluginFile($slug);

        if ($file === null) {
            $result = $this->installer->installFromSlug($slug, 'demo_requirement_' . $slug);
            if (!$result['success']) {
                return ['slug' => $slug, 'status' => 'not_installed', 'error' => (string) ($result['error'] ?? __('Install failed.', 'jkd-toolkit'))];
            }
            $file = (string) $result['plugin_file'];
        }

        $error = $this->installer->activate($file);

        return [
            'slug'   => $slug,
            'status' => $error === null ? 'active' : 'inactive',
            'error'  => $error,
        ];
    }

    /** The `dir/file.php` of an installed plugin for a wordpress.org slug, or null. */
    public function pluginFile(string $slug): ?string
    {
        if (!function_exists('get_plugins')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }

        foreach (array_keys(get_plugins()) as $file) {
            if (dirname((string) $file) === $slug || (string) $file === $slug . '.php') {
                return (string) $file;
            }
        }

        return null;
    }
}
