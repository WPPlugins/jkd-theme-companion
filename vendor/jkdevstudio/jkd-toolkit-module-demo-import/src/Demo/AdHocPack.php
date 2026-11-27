<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * A pack that is not in the catalogue - a file on disk or a pack URL - made to look
 * like a catalogue entry for the rest of the request.
 *
 * `analyze`, `findConflicts` and the `init` step all resolve a pack through the
 * `hub_catalog` + `resolve_pack` seams, so registering an entry there is all it
 * takes: nothing in the import services knows the pack came from somewhere else.
 * Only `init` reads the pack; the later steps run from the job row.
 */
final class AdHocPack
{
    /** The uploads folder the toolkit writes demo files into: `exports/` and `imports/`. */
    public const FOLDER = 'jkd-toolkit-demos';

    /** Slug of a pack uploaded on Tools > Import; the same name, plus `.json`, as its file. */
    private const UPLOAD_SLUG = '/^upload-[a-f0-9]{32}$/';

    /**
     * Register the source and return the slug it answers to.
     *
     * The slug is derived from the source (and a file's mtime), never fixed: the
     * importer caches a resolved pack in a transient keyed by slug, so a fixed slug
     * handed the second file the first one's pack for fifteen minutes. An uploaded
     * pack passes its own slug, which is random per upload.
     */
    public static function register(string $source, ?string $slug = null): string
    {
        $isUrl = (bool) preg_match('#^https?://#i', $source);
        $slug ??= 'adhoc-' . substr(md5($source . ($isUrl ? '' : (is_file($source) ? (string) filemtime($source) : ''))), 0, 12);

        add_filter(
            'jkd-toolkit/demo_import/hub_catalog',
            static function ($entries, $type = 'demos') use ($slug, $source, $isUrl) {
                $entries   = is_array($entries) ? $entries : [];
                // `adhoc`: not the theme's own content, so the import keeps WordPress's HTML filter.
                $entries[] = ['slug' => $slug, 'name' => 'Pack', 'url' => $isUrl ? $source : '', 'installable' => true, 'adhoc' => true];
                return $entries;
            },
            20,
            2,
        );

        if (!$isUrl) {
            add_filter(
                'jkd-toolkit/demo_import/resolve_pack',
                static fn($resolved, $resolving) => $resolving === $slug ? $source : $resolved,
                1,
                4,
            );
        }

        return $slug;
    }

    /** Absolute path of a sub-folder (`exports`, `imports`) of {@see FOLDER}. */
    public static function dir(string $leaf): string
    {
        return trailingslashit((string) wp_upload_dir()['basedir']) . self::FOLDER . '/' . $leaf;
    }

    /**
     * Keep an uploaded pack for the requests that import it and return its slug, or
     * null when it cannot be written. The analyze, conflict and `init` requests each
     * find it again through {@see adopt()}; a re-run of an interrupted import does too.
     */
    public static function store(string $json): ?string
    {
        $dir = self::dir('imports');
        // An upload is imported right away; a day-old one is only taking up space.
        foreach (glob($dir . '/upload-*.json') ?: [] as $old) {
            if (filemtime($old) < time() - DAY_IN_SECONDS) {
                wp_delete_file($old);
            }
        }

        // Unguessable, and the folder refuses downloads where the server lets it.
        $slug = 'upload-' . bin2hex(random_bytes(16));
        if (!wp_mkdir_p($dir) || !\JkdToolkit\Support\Filesystem::write($dir . '/' . $slug . '.json', $json)) {
            return null;
        }
        PackCache::protectDir($dir);

        return $slug;
    }

    /** Register an uploaded pack for this request when $slug names one that is still on disk. */
    public static function adopt(string $slug): void
    {
        if (!preg_match(self::UPLOAD_SLUG, $slug)) {
            return;
        }
        $path = self::dir('imports') . '/' . $slug . '.json';
        if (is_file($path)) {
            self::register($path, $slug);
        }
    }

    /**
     * Delete an uploaded pack once its import finished or was rolled back. Only
     * `init` reads it; the rest of the run works from the job row. Any other slug
     * is left alone.
     */
    public static function forget(string $slug): void
    {
        if (!preg_match(self::UPLOAD_SLUG, $slug)) {
            return;
        }
        $path = self::dir('imports') . '/' . $slug . '.json';
        if (is_file($path)) {
            wp_delete_file($path);
        }
    }

    /**
     * Delete what {@see store()} and the export ability wrote, then the folders if
     * nothing else is left in them. Only the toolkit's own names are touched.
     */
    public static function purge(): void
    {
        foreach (['exports', 'imports'] as $leaf) {
            $dir = self::dir($leaf);
            foreach (array_merge(glob($dir . '/*.json') ?: [], [$dir . '/index.php', $dir . '/.htaccess']) as $file) {
                if (is_file($file)) {
                    wp_delete_file($file);
                }
            }
            @rmdir($dir); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- removes the folder only when empty.
        }
        @rmdir(rtrim(self::dir(''), '/')); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- removes the folder only when empty.
    }
}
