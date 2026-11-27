<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Single source of truth for the framework's private folder under WordPress
 * uploads.
 *
 * Everything the framework writes locally (self-hosted fonts, cached demo packs
 * and thumbnails, integration and studio thumbnails, the log file, temporary
 * rollback downloads) lives under ONE theme-named folder:
 *
 *   wp-content/uploads/<theme-slug>/{logs,demos,demos/cache,integrations,studio,fonts,fonts/cache,tmp}
 *
 * The leaf names carry NO `jkd-toolkit-` prefix - the theme folder already
 * namespaces them. The slug is read at call time from the theme config, so the
 * folder always follows the active theme.
 */
final class UploadsPaths
{
    /** Folder name used only when the theme slug is somehow unavailable. */
    private const FALLBACK = 'jkd-toolkit';

    /** The slug uninstall pins: the toolkit is not booted then, so Theme::config() is empty. */
    private static ?string $pinned = null;

    public static function pin(string $slug): void
    {
        self::$pinned = $slug !== '' ? $slug : null;
    }

    /**
     * The theme folder name under uploads (the theme slug, e.g. "verba").
     */
    public static function base(): string
    {
        $slug = self::$pinned ?? '';
        if ($slug === '' && class_exists(\JkdToolkit\Theme::class)) {
            $slug = (string) \JkdToolkit\Theme::config('slug', '');
        }
        return $slug !== '' ? $slug : self::FALLBACK;
    }

    /**
     * A relative uploads sub-directory, e.g. subdir('demos') => "verba/demos".
     */
    public static function subdir(string $leaf): string
    {
        $leaf = trim($leaf, '/');
        return $leaf === '' ? self::base() : self::base() . '/' . $leaf;
    }

    /**
     * Absolute path to a sub-directory under uploads basedir. Empty string when
     * the uploads dir cannot be resolved (non-WP context).
     */
    public static function dir(string $leaf): string
    {
        $base = self::basedir();
        return $base === '' ? '' : $base . '/' . self::subdir($leaf);
    }

    /**
     * Public URL to a sub-directory under uploads baseurl. Empty string when the
     * uploads dir cannot be resolved (non-WP context).
     */
    public static function url(string $leaf): string
    {
        if (!function_exists('wp_upload_dir')) {
            return '';
        }
        $uploads = wp_upload_dir();
        if (!empty($uploads['error']) || empty($uploads['baseurl'])) {
            return '';
        }
        return rtrim((string) $uploads['baseurl'], '/') . '/' . self::subdir($leaf);
    }

    /** Absolute uploads basedir, or '' outside WordPress. */
    private static function basedir(): string
    {
        if (!function_exists('wp_upload_dir')) {
            return '';
        }
        $uploads = wp_upload_dir();
        if (!empty($uploads['error']) || empty($uploads['basedir'])) {
            return '';
        }
        return rtrim((string) $uploads['basedir'], '/');
    }
}
