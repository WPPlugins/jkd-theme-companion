<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * File access through WordPress's own filesystem layer.
 *
 * Theme and plugin review (ThemeForest, wp.org) refuses direct PHP file calls -
 * file_get_contents / file_put_contents / fopen / fwrite / readfile - and asks
 * for WP_Filesystem instead. Every toolkit read or write of a local file goes
 * through here, so there is one place that initialises it.
 */
final class Filesystem
{
    /**
     * The initialised WP_Filesystem, or null when it cannot run without asking
     * for credentials (an FTP-only host on a request with no form to ask on).
     */
    public static function get(): ?\WP_Filesystem_Base
    {
        global $wp_filesystem;

        if (!$wp_filesystem instanceof \WP_Filesystem_Base) {
            if (!function_exists('WP_Filesystem') && defined('ABSPATH')) {
                require_once ABSPATH . 'wp-admin/includes/file.php';
            }
            if (function_exists('WP_Filesystem')) {
                WP_Filesystem();
            }
        }

        return $wp_filesystem instanceof \WP_Filesystem_Base ? $wp_filesystem : null;
    }

    /**
     * Direct filesystem for local reads. A local read needs no credentials, and
     * the FTP/SSH classes resolve paths against the remote root.
     */
    private static function reader(): ?\WP_Filesystem_Base
    {
        static $direct = null;

        global $wp_filesystem;
        if ($wp_filesystem instanceof \WP_Filesystem_Direct) {
            return $wp_filesystem;
        }

        if ($direct === null && !class_exists('WP_Filesystem_Direct') && defined('ABSPATH')) {
            require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-base.php';
            require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-direct.php';
        }
        if ($direct === null && class_exists('WP_Filesystem_Direct')) {
            $direct = new \WP_Filesystem_Direct(null);
        }

        return $direct ?? self::get();
    }

    /** A file's contents, or null when it is missing or unreadable. */
    public static function read(string $path): ?string
    {
        $fs = self::reader();
        if ($fs === null || !$fs->exists($path)) {
            return null;
        }

        $contents = $fs->get_contents($path);

        return is_string($contents) ? $contents : null;
    }

    /**
     * Write a whole file, replacing it - atomically.
     *
     * The bytes go to a temp file in the SAME directory, then a rename swaps it in.
     * Written in place, a request killed mid-write (a time limit, a full disk)
     * left half a file under the real name, and a reader such as the demo pack
     * cache then trusted it for a day.
     */
    public static function write(string $path, string $contents): bool
    {
        $fs = self::get();
        if ($fs === null) {
            return false;
        }

        $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
        if (!$fs->put_contents($tmp, $contents, defined('FS_CHMOD_FILE') ? FS_CHMOD_FILE : 0644)) {
            $fs->delete($tmp);
            return false;
        }
        if (!$fs->move($tmp, $path, true)) {
            $fs->delete($tmp);
            return false;
        }

        return true;
    }

    /**
     * A JSON file decoded to an array, or null when it is missing or not JSON.
     * Not wp_json_file_decode(): that raises a notice on bad JSON, and a notice
     * printed into a REST response (a malformed uploaded pack) breaks its JSON.
     *
     * @return array<mixed>|null
     */
    public static function readJson(string $path): ?array
    {
        $raw     = self::read($path);
        $decoded = $raw === null ? null : json_decode($raw, true);

        return is_array($decoded) ? $decoded : null;
    }
}
