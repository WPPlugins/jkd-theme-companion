<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;

/**
 * Info / Status payload assembler - BASE tier.
 *
 * Builds the core diagnostic blocks (Environment, PHP limits) from cheap,
 * timing-safe probes, then runs the keyed block map through the
 * `jkd-toolkit/info/blocks` filter so any module - base or Pro - can append or
 * override blocks WITHOUT a frontend change (the SPA renders the block list
 * generically). The future AI / MCP Pro modules will override their status rows
 * through this same filter.
 *
 * The limits cover what a support agent needs to debug a theme or a stalled
 * demo import (memory, execution time, upload caps).
 *
 * Block shape: ['id', 'label', 'rows' => [['label','value','status'?]]] where
 * `status` in ok|warning|inactive drives a colored badge in the UI.
 */
class InfoService
{
    private const KB = 1024;
    private const MB = 1048576;

    public function __construct(
        private readonly ConfigManager $config,
    ) {}

    /**
     * @return array{blocks: list<array<string, mixed>>}
     */
    public function get(): array
    {
        $blocks = [
            'environment' => [
                'id'    => 'environment',
                'label' => __('Theme & WordPress', 'jkd-toolkit'),
                'rows'  => [
                    ['label' => __('Theme', 'jkd-toolkit'),             'value' => $this->themeName()],
                    ['label' => __('Theme version', 'jkd-toolkit'),     'value' => $this->themeVersion()],
                    [
                        'label'   => __('Toolkit version', 'jkd-toolkit'),
                        'value'   => $this->displayVersion(\JkdToolkit\Runtime::version()),
                        'tooltip' => __('Runs this theme\'s extra features like theme options, demo import, and integrations. It updates on its own, separately from the theme.', 'jkd-toolkit'),
                    ],
                    ['label' => __('WordPress version', 'jkd-toolkit'), 'value' => (string) get_bloginfo('version')],
                    ['label' => __('Multisite', 'jkd-toolkit'),         'value' => is_multisite() ? __('Yes', 'jkd-toolkit') : __('No', 'jkd-toolkit')],
                ],
            ],
            'server' => [
                'id'    => 'server',
                'label' => __('Server', 'jkd-toolkit'),
                'rows'  => [
                    $this->phpVersionRow(),
                    $this->extensionsRow(),
                    ['label' => __('Database', 'jkd-toolkit'),          'value' => $this->dbVersion()],
                    ['label' => __('Web server', 'jkd-toolkit'),        'value' => $this->serverSoftware()],
                    $this->httpsRow(),
                    $this->uploadsWritableRow(),
                    [
                        'label'   => __('Debug mode', 'jkd-toolkit'),
                        'value'   => $this->debugValue(),
                        'tooltip' => __("Whether WordPress's WP_DEBUG developer logging is turned on.", 'jkd-toolkit'),
                    ],
                ],
            ],
            'php_limits' => [
                'id'    => 'php_limits',
                'label' => __('PHP limits', 'jkd-toolkit'),
                'rows'  => [
                    $this->limitRow(__('PHP memory limit', 'jkd-toolkit'),    'memory_limit',        128 * self::MB, __('Maximum RAM a single PHP request may use. A low value can stall imports or media processing.', 'jkd-toolkit')),
                    [
                        'label'   => __('WP memory limit', 'jkd-toolkit'),
                        'value'   => $this->wpConst('WP_MEMORY_LIMIT'),
                        'tooltip' => __("WordPress's own memory ceiling for admin requests, applied on top of the PHP limit.", 'jkd-toolkit'),
                    ],
                    $this->limitRow(__('Max execution time (s)', 'jkd-toolkit'), 'max_execution_time', 30, __('How long a single PHP request may run before the server aborts it.', 'jkd-toolkit')),
                    $this->limitRow(__('Max input vars', 'jkd-toolkit'),        'max_input_vars',      1000, __('How many fields one request may submit - large option pages can exceed a low limit.', 'jkd-toolkit')),
                    $this->limitRow(__('POST max size', 'jkd-toolkit'),        'post_max_size',        32 * self::MB, __('Largest amount of data, including uploads, one request may send to the server.', 'jkd-toolkit')),
                    $this->limitRow(__('Upload max filesize', 'jkd-toolkit'),  'upload_max_filesize',  32 * self::MB, __('Largest single file you can upload to the Media Library.', 'jkd-toolkit')),
                ],
            ],
        ];

        $filtered = function_exists('apply_filters')
            ? apply_filters('jkd-toolkit/info/blocks', $blocks)
            : $blocks;

        if (!is_array($filtered)) {
            $filtered = $blocks;
        }

        // Keep only well-formed blocks, then hand the SPA a plain list.
        $list = [];
        foreach ($filtered as $block) {
            if (is_array($block) && isset($block['id'], $block['label']) && isset($block['rows']) && is_array($block['rows'])) {
                $list[] = $block;
            }
        }

        return ['blocks' => $list];
    }

    private function themeName(): string
    {
        $name = (string) $this->config->get('name', '');
        return $name !== '' ? $name : (string) wp_get_theme()->get('Name');
    }

    private function themeVersion(): string
    {
        return (string) wp_get_theme()->get('Version');
    }

    /**
     * Trim a trailing ".0" patch segment for display only (1.0.0 -> 1.0,
     * 1.2.0 -> 1.2), keeping at least major.minor. The internal semver is
     * untouched - update checks still compare the full version string.
     */
    private function displayVersion(string $version): string
    {
        $parts = explode('.', trim($version));
        while (count($parts) > 2 && end($parts) === '0') {
            array_pop($parts);
        }
        return implode('.', $parts);
    }

    private function serverSoftware(): string
    {
        if (!isset($_SERVER['SERVER_SOFTWARE'])) {
            return __('Unknown', 'jkd-toolkit');
        }
        $server = sanitize_text_field(wp_unslash($_SERVER['SERVER_SOFTWARE']));
        return $server !== '' ? $server : __('Unknown', 'jkd-toolkit');
    }

    private function dbVersion(): string
    {
        global $wpdb;
        if ($wpdb instanceof \wpdb) {
            $info = method_exists($wpdb, 'db_server_info') ? (string) $wpdb->db_server_info() : '';
            if ($info !== '') {
                return $info;
            }
            $version = (string) $wpdb->db_version();
            if ($version !== '') {
                return $version;
            }
        }
        return __('Unknown', 'jkd-toolkit');
    }

    /**
     * @return array<string, string>
     */
    private function phpVersionRow(): array
    {
        $ok = version_compare(PHP_VERSION, '8.1', '>=');
        return [
            'label'  => __('PHP version', 'jkd-toolkit'),
            'value'  => PHP_VERSION,
            'status' => $ok ? 'ok' : 'warning',
        ];
    }

    /**
     * PHP extensions demo import + media handling depend on. Reports the missing
     * ones (warning) or "All present" (ok) so support can spot a host that will
     * choke on a pack/media import before the customer hits it.
     *
     * @return array<string, string>
     */
    private function extensionsRow(): array
    {
        $needed  = ['curl', 'mbstring', 'gd', 'zip', 'fileinfo', 'dom', 'simplexml'];
        $missing = array_values(array_filter($needed, static fn($e) => !extension_loaded($e)));

        return [
            'label'  => __('PHP extensions', 'jkd-toolkit'),
            'value'  => $missing === []
                ? __('All present', 'jkd-toolkit')
                /* translators: %s: comma-separated list of missing PHP extensions */
                : sprintf(__('Missing: %s', 'jkd-toolkit'), implode(', ', $missing)),
            'status'  => $missing === [] ? 'ok' : 'warning',
            'tooltip' => __('PHP modules the toolkit needs for demo import and media handling.', 'jkd-toolkit'),
        ];
    }

    /**
     * @return array<string, string>
     */
    private function httpsRow(): array
    {
        $ssl = is_ssl();
        return [
            'label'  => __('HTTPS', 'jkd-toolkit'),
            'value'  => $ssl ? __('Enabled', 'jkd-toolkit') : __('Disabled', 'jkd-toolkit'),
            // Plain HTTP is common on local installs, so a missing certificate
            // is informational (gray), not a warning.
            'status'  => $ssl ? 'ok' : 'inactive',
            'tooltip' => __('Whether the site is served over a secure (SSL) connection.', 'jkd-toolkit'),
        ];
    }

    /**
     * Whether the WordPress uploads directory is writable. Self-hosted fonts,
     * custom font uploads and demo media all land there, so a read-only uploads
     * dir breaks those features - mirror of the Diagnostics `uploads_writable`
     * check so Site Info and Diagnostics stay in sync.
     *
     * @return array<string, string>
     */
    private function uploadsWritableRow(): array
    {
        $uploads = function_exists('wp_upload_dir') ? wp_upload_dir() : [];
        $base    = is_array($uploads) ? (string) ($uploads['basedir'] ?? '') : '';
        // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_is_writable -- read-only diagnostic readiness check.
        $ok      = $base !== '' && is_writable($base);

        return [
            'label'   => __('Uploads writable', 'jkd-toolkit'),
            'value'   => $ok ? __('Yes', 'jkd-toolkit') : __('No', 'jkd-toolkit'),
            'status'  => $ok ? 'ok' : 'warning',
            'tooltip' => __('Whether the WordPress uploads directory is writable - self-hosted fonts, custom font uploads and demo media are stored there.', 'jkd-toolkit'),
        ];
    }

    private function debugValue(): string
    {
        return (defined('WP_DEBUG') && WP_DEBUG)
            ? __('Enabled', 'jkd-toolkit')
            : __('Disabled', 'jkd-toolkit');
    }

    /**
     * Build a row for a php.ini size/number directive. When `$minBytes` is set
     * the value is flagged `warning` if it falls below the recommended floor.
     * A `0` or `-1` (unlimited) directive never warns.
     *
     * @return array<string, string>
     */
    private function limitRow(string $label, string $iniKey, int $minBytes = 0, string $tooltip = ''): array
    {
        $raw = ini_get($iniKey);
        if ($raw === false || $raw === '') {
            return ['label' => $label, 'value' => __('Unknown', 'jkd-toolkit'), 'tooltip' => $tooltip];
        }
        $raw   = (string) $raw;
        $bytes = $this->toBytes($raw);

        if ($bytes < 0 || $raw === '-1') {
            return ['label' => $label, 'value' => __('Unlimited', 'jkd-toolkit'), 'tooltip' => $tooltip];
        }

        $row = ['label' => $label, 'value' => $raw, 'tooltip' => $tooltip];
        if ($minBytes > 0 && $bytes > 0 && $bytes < $minBytes) {
            $row['status'] = 'warning';
        }
        return $row;
    }

    private function wpConst(string $name): string
    {
        if (!defined($name)) {
            return __('Not set', 'jkd-toolkit');
        }
        $value = constant($name);
        return is_scalar($value) ? (string) $value : __('Not set', 'jkd-toolkit');
    }

    /**
     * Convert a php.ini shorthand size ("256M", "8K", "-1") to bytes. Unitless
     * values (seconds, counts) pass through as integers.
     */
    private function toBytes(string $size): int
    {
        $size = trim($size);
        if ($size === '') {
            return 0;
        }
        $unit = strtolower($size[strlen($size) - 1]);
        $num  = (int) $size;
        return match ($unit) {
            'g'     => $num * self::KB * self::KB * self::KB,
            'm'     => $num * self::KB * self::KB,
            'k'     => $num * self::KB,
            default => (int) $size,
        };
    }
}
