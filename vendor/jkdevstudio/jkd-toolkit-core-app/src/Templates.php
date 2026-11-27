<?php

declare(strict_types=1);

namespace JkdToolkit;

/**
 * Template files a child theme may override, and where the override lives.
 *
 * The theme's own templates already follow WordPress: a child file at the same
 * path wins. A Pro plugin or an integration ships markup outside the theme, so
 * nothing in WordPress looks for a child copy of it. It registers the files it
 * lets a child override and prints each through {@see self::render()} (or
 * includes the path {@see self::locate()} returns):
 *
 *   add_action('after_setup_theme', static function () {
 *       \JkdToolkit\Templates::register('pro', __DIR__ . '/templates', ['cards/post.php']);
 *   }, 20);
 *   ...
 *   \JkdToolkit\Templates::render('pro', 'cards/post.php', ['post' => $post]);
 *
 * An integration registered through {@see Integrations::register()} makes no
 * call of its own: every file in its `templates/` folder is registered under the
 * plugin's folder name.
 *
 * Child copies live under `<child>/pro/` for the Pro plugin and under
 * `<child>/<integration folder>/` for an integration. Only the files listed are
 * ever looked up or written, so a registration is also the allowlist the
 * template tools work from. Lives in core-app (bundled, Lite, Pro), so code the
 * free theme can run guards it with class_exists(); the
 * `jkd-toolkit/templates/sources` filter takes the same entries at any time.
 * Contract: docs/modules/white-label.md.
 */
final class Templates
{
    private const SOURCE  = '/^[a-z0-9][a-z0-9-]*$/';
    private const FILE    = '~^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*\.(php|html)$~';
    private const SKIP    = ['functions.php', 'jkd.config.php'];

    /** @var array<string, array{root: string, files: list<string>, label: string}> */
    private static array $sources = [];

    /** @var array<string, list<string>> Theme file lists by parent directory: locate() runs per render. */
    private static array $themeFiles = [];

    /**
     * @param string            $source `pro`, or the integration's folder name.
     * @param string            $root   Directory the files are relative to.
     * @param list<string>|null $files  Relative paths a child may override (`.php` or `.html`);
     *                                  null for every such file under $root.
     */
    public static function register(string $source, string $root, ?array $files = null, string $label = ''): bool
    {
        $files ??= self::scan(rtrim($root, '/'));
        $entry = self::normalize($source, ['root' => $root, 'files' => $files, 'label' => $label]);
        if ($entry === null) {
            return false;
        }
        self::$sources[$source] = $entry;

        return true;
    }

    /**
     * The file to load: the child theme's copy when one exists, else the original.
     * An unregistered file comes back as the original path, never a child one.
     */
    public static function locate(string $source, string $file): string
    {
        $entry = self::sources()[$source] ?? null;
        if ($entry === null) {
            return '';
        }
        $original = $entry['root'] . '/' . $file;
        if (!in_array($file, $entry['files'], true) || get_stylesheet() === get_template()) {
            return $original;
        }
        $child = get_theme_root() . '/' . get_stylesheet() . '/' . self::childPath($source, $file);

        return is_file($child) ? $child : $original;
    }

    /**
     * Print a template: the child theme's copy when one exists, else the original.
     * `$args` reaches the template as `$args` and as one variable per key, the
     * way integration templates have always read it.
     *
     * @param array<string, mixed> $args
     * @return bool False when the source or the file is not registered: nothing printed.
     */
    public static function render(string $source, string $file, array $args = []): bool
    {
        if (!in_array($file, self::sources()[$source]['files'] ?? [], true)) {
            return false;
        }
        $path = self::locate($source, $file);
        if (!is_file($path)) {
            return false;
        }
        (static function (string $jkdTemplate, array $args): void {
            extract($args, EXTR_SKIP); // phpcs:ignore WordPress.PHP.DontExtract.extract_extract
            include $jkdTemplate;
        })($path, $args);

        return true;
    }

    /** Where a source's override of $file sits, relative to the child theme root. */
    public static function childPath(string $source, string $file): string
    {
        return $source === 'theme' ? $file : $source . '/' . $file;
    }

    /**
     * Every source, the parent theme first.
     *
     * @return array<string, array{root: string, files: list<string>, label: string}>
     */
    public static function sources(): array
    {
        $out = ['theme' => ['root' => get_template_directory(), 'files' => self::themeFiles(), 'label' => 'Theme']];

        $filtered = function_exists('apply_filters') ? apply_filters('jkd-toolkit/templates/sources', []) : [];
        foreach (is_array($filtered) ? $filtered : [] as $source => $entry) {
            $entry = is_string($source) && is_array($entry) ? self::normalize($source, $entry) : null;
            if ($entry !== null) {
                $out[$source] = $entry;
            }
        }

        return $out + self::$sources;
    }

    /** @internal tests */
    public static function reset(): void
    {
        self::$sources    = [];
        self::$themeFiles = [];
    }

    /**
     * The parent's templates WordPress itself lets a child replace: the
     * top-level hierarchy files, template parts, and block theme templates.
     * Files the parent `require`s from inc/ are not on the list - a child copy
     * of those would never load.
     *
     * @return list<string>
     */
    private static function themeFiles(): array
    {
        $root = get_template_directory();
        if (isset(self::$themeFiles[$root])) {
            return self::$themeFiles[$root];
        }
        if ($root === '' || !is_dir($root)) {
            return [];
        }

        $files = [];
        foreach (['*.php', 'template-parts/*.php', 'template-parts/*/*.php', 'templates/*.html', 'parts/*.html'] as $pattern) {
            foreach (glob($root . '/' . $pattern) ?: [] as $path) {
                $rel = substr($path, strlen($root) + 1);
                if (!in_array($rel, self::SKIP, true) && preg_match(self::FILE, $rel)) {
                    $files[] = $rel;
                }
            }
        }
        sort($files);

        return self::$themeFiles[$root] = $files;
    }

    /**
     * Every `.php` / `.html` file under $root, as relative paths.
     *
     * @return list<string>
     */
    private static function scan(string $root): array
    {
        if ($root === '' || !is_dir($root)) {
            return [];
        }
        $files = [];
        $it    = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS));
        foreach ($it as $path => $info) {
            $rel = str_replace('\\', '/', substr((string) $path, strlen($root) + 1));
            if ($info->isFile() && preg_match(self::FILE, $rel)) {
                $files[] = $rel;
            }
        }
        sort($files);

        return $files;
    }

    /**
     * @param array<string, mixed> $entry
     * @return array{root: string, files: list<string>, label: string}|null
     */
    private static function normalize(string $source, array $entry): ?array
    {
        $root = rtrim((string) ($entry['root'] ?? ''), '/');
        if ($source === 'theme' || !preg_match(self::SOURCE, $source) || $root === '' || !is_array($entry['files'] ?? null)) {
            self::reject($source, 'needs a slug (not "theme"), a root directory and a list of files');
            return null;
        }

        $files = [];
        foreach ($entry['files'] as $file) {
            if (is_string($file) && preg_match(self::FILE, $file) && !str_contains($file, '..')) {
                $files[] = $file;
            } else {
                self::reject($source, 'skipped a file that is not a relative .php or .html path');
            }
        }

        return ['root' => $root, 'files' => array_values(array_unique($files)), 'label' => (string) ($entry['label'] ?? '') ?: $source];
    }

    private static function reject(string $source, string $why): void
    {
        if (function_exists('_doing_it_wrong')) {
            _doing_it_wrong(__CLASS__ . '::register', esc_html("Template source '{$source}' {$why}."), '1.3.25');
        }
    }
}
