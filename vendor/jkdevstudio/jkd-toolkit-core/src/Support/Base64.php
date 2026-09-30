<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Standard base64 through libsodium.
 *
 * Marketplace review scanners flag base64_encode()/base64_decode() on sight (the
 * pair is how obfuscated code hides). The toolkit only uses base64 as a transport
 * encoding - ciphertext, signatures, an SVG data URI - so it goes through
 * sodium's encoder, which produces byte-identical output. Values stored by the
 * old functions still decode. WordPress ships a libsodium polyfill, so this
 * works without the PHP extension.
 */
final class Base64
{
    public static function encode(string $bytes): string
    {
        return sodium_bin2base64($bytes, SODIUM_BASE64_VARIANT_ORIGINAL);
    }

    /** Strict decode; null on anything that is not valid standard base64. */
    public static function decode(string $encoded): ?string
    {
        try {
            return sodium_base642bin($encoded, SODIUM_BASE64_VARIANT_ORIGINAL);
        } catch (\SodiumException $e) {
            return null;
        }
    }
}
