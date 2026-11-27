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
 * Abilities a theme, Pro plugin or integration declares through
 * {@see \JkdToolkit\Abilities::register()} sit in the `jkd-toolkit/abilities/declared`
 * filter; they get a category per namespace and are registered after the module
 * callbacks (or at once when they arrive after the API booted).
 *
 * The whole seam no-ops when the Abilities API is absent (WP < 6.9), so base
 * and Pro modules can register abilities unconditionally through it.
 */
class AbilityRegistry
{
    public const CATEGORY = 'jkd-toolkit';

    /** What an outside ability id looks like: `namespace/name`. */
    public const ID_PATTERN = '#^[a-z0-9][a-z0-9_-]*/[a-z0-9][a-z0-9_-]*$#';

    /** @var array<string, true> Declared ids already handed to wp_register_ability. */
    private static array $registered = [];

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
     * Hook the registry to the Abilities API init actions. Called from core-app's
     * bootstrap.php at `jkd-toolkit/register_modules` priority 90; modules never
     * call this themselves. No-ops entirely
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

        $label = null;
        foreach (self::namespacesNeedingCategory() as $namespace) {
            $label ??= (string) (\JkdToolkit\Theme::config('name') ?: '');
            self::registerNamespaceCategory($namespace, $label !== '' ? $label : $namespace);
        }
    }

    /** Invoke every registered ability callback in registration order. */
    public function fireAbilities(): void
    {
        foreach ($this->callbacks as $callback) {
            $callback();
        }
        foreach ((array) apply_filters('jkd-toolkit/abilities/declared', []) as $id => $args) {
            self::registerDeclared((string) $id, is_array($args) ? $args : []);
        }
    }

    /**
     * The args to hand to wp_register_ability for a declared ability, or null
     * (after a notice) when the id is not usable.
     *
     * @param array<string, mixed> $args
     * @return array<string, mixed>|null
     */
    public static function toWpArgs(string $id, array $args): ?array
    {
        $why = match (true) {
            preg_match(self::ID_PATTERN, $id) !== 1 => 'An ability id looks like "namespace/name".',
            str_starts_with($id, self::CATEGORY . '/')                           => 'Ability ids under jkd-toolkit/ belong to the toolkit.',
            default                                                              => null,
        };
        if ($why !== null) {
            _doing_it_wrong(\JkdToolkit\Abilities::class . '::register', esc_html($why), '1.3.27');
            return null;
        }

        unset($args['docs'], $args['mcp']);
        $args['permission_callback'] ??= static fn(): bool => current_user_can('edit_theme_options');
        $args['category']            ??= explode('/', $id)[0];
        $meta                          = is_array($args['meta'] ?? null) ? $args['meta'] : [];
        $meta['show_in_rest']        ??= true;
        // MCP Adapter 0.6+ exposes every public ability on its default server,
        // past the toolkit's switch, allowlist and IP gate.
        unset($meta['public']);
        $args['meta'] = $meta;

        return $args;
    }

    /** @param array<string, mixed> $args */
    public static function registerDeclared(string $id, array $args): void
    {
        // A declaration made while `wp_abilities_api_init` runs is registered at once
        // and then met again by fireAbilities(); WordPress refuses the second call loudly.
        if (isset(self::$registered[$id])) {
            return;
        }
        $wpArgs = self::toWpArgs($id, $args);
        if ($wpArgs !== null && function_exists('wp_register_ability')) {
            wp_register_ability($id, $wpArgs);
            self::$registered[$id] = true;
        }
    }

    /**
     * An ability declared after the Abilities API booted: its category (when the
     * categories already fired) and the ability itself are registered now.
     *
     * @param array<string, mixed> $args
     */
    public static function registerLate(string $id, array $args): void
    {
        $wpArgs = self::toWpArgs($id, $args);
        if ($wpArgs === null) {
            return;
        }
        $category = (string) $wpArgs['category'];
        if (
            !isset($args['category'])
            && did_action('wp_abilities_api_categories_init') > 0
            && !(function_exists('wp_has_ability_category') && wp_has_ability_category($category))
        ) {
            self::registerNamespaceCategory($category, (string) (\JkdToolkit\Theme::config('name') ?: $category));
        }
        self::registerDeclared($id, $args);
    }

    /** @return list<string> Namespaces of declared abilities that rely on the default category. */
    private static function namespacesNeedingCategory(): array
    {
        $out = [];
        foreach ((array) apply_filters('jkd-toolkit/abilities/declared', []) as $id => $args) {
            $namespace = explode('/', (string) $id)[0];
            if (preg_match(self::ID_PATTERN, (string) $id) === 1 && $namespace !== self::CATEGORY && !isset($out[$namespace]) && !(is_array($args) && isset($args['category']))) {
                $out[$namespace] = $namespace;
            }
        }

        return array_values($out);
    }

    private static function registerNamespaceCategory(string $namespace, string $label): void
    {
        if (!function_exists('wp_register_ability_category')) {
            return;
        }
        // The theme may have registered a category of the same name for its own abilities.
        if (function_exists('wp_has_ability_category') && wp_has_ability_category($namespace)) {
            return;
        }
        wp_register_ability_category($namespace, [
            'label'       => $label,
            /* translators: %s: theme or plugin name. */
            'description' => sprintf(__('Abilities added by %s.', 'jkd-toolkit'), $label),
        ]);
    }

    /** Introspection helper (one callback per module that owns abilities). */
    public function count(): int
    {
        return count($this->callbacks);
    }
}
