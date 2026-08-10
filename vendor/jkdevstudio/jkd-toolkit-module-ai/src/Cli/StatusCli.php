<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Services\InfoService;
use WP_CLI;

/**
 * `wp jkd-toolkit status` - thin adapter over {@see InfoService}, the same method
 * the `get-status` ability delegates to.
 *
 * The one command worth having in a deploy script: theme, version, edition and
 * licence state in a single JSON line, without an authenticated HTTP round trip.
 */
final class StatusCli
{
    public function __construct(private readonly InfoService $info) {}

    /**
     * Print the toolkit status as JSON.
     *
     * The payload is the system-report shape the admin page renders: a list of
     * blocks, each with an id and label/value rows. Rows are addressed by their
     * LABEL, which is display copy and translated, so this narrows by block id
     * rather than pretending the report is a flat key/value map. Pipe to `jq` for
     * a single row.
     *
     * ## OPTIONS
     *
     * [--block=<id>]
     * : Print just one block. Ids are stable, e.g. `environment`, `server`.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit status
     *     wp jkd-toolkit status --block=environment
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function __invoke(array $args, array $assoc): void
    {
        $status = $this->info->get();

        $wanted = (string) ($assoc['block'] ?? '');
        if ($wanted === '') {
            WP_CLI::line((string) wp_json_encode($status));

            return;
        }

        $blocks = is_array($status['blocks'] ?? null) ? $status['blocks'] : [];
        foreach ($blocks as $block) {
            if (is_array($block) && (string) ($block['id'] ?? '') === $wanted) {
                WP_CLI::line((string) wp_json_encode($block));

                return;
            }
        }

        WP_CLI::error(sprintf(
            'No such block: %s. Available: %s',
            $wanted,
            implode(', ', array_column($blocks, 'id')),
        ));
    }
}
