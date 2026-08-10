<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Remap;

/**
 * Translates every SOURCE-site id embedded in imported content into its target-site
 * id. The single choke point through which {@see IdMap} is read.
 *
 * ## Why this exists
 *
 * A pack carries the ids of the site it was exported from. Those ids mean nothing
 * on the target site - worse, they usually mean something WRONG, because a real
 * customer site already has posts 1..500. Keeping a source id is never the safe
 * option: on an empty site it renders nothing (honest), but on a populated site it
 * silently resolves to a stranger's content. A `wp:block {"ref":312}` would inline
 * someone else's draft into the demo page.
 *
 * So the policy is absolute: **an unmapped reference is DROPPED, never kept.**
 * Dropping means removing the attribute, not cutting markup - for the `ref`-style
 * attributes that WordPress requires, an absent/zero ref makes the block render
 * nothing, which is exactly the degradation we want.
 *
 * ## Why not parse_blocks() / serialize_blocks()
 *
 * The obvious implementation is `serialize_blocks(parse_blocks($html))`. We
 * deliberately do NOT do that: the round-trip is not guaranteed byte-identical, and
 * an importer whose one job is to reproduce content exactly cannot afford a
 * normalisation pass over markup it was not asked to touch.
 *
 * Instead we rewrite ONLY the JSON attribute object inside a block delimiter
 * comment (`<!-- wp:image {"id":5} -->`). Structure, whitespace and inner HTML are
 * byte-preserved. A delimiter whose JSON we cannot parse is left completely alone -
 * we never corrupt what we do not understand. As a bonus the core is pure PHP, so
 * it is unit-testable without a WordPress bootstrap.
 *
 * ## Why guessing is banned
 *
 * `{"id": 12}` on a core/image is an attachment id. `{"width": 12}` is not. There is
 * no safe heuristic that separates "an int that is an id" from "an int". Any such
 * heuristic corrupts data. Every reference this class rewrites is therefore
 * DECLARED, in {@see BLOCK_REFS} - and an unknown third-party block is left
 * untouched by design.
 */
final class IdRemapper
{
    /**
     * Declared id-bearing block attributes.
     *
     * `path` is a dot path into the block's attrs, where `*` matches every element
     * of a list (or every key of a map). `ns` is the id namespace, or `kind` when
     * the block carries a sibling attribute that says which namespace applies.
     */
    private const BLOCK_REFS = [
        'core/image'              => [['path' => 'id', 'ns' => IdMap::ATTACHMENTS]],
        'core/cover'              => [['path' => 'id', 'ns' => IdMap::ATTACHMENTS]],
        'core/video'              => [['path' => 'id', 'ns' => IdMap::ATTACHMENTS]],
        'core/audio'              => [['path' => 'id', 'ns' => IdMap::ATTACHMENTS]],
        'core/file'               => [['path' => 'id', 'ns' => IdMap::ATTACHMENTS]],
        'core/media-text'         => [['path' => 'mediaId', 'ns' => IdMap::ATTACHMENTS]],
        // Gallery v1 carried a flat id list; v2 nests core/image blocks (handled by
        // the recursion). Both shapes appear in the wild.
        'core/gallery'            => [['path' => 'ids.*', 'ns' => IdMap::ATTACHMENTS]],
        // A dangling `ref` is the single most dangerous reference in the block
        // vocabulary: it inlines whatever post happens to hold that id.
        'core/block'              => [['path' => 'ref', 'ns' => IdMap::POSTS]],
        'core/navigation'         => [['path' => 'ref', 'ns' => IdMap::POSTS]],
        // `kind` decides the namespace: post-type -> posts, taxonomy -> terms.
        // Unmapped drops the binding but keeps `url`, so the link still works - it
        // just stops being object-bound.
        'core/navigation-link'    => [['path' => 'id', 'ns' => 'kind', 'kind_path' => 'kind']],
        'core/navigation-submenu' => [['path' => 'id', 'ns' => 'kind', 'kind_path' => 'kind']],
        'core/query'              => [
            ['path' => 'query.parents.*', 'ns' => IdMap::POSTS],
            ['path' => 'query.exclude.*', 'ns' => IdMap::POSTS],
            ['path' => 'query.taxQuery.*.*', 'ns' => IdMap::TERMS],
        ],
        'core/latest-posts'       => [['path' => 'categories.*.id', 'ns' => IdMap::TERMS]],
    ];

    /** `kind` attribute value => id namespace. */
    private const KINDS = [
        'post-type' => IdMap::POSTS,
        'taxonomy'  => IdMap::TERMS,
    ];

    /**
     * Attributes to strip alongside a dropped `kind`-bound id, so the block
     * degrades cleanly to a plain custom link instead of a half-bound one.
     */
    private const KIND_COMPANIONS = ['kind', 'type'];

    public function __construct(
        private readonly IdMap $map,
        private readonly RemapWarnings $warnings,
    ) {}

    /**
     * Rewrite every declared reference inside a post_content body.
     *
     * Three independent passes, all of them required:
     *   1. block attributes  - `{"id":5}` in the delimiter comment
     *   2. inner HTML        - `wp-image-5`, `[gallery ids="1,2"]`
     *   3. URLs              - the source media URL -> where the file actually landed
     *
     * Skipping (2) would be the classic half-fix: the block would render correctly
     * today, but the editor resyncs an image block from its `wp-image-N` class, so
     * the next save would silently rebind it to the wrong media.
     *
     * @param string $surface Where this content came from, for the warning log.
     */
    public function content(string $html, string $surface): string
    {
        if ($html === '') {
            return '';
        }

        $html = $this->remapBlockAttributes($html, $surface);
        $html = $this->remapInnerHtml($html, $surface);

        return $this->remapUrls($html);
    }

    /**
     * Replace every source media URL with the address the file actually got.
     *
     * Longest source first - see {@see IdMap::urls()}.
     */
    public function remapUrls(string $text): string
    {
        $urls = $this->map->urls();
        if ($urls === [] || $text === '') {
            return $text;
        }

        return str_replace(array_keys($urls), array_values($urls), $text);
    }

    /**
     * Translate one id, or null to DROP it.
     *
     * The only place {@see IdMap} is read, and the only place a drop is recorded.
     */
    public function id(int $sourceId, string $namespace, string $surface): ?int
    {
        if ($sourceId <= 0) {
            return null;
        }

        $target = $this->map->get($namespace, $sourceId);
        if ($target === null) {
            $this->warnings->drop($surface, $namespace, $sourceId);
        }

        return $target;
    }

    // -------------------------------------------------------------------------
    // Pass 1: block delimiter attributes
    // -------------------------------------------------------------------------

    /**
     * Rewrite the JSON attrs of every declared block, in place, leaving the rest of
     * the document byte-identical.
     *
     * The pattern matches a block delimiter's opening comment and captures its JSON
     * object. A block with no attrs (`<!-- wp:paragraph -->`) carries no ids and is
     * not matched at all.
     */
    private function remapBlockAttributes(string $html, string $surface): string
    {
        if (!str_contains($html, '<!-- wp:')) {
            return $html;
        }

        $pattern = '/<!--\s+wp:([a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)?)\s+(\{.*?\})\s+(\/?)-->/s';

        $result = preg_replace_callback(
            $pattern,
            function (array $m) use ($surface): string {
                $name = $this->qualifyBlockName($m[1]);
                $specs = self::BLOCK_REFS[$name] ?? null;
                if ($specs === null) {
                    return $m[0];
                }

                $attrs = json_decode($m[2], true);
                if (!is_array($attrs)) {
                    // Not JSON we understand - never corrupt what we cannot parse.
                    return $m[0];
                }

                $changed = false;
                foreach ($specs as $spec) {
                    $changed = $this->applySpec($attrs, $spec, $surface) || $changed;
                }

                if (!$changed) {
                    return $m[0];
                }

                // An emptied attrs array must serialize as `{}`, not `[]` - the block
                // parser expects a JSON object and would choke on a list.
                $encoded = $attrs === [] ? '{}' : wp_json_encode($attrs);
                if (!is_string($encoded)) {
                    return $m[0];
                }

                return '<!-- wp:' . $m[1] . ' ' . $encoded . ' ' . $m[3] . '-->';
            },
            $html,
        );

        return is_string($result) ? $result : $html;
    }

    /** `image` is shorthand for `core/image` in the serialized form. */
    private function qualifyBlockName(string $name): string
    {
        return str_contains($name, '/') ? $name : 'core/' . $name;
    }

    /**
     * Apply one declared reference to a block's attrs. Returns true when anything
     * changed.
     *
     * @param array<string,mixed>                                  $attrs
     * @param array{path:string,ns:string,kind_path?:string}       $spec
     */
    private function applySpec(array &$attrs, array $spec, string $surface): bool
    {
        $namespace = $spec['ns'];

        if ($namespace === 'kind') {
            $kind      = (string) ($attrs[$spec['kind_path'] ?? 'kind'] ?? '');
            $namespace = self::KINDS[$kind] ?? null;
            if ($namespace === null) {
                // A custom link carries no object binding - nothing to remap.
                return false;
            }

            $changed = $this->walk($attrs, explode('.', $spec['path']), $namespace, $surface);

            // The id was dropped, so the block is no longer bound to an object.
            // Strip the binding attrs too, or the editor will show a broken link
            // to "post 0" instead of a working custom link.
            if ($changed && !isset($attrs['id'])) {
                foreach (self::KIND_COMPANIONS as $companion) {
                    unset($attrs[$companion]);
                }
            }

            return $changed;
        }

        return $this->walk($attrs, explode('.', $spec['path']), $namespace, $surface);
    }

    /**
     * Walk a dot path (with `*` wildcards) and remap the integer leaf it lands on.
     *
     * An unmapped leaf is UNSET - which for a scalar means the attribute disappears,
     * and for a list element means it is filtered out. For the `ref`-style attrs
     * WordPress treats absent as "render nothing", which is the safe outcome.
     *
     * @param array<string|int,mixed> $node
     * @param list<string>            $segments
     */
    private function walk(array &$node, array $segments, string $namespace, string $surface): bool
    {
        $segment = array_shift($segments);
        if ($segment === null) {
            return false;
        }

        // Leaf: remap (or drop) the value at this key.
        if ($segments === []) {
            if ($segment === '*') {
                $changed = false;
                $kept    = [];
                foreach ($node as $key => $value) {
                    $target = $this->leaf($value, $namespace, $surface, $changed);
                    if ($target !== null) {
                        $kept[$key] = $target;
                    }
                }
                if ($changed) {
                    // A list stays a list; a map keeps its keys.
                    $node = array_is_list($node) ? array_values($kept) : $kept;
                }

                return $changed;
            }

            if (!array_key_exists($segment, $node)) {
                return false;
            }

            $changed = false;
            $target  = $this->leaf($node[$segment], $namespace, $surface, $changed);
            if (!$changed) {
                return false;
            }

            if ($target === null) {
                unset($node[$segment]);
            } else {
                $node[$segment] = $target;
            }

            return true;
        }

        // Branch: descend. A child that ends up empty is removed rather than left
        // behind - an empty taxQuery is NOT the same query as no taxQuery (it
        // matches nothing, instead of falling back to "all posts").
        if ($segment === '*') {
            $changed = false;
            foreach (array_keys($node) as $key) {
                if (!is_array($node[$key])) {
                    continue;
                }
                if ($this->walk($node[$key], $segments, $namespace, $surface)) {
                    $changed = true;
                    if ($node[$key] === []) {
                        unset($node[$key]);
                    }
                }
            }

            return $changed;
        }

        if (!isset($node[$segment]) || !is_array($node[$segment])) {
            return false;
        }

        $changed = $this->walk($node[$segment], $segments, $namespace, $surface);

        if ($changed && $node[$segment] === []) {
            unset($node[$segment]);
        }

        return $changed;
    }

    /**
     * Remap a single leaf value. Sets $changed when it touched anything, so the
     * caller can tell "dropped to null" apart from "was never an id".
     */
    private function leaf(mixed $value, string $namespace, string $surface, bool &$changed): ?int
    {
        if (!is_int($value) && !(is_string($value) && ctype_digit($value))) {
            return null;
        }

        $sourceId = (int) $value;
        if ($sourceId <= 0) {
            return null;
        }

        $changed = true;

        return $this->id($sourceId, $namespace, $surface);
    }

    // -------------------------------------------------------------------------
    // Pass 2: ids embedded in inner HTML
    // -------------------------------------------------------------------------

    /**
     * Rewrite ids that live in the markup rather than in a block attribute.
     *
     * `wp-image-N` is not cosmetic: WordPress resolves srcset/sizes from it, and the
     * editor uses it to resync an image block. A stale one silently rebinds the
     * block to whatever attachment now holds that id.
     */
    private function remapInnerHtml(string $html, string $surface): string
    {
        $html = $this->remapImageClass($html, $surface);

        return $this->remapGalleryShortcode($html, $surface);
    }

    private function remapImageClass(string $html, string $surface): string
    {
        if (!str_contains($html, 'wp-image-')) {
            return $html;
        }

        $result = preg_replace_callback(
            '/\bwp-image-(\d+)\b/',
            function (array $m) use ($surface): string {
                $target = $this->id((int) $m[1], IdMap::ATTACHMENTS, $surface);

                // Unmapped: strip the class entirely. The <img> still renders from
                // its src; it simply loses its (wrong) attachment binding.
                return $target === null ? '' : 'wp-image-' . $target;
            },
            $html,
        );

        return is_string($result) ? $result : $html;
    }

    private function remapGalleryShortcode(string $html, string $surface): string
    {
        if (!str_contains($html, '[gallery')) {
            return $html;
        }

        $result = preg_replace_callback(
            '/\[gallery\b([^\]]*)\bids=(["\'])([\d,\s]*)\2/',
            function (array $m) use ($surface): string {
                $ids = [];
                foreach (explode(',', $m[3]) as $raw) {
                    $sourceId = (int) trim($raw);
                    $target   = $sourceId > 0 ? $this->id($sourceId, IdMap::ATTACHMENTS, $surface) : null;
                    if ($target !== null) {
                        $ids[] = $target;
                    }
                }

                return '[gallery' . $m[1] . 'ids=' . $m[2] . implode(',', $ids) . $m[2];
            },
            $html,
        );

        return is_string($result) ? $result : $html;
    }
}
