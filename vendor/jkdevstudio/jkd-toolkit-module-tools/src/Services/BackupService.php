<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;

/**
 * Backup/Restore orchestration service.
 *
 * Sections are not hardcoded here - each module contributes its own
 * export/import block through the `jkd-toolkit/backup/sections` filter:
 *
 *   add_filter('jkd-toolkit/backup/sections', static function (array $sections) use ($storage): array {
 *       $sections['integrations'] = [
 *           'label'  => 'Integrations',
 *           'export' => static fn(): array => $storage->getAll(),
 *           'import' => static function (array $data) use ($storage): void { ... },
 *       ];
 *       return $sections;
 *   });
 */
class BackupService
{
    public function __construct(
        private readonly ConfigManager $config,
    ) {}

    /**
     * The section registry, assembled from the extension point.
     *
     * @return array<string, array{label?:string, export:callable, import:callable}>
     */
    private function sections(): array
    {
        $sections = apply_filters('jkd-toolkit/backup/sections', []);
        return is_array($sections) ? $sections : [];
    }

    /**
     * Keys of the registered sections - the list of what can be
     * exported/imported here.
     *
     * @return string[]
     */
    public function availableSections(): array
    {
        return array_keys($this->sections());
    }

    // -------------------------------------------------------------------------
    // Export
    // -------------------------------------------------------------------------

    /**
     * Export requested sections with a _meta envelope.
     *
     * @param  string[] $requested  Subset of the registered section keys.
     * @return array<string, mixed>
     */
    public function export(array $requested): array
    {
        $registry = $this->sections();
        $data     = ['_meta' => $this->buildMeta()];

        foreach (array_intersect($requested, array_keys($registry)) as $section) {
            $data[$section] = ($registry[$section]['export'])();
        }

        return $data;
    }

    // -------------------------------------------------------------------------
    // Validate
    // -------------------------------------------------------------------------

    /**
     * Validate an import payload before applying it.
     *
     * Pass 1 (hard reject): _meta must exist, theme_slug must match, at least
     * one recognized (registered) section. Pass 2 (warnings): version
     * mismatch, unknown top-level keys.
     */
    public function validateImport(array $payload): ValidationResult
    {
        // Pass 1: structural validation
        if (!isset($payload['_meta']) || !is_array($payload['_meta'])) {
            return ValidationResult::reject(
                'invalid_structure',
                'Payload must contain a _meta object.',
            );
        }

        $meta = $payload['_meta'];

        if (!isset($meta['theme_slug']) || $meta['theme_slug'] !== get_template()) {
            return ValidationResult::reject(
                'theme_slug_mismatch',
                sprintf(
                    'This backup was created for "%s" but the active theme is "%s".',
                    $meta['theme_slug'] ?? '(unknown)',
                    get_template(),
                ),
            );
        }

        $allowed = $this->availableSections();

        // At least one recognized section must be present
        $presentSections = array_intersect(array_keys($payload), $allowed);

        if (empty($presentSections)) {
            return ValidationResult::reject(
                'no_sections',
                'Payload does not contain any section supported by this install.',
            );
        }

        // Pass 2: collect warnings
        $warnings = [];

        // Version mismatch warning
        $currentVersion = \JkdToolkit\Runtime::version('0.0.0');

        if (isset($meta['JkdToolkit_version']) && $meta['JkdToolkit_version'] !== $currentVersion) {
            $warnings[] = [
                'type'    => 'version_mismatch',
                'message' => sprintf(
                    'Backup was created with JKD Toolkit %s, current version is %s.',
                    $meta['JkdToolkit_version'],
                    $currentVersion,
                ),
            ];
        }

        // Unknown top-level keys warning - anything outside _meta + the
        // registered sections.
        $knownKeys   = array_merge(['_meta'], $allowed);
        $unknownKeys = array_diff(array_keys($payload), $knownKeys);

        if (!empty($unknownKeys)) {
            $warnings[] = [
                'type'    => 'unknown_keys',
                'message' => 'Unknown keys in payload: ' . implode(', ', $unknownKeys),
                'keys'    => array_values($unknownKeys),
            ];
        }

        return ValidationResult::pass($warnings);
    }

    // -------------------------------------------------------------------------
    // Import
    // -------------------------------------------------------------------------

    /**
     * Apply imported data to the requested sections.
     *
     * @param  array    $payload   The full import payload (with _meta).
     * @param  string[] $requested Which sections to apply.
     * @return array{sections_applied: string[], counts: array<string, int>}
     */
    public function import(array $payload, array $requested): array
    {
        $registry = $this->sections();
        $applied  = [];
        $counts   = [];

        foreach (array_intersect($requested, array_keys($registry)) as $section) {
            if (!isset($payload[$section])) {
                continue;
            }

            ($registry[$section]['import'])($payload[$section]);

            $applied[]        = $section;
            $counts[$section] = is_array($payload[$section]) ? count($payload[$section]) : 0;
        }

        return [
            'sections_applied' => $applied,
            'counts'           => $counts,
        ];
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /**
     * Build the _meta envelope for export.
     */
    private function buildMeta(): array
    {
        return [
            'schema_version'   => '1.0',
            'JkdToolkit_version' => \JkdToolkit\Runtime::version('0.0.0'),
            'theme_slug'       => get_template(),
            'theme_version'    => wp_get_theme(get_template())->get('Version'),
            'exported_at'      => (new \DateTimeImmutable('now', new \DateTimeZone('UTC')))->format(\DateTimeInterface::ATOM),
        ];
    }
}
