<?php

declare(strict_types=1);

namespace JkdToolkit\Api;

use JkdToolkit\Core\HookManager;

/**
 * Registry where each module pushes a callback that registers its core
 * Abilities (WordPress Abilities API). Mirrors {@see RestRouteRegistry}: every
 * module owns its abilities, declares them in its bootstrap.php, and pushes a
 * closure here. On `wp_abilities_api_init` the registry fires every callback in
 * registration order; the shared `jkd-toolkit` ability category is registered once
 * on `wp_abilities_api_categories_init` (categories MUST precede abilities).
 *
 * The whole seam no-ops when the Abilities API is absent (WP < 6.9), so base
 * and Pro modules can register abilities unconditionally through it.
 */
class AbilityRegistry
{
    public const CATEGORY = 'jkd-toolkit';

    /** @var array<callable> */
    private array $callbacks = [];

    /**
     * Add an ability-registration callback:
     *   function (): void { wp_register_ability('jkd-toolkit/...', [...]); }
     */
    public function add(callable $callback): void
    {
        $this->callbacks[] = $callback;
    }

    /**
     * Hook the registry to the Abilities API init actions. Called from core's
     * orchestration pass; modules never call this themselves. No-ops entirely
     * when the Abilities API is not loaded.
     */
    public function register(HookManager $hooks): void
    {
        if (!function_exists('wp_register_ability')) {
            return;
        }
        $hooks->action('wp_abilities_api_categories_init', [$this, 'fireCategory']);
        $hooks->action('wp_abilities_api_init', [$this, 'fireAbilities']);
    }

    /** Register the shared `jkd-toolkit` category once. */
    public function fireCategory(): void
    {
        if (!function_exists('wp_register_ability_category')) {
            return;
        }
        wp_register_ability_category(self::CATEGORY, [
            'label'       => __('Toolkit', 'jkd-toolkit'),
            'description' => __('Theme operations.', 'jkd-toolkit'),
        ]);
    }

    /** Invoke every registered ability callback in registration order. */
    public function fireAbilities(): void
    {
        foreach ($this->callbacks as $callback) {
            $callback();
        }
    }

    /** Introspection helper (one callback per module that owns abilities). */
    public function count(): int
    {
        return count($this->callbacks);
    }
}
