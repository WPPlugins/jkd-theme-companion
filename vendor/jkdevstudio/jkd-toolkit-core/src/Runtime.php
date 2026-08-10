<?php

declare(strict_types=1);

namespace JkdToolkit;

/**
 * Runtime facts about the JkdToolkit toolkit.
 */
final class Runtime
{
    /**
     * Read the host's JKD_TOOLKIT_VERSION constant, or $default when the consumer
     * hasn't defined it. Centralizes the `defined('JKD_TOOLKIT_VERSION') ?
     * JKD_TOOLKIT_VERSION : <fallback>` read scattered across the modules.
     */
    public static function version(string $default = '1.0.0'): string
    {
        return defined('JKD_TOOLKIT_VERSION') ? (string) JKD_TOOLKIT_VERSION : $default;
    }
}
