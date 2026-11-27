<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Export;

/**
 * Resolves the set of attachment IDs a selection of posts actually depends on.
 *
 * The whole point of demo "packs" is that exporting two pages must pull in ONLY
 * the media those two pages reference - never the site's entire media library.
 * We gather, per selected post:
 *   - the featured image (`_thumbnail_id`)
 *   - attachments embedded in the content (classic `wp-image-N`, block `"id":N`
 *     for image / cover / gallery / media-text blocks, and `[gallery ids="..."]`)
 *   - attachments uploaded to the post (children with `post_parent` = the post)
 *   - attachment ids sitting in the post's META - a custom field's image, a
 *     gallery, a repeater row. Without this an export in `used` mode shipped a
 *     demo whose custom-field images were simply absent, and the import then had
 *     nothing to remap them to.
 *   - upload URLs anywhere in either (a cover background, a builder image, a
 *     Customizer logo stored as a URL), sized or `-scaled` files included.
 *
 * Only IDs that resolve to a real, existing `attachment` post survive - which is
 * also what makes the loose scan safe: a numeric value that is not an attachment
 * id fails that check and is dropped. A number that happens to BE one ships an
 * extra file, which costs bytes and breaks nothing.
 */
final class MediaDependencyResolver
{
    /**
     * @param  list<int> $postIds
     * @return list<int> distinct attachment IDs referenced by the given posts
     */
    public function resolve(array $postIds): array
    {
        $found = [];

        foreach ($postIds as $postId) {
            $postId = (int) $postId;
            if ($postId <= 0) {
                continue;
            }

            $thumb = (int) get_post_meta($postId, '_thumbnail_id', true);
            if ($thumb > 0) {
                $found[$thumb] = true;
            }

            foreach ($this->idsFromMeta([get_post_field('post_content', $postId), (array) get_post_meta($postId)]) as $id) {
                $found[$id] = true;
            }

            $children = get_children([
                'post_parent' => $postId,
                'post_type'   => 'attachment',
                'numberposts' => -1,
                'fields'      => 'ids',
            ]);
            foreach ((array) $children as $cid) {
                $found[(int) $cid] = true;
            }
        }

        $out = [];
        foreach (array_keys($found) as $id) {
            if ($id > 0 && get_post_type($id) === 'attachment') {
                $out[] = $id;
            }
        }

        return array_values(array_unique($out));
    }

    /**
     * Candidate attachment ids anywhere in a value: post content, a meta map, a
     * settings store.
     *
     * Values arrive as WordPress stores them - a scalar, a serialized array, a JSON
     * string from the Custom Fields adapters, block markup - so every shape is
     * walked and every integer-looking leaf is offered. Block attributes are just
     * JSON inside the markup, which is how `mediaId`, a gallery's `ids` and a
     * custom block's image field are found without naming any of them.
     *
     * @return list<int>
     */
    public function idsFromMeta(mixed $value): array
    {
        $out = [];
        $this->collect($value, $out);

        return array_values(array_unique(array_filter($out, static fn(int $id): bool => $id > 0)));
    }

    /** @param list<int> $out */
    private function collect(mixed $value, array &$out, int $depth = 0): void
    {
        if ($depth > 32) {
            return;
        }
        if (is_array($value) || is_object($value)) {
            foreach ((array) $value as $inner) {
                $this->collect($inner, $out, $depth + 1);
            }
            return;
        }
        if (is_int($value) || (is_string($value) && ctype_digit($value))) {
            $out[] = (int) $value;
            return;
        }
        if (!is_string($value) || $value === '') {
            return;
        }

        $trimmed = trim($value);
        if ($trimmed !== '' && ($trimmed[0] === '[' || $trimmed[0] === '{')) {
            $decoded = json_decode($trimmed, true);
            if (is_array($decoded)) {
                $this->collect($decoded, $out, $depth + 1);
                return;
            }
        }
        if (is_serialized($trimmed)) {
            $decoded = @unserialize($trimmed, ['allowed_classes' => false]);
            if (is_array($decoded)) {
                $this->collect($decoded, $out, $depth + 1);
                return;
            }
        }

        array_push($out, ...$this->attachmentIdsFromContent($value));
    }

    /**
     * Attachment ids among a set of candidates - the meta-only entry point for
     * objects that are not posts (a term's cover image).
     *
     * @param  array<string,mixed> $meta
     * @return list<int>
     */
    public function resolveFromMeta(array $meta): array
    {
        $out = [];
        foreach ($this->idsFromMeta($meta) as $id) {
            if (get_post_type($id) === 'attachment') {
                $out[] = $id;
            }
        }

        return array_values(array_unique($out));
    }

    /**
     * Parse attachment IDs out of post content - classic editor image classes,
     * Gutenberg block `id` attributes, and the legacy gallery shortcode.
     *
     * @return list<int>
     */
    private function attachmentIdsFromContent(string $content): array
    {
        if ($content === '') {
            return [];
        }

        $ids = [];

        foreach (parse_blocks($content) as $block) {
            $this->collectBlockAttrs($block, $ids);
        }

        if (preg_match_all('/wp-image-(\d+)/', $content, $m)) {
            foreach ($m[1] as $n) {
                $ids[] = (int) $n;
            }
        }

        // [gallery ids="1, 2, 3"], [playlist ids=...]
        if (preg_match_all('/\[(?:gallery|playlist)[^\]]*\b(?:ids|include)="([0-9,\s]+)"/', $content, $m)) {
            foreach ($m[1] as $list) {
                foreach (preg_split('/[\s,]+/', $list) ?: [] as $n) {
                    if ($n !== '') {
                        $ids[] = (int) $n;
                    }
                }
            }
        }

        foreach ($this->idsFromUploadUrls($content) as $id) {
            $ids[] = $id;
        }

        return array_values(array_filter(array_unique($ids), static fn(int $n): bool => $n > 0));
    }

    /**
     * @param array<string,mixed> $block
     * @param list<int>           $ids
     */
    private function collectBlockAttrs(array $block, array &$ids): void
    {
        $attrs = [];
        $this->collect($block['attrs'] ?? [], $attrs);
        array_push($ids, ...$attrs);

        foreach ((array) ($block['innerBlocks'] ?? []) as $inner) {
            $this->collectBlockAttrs((array) $inner, $ids);
        }
    }

    /**
     * Attachments named by URL: the file itself, one of its generated sizes
     * (`hero-1024x683.jpg`) or the original behind a `-scaled` copy.
     *
     * @return list<int>
     */
    private function idsFromUploadUrls(string $text): array
    {
        $base = (string) (wp_upload_dir()['baseurl'] ?? '');
        if ($base === '' || !str_contains($text, (string) wp_parse_url($base, PHP_URL_HOST))) {
            return [];
        }

        $text = str_replace('\\/', '/', $text);
        $path = preg_quote((string) preg_replace('#^https?:#', '', $base), '#');
        if (!preg_match_all('#(?:https?:)?' . $path . '/[^\s"\'<>()]+?\.[a-z0-9]{2,5}(?=[\s"\'<>()?]|$)#i', $text, $m)) {
            return [];
        }

        $ids = [];
        foreach (array_unique($m[0]) as $url) {
            $url  = str_starts_with($url, '//') ? 'https:' . $url : $url;
            $bare = (string) preg_replace('#(?:-\d+x\d+|-scaled)(\.[a-z0-9]+)$#i', '$1', $url);
            // A size of a big image is named from the ORIGINAL, while the attachment
            // itself is the `-scaled` copy: hero-1024x683.jpg belongs to hero-scaled.jpg.
            $candidates = [$url, $bare, (string) preg_replace('#(\.[a-z0-9]+)$#i', '-scaled$1', $bare)];
            // A WebP/AVIF copy written next to the upload by an optimizer is not an
            // attachment of its own: the attachment is the original-format file.
            foreach ($candidates as $candidate) {
                array_push($candidates, ...self::sidecarOriginals($candidate));
            }
            foreach (array_unique($candidates) as $candidate) {
                $id = attachment_url_to_postid($candidate);
                if ($id > 0) {
                    $ids[] = $id;
                    break;
                }
            }
        }

        return $ids;
    }

    /**
     * The original-format names an optimizer's `.webp` / `.avif` copy can stand for:
     * `11-scaled.webp` -> `11-scaled.jpg`, `.jpeg`, `.png`. Empty for any other file.
     *
     * @return list<string>
     */
    public static function sidecarOriginals(string $url): array
    {
        if (preg_match('#^(.+)\.(?:webp|avif)$#i', $url, $m) !== 1) {
            return [];
        }

        return [$m[1] . '.jpg', $m[1] . '.jpeg', $m[1] . '.png'];
    }
}
