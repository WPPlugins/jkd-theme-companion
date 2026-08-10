<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Custom log file writer for JkdToolkit.
 *
 * Writes to wp-content/uploads/<theme-slug>/logs/JkdToolkit.log.
 * Rotates the log file when it exceeds 1MB (renames to .log.old and starts fresh).
 * Does NOT write to WP_DEBUG_LOG or the PHP error log.
 */
final class LogService implements LoggerInterface
{
    private const MAX_SIZE = 1048576; // 1MB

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
        if ($this->logFile !== null) {
            return;
        }
        $dir = UploadsPaths::dir('logs');
        if ($dir === '') {
            $baseDir = defined('WP_CONTENT_DIR') ? WP_CONTENT_DIR : dirname(ABSPATH) . '/wp-content';
            $dir     = $baseDir . '/uploads/' . UploadsPaths::base() . '/logs';
        }
        $this->logDir  = rtrim($dir, '/') . '/';
        $this->logFile = $this->logDir . 'JkdToolkit.log';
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
        $this->resolvePaths();
        $this->ensureDir();
        $this->maybeRotate();

        $timestamp   = gmdate('Y-m-d H:i:s');
        $contextJson = $context ? ' | ' . json_encode($context) : '';
        $line        = "[{$timestamp}] [{$level}] {$message}{$contextJson}" . PHP_EOL;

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

        $errors   = 0;
        $warnings = 0;
        $total    = 0;
        foreach ($this->readLines() as $line) {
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
        $lines = array_values(array_filter($this->readLines(), static fn(string $l): bool => $l !== ''));
        if (count($lines) <= $maxLines) {
            return $lines;
        }
        return array_slice($lines, -$maxLines);
    }

    /**
     * Full log contents, for download. Empty string when no log exists.
     */
    public function contents(): string
    {
        $this->resolvePaths();
        if (!is_file($this->logFile)) {
            return '';
        }
        return (string) @file_get_contents($this->logFile);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /**
     * Read the log file into trimmed lines. Returns an empty list when absent.
     *
     * @return list<string>
     */
    private function readLines(): array
    {
        if (!is_file($this->logFile)) {
            return [];
        }
        $raw = @file($this->logFile, FILE_IGNORE_NEW_LINES);
        if ($raw === false) {
            return [];
        }
        return array_map('rtrim', $raw);
    }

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
     * Rotate the log file if it exceeds MAX_SIZE bytes.
     * Old log is renamed to JkdToolkit.log.old; new writes start a fresh file.
     */
    private function maybeRotate(): void
    {
        if (file_exists($this->logFile) && filesize($this->logFile) >= self::MAX_SIZE) {
            // phpcs:ignore WordPress.WP.AlternativeFunctions.rename_rename -- log rotation; WP_Filesystem::move is overkill here.
            @rename($this->logFile, $this->logFile . '.old');
        }
    }
}
