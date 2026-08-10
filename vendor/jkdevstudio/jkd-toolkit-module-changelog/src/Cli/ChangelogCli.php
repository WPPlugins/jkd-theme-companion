<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Modules\Changelog\ChangelogService;
use WP_CLI;

/**
 * `wp jkd-toolkit changelog get` - thin adapter over {@see ChangelogService}, the same method the
 * ability delegates to.
 */
final class ChangelogCli
{
    public function __construct(private readonly ChangelogService $service) {}

    /**
     * Print the release history as JSON.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit changelog get
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function get(array $args, array $assoc): void
    {
        WP_CLI::line((string) wp_json_encode(['releases' => $this->service->releases()]));
    }
}
