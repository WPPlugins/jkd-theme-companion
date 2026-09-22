<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * Read-only readiness check, run against a resolved PACK before the import starts.
 *
 * ## Why this was rewritten
 *
 * The previous version was dead code that looked alive. `findDemo()` read
 * `config->get('demos')`, which `ConfigManager` defaults to `[]` and which no theme
 * declares any more (demos are Hub-served), so it answered "Demo not found" for every
 * real demo. Its `whitelistSlugs()` returned `[]`, so `installable` was always false.
 * The dependency gate did nothing at all, silently.
 *
 * ## What it checks now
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
 *   - **Max upload size.** Multisite adds `fileupload_maxk` (default 1500 KB), so a
 *     2 MB hero image fails on a stock network.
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
            $this->checkMaxUploadSize($pack),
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
     * @return list<array{slug:string,name:string,required:bool,status:string,installable:bool}>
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
     * it). An integration this site does not know is left to the user.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{slug:string,name:string,thumbnail:?string,requires:list<array{slug:string,name:string,status:string}>,status:string,action:string}>
     */
    private function checkIntegrations(array $pack): array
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
                'action'    => match ($status) {
                    'active'                               => 'none',
                    'unknown', 'gated', 'toolkit_outdated' => 'manual',
                    default                                => 'install',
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
     * Is any single file over the per-upload ceiling? Multisite adds
     * `fileupload_maxk`, whose stock value is 1500 KB - small enough that a normal
     * hero image fails.
     *
     * @param  array<string,mixed> $pack
     * @return list<array{id:string,level:string,message:string}>
     */
    private function checkMaxUploadSize(array $pack): array
    {
        if (!function_exists('wp_max_upload_size')) {
            return [];
        }

        $max = (int) wp_max_upload_size();
        if ($max <= 0) {
            return [];
        }

        $oversized = 0;
        $largest   = 0;
        foreach ((array) ($pack['media'] ?? []) as $item) {
            $size = is_array($item) ? (int) ($item['filesize'] ?? 0) : 0;
            if ($size > $max) {
                $oversized++;
                $largest = max($largest, $size);
            }
        }

        if ($oversized === 0) {
            return [];
        }

        return [[
            'id'      => 'max_upload_size',
            'level'   => 'warning',
            'message' => sprintf(
                /* translators: 1: count of files, 2: largest file size, 3: the site's upload limit. */
                __('%1$d media file(s) exceed this site\'s upload limit and will be skipped (largest is %2$s, limit is %3$s).', 'jkd-toolkit'),
                $oversized,
                size_format($largest),
                size_format($max),
            ),
        ]];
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
