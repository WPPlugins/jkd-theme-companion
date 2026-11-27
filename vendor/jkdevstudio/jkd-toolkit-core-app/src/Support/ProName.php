<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

use JkdToolkit\Config\ConfigManager;

/**
 * The Pro plugin's product name for setup prompts.
 */
final class ProName
{
    /**
     * The theme `name` suffixed with " Pro" in every edition (unlike
     * ConfigManager::displayName(), which appends " Pro" only once the Pro
     * edition is active). A bare "Pro" when no theme name is set.
     */
    public static function of(ConfigManager $config): string
    {
        $name = (string) $config->get('name', '');

        return $name !== '' ? $name . ' Pro' : 'Pro';
    }
}
