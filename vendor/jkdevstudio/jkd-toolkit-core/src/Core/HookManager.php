<?php

declare(strict_types=1);

namespace JkdToolkit\Core;

class HookManager
{
    /**
     * Register a WordPress action hook.
     */
    public function action(string $tag, callable $callback, int $priority = 10, int $args = 1): void
    {
        add_action($tag, $callback, $priority, $args);
    }

    /**
     * Register a WordPress filter hook.
     */
    public function filter(string $tag, callable $callback, int $priority = 10, int $args = 1): void
    {
        add_filter($tag, $callback, $priority, $args);
    }

    /**
     * Remove a WordPress action hook.
     */
    public function remove(string $tag, callable $callback, int $priority = 10): void
    {
        remove_action($tag, $callback, $priority);
    }
}
