<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Modules\ThemeOptions\ThemeOptionsJsonLoader;
use JkdToolkit\Modules\ThemeOptions\ThemeOptionsManager;

/**
 * Theme Options registration facade.
 */
final class ThemeOptions
{
    /**
     * Register REAL working Theme Options from a JSON map - every node becomes a
     * persisting, sanitizing, CSS-emitting control exactly as the PHP builders
     * would produce. See {@see ThemeOptionsJsonLoader} for the accepted shape.
     *
     * Pass an absolute file path (read lazily) or an already-decoded array. The
     * entries register at filter-priority 18 - after the theme (10) and Companion
     * (15) - so a same-id structure registered earlier is extended, not replaced.
     *
     * @param string|array<string, mixed> $source Path to the JSON file, or a decoded map.
     */
    public static function registerJson(string|array $source): void
    {
        if (!function_exists('add_filter')) {
            return;
        }

        add_filter('jkd-toolkit/theme_options/register', static function ($manager) use ($source) {
            if (!($manager instanceof ThemeOptionsManager)) {
                return $manager;
            }

            $data = is_array($source) ? $source : null;
            if (is_string($source)) {
                if (!is_readable($source)) {
                    return $manager;
                }
                $json = file_get_contents($source);
                $data = is_string($json) ? json_decode($json, true) : null;
            }

            if (is_array($data)) {
                ThemeOptionsJsonLoader::load($manager, $data);
            }

            return $manager;
        }, 18);
    }
}
