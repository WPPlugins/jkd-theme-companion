<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * Whether a downloaded demo/page pack may be reused instead of fetched again.
 *
 * Age alone is the wrong test: a pack replaced on the Hub an hour after it was
 * cached kept installing the old file for the rest of the 12h window. The
 * install already reads a fresh catalogue entry for its download link, so the
 * cached file is checked against that entry - its sha256 when the Hub sends one,
 * else its size. Age only decides when there is no entry to compare with (the
 * Hub unreachable), where a recent copy beats no import.
 */
final class PackCache
{
    public const MAX_AGE = 12 * HOUR_IN_SECONDS;

    /**
     * @param array{sha256?: string|null, size?: int|string|null}|null $entry Fresh catalogue entry, or null when the Hub could not be read.
     */
    public static function isCurrent(string $path, ?array $entry): bool
    {
        if (!is_readable($path)) {
            return false;
        }

        $sha = is_string($entry['sha256'] ?? null) ? strtolower((string) $entry['sha256']) : '';
        if ($sha !== '') {
            return hash_equals($sha, (string) hash_file('sha256', $path));
        }

        // ponytail: a replacement of exactly the same byte size is not caught; the
        // Hub sending sha256 per entry closes it (the check above already reads it).
        $size = $entry['size'] ?? null;
        if (is_numeric($size) && (int) $size > 0) {
            return (int) filesize($path) === (int) $size;
        }

        return (time() - (int) filemtime($path)) < self::MAX_AGE;
    }
}
