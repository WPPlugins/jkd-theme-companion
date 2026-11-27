<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Api\Rest\CachesRestController;

/**
 * Clears the toolkit's cached data, the same way the Preferences page does.
 *
 * Fires `jkd-toolkit/caches/invalidate` and lets every cache owner clear its own
 * store off that hook - there is no central cache to purge, and duplicating the
 * list here would go stale the first time a module added one.
 *
 * The lock and the throttle are the REST controller's, not this ability's: a
 * caller that has already run this in the last 90 seconds is told so instead of
 * silently re-running a pass that hammers the Hub.
 *
 * Capability-gated, never license-gated - a Lite site refreshes caches too.
 * MCP exposure is owned by module-mcp's FrameworkTools list.
 */
final class CachesAbilities
{

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/caches-invalidate', [
            'label'               => __('Refresh cached data', 'jkd-toolkit'),
            'description'         => __('Clears the toolkit\'s cached data so the next page load fetches it fresh.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'invalidated' => ['type' => 'boolean'],
                    'error'       => ['type' => 'string'],
                ],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => $this->invalidate(),
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * @return array{invalidated: bool, error: string}
     */
    private function invalidate(): array
    {
        if (get_transient(CachesRestController::THROTTLE) !== false) {
            return [
                'invalidated' => false,
                'error'       => __('The caches were refreshed a moment ago. Try again shortly.', 'jkd-toolkit'),
            ];
        }
        if (get_transient(CachesRestController::LOCK) !== false) {
            return [
                'invalidated' => false,
                'error'       => __('A cache refresh is already running.', 'jkd-toolkit'),
            ];
        }

        set_transient(CachesRestController::LOCK, 1, 120);
        do_action('jkd-toolkit/caches/invalidate');
        delete_transient(CachesRestController::LOCK);
        set_transient(CachesRestController::THROTTLE, 1, CachesRestController::WINDOW);

        return ['invalidated' => true, 'error' => ''];
    }
}
