<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Settings;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * Preferences host module - schema-driven for UI, with stable internal
 * defaults for backend consumers.
 *
 * Two surfaces in one class:
 *
 * 1. **UI schema** - modules register UI fields via the
 *    `jkd-toolkit/preferences/register` filter. The SPA Preferences page reads
 *    `getSchema()` and renders only registered fields; an empty schema shows
 *    the no-fields empty state.
 *
 * 2. **Internal backend defaults** - backend consumers read keys like
 *    `health_alerts_enabled` that have no UI; they stay dormant `false`. These
 *    keys live in `internalDefaults()`.
 *
 * Storage: single WP option `<source_id_or_slug>_preferences` (autoload:no).
 */
class SettingsModule implements ModuleInterface
{
    public function __construct(
        private readonly ConfigManager $config,
    ) {}

    public function register(): void {}

    public function boot(): void {}

    /**
     * UI field descriptors registered by modules via filter. Used by the
     * Preferences SPA page and the REST controller's response. The host
     * contributes nothing - the filter starts from `[]`.
     *
     * @return list<array<string, mixed>>
     */
    public function getSchema(): array
    {
        $schema = function_exists('apply_filters')
            ? apply_filters('jkd-toolkit/preferences/register', [])
            : [];

        if (!is_array($schema)) {
            return [];
        }

        $normalized = [];
        foreach ($schema as $descriptor) {
            if (!is_array($descriptor) || !isset($descriptor['id'], $descriptor['type'])) {
                continue;
            }
            $normalized[] = $descriptor;
        }
        return $normalized;
    }

    /**
     * Get current settings - internal defaults + per-field schema defaults,
     * with stored values overlaid on top.
     *
     * @return array<string, mixed>
     */
    public function getSettings(): array
    {
        $stored = get_option($this->optionKey(), []);
        if (!is_array($stored)) {
            $stored = [];
        }

        $defaults = $this->internalDefaults();
        foreach ($this->getSchema() as $field) {
            if (!array_key_exists($field['id'], $defaults)) {
                $defaults[$field['id']] = $field['default'] ?? null;
            }
        }

        return array_merge($defaults, $stored);
    }

    /**
     * Sanitize and persist values. UI-driven fields are sanitized per
     * schema descriptor; legacy backend keys (set by other surfaces) are
     * passed through after a minimal type coerce against internalDefaults().
     *
     * @param  array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function saveSettings(array $input): array
    {
        $merged = array_merge($this->getSettings(), $input);
        $sanitized = [];

        $schemaById = [];
        foreach ($this->getSchema() as $field) {
            $schemaById[$field['id']] = $field;
        }

        foreach ($merged as $id => $value) {
            if (isset($schemaById[$id])) {
                $sanitized[$id] = $this->sanitizeByDescriptor($value, $schemaById[$id]);
                continue;
            }

            // Legacy backend keys - coerce against internalDefaults() type.
            $internalDefault = $this->internalDefaults()[$id] ?? null;
            $sanitized[$id] = match (true) {
                is_int($internalDefault)    => (int) $value,
                is_bool($internalDefault)   => (bool) $value,
                is_array($internalDefault)  => is_array($value) ? $value : [],
                is_string($internalDefault) => is_scalar($value) ? sanitize_text_field((string) $value) : '',
                default                     => $value,
            };
        }

        update_option($this->optionKey(), $sanitized, autoload: 'no');
        return $sanitized;
    }

    /**
     * Legacy backend keys - no UI, set by other code paths or stays dormant.
     * Keep present so consumers (HealthCronService, FontCatalogService, etc.)
     * see a value rather than null.
     *
     * @return array<string, mixed>
     */
    private function internalDefaults(): array
    {
        return [
            'health_alerts_enabled'  => false,
        ];
    }

    /**
     * @param array<string, mixed> $field
     */
    private function sanitizeByDescriptor(mixed $value, array $field): mixed
    {
        return match ($field['type']) {
            'integer' => $this->sanitizeInteger($value, $field),
            'bool'    => (bool) $value,
            default   => is_scalar($value) ? sanitize_text_field((string) $value) : '',
        };
    }

    private function sanitizeInteger(mixed $value, array $field): int
    {
        $int = is_numeric($value) ? (int) $value : (int) ($field['default'] ?? 0);
        if (isset($field['min']) && is_numeric($field['min'])) {
            $int = max((int) $field['min'], $int);
        }
        if (isset($field['max']) && is_numeric($field['max'])) {
            $int = min((int) $field['max'], $int);
        }
        return $int;
    }

    /**
     * WP option key namespaced by source_id (or slug as fallback) to prevent
     * cross-theme collisions on multi-theme installs.
     */
    private function optionKey(): string
    {
        $namespace = (string) ($this->config->get('source_id') ?: $this->config->get('slug', 'jkd-toolkit'));
        return $namespace . '_preferences';
    }
}
