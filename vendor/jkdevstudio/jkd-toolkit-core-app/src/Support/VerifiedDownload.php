<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Downloads a package and checks it against a published SHA-256, so tampered
 * bytes never reach the upgrader. Shared by every installer that takes a signed
 * download URL from the Hub.
 */
final class VerifiedDownload
{
    /**
     * A failed download (`download_failed`) and a checksum mismatch
     * (`checksum_failed`) are reported apart. On success the caller owns the
     * returned file and deletes it.
     *
     * @return array{file: string}|array{code: string, error: string}
     */
    public static function fetch(string $url, string $sha256): array
    {
        $tempZip = download_url($url, 60);
        if (is_wp_error($tempZip)) {
            return ['code' => 'download_failed', 'error' => 'The download failed: ' . $tempZip->get_error_message()];
        }

        $actual = hash_file('sha256', $tempZip);
        if (!is_string($actual) || !hash_equals(strtolower($sha256), $actual)) {
            wp_delete_file($tempZip);

            return ['code' => 'checksum_failed', 'error' => 'The downloaded file did not match its checksum.'];
        }

        return ['file' => $tempZip];
    }
}
