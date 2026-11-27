<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Strips what makes an SVG a script host: executing or embedding elements, event
 * handler attributes, script URLs, handler-writing animations and stylesheet
 * processing instructions. A file that declares XML entities or does not parse
 * with an <svg> root is refused outright.
 *
 * Used for every SVG the toolkit writes to uploads: demo-import media and the
 * cached Hub catalogue thumbnails.
 */
final class SvgSanitizer
{
    /** Elements that execute, embed or fetch. Removed with their whole subtree. */
    private const FORBIDDEN_ELEMENTS = [
        'script', 'foreignobject', 'iframe', 'embed', 'object', 'handler', 'audio', 'video',
    ];

    /**
     * The sanitized document (its root is <svg>), or why it was refused:
     * 'empty', 'entities' or 'invalid'.
     */
    public static function document(string $svg): \DOMDocument|string
    {
        if (trim($svg) === '') {
            return 'empty';
        }

        // A custom entity is how a 3 KB file becomes 3 GB of memory. Refusing the
        // file is the only answer that costs nothing to be sure about.
        if (preg_match('/<!ENTITY/i', $svg)) {
            return 'entities';
        }

        $dom      = new \DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $loaded   = $dom->loadXML($svg, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = $dom->documentElement;
        if (!$loaded || !$root instanceof \DOMElement || strtolower($root->localName) !== 'svg') {
            return 'invalid';
        }

        if ($dom->doctype !== null) {
            $dom->removeChild($dom->doctype);
        }
        self::strip($dom);

        return $dom;
    }

    /** The sanitized markup, or null when the file is refused. */
    public static function clean(string $svg): ?string
    {
        $dom = self::document($svg);
        if (is_string($dom)) {
            return null;
        }
        $clean = $dom->saveXML();

        return is_string($clean) && $clean !== '' ? $clean : null;
    }

    private static function strip(\DOMDocument $dom): void
    {
        $xpath = new \DOMXPath($dom);

        foreach (iterator_to_array($xpath->query('//*') ?: []) as $node) {
            if (!$node instanceof \DOMElement) {
                continue;
            }

            if (in_array(strtolower($node->localName), self::FORBIDDEN_ELEMENTS, true)) {
                $node->parentNode?->removeChild($node);
                continue;
            }

            // <set attributeName="onload" to="..."> writes a handler onto its target
            // without ever naming one itself.
            $target = strtolower($node->getAttribute('attributeName'));
            if ($target !== '' && (str_starts_with($target, 'on') || str_contains($target, 'href'))) {
                $node->parentNode?->removeChild($node);
                continue;
            }

            foreach (iterator_to_array($node->attributes ?? []) as $attribute) {
                if ($attribute instanceof \DOMAttr && self::isDangerous($attribute)) {
                    $node->removeAttributeNode($attribute);
                }
            }
        }

        // An xml-stylesheet processing instruction pulls in CSS from anywhere it likes.
        foreach (iterator_to_array($xpath->query('//processing-instruction()') ?: []) as $instruction) {
            $instruction->parentNode?->removeChild($instruction);
        }
    }

    private static function isDangerous(\DOMAttr $attribute): bool
    {
        if (str_starts_with(strtolower($attribute->localName ?: $attribute->name), 'on')) {
            return true;
        }

        // Whitespace and control characters between the scheme letters are decoration
        // to a browser and camouflage to a naive check, so they come out first.
        $value = strtolower((string) preg_replace('/[\s\x00-\x20]+/', '', $attribute->value));

        return str_contains($value, 'javascript:')
            || str_contains($value, 'vbscript:')
            || str_contains($value, 'data:text/html');
    }
}
