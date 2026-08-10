<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Storage\OptionStorage;

/**
 * wp_options CRUD layer for integration enabled/disabled state.
 *
 * Stored under the `integrations` namespace inside the theme's single
 * `<slug>_settings` wp_options row (owned by OptionStorage). Each entry
 * is keyed by integration slug and holds a boolean enabled flag.
 */
class IntegrationsStorage
{
    private const NAMESPACE = 'integrations';
    // Maps a public-catalog integration slug -> the plugin file it installed
    // (vendor/file.php) so its installed/active state survives a reload and the
    // toggle/remove actions know which plugin to act on.
    private const NAMESPACE_PLUGINS = 'integration_plugins';

    private OptionStorage $optionStorage;

    public function __construct(
        private readonly ConfigManager $config,
        ?OptionStorage $optionStorage = null,
    ) {
        $this->optionStorage = $optionStorage ?? new OptionStorage(
            (string) $config->get('slug'),
        );
    }

    /**
     * @return array<string, bool>
     */
    public function getAll(): array
    {
        return $this->optionStorage->namespaceAll(self::NAMESPACE);
    }

    /**
     * Persist the enabled/disabled state for a single integration slug.
     */
    public function setEnabled(string $slug, bool $enabled): void
    {
        $this->optionStorage->set(self::NAMESPACE, $slug, $enabled);
    }

    /** Plugin file a public-catalog integration installed, or '' when none. */
    public function getInstalledFile(string $slug): string
    {
        $map = $this->optionStorage->namespaceAll(self::NAMESPACE_PLUGINS);
        $file = $map[$slug] ?? '';
        return is_string($file) ? $file : '';
    }

    public function setInstalledFile(string $slug, string $pluginFile): void
    {
        $this->optionStorage->set(self::NAMESPACE_PLUGINS, $slug, $pluginFile);
    }

    public function clearInstalledFile(string $slug): void
    {
        $this->optionStorage->set(self::NAMESPACE_PLUGINS, $slug, '');
    }
}
