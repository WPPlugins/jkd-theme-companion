<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Support\Filesystem;

/**
 * Custom log file writer for JkdToolkit.
 *
 * Writes to wp-content/uploads/<theme-slug>/logs/jkd-toolkit.log.
 * Rotates the log file when it exceeds 2MB (moves it to .log.old and starts fresh).
 * Every read and write goes through WP_Filesystem (theme review refuses direct
 * file calls), which has no append - so records are buffered for the request and
 * written in one pass on `shutdown`.
 * Does NOT write to WP_DEBUG_LOG or the PHP error log.
 */
final class LogService implements LoggerInterface
{
    /**
     * Rotation ceiling.
     *
     * WP_Filesystem cannot append, so each flush rewrites the whole file: the cap
     * is what bounds that cost. 2MB plus the one `.old` rotation kept beside it
     * still holds several demo imports' worth of records (one per step plus one
     * per problem); it used to be 50MB, read in chunks with fopen/fseek.
     */
    private const MAX_SIZE = 2097152; // 2MB

    /** An identical record (level, message, context) is written at most once in this window. */
    private const REPEAT_WINDOW = HOUR_IN_SECONDS;

    /** Cached record counts, keyed by the file's own size + mtime. */
    private const COUNT_KEY = 'jkd_toolkit_log_counts';

    /** Resolved lazily on first use - the theme slug may not be known at construction. */
    private ?string $logDir = null;
    private ?string $logFile = null;

    /** Records written this request, flushed on `shutdown` (or before any read). @var list<string> */
    private array $pending = [];

    private bool $flushHooked = false;

    /**
     * Resolve the log directory + file. Deferred from the constructor because the
     * theme slug (which names the uploads folder) is not reliably available when
     * this singleton is first built - only once the theme config has loaded.
     */
    private function resolvePaths(): void
    {
        if ($this->logFile === null) {
            $dir = UploadsPaths::dir('logs');
            if ($dir === '') {
                $baseDir = defined('WP_CONTENT_DIR') ? WP_CONTENT_DIR : dirname(ABSPATH) . '/wp-content';
                $dir     = $baseDir . '/uploads/' . UploadsPaths::base() . '/logs';
            }
            $this->logDir  = rtrim($dir, '/') . '/';
            $this->logFile = $this->logDir . 'jkd-toolkit.log';
        }

        // Below PHP 8.3, an append does NOT invalidate the cached stat() for the
        // file it just grew - and this service writes and then reads the same file
        // within one request. `maybeRotate()` stats before every write, so the last
        // cached size is the size BEFORE the last line went in: `tail()` seeks from
        // it and silently drops that line, and `summary()` builds its count-cache
        // key from it and answers with stale tallies. Every public method routes
        // through here, so this is the one place the cache has to be dropped.
        clearstatcache(true, $this->logFile);
    }

    /**
     * Write a log entry.
     *
     * @param string               $level   Log level (e.g. ERROR, WARNING, INFO).
     * @param string               $message Human-readable log message.
     * @param array<string, mixed> $context Optional key/value context data.
     */
    public function log(string $level, string $message, array $context = []): void
    {
        $contextJson = $context ? ' | ' . json_encode($context) : '';

        // A record raised on a path that runs every request - the integrations
        // registry builds on `init` - wrote the same lines on every page view:
        // 99k copies of one warning in a week, burying everything else in the file.
        $seen = 'jkd_toolkit_log_seen_' . md5($level . $message . $contextJson);
        if (get_transient($seen) !== false) {
            return;
        }
        set_transient($seen, 1, self::REPEAT_WINDOW);

        // Pro's diagnostics reporter listens here for records carrying a `report` code.
        if (function_exists('do_action')) {
            do_action('jkd-toolkit/log/recorded', $level, $message, $context);
        }

        $timestamp       = gmdate('Y-m-d H:i:s');
        $this->pending[] = "[{$timestamp}] [{$level}] {$message}{$contextJson}" . PHP_EOL;

        if (!$this->flushHooked && function_exists('add_action')) {
            // `shutdown` still runs after a fatal error, so the record that
            // explains the fatal is not lost with the request.
            add_action('shutdown', [$this, 'flush']);
            $this->flushHooked = true;
        }
    }

    /**
     * Write the buffered records: one read and one write per request, whatever
     * the number of records. Rotates first when the file is at the ceiling.
     */
    public function flush(): void
    {
        if ($this->pending === []) {
            return;
        }

        $this->resolvePaths();
        $this->ensureDir();

        $existing = Filesystem::read((string) $this->logFile) ?? '';
        if (strlen($existing) >= self::MAX_SIZE) {
            Filesystem::get()?->move((string) $this->logFile, $this->logFile . '.old', true);
            $existing = '';
        }

        Filesystem::write((string) $this->logFile, $existing . implode('', $this->pending));
        $this->pending = [];
        clearstatcache(true, (string) $this->logFile);
    }

    /** The whole log, including anything still buffered this request. */
    private function contents(): string
    {
        $this->flush();
        $this->resolvePaths();

        return Filesystem::read((string) $this->logFile) ?? '';
    }

    /**
     * Log an error-level message.
     *
     * @param string               $message
     * @param array<string, mixed> $context
     */
    public function error(string $message, array $context = []): void
    {
        $this->log('ERROR', $message, $context);
    }

    /**
     * Log a warning-level message.
     *
     * @param string               $message
     * @param array<string, mixed> $context
     */
    public function warning(string $message, array $context = []): void
    {
        $this->log('WARNING', $message, $context);
    }

    /**
     * Log an informational message.
     *
     * @param string               $message
     * @param array<string, mixed> $context
     */
    public function info(string $message, array $context = []): void
    {
        $this->log('INFO', $message, $context);
    }

    /**
     * Summarize the current log file for the System Info screen: record count,
     * error/warning tallies, byte size, and last-modified time. Scans the file
     * once (it is capped at 2MB by rotation, so a full read is cheap).
     *
     * @return array{exists: bool, total: int, errors: int, warnings: int, size: int, modified: int|null, path: string}
     */
    public function summary(): array
    {
        $this->flush();
        $this->resolvePaths();

        $base = [
            'exists'   => false,
            'total'    => 0,
            'errors'   => 0,
            'warnings' => 0,
            'size'     => 0,
            'modified' => null,
            'path'     => $this->relativePath(),
        ];

        if (!is_file($this->logFile)) {
            return $base;
        }

        // The file only changes by a flush or a rotation, both of which move
        // size+mtime - so that pair is an exact cache key, and a second visit to
        // System Info costs one option read.
        $stamp  = filesize($this->logFile) . '|' . ((int) filemtime($this->logFile));
        $cached = function_exists('get_transient') ? get_transient(self::COUNT_KEY) : false;
        if (is_array($cached) && ($cached['stamp'] ?? null) === $stamp) {
            return array_merge($base, [
                'exists'   => true,
                'total'    => (int) $cached['total'],
                'errors'   => (int) $cached['errors'],
                'warnings' => (int) $cached['warnings'],
                'size'     => (int) filesize($this->logFile),
                'modified' => ((int) filemtime($this->logFile)) ?: null,
            ]);
        }

        // The file is capped at 2MB, so one read is cheap.
        $errors   = 0;
        $warnings = 0;
        $total    = 0;

        foreach (explode("\n", $this->contents()) as $line) {
            $line = rtrim($line);
            if ($line === '') {
                continue;
            }
            $total++;
            if (str_contains($line, '] [ERROR]')) {
                $errors++;
            } elseif (str_contains($line, '] [WARNING]')) {
                $warnings++;
            }
        }

        if (function_exists('set_transient')) {
            set_transient(
                self::COUNT_KEY,
                ['stamp' => $stamp, 'total' => $total, 'errors' => $errors, 'warnings' => $warnings],
                DAY_IN_SECONDS,
            );
        }

        return [
            'exists'   => true,
            'total'    => $total,
            'errors'   => $errors,
            'warnings' => $warnings,
            'size'     => (int) filesize($this->logFile),
            'modified' => ($mtime = filemtime($this->logFile)) !== false ? $mtime : null,
            'path'     => $this->relativePath(),
        ];
    }

    /**
     * Return the last $maxLines log records (newest last), for the in-app viewer.
     *
     * @return list<string>
     */
    public function tail(int $maxLines = 500): array
    {
        $this->flush();
        $this->resolvePaths();

        if ($maxLines < 1 || !is_file($this->logFile)) {
            return [];
        }

        $buffer = $this->contents();

        $lines = array_values(array_filter(
            array_map('rtrim', explode("\n", $buffer)),
            static fn(string $l): bool => $l !== '',
        ));

        // array_slice() with a negative offset already returns the whole array
        // when it is shorter than the count asked for.
        return array_slice($lines, -$maxLines);
    }

    /**
     * Stream the whole log to output, for download. Returns false when there is
     * nothing to send.
     *
     * Echoed, not returned into a JSON response: a string there is also its
     * escaped copy plus WP's own serialization, for a request whose only job is
     * to hand over a file.
     */
    public function stream(): bool
    {
        $this->resolvePaths();

        $contents = $this->contents();
        if ($contents === '') {
            return false;
        }

        echo $contents; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- the raw log, served as a text/plain download.

        return true;
    }

    /** Absolute path of the log file, for a caller that streams it itself. */
    public function path(): string
    {
        $this->resolvePaths();

        return (string) $this->logFile;
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------


    /**
     * Log file path relative to wp-content, for display (never the absolute
     * server path, which would leak the filesystem layout).
     */
    private function relativePath(): string
    {
        $this->resolvePaths();
        return 'uploads/' . UploadsPaths::subdir('logs') . '/' . basename((string) $this->logFile);
    }

    /**
     * Create the log directory if it does not exist.
     */
    private function ensureDir(): void
    {
        if (!is_dir($this->logDir)) {
            wp_mkdir_p($this->logDir);
        }
    }

}
