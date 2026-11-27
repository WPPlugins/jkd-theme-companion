<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Storage;

/**
 * Per-provider config bag (API keys, project IDs, etc).
 *
 * Stored as a single non-autoloaded option so it does not bloat every page load.
 * Shape: ['google' => ['api_key' => '...'], 'typekit' => ['project_id' => '...'], ...]
 */
class FontProviderConfigStorage
{
    private const OPTION_KEY = 'JkdToolkit_fonts_provider_config';

    public function __construct(
        private readonly mixed $options = null,  // null > use WP functions; tests inject repository
    ) {}

    public function get(string $providerSlug, string $key, mixed $default = null): mixed
    {
        $all = $this->readAll();
        return $all[$providerSlug][$key] ?? $default;
    }

    public function set(string $providerSlug, string $key, mixed $value): void
    {
        $all                            = $this->readAll();
        $all[$providerSlug]            ??= [];
        $all[$providerSlug][$key]       = $value;
        $this->writeAll($all);
    }

    public function clear(string $providerSlug): void
    {
        $all = $this->readAll();
        unset($all[$providerSlug]);
        $this->writeAll($all);
    }

    /**
     * Mask sensitive values for safe display in REST/UI.
     * Returns the first 4 chars + 4 bullets + the last 4 for strings of 8+ chars;
     * 4 bullets for shorter; '' for missing.
     */
    public function mask(string $providerSlug, string $key): string
    {
        $value = (string) $this->get($providerSlug, $key, '');
        if ($value === '') {
            return '';
        }
        if (strlen($value) < 8) {
            return '••••';
        }
        return substr($value, 0, 4) . '••••' . substr($value, -4);
    }

    /** @return array<string, array<string, mixed>> */
    private function readAll(): array
    {
        if ($this->options !== null) {
            return $this->options->get(self::OPTION_KEY, []);
        }
        return get_option(self::OPTION_KEY, []);
    }

    /** @param array<string, array<string, mixed>> $all */
    private function writeAll(array $all): void
    {
        if ($this->options !== null) {
            $this->options->update(self::OPTION_KEY, $all, false);
            return;
        }
        update_option(self::OPTION_KEY, $all, false);
    }
}
