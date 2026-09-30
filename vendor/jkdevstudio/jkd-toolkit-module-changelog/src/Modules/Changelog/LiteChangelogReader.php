<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog;

/**
 * Reads the active JKD Theme Companion plugin's readme.txt "== Changelog ==" section.
 *
 * wordpress.org plugins have no changelog API - the readme.txt Changelog section
 * is the canonical source - so the Lite changelog is parsed from the file the
 * plugin ships. Returns the SAME release shape as the Hub feed
 * (`{version, type, published_at, changelog:[{type, description}]}`), tagged
 * `type: 'lite'`, so the SPA renders it through the same normaliser. Degrades to
 * an empty list when Lite is not active or its readme has no Changelog section.
 */
final class LiteChangelogReader
{
    /** The Lite plugin's folder (its readme.txt lives here). */
    private const LITE_DIR = 'jkd-theme-companion';

    /** readme bullet prefixes -> canonical changelog types (others stay generic). */
    private const TYPE_ALIASES = [
        'new'           => 'new',
        'added'         => 'new',
        'add'           => 'new',
        'feature'       => 'new',
        'improvement'   => 'improvement',
        'improved'      => 'improvement',
        'enhanced'      => 'improvement',
        'enhancement'   => 'improvement',
        'ux'            => 'ux',
        'performance'   => 'performance',
        'perf'          => 'performance',
        'a11y'          => 'a11y',
        'accessibility' => 'a11y',
        'compatibility' => 'compatibility',
        'compat'        => 'compatibility',
        'fix'           => 'fix',
        'fixed'         => 'fix',
        'bugfix'        => 'fix',
        'tweak'         => 'tweak',
        'tweaked'       => 'tweak',
        'refactor'      => 'refactor',
        'deprecated'    => 'deprecated',
        'deprecate'     => 'deprecated',
        'breaking'      => 'breaking',
        'security'      => 'security',
        'removed'       => 'removed',
        'remove'        => 'removed',
    ];

    /**
     * Parsed Lite releases, newest-first as authored in the readme.
     *
     * @return list<array<string, mixed>>
     */
    public function changelog(): array
    {
        $readme = $this->readmePath();
        if ($readme === null || !is_readable($readme)) {
            return [];
        }

        $contents = (string) \JkdToolkit\Support\Filesystem::read($readme);

        return $contents === '' ? [] : self::parseReadme($contents);
    }

    /**
     * Pure parser for a wordpress.org readme.txt - isolates the Changelog
     * section and turns each `= version =` block into a release.
     *
     * @return list<array<string, mixed>>
     */
    public static function parseReadme(string $contents): array
    {
        // Isolate "== Changelog ==" up to the next "== Heading ==" (or EOF).
        if (!preg_match('/==\s*Changelog\s*==(.*?)(?:\n==[^=]|\z)/si', $contents, $m)) {
            return [];
        }
        $section = $m[1];

        // Split on "= version =" lines, capturing the version label.
        $parts = preg_split('/^=\s*(.+?)\s*=\s*$/m', $section, -1, PREG_SPLIT_DELIM_CAPTURE);
        if (!is_array($parts) || count($parts) < 3) {
            return [];
        }

        $releases = [];
        // parts[0] = preamble; then [version, body, version, body, ...].
        for ($i = 1, $n = count($parts); $i < $n; $i += 2) {
            $version = trim((string) $parts[$i]);
            if ($version === '') {
                continue;
            }
            $releases[] = [
                'version'      => $version,
                'type'         => 'lite',
                'published_at' => null,
                'changelog'    => self::parseEntries((string) ($parts[$i + 1] ?? '')),
            ];
        }

        return $releases;
    }

    /**
     * @return list<array{type:string,description:string}>
     */
    private static function parseEntries(string $body): array
    {
        $entries = [];
        foreach (preg_split('/\r?\n/', $body) as $line) {
            $line = trim((string) $line);
            if ($line === '' || ($line[0] !== '*' && $line[0] !== '-')) {
                continue;
            }
            $text = trim(ltrim($line, '*- '));
            if ($text === '') {
                continue;
            }

            $type = '';
            // Recognise a "Prefix: description" / "Prefix - description" tag.
            if (preg_match('/^([A-Za-z0-9]+)\s*[:\-]\s+(.*)$/', $text, $mm)) {
                $key = strtolower($mm[1]);
                if (isset(self::TYPE_ALIASES[$key])) {
                    $type = self::TYPE_ALIASES[$key];
                    $text = trim($mm[2]);
                }
            }

            $entries[] = ['type' => $type, 'description' => $text];
        }

        return $entries;
    }

    /** Absolute path to the active Lite plugin's readme.txt, or null. */
    private function readmePath(): ?string
    {
        if (!defined('WP_PLUGIN_DIR') || !function_exists('get_option')) {
            return null;
        }

        $active = (array) get_option('active_plugins', []);
        if (function_exists('is_multisite') && is_multisite() && function_exists('get_site_option')) {
            $active = array_merge($active, array_keys((array) get_site_option('active_sitewide_plugins', [])));
        }

        foreach ($active as $file) {
            if (dirname((string) $file) === self::LITE_DIR) {
                return WP_PLUGIN_DIR . '/' . self::LITE_DIR . '/readme.txt';
            }
        }

        return null;
    }
}
