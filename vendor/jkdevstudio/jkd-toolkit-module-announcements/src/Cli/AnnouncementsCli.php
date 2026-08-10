<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Modules\Announcements\AnnouncementsService;
use WP_CLI;

/**
 * `wp jkd-toolkit announcements get` - thin adapter over {@see AnnouncementsService}, the same method the
 * ability delegates to.
 */
final class AnnouncementsCli
{
    public function __construct(private readonly AnnouncementsService $service) {}

    /**
     * Print the current announcements as JSON.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit announcements get
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function get(array $args, array $assoc): void
    {
        WP_CLI::line((string) wp_json_encode(['announcements' => $this->service->items()]));
    }
}
