<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Demo\Pack\PackImportService;

/**
 * Read-only readiness check, run against a resolved PACK before the import starts.
 *
 * ## What it checks
 *
 * Requirements come from the PACK (`required_plugins`, `required_integrations`), which is the only place they
 * actually live. On top of that it checks the things that make an import fail
 * halfway through and report success anyway:
 *
 *   - **Upload space.** Multisite enforces a per-site quota. Once it is hit, EVERY
 *     remaining image fails, each one swallowed as a per-item error - so the user
 *     gets a green "Import complete" on a demo with 200 missing images. Better to say
 *     "this demo needs 84 MB and you have 20 MB" before writing anything.
 *   - **Allowed mime types.** A multisite network's `upload_filetypes` is stricter
 *     than single-site. Same swallow-and-continue path.
 *   - **A writable uploads folder**, a filesystem that needs no FTP password (or the
 *     required plugins cannot be installed), an image editor for the theme's
 *     crops, and a PHP time limit long enough for one batch.
 *
 * There is deliberately NO max-upload-size check. `upload_max_filesize` and
 * multisite's `fileupload_maxk` limit what a browser uploads; a sideload is
 * neither a PHP upload nor run through `check_upload_size()` (hooked only on
 * `wp_handle_upload_prefilter`), so the warning named files that imported fine.
 *
 * Purely informational: it never installs, activates or writes anything. The
 * import's `requirements` step does that, following each row's `action`.
 */
final class PreflightService
{
    /**
     * @param array<string,mixed> $pack A resolved pack (schema 2).
     * @return array{
     *   ready: bool,
     *   plugins: list<array{slug:string,name:string,source:string,required:bool,status:string,installable:bool,action:string}>,
     *   integrations: list<array{slug:string,name:string,status:string,action:string}>,
     *   missing: int,
     *   environment: list<array{id:string,level:string,message:string}>
     * }
     */
    public function check(array $pack): array
    {
        $plugins      = $this->checkPlugins($pack);
        $integrations = $this->checkIntegrations($pack);
        $missing      = count(array_filter(
            $plugins,
            static fn(array $p): bool => $p['required'] && $p['status'] !== 'active'
        )) + count(array_filter(
            $integrations,
            static fn(array $i): bool => $i['status'] !== 'active'
        ));

        $environment = array_merge(
            $this->checkUploadSpace($pack),
            $this->checkMimeTypes($pack),
            $this->checkUploadsWritable($pack),
            $this->checkFilesystem($pack),
            $this->checkImageEditor($pack),
            $this->checkTimeLimit(),
            $this->checkTheme($pack),
        );

        $blocked = array_filter($environment, static fn(array $e): bool => $e['level'] === 'error');

        return [
            'ready'       => $missing === 0 && $blocked === [],
            'plugins'      => $plugins,
            'integrations' => $integrations,
            'missing'      => $missing,
            'environment' => array_values($environment),
        ];
    }

    // -------------------------------------------------------------------------
    // Plugin requirements (declared by the pack)
    // -------------------------------------------------------------------------

    /**
     * @param  array<string,mixed> $pack
     * @return list<array{slug:string,name:string,source:string,required:bool,status:string,installable:bool,action:string}>
     */
    private function checkPlugins(array $pack): array
    {
        $required = (array) ($pack['required_plugins'] ?? []);
        if ($required === []) {
            return [];
        }

        $installed = function_exists('get_plugins') ? get_plugins() : [];

        // On multisite, `install_plugins` is stripped from every role including site
        // Administrator - only a Super Admin holds it. Offering an install button that
        // is guaranteed to 403 is worse than offering none.
        $canInstall = function_exists('current_user_can') && current_user_can('install_plugins');

        $plugins = [];
        foreach ($required as $entry) {
            $row = $this->normalizeEntry($entry);
            if ($row === null) {
                continue;
            }

            $file = $this->findPluginFile($row['slug'], $installed);

            $status = match (true) {
                $file === null => 'not_installed',
                function_exists('is_plugin_active') && is_plugin_active($file) => 'active',
                default => 'inactive',
            };

            // Only a wordpress.org slug can be fetched. `external` is a premium
            // download and `companion` is the theme's own Pro plugin - neither has
            // an install source this site can reach, so offering to install one
            // ends in a 404 the user reads as our failure.
            $fromDirectory = $row['source'] === 'wordpress.org';

            $plugins[] = [
                'slug'        => $row['slug'],
                'name'        => $row['name'],
                'source'      => $row['source'],
                'required'    => $row['required'],
                'status'      => $status,
                'installable' => $canInstall && $fromDirectory && $status === 'not_installed',
                // What the import's requirements step will do with it: nothing, bring
                // it up on its own, or leave it to the user (a premium plugin, or a
                // network where only a Super Admin may install).
                'action'      => match (true) {
                    $status === 'active'          => 'none',
                    $status === 'inactive'        => 'install',
                    $fromDirectory && $canInstall => 'install',
                    default                       => 'manual',
                },
            ];
        }

        return $plugins;
    }

    /**
     * The pack's required integrations with their state on this site, read through
     * the Integrations module when it is present (this module must not depend on
     * it). One this site cannot get (`action` = manual) is left out.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{slug:string,name:string,thumbnail:?string,requires:list<array{slug:string,name:string,status:string}>,status:string,action:string}>
     */
    private function checkIntegrations(array $pack): array
    {
        // An integration this site cannot get never holds the import up: it is
        // left out here and skipped by the import (unavailableIntegrations()).
        return array_values(array_filter(
            $this->integrationRows($pack),
            static fn(array $row): bool => $row['action'] !== 'manual',
        ));
    }

    /**
     * Slugs of the pack's integrations this site cannot install or turn on - the
     * import skips them silently, the way it skips one the user unticked.
     *
     * @param  array<string,mixed> $pack
     * @return list<string>
     */
    public function unavailableIntegrations(array $pack): array
    {
        return array_values(array_map(
            static fn(array $row): string => $row['slug'],
            array_filter($this->integrationRows($pack), static fn(array $row): bool => $row['action'] === 'manual'),
        ));
    }

    /**
     * @param  array<string,mixed> $pack
     * @return list<array{slug:string,name:string,thumbnail:?string,requires:list<array{slug:string,name:string,status:string}>,status:string,action:string}>
     */
    private function integrationRows(array $pack): array
    {
        $required = (array) ($pack['required_integrations'] ?? []);
        if ($required === []) {
            return [];
        }

        $known = function_exists('apply_filters') ? apply_filters('jkd-toolkit/demo_import/integrations', []) : [];
        $known = is_array($known) ? $known : [];

        $rows = [];
        foreach ($required as $entry) {
            $row = $this->normalizeEntry($entry);
            if ($row === null) {
                continue;
            }

            $known_row = is_array($known[$row['slug']] ?? null) ? $known[$row['slug']] : [];
            $status    = (string) ($known_row['state'] ?? 'unknown');
            $thumbnail = is_string($known_row['thumbnail'] ?? null) && $known_row['thumbnail'] !== ''
                ? $known_row['thumbnail']
                : null;

            $rows[$row['slug']] = [
                'slug'      => $row['slug'],
                'name'      => $row['name'],
                'thumbnail' => $thumbnail,
                // The plugins this integration needs, as THIS site sees them. The
                // requirements step installs them along with it, so the modal can
                // list them under it instead of leaving the user to discover at
                // activation time that one was never there.
                'requires'  => array_values(array_map(
                    static fn(array $dep): array => [
                        'slug'   => (string) ($dep['slug'] ?? ''),
                        'name'   => (string) ($dep['name'] ?? ''),
                        'status' => (string) ($dep['status'] ?? 'missing'),
                    ],
                    is_array($known_row['requires'] ?? null)
                        ? array_filter($known_row['requires'], 'is_array')
                        : [],
                )),
                'status'    => $status,
                // `unknown` only means "not available" when the Integrations module
                // answered; without it nothing can be told, so the import tries.
                'action'    => match (true) {
                    $status === 'active'                                        => 'none',
                    in_array($status, ['gated', 'toolkit_outdated', 'unsupported'], true),
                    $status === 'unknown' && $known !== []                      => 'manual',
                    default                                                     => 'install',
                },
            ];
        }

        return array_values($rows);
    }

    /**
     * @param  mixed $entry
     * @return array{slug:string,name:string,required:bool,source:string}|null
     */
    private function normalizeEntry(mixed $entry): ?array
    {
        if (is_string($entry)) {
            $slug = trim($entry);
            return $slug === '' ? null : ['slug' => $slug, 'name' => $slug, 'required' => true, 'source' => 'wordpress.org'];
        }

        if (is_array($entry)) {
            $slug = trim((string) ($entry['slug'] ?? ''));
            if ($slug === '') {
                return null;
            }

            return [
                'slug'     => $slug,
                'name'     => (string) ($entry['name'] ?? $slug),
                'required' => array_key_exists('required', $entry) ? (bool) $entry['required'] : true,
                'source'   => in_array($entry['source'] ?? '', ['external', 'companion'], true)
                    ? (string) $entry['source']
                    : 'wordpress.org',
            ];
        }

        return null;
    }

    /** @param array<string,array<string,mixed>> $installed */
    private function findPluginFile(string $slug, array $installed): ?string
    {
        $prefix = $slug . '/';
        foreach (array_keys($installed) as $file) {
            $file = (string) $file;
            if (str_starts_with($file, $prefix)) {
                return $file;
            }
            if (!str_contains($file, '/') && basename($file, '.php') === $slug) {
                return $file;
            }
        }

        return null;
    }

    // -------------------------------------------------------------------------
    // Environment
    // -------------------------------------------------------------------------

    /**
     * Does the site have room for this demo's media?
     *
     * Only meaningful on multisite (single-site WordPress has no quota concept).
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkUploadSpace(array $pack): array
    {
        if (!function_exists('is_multisite') || !is_multisite()) {
            return [];
        }
        if (get_site_option('upload_space_check_disabled')) {
            return [];
        }
        if (!function_exists('get_upload_space_available')) {
            return [];
        }

        $needed = $this->totalMediaBytes($pack);
        if ($needed === 0) {
            return [];
        }

        $available = (int) get_upload_space_available();
        if ($available >= $needed) {
            return [];
        }

        return [[
            'id'      => 'upload_space',
            'level'   => 'error',
            'message' => sprintf(
                /* translators: 1: space the demo needs, 2: space available. */
                __('This demo needs %1$s of media, but only %2$s of upload space is left on this site. Ask a network administrator to raise the quota.', 'jkd-toolkit'),
                size_format($needed),
                size_format(max(0, $available)),
            ),
        ]];
    }

    /**
     * Will the network let these file types through?
     *
     * A multisite network's allowlist is narrower than single-site, and the
     * importer's per-item error handling means every blocked file is skipped in
     * silence.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkMimeTypes(array $pack): array
    {
        if (!function_exists('get_allowed_mime_types')) {
            return [];
        }

        $allowed = array_values((array) get_allowed_mime_types());
        if ($allowed === []) {
            return [];
        }

        // The importer allows SVG through itself, for the length of one sideload
        // (see SvgSupport), so the site's own allowlist does not decide this one.
        if (SvgSupport::enabled()) {
            $allowed[] = 'image/svg+xml';
        }

        $blocked = [];
        foreach ((array) ($pack['media'] ?? []) as $item) {
            $mime = is_array($item) ? (string) ($item['mime_type'] ?? '') : '';
            if ($mime !== '' && !in_array($mime, $allowed, true)) {
                $blocked[$mime] = ($blocked[$mime] ?? 0) + 1;
            }
        }

        if ($blocked === []) {
            return [];
        }

        return [[
            'id'      => 'mime_types',
            'level'   => 'warning',
            'message' => sprintf(
                /* translators: 1: count of files, 2: comma-separated mime types. */
                __('%1$d media file(s) will be skipped: this site does not allow %2$s.', 'jkd-toolkit'),
                array_sum($blocked),
                implode(', ', array_keys($blocked)),
            ),
        ]];
    }

    /**
     * Can WordPress write into the uploads folder at all? When it cannot, every
     * image fails, one at a time.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkUploadsWritable(array $pack): array
    {
        if (empty($pack['media']) || !function_exists('wp_upload_dir')) {
            return [];
        }

        $uploads = wp_upload_dir();
        if (empty($uploads['error'])) {
            return [];
        }

        return [[
            'id'      => 'uploads_writable',
            'level'   => 'error',
            'message' => __('WordPress cannot save files to the uploads folder, so no image can be imported. Ask your host to make it writable.', 'jkd-toolkit'),
        ]];
    }

    /**
     * Installing a required plugin goes through the WordPress filesystem layer,
     * and on a host where that asks for FTP details there is no form to ask on.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkFilesystem(array $pack): array
    {
        if (empty($pack['required_plugins']) && empty($pack['required_integrations'])) {
            return [];
        }
        if (!function_exists('get_filesystem_method') && defined('ABSPATH')) {
            require_once ABSPATH . 'wp-admin/includes/file.php';
        }
        if (!function_exists('get_filesystem_method') || get_filesystem_method() === 'direct') {
            return [];
        }

        return [[
            'id'      => 'filesystem',
            'level'   => 'warning',
            'message' => __('This site asks for FTP details to install plugins, so the import cannot install the ones this demo needs. Install them from the Plugins screen first.', 'jkd-toolkit'),
        ]];
    }

    /**
     * Without an image editor WordPress keeps only the original of each image, and
     * the theme's cropped sizes are never made.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkImageEditor(array $pack): array
    {
        if (empty($pack['media']) || !function_exists('wp_image_editor_supports')) {
            return [];
        }
        if (wp_image_editor_supports(['mime_type' => 'image/jpeg'])) {
            return [];
        }

        return [[
            'id'      => 'image_editor',
            'level'   => 'warning',
            'message' => __('This server cannot resize images, so images import at full size only. Ask your host to enable the GD or Imagick PHP extension.', 'jkd-toolkit'),
        ]];
    }

    /**
     * A batch yields after about 20 seconds, then finishes the item it is on - a
     * download alone can take a minute. Under 30 seconds the host stops requests
     * mid-item.
     *
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkTimeLimit(): array
    {
        $limit = (int) ini_get('max_execution_time');
        if ($limit <= 0 || $limit >= 30) {
            return [];
        }

        return [[
            'id'      => 'time_limit',
            'level'   => 'warning',
            'message' => sprintf(
                /* translators: %d: seconds. */
                __('The server stops each request after %d seconds, which can cut the import short. Ask your host to raise the PHP time limit to 60 seconds or more.', 'jkd-toolkit'),
                $limit,
            ),
        ]];
    }

    /**
     * Templates and Styles only render under the theme they were made for. The import
     * binds them to the running theme, so under another theme they arrive and never
     * show. A child theme of the demo's theme runs them, hence the parent comparison.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkTheme(array $pack): array
    {
        $template = (string) ($pack['site']['template'] ?? '');
        if ($template === '' || !function_exists('get_template') || $template === get_template()) {
            return [];
        }
        foreach ((array) ($pack['content'] ?? []) as $entry) {
            if (is_array($entry) && in_array($entry['post_type'] ?? '', PackImportService::THEME_TYPES, true)) {
                return [[
                    'id'      => 'theme',
                    'level'   => 'warning',
                    'message' => __('This demo was made for another theme. Its templates and styles will not show with your current theme.', 'jkd-toolkit'),
                ]];
            }
        }

        return [];
    }

    /** @param array<string,mixed> $pack */
    private function totalMediaBytes(array $pack): int
    {
        $total = 0;
        foreach ((array) ($pack['media'] ?? []) as $item) {
            if (is_array($item)) {
                $total += (int) ($item['filesize'] ?? 0);
            }
        }

        return $total;
    }
}
