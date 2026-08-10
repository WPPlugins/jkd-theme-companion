<?php

declare(strict_types=1);

namespace JkdToolkit\Config;

/**
 * Accessor for the toolkit-level BASE config file shipped inside the core
 * package (`config-default.php`).
 *
 * It holds jkdevstudio-owned values that are identical for every theme (studio
 * website, socials, shared support + KB links, legal links, FAQ), so they are
 * NOT part of the consumer `jkd.config.php` surface and cannot be overridden
 * by a theme. They live in core because core ships in EVERY build, so the free
 * marketing layer (Upgrade / Free vs Pro / FooterCard) always resolves them.
 *
 * The PRO counterpart (`config-pro.php`) lives inside module-pro-bridge (a
 * Pro-only package) and is loaded by that package directly, so it never reaches
 * a free/Lite vendor tree.
 *
 * Resolution is layout-independent: the file is located relative to this class
 * (core package root), so any consuming module finds it regardless of the vendor
 * directory layout.
 */
final class ToolkitConfig
{
    /** @var array<string, mixed>|null */
    private static ?array $default = null;

    /**
     * BASE toolkit values (applied to every build).
     *
     * @return array<string, mixed>
     */
    public static function default(): array
    {
        return self::$default ??= self::load('config-default.php');
    }

    /**
     * @return array<string, mixed>
     */
    private static function load(string $file): array
    {
        // src/Config/ToolkitConfig.php -> up 2 -> packages/base/core
        $path = dirname(__DIR__, 2) . '/' . $file;
        if (!is_file($path)) {
            return [];
        }
        $data = require $path;
        return is_array($data) ? $data : [];
    }

    /**
     * Reset the in-memory cache. Test-only seam.
     */
    public static function reset(): void
    {
        self::$default = null;
    }
}
