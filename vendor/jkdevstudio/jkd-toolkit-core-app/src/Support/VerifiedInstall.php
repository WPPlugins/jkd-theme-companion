<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * For a {@see \JkdToolkit\Modules\PluginInstaller\PluginInstaller} subclass:
 * install a plugin ZIP from the Hub only after its checksum matched.
 */
trait VerifiedInstall
{
    /**
     * Download $url, check it against $sha256 and install the verified LOCAL file, so
     * tampered bytes never reach the upgrader. A failed download (`download_failed`)
     * and a checksum mismatch (`checksum_failed`) are reported apart. With no
     * checksum the URL is installed as it is: the Hub sends `sha256: null` until a
     * GitHub-hosted release is first downloaded, and a `download_url` filter
     * override has none either. The signed HTTPS Hub URL is then the only check.
     *
     * @return array{success: bool, plugin_file: ?string, error: ?string, code: ?string}
     */
    public function installVerified(string $url, string $key, ?string $sha256): array
    {
        if ($sha256 === null || trim($sha256) === '') {
            return $this->installFromUrl($url, $key);
        }

        $this->report($key, self::PHASE_PENDING);

        if (trim($url) === '') {
            return $this->fail($key, 'no_url', 'No download URL was provided.');
        }

        $this->loadUpgraderClasses();
        $this->report($key, self::PHASE_DOWNLOADING);

        $download = VerifiedDownload::fetch($url, $sha256);
        if (!isset($download['file'])) {
            return $this->fail($key, $download['code'], $download['error']);
        }
        $tempZip = $download['file'];

        $result = $this->installPackage($tempZip, $key);
        wp_delete_file($tempZip);

        return $result;
    }
}
