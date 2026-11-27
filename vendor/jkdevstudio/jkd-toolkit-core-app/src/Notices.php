<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Support\Contracts\NotificationsManagerInterface;

/**
 * Cross-module admin notifications facade.
 *
 * Thin static facade over the Notifications module's manager: resolves it from
 * the container when present. Every method no-ops (safe default) when JkdToolkit
 * hasn't booted or the notifications module is absent/disabled. The facade itself
 * lives in core-app (bundled, Lite, Pro), so code the free theme can run guards
 * it with class_exists().
 */
final class Notices
{
    /**
     * Push a cross-module admin notification.
     *
     * Anti-duplicate by `key`: a second call with an already-present key is
     * skipped. See {@see NotificationsManagerInterface::push()} for the
     * recognised $args keys.
     *
     * @param array<string, mixed> $args
     */
    public static function push(array $args): bool
    {
        $manager = self::manager();
        if ($manager === null) {
            return false;
        }

        try {
            return $manager->push($args);
        } catch (\Throwable $e) {
            return false;
        }
    }

    /**
     * Retract the notification carrying $key (e.g. its triggering condition
     * resolved). No-op when JkdToolkit is unbooted, the module is absent, or no
     * entry matches.
     */
    public static function clear(string $key): void
    {
        $manager = self::manager();
        if ($manager === null) {
            return;
        }

        try {
            $manager->clear($key);
        } catch (\Throwable $e) {
            // Best-effort retraction - never throw into caller code.
        }
    }

    private static function manager(): ?NotificationsManagerInterface
    {
        if (!Bootstrap::isBooted()) {
            return null;
        }

        $container = Bootstrap::container();
        if ($container === null || !$container->has(NotificationsManagerInterface::class)) {
            return null;
        }

        try {
            return $container->make(NotificationsManagerInterface::class);
        } catch (\Throwable $e) {
            return null;
        }
    }
}
