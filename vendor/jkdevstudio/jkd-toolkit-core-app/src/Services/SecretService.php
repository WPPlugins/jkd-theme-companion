<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Support\Base64;

/**
 * Symmetric encryption for secret Theme Options values (API keys, tokens).
 *
 * Uses libsodium secretbox (XSalsa20-Poly1305, authenticated). The native
 * extension is not guaranteed - plenty of shared hosts ship PHP without it and
 * WordPress falls back to its bundled sodium_compat polyfill, which implements
 * everything here EXCEPT sodium_memzero(). The 32-byte key is
 * derived from the site's WordPress salts (`wp_salt('secure_auth')`) via BLAKE2b,
 * so there is NOTHING to configure.
 *
 * Threat model: this protects secrets in a leaked DATABASE dump - the ciphertext
 * is useless without the wp-config salts. It is NOT a defence against full
 * server/filesystem compromise, where the salts are readable and the value can be
 * decrypted. That is the standard, pragmatic bar for storing third-party API keys
 * in a WordPress install (never plaintext in wp_options, but not an HSM either).
 *
 * Stored format: MAGIC . base64(nonce . ciphertext). The MAGIC prefix lets
 * isCiphertext() tell an already-encrypted value (e.g. re-imported from a backup)
 * from a freshly typed plaintext key, so a value is never double-encrypted.
 */
final class SecretService
{
    /** Marks a stored value as JkdToolkit-encrypted. Versioned for future formats. */
    private const MAGIC = 'jkdenc:v1:';

    /**
     * Encrypt a plaintext secret. Empty input returns '' (an unset secret), never
     * a ciphertext of the empty string.
     */
    public function encrypt(string $plaintext): string
    {
        if ($plaintext === '') {
            return '';
        }

        $nonce  = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        $cipher = sodium_crypto_secretbox($plaintext, $nonce, $this->key());
        $out    = self::MAGIC . Base64::encode($nonce . $cipher);

        $this->wipe($plaintext);

        return $out;
    }

    /**
     * Decrypt a stored secret back to plaintext. Returns null when the value is
     * not JkdToolkit-encrypted or the ciphertext fails authentication (wrong key,
     * corruption, cross-site restore).
     */
    public function decrypt(string $stored): ?string
    {
        if (!$this->isCiphertext($stored)) {
            return null;
        }

        $raw = Base64::decode(substr($stored, strlen(self::MAGIC)));
        if ($raw === null || strlen($raw) <= SODIUM_CRYPTO_SECRETBOX_NONCEBYTES) {
            return null;
        }

        $nonce  = substr($raw, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        $cipher = substr($raw, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        $plain  = sodium_crypto_secretbox_open($cipher, $nonce, $this->key());

        return $plain === false ? null : $plain;
    }

    /**
     * Wipe a plaintext buffer. WordPress ships the sodium_compat polyfill for
     * hosts without the native extension, and its sodium_memzero() THROWS
     * (PHP cannot securely wipe memory), so saving a secret fataled there.
     */
    private function wipe(string &$value): void
    {
        if (extension_loaded('sodium')) {
            sodium_memzero($value);
        }
    }

    /** True when $value is a JkdToolkit-encrypted string. */
    public function isCiphertext(mixed $value): bool
    {
        return is_string($value) && str_starts_with($value, self::MAGIC);
    }

    /**
     * Last-4-chars hint of the plaintext, for the SPA "saved" display so the user
     * can tell WHICH key is stored without exposing it. '' when unset/undecryptable.
     */
    public function hint(string $stored): string
    {
        $plain = $this->decrypt($stored);
        if ($plain === null || $plain === '') {
            return '';
        }

        $tail = function_exists('mb_substr') ? mb_substr($plain, -4) : substr($plain, -4);
        $this->wipe($plain);

        return (string) $tail;
    }

    /**
     * Resolve the value to STORE for a secret control on save, given the value
     * coming from the SPA/import and the currently stored ciphertext:
     *   - unchanged sentinel (array with __jkd_secret) or missing (null) -> keep current
     *   - already-ciphertext string (backup re-import) -> keep as-is (no double-encrypt)
     *   - non-empty plaintext string -> encrypt
     *   - empty string -> wipe
     */
    public function resolveOnSave(mixed $incoming, string $currentCipher): string
    {
        // Missing key or the SPA's "value unchanged" sentinel object -> preserve.
        if ($incoming === null || is_array($incoming) || !is_string($incoming)) {
            return $currentCipher;
        }

        if ($incoming === '') {
            return '';
        }

        if ($this->isCiphertext($incoming)) {
            return $incoming;
        }

        return $this->encrypt($incoming);
    }

    /**
     * The masked SPA representation of a stored secret: a sentinel object carrying
     * only a "set" flag + a last-4 hint, or '' when unset. The real value
     * (plaintext OR ciphertext) NEVER leaves the server. The SPA posts the sentinel
     * back verbatim for an unchanged field, which resolveOnSave() reads as "keep".
     *
     * @return array{__jkd_secret: true, hint: string}|string
     */
    public function maskForSpa(mixed $stored): array|string
    {
        if (!is_string($stored) || $stored === '') {
            return '';
        }

        return ['__jkd_secret' => true, 'hint' => $this->hint($stored)];
    }

    /**
     * 32-byte secretbox key derived from the site's WordPress salts. A stable
     * fallback keeps unit tests / WP-less CLI deterministic when wp_salt() is
     * absent (those contexts never hold real production secrets).
     */
    private function key(): string
    {
        $salt = function_exists('wp_salt') ? (string) wp_salt('secure_auth') : '';
        if ($salt === '') {
            $salt = 'jkd-toolkit-secret-fallback-key';
        }

        return sodium_crypto_generichash($salt, '', SODIUM_CRYPTO_SECRETBOX_KEYBYTES);
    }
}
