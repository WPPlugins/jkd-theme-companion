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
 *
 * Only IDs that resolve to a real, existing `attachment` post survive.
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

            $content = (string) get_post_field('post_content', $postId);
            foreach ($this->attachmentIdsFromContent($content) as $cid) {
                $found[$cid] = true;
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

        if (preg_match_all('/wp-image-(\d+)/', $content, $m)) {
            foreach ($m[1] as $n) {
                $ids[] = (int) $n;
            }
        }

        // Block attributes: {"id":123} on image / cover / gallery / media-text.
        if (preg_match_all('/"id"\s*:\s*(\d+)/', $content, $m)) {
            foreach ($m[1] as $n) {
                $ids[] = (int) $n;
            }
        }

        // [gallery ids="1, 2, 3"]
        if (preg_match_all('/\[gallery[^\]]*ids="([0-9,\s]+)"/', $content, $m)) {
            foreach ($m[1] as $list) {
                foreach (preg_split('/[\s,]+/', $list) ?: [] as $n) {
                    if ($n !== '') {
                        $ids[] = (int) $n;
                    }
                }
            }
        }

        return array_values(array_filter(array_unique($ids), static fn(int $n): bool => $n > 0));
    }
}
