<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\I18n\Polylang;

use JkdToolkit\Modules\I18n\ConfigXmlWriter;
use JkdToolkit\Modules\I18n\TranslationSources;

/**
 * Polylang has no runtime config-array filter, so it is fed two ways:
 *   - a generated physical wpml-config.xml in PLL_LOCAL_DIR (covers translate +
 *     custom-term-fields + admin-texts), regenerated only when the source
 *     signature changes;
 *   - the `pll_copy_post_metas` filter for copy / copy-once post fields (so they
 *     sync without relying on the file for that subset).
 *
 * The file write (WP_Filesystem) is thin glue; the testable core is
 * {@see mergeCopyMetas()} and the XML/signature in {@see ConfigXmlWriter}.
 * Live behaviour is covered by the deferred Polylang smoke test.
 */
class PolylangConfigProvider
{
    private const SIGNATURE_OPTION = 'jkd_toolkit_pll_config_signature';

    public function __construct(
        private readonly TranslationSources $sources,
        private readonly ConfigXmlWriter $xml,
    ) {}

    public function register(): void
    {
        if (!defined('POLYLANG_VERSION') || !function_exists('add_action')) {
            return;
        }

        add_action('admin_init', [$this, 'maybeWriteConfigFile']);
        add_filter(
            'pll_copy_post_metas',
            fn ($metas, $sync) => $this->mergeCopyMetas(is_array($metas) ? $metas : [], $this->sources->collect(), (bool) $sync),
            10,
            2,
        );
    }

    /**
     * Add JkdToolkit's copy / copy-once post meta keys to Polylang's sync list.
     * `copy` syncs always; `copy-once` only on creation (not when $sync is true).
     * `translate` / `ignore` keys are never copied.
     *
     * @param list<string>         $metas
     * @param array<string, mixed> $sources
     * @return list<string>
     */
    public function mergeCopyMetas(array $metas, array $sources, bool $sync): array
    {
        $fields = $sources['custom_fields'] ?? [];
        if (is_array($fields)) {
            foreach ($fields as $key => $action) {
                $key    = (string) $key;
                $action = (string) $action;
                if ($key === '') {
                    continue;
                }
                if ($action === 'copy' || ($action === 'copy-once' && !$sync)) {
                    $metas[] = $key;
                }
            }
        }

        return array_values(array_unique($metas));
    }

    /**
     * Regenerate the Polylang wpml-config.xml only when the declared sources
     * changed since the last write. Never fatal - filesystem failures are
     * swallowed (translation config is best-effort, not a hard dependency).
     */
    public function maybeWriteConfigFile(): void
    {
        $sources   = $this->sources->collect();
        $signature = $this->xml->signature($sources);

        if (get_option(self::SIGNATURE_OPTION) === $signature) {
            return;
        }

        if ($this->writeFile($this->xml->toXml($sources))) {
            update_option(self::SIGNATURE_OPTION, $signature, false);
        }
    }

    private function writeFile(string $contents): bool
    {
        if (!function_exists('WP_Filesystem')) {
            return false;
        }

        global $wp_filesystem;
        if (!WP_Filesystem()) {
            return false;
        }

        $dir = $this->targetDir();
        if (!$wp_filesystem->is_dir($dir) && !$wp_filesystem->mkdir($dir)) {
            return false;
        }

        return (bool) $wp_filesystem->put_contents($dir . '/wpml-config.xml', $contents);
    }

    private function targetDir(): string
    {
        if (defined('PLL_LOCAL_DIR')) {
            return rtrim((string) PLL_LOCAL_DIR, '/');
        }

        $base = defined('WP_CONTENT_DIR') ? (string) WP_CONTENT_DIR : '';

        return rtrim($base, '/') . '/polylang';
    }
}
