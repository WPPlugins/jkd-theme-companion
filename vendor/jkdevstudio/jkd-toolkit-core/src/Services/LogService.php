<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Custom log file writer for JkdToolkit.
 *
 * Writes to wp-content/uploads/<theme-slug>/logs/JkdToolkit.log.
 * Rotates the log file when it exceeds 50MB (renames to .log.old and starts fresh).
 * Does NOT write to WP_DEBUG_LOG or the PHP error log.
 */
final class LogService implements LoggerInterface
{
    /**
     * Rotation ceiling.
     *
     * 1MB was too small for what this file is for: a demo import writes a record
     * per step plus one per problem, so an investigation could rotate its own
     * evidence away mid-read. 50MB keeps a long history; what protects the ADMIN
     * screen is reading the tail, not truncating the file.
     */
    private const MAX_SIZE = 52428800; // 50MB

    /** An identical record (level, message, context) is written at most once in this window. */
    private const REPEAT_WINDOW = HOUR_IN_SECONDS;

    /** Cached record counts, keyed by the file's own size + mtime. */
    private const COUNT_KEY = 'jkd_toolkit_log_counts';

    /** Resolved lazily on first use - the theme slug may not be known at construction. */
    private ?string $logDir = null;
    private ?string $logFile = null;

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
            $this->logFile = $this->logDir . 'JkdToolkit.log';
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

        $this->resolvePaths();
        $this->ensureDir();
        $this->maybeRotate();

        $timestamp = gmdate('Y-m-d H:i:s');
        $line      = "[{$timestamp}] [{$level}] {$message}{$contextJson}" . PHP_EOL;

        @file_put_contents($this->logFile, $line, FILE_APPEND | LOCK_EX);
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
     * once (it is capped at 1MB by rotation, so a full read is cheap).
     *
     * @return array{exists: bool, total: int, errors: int, warnings: int, size: int, modified: int|null, path: string}
     */
    public function summary(): array
    {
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

        // Counting 485k lines takes ~75ms at the 50MB ceiling, and the file only
        // ever grows by appends - so size+mtime is an exact cache key. A second
        // visit to System Info costs one option read.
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

        // Streamed, not slurped: the file is allowed to reach 50MB and this runs
        // on every System Info render, so it must not build an array of it.
        $errors   = 0;
        $warnings = 0;
        $total    = 0;

        $handle = @fopen($this->logFile, 'rb');
        if ($handle !== false) {
            while (($line = fgets($handle)) !== false) {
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
            fclose($handle);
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
        $this->resolvePaths();

        if ($maxLines < 1 || !is_file($this->logFile)) {
            return [];
        }

        $handle = @fopen($this->logFile, 'rb');
        if ($handle === false) {
            return [];
        }

        // Read BACKWARDS in chunks until enough newlines have gone by. Reading the
        // whole file to keep its last few hundred lines is what makes a big log
        // expensive to look at - and looking at it is the entire point of keeping
        // one.
        $chunk     = 8192;
        $position  = (int) filesize($this->logFile);
        $buffer    = '';
        $newlines  = 0;

        while ($position > 0 && $newlines <= $maxLines) {
            $read     = min($chunk, $position);
            $position -= $read;

            fseek($handle, $position);
            $piece     = (string) fread($handle, $read);
            $buffer    = $piece . $buffer;
            // Count the NEW piece only: re-counting the growing buffer each pass
            // is O(bytes^2), which is the cost this reader exists to avoid.
            $newlines += substr_count($piece, "\n");
        }

        fclose($handle);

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
     * Never returns the contents as a string: the file is allowed to reach 50MB,
     * and a 50MB string handed to a JSON response is that string plus its escaped
     * copy plus WP's own serialization - a few hundred MB of peak memory for a
     * request whose only job is to hand over a file.
     */
    public function stream(): bool
    {
        $this->resolvePaths();

        if (!is_file($this->logFile) || filesize($this->logFile) === 0) {
            return false;
        }

        return @readfile($this->logFile) !== false;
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

    /**
     * Rotate the log file once it passes MAX_SIZE (50MB).
     * The old log is renamed to JkdToolkit.log.old; new writes start a fresh file,
     * so one rotation back is always still on disk.
     */
    private function maybeRotate(): void
    {
        if (file_exists($this->logFile) && filesize($this->logFile) >= self::MAX_SIZE) {
            // phpcs:ignore WordPress.WP.AlternativeFunctions.rename_rename -- log rotation; WP_Filesystem::move is overkill here.
            @rename($this->logFile, $this->logFile . '.old');
        }
    }
}
