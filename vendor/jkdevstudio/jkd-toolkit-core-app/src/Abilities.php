<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Api\AbilityRegistry;

/**
 * Theme-, Pro- and integration-facing seam for declaring a WordPress ability.
 *
 *   \JkdToolkit\Abilities::register('verba/hero-generate', [
 *       'label'            => __('Generate hero', 'verba'),
 *       'description'      => __('Builds the hero section.', 'verba'),
 *       'input_schema'     => [...],
 *       'output_schema'    => [...],
 *       'execute_callback' => $callback,                 // as in wp_register_ability
 *       'docs'             => __DIR__ . '/mcp/hero-generate.md',       // optional
 *       'mcp'              => ['op' => 'write', 'domain' => 'design'], // optional
 *   ]);
 *
 * Defaults: the permission is `edit_theme_options`, the category is the id's
 * namespace (registered for you) and the ability shows in REST. It is never
 * `public`: the toolkit's MCP switch, allowlist and IP gate stay in charge.
 *
 * `docs` and `mcp` are passed through untouched for the MCP module (Pro) and
 * never reach WordPress. Without that module they are ignored.
 *
 * The toolkit's classes load on `after_setup_theme` (priority 1), so call this
 * from `after_setup_theme` at priority 2 or later, or from `init`. Ids under
 * `jkd-toolkit/` belong to the toolkit.
 */
final class Abilities
{
    /** @param array<string, mixed> $args */
    public static function register(string $id, array $args): void
    {
        add_filter('jkd-toolkit/abilities/declared', static function (array $declared) use ($id, $args): array {
            $declared[$id] = $args;
            return $declared;
        });

        // The Abilities API already booted: nothing will call us again.
        if (did_action('wp_abilities_api_init') > 0) {
            AbilityRegistry::registerLate($id, $args);
        }
    }
}
