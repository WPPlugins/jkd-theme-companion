<?php

declare(strict_types=1);

namespace JkdToolkit\Controls;

/**
 * Keeps the control engine's pre-1.5 class names working.
 *
 * Until 1.5 these classes lived under JkdToolkit\Modules\ThemeOptions, and
 * released integrations and products still call them there (block fields
 * built with `new \JkdToolkit\Modules\ThemeOptions\ControlDefinition(...)`).
 * They cannot switch to the new name alone: on a site still running an older
 * toolkit the new name does not exist. So both names resolve.
 *
 * It aliases only a name whose JkdToolkit\Controls twin exists, so a class that
 * really lives in that namespace (the Theme Options module: ThemeOptionsManager,
 * ThemeOptionsStorage, ...) falls through to Composer untouched.
 *
 * @deprecated The old names are for released code only; use JkdToolkit\Controls.
 */
final class OldNames
{
    private const OLD = 'JkdToolkit\\Modules\\ThemeOptions\\';

    private static bool $registered = false;

    /**
     * Prepended, so it answers an old name before any Composer loader: an older
     * consumer's vendor still ships the old class files, and serving those
     * would hand 1.5 code a class it cannot type-check. Calling it again moves
     * the loader back to the front after later loaders were prepended.
     */
    public static function register(): void
    {
        if (self::$registered) {
            spl_autoload_unregister([self::class, 'load']);
        }
        self::$registered = true;
        spl_autoload_register([self::class, 'load'], true, true);
    }

    public static function load(string $class): void
    {
        if (!str_starts_with($class, self::OLD)) {
            return;
        }
        $new = __NAMESPACE__ . '\\' . substr($class, strlen(self::OLD));
        if (class_exists($new) || interface_exists($new)) {
            class_alias($new, $class);
        }
    }

    /**
     * With an older consumer on the site (a companion or Pro plugin on toolkit
     * < 1.5), alias every moved class up front. Its code type-hints the old
     * names, and PHP checks a parameter type without autoloading it, so a lazy
     * alias would never be asked for and the 1.5 object fails the check. Runs
     * first thing on register_modules, before any module binds anything; a
     * site without an older vendor skips it and loads nothing.
     */
    public static function takeOver(): void
    {
        self::register();
        if (!self::olderVendorPresent()) {
            return;
        }
        foreach (self::moved() as $rest) {
            $old = self::OLD . $rest;
            if (class_exists($old, false) || interface_exists($old, false)) {
                continue;
            }
            $new = __NAMESPACE__ . '\\' . $rest;
            if (class_exists($new) || interface_exists($new)) {
                class_alias($new, $old);
            }
        }
    }

    /** An older vendor still ships the old control files. */
    private static function olderVendorPresent(): bool
    {
        foreach (spl_autoload_functions() ?: [] as $loader) {
            if (is_array($loader) && $loader[0] instanceof \Composer\Autoload\ClassLoader
                && $loader[0]->findFile(self::OLD . 'ControlDefinition') !== false) {
                return true;
            }
        }

        return false;
    }

    /** @return list<string> class names relative to the namespace, e.g. Sanitizers\FieldPipeline */
    private static function moved(): array
    {
        $out = ['InstanceCss'];
        // The control engine lives in core, not next to this class.
        $dir   = dirname((string) (new \ReflectionClass(ControlDefinition::class))->getFileName());
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));
        foreach ($files as $file) {
            $rel = substr($file->getPathname(), strlen($dir) + 1, -4);
            if ($file->getExtension() === 'php') {
                $out[] = str_replace('/', '\\', $rel);
            }
        }

        return $out;
    }
}
