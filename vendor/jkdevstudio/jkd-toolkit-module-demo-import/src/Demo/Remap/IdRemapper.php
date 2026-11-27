<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Remap;

use JkdToolkit\Demo\Export\MediaDependencyResolver;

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
    /** A block's opening delimiter: (1) name, (2) JSON attrs, (3) the self-closing slash. */
    public const BLOCK_DELIMITER = '/<!--\s+wp:([a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)?)\s+(\{.*?\})\s+(\/?)-->/s';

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
            // Before WP 7.0: {taxonomy: [ids]}. From 7.0: {include|exclude: {taxonomy: [ids]}}.
            ['path' => 'query.taxQuery.*.*', 'ns' => IdMap::TERMS],
            ['path' => 'query.taxQuery.include.*.*', 'ns' => IdMap::TERMS],
            ['path' => 'query.taxQuery.exclude.*.*', 'ns' => IdMap::TERMS],
            // Users are never mapped (every post goes to the site owner), so an
            // author filter always drops instead of matching a stranger's posts.
            ['path' => 'query.author', 'ns' => self::USERS],
        ],
        'core/latest-posts'       => [
            ['path' => 'categories.*.id', 'ns' => IdMap::TERMS],
            ['path' => 'selectedAuthor', 'ns' => self::USERS],
        ],
        'core/page-list'          => [['path' => 'parentPageID', 'ns' => IdMap::POSTS]],
        // Not an id, but the same failure: a template part scoped to the SOURCE theme
        // renders nothing under any other one.
        'core/template-part'      => [['path' => 'theme', 'ns' => self::STYLESHEET]],
    ];

    /** Pseudo-namespace: the attribute holds a theme stylesheet, rewritten to the running one. */
    private const STYLESHEET = 'stylesheet';

    /** Pseudo-namespace with no ids in it: a user id never maps, so it always drops. */
    private const USERS = 'users';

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

    /** @var array<string, list<array<string,string>>> */
    private readonly array $blockRefs;

    /** @var array{pattern:string, media:array<string,string>, prefixes:array<string,string>}|null */
    private ?array $urlIndex = null;

    /**
     * @param array<string, list<array<string,string>>> $extraBlockRefs Declared refs for
     *        blocks the toolkit does not know itself (theme and plugin blocks), in the
     *        {@see BLOCK_REFS} shape - collected from `jkd-toolkit/demo_import/block_refs`.
     * @param string $stylesheet The running theme, for `core/template-part` scoping.
     */
    public function __construct(
        private readonly IdMap $map,
        private readonly RemapWarnings $warnings,
        array $extraBlockRefs = [],
        private readonly string $stylesheet = '',
    ) {
        $this->blockRefs = self::blockRefSpecs($extraBlockRefs);
    }

    /**
     * The built-in references plus the declared ones, as the importer applies them.
     * The export reads the same list, so both sides agree on what a reference is.
     *
     * @param  array<string, list<array<string,string>>> $extraBlockRefs
     * @return array<string, list<array<string,string>>>
     */
    public static function blockRefSpecs(array $extraBlockRefs = []): array
    {
        return array_merge(self::BLOCK_REFS, $extraBlockRefs);
    }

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
     * Point every URL into the SOURCE site at where it lives here, in one pass.
     *
     * A URL is found by its source host and read up to its natural end (a quote,
     * a space, a bracket), in every form content stores it:
     *   - plain, protocol-relative and `www.` (`https://`, `//`);
     *   - JSON-escaped `https:\/\/` (block attrs, builder documents in content) and
     *     escaped twice (JSON inside a JSON string);
     *   - URL-encoded `https%3A%2F%2F` (share links, dynamic-tag settings).
     * Each match is decoded, resolved, and written back in the SAME form.
     *
     * Resolution, most specific first: the exact file a sideloaded attachment got;
     * else the uploads base; else the home URL - both on a path boundary, so
     * `/verba` never swallows `/verba-dark`, and a host must END where it matched,
     * so `demo.test` never rewrites `demo.test.evil.com`. A home link that picks a
     * post by id (`?page_id=`, `?p=`, `?attachment_id=`) has that id translated too.
     *
     * One pass is load-bearing: a sequential replace re-scans its own output, and on
     * a network where the target lives under the source (`/site3` on the same host)
     * that produced `/sites/3/sites/3/`.
     */
    public function remapUrls(string $text): string
    {
        if ($text === '') {
            return $text;
        }

        $index = $this->urlIndex();
        if ($index['pattern'] === '') {
            return $text;
        }

        $result = preg_replace_callback(
            $index['pattern'],
            fn(array $m): string => $this->rewriteUrlMatch($m, $index),
            $text,
        );

        return is_string($result) ? $result : $text;
    }

    /**
     * @return array{pattern:string, media:array<string,string>, prefixes:array<string,string>}
     */
    private function urlIndex(): array
    {
        if ($this->urlIndex !== null) {
            return $this->urlIndex;
        }

        $hosts    = [];
        $media    = [];
        $prefixes = [];

        foreach ($this->map->urls() as $source => $target) {
            $key = self::canonical($source);
            if ($key !== null) {
                $media[$key['key']]         = $target;
                $hosts[$key['host']]        = true;
            }
        }
        foreach ($this->map->prefixes() as $source => $target) {
            $key = self::canonical($source);
            if ($key !== null) {
                $prefixes[$key['key']] = $target;
                $hosts[$key['host']]   = true;
            }
        }
        uksort($prefixes, static fn(string $a, string $b): int => strlen($b) <=> strlen($a));

        if ($hosts === []) {
            return $this->urlIndex = ['pattern' => '', 'media' => [], 'prefixes' => []];
        }

        $host = '(?:www\\.)?(?:' . implode('|', array_map(
            static fn(string $h): string => preg_quote($h, '#'),
            array_keys($hosts),
        )) . ')';

        // A host ends at a path, query, quote, space, bracket or backslash - never at a
        // letter, digit, dot or dash, which would make it a different host. `\x5C` is a
        // backslash: JSON writes a slash as `\/`, and escapes that escape again
        // (`\\/` or `\\\/`) when the JSON sits inside another JSON string.
        $pattern = '#'
            . '(?<double>(?:https?:)?\x5C{2,3}/\x5C{2,3}/' . $host . '(?![\w.-])(?:\x5C{2,3}/|[^\s"\'<>()\x5C])*)'
            . '|(?<escaped>(?:https?:)?\x5C/\x5C/' . $host . '(?![\w.-])(?:\x5C/|[^\s"\'<>()\x5C])*)'
            . '|(?<encoded>https?%3A%2F%2F' . $host . '(?![\w.-])(?:[\w.~+-]|%[0-9A-Fa-f]{2})*)'
            . '|(?<plain>(?:https?:)?//' . $host . '(?![\w.-])[^\s"\'<>()\x5C]*)'
            . '#i';

        return $this->urlIndex = ['pattern' => $pattern, 'media' => $media, 'prefixes' => $prefixes];
    }

    /**
     * Scheme-less, `www.`-less key with a lowercased host: every form of one URL
     * reduces to the same key.
     *
     * @return array{key:string, host:string}|null
     */
    private static function canonical(string $url): ?array
    {
        if (preg_match('~^(?:[a-z][a-z0-9+.-]*:)?//(?:www\.)?([^/?#]+)(.*)$~i', $url, $m) !== 1) {
            return null;
        }
        $host = strtolower($m[1]);

        return ['key' => '//' . $host . $m[2], 'host' => $host];
    }

    /**
     * @param array<int|string,string>                                                  $m
     * @param array{pattern:string, media:array<string,string>, prefixes:array<string,string>} $index
     */
    private function rewriteUrlMatch(array $m, array $index): string
    {
        $original = $m[0];
        $form     = match (true) {
            ($m['double'] ?? '') !== ''  => 'double',
            ($m['escaped'] ?? '') !== '' => 'escaped',
            ($m['encoded'] ?? '') !== '' => 'encoded',
            default                      => 'plain',
        };

        // The escape run a double-escaped URL used (`\\/` or `\\\/`), so it goes back
        // the same way.
        $run = preg_match('~\x5C{3}/~', $original) === 1 ? '\\\\\\/' : '\\\\/';

        $url = match ($form) {
            'double'  => str_replace($run, '/', $original),
            'escaped' => str_replace('\\/', '/', $original),
            'encoded' => rawurldecode($original),
            default   => $original,
        };

        $canonical = self::canonical($url);
        if ($canonical === null) {
            return $original;
        }

        $target = $this->resolveUrl($canonical['key'], $index);
        if ($target === null) {
            return $original;
        }

        // A protocol-relative source stays protocol-relative.
        if (!preg_match('~^https?:~i', $url)) {
            $target = preg_replace('~^https?:~i', '', $target) ?? $target;
        }

        return match ($form) {
            'double'  => str_replace('/', $run, $target),
            'escaped' => str_replace('/', '\\/', $target),
            'encoded' => rawurlencode($target),
            default   => $target,
        };
    }

    /**
     * @param array{pattern:string, media:array<string,string>, prefixes:array<string,string>} $index
     */
    private function resolveUrl(string $key, array $index): ?string
    {
        $cut    = strcspn($key, '?#');
        $base   = substr($key, 0, $cut);
        $suffix = substr($key, $cut);

        if (isset($index['media'][$base])) {
            return $index['media'][$base] . $this->remapQueryUrls($suffix);
        }
        // An optimizer's WebP/AVIF copy of an imported image: point at the imported
        // original, which exists here, rather than at a copy that does not.
        foreach (MediaDependencyResolver::sidecarOriginals($base) as $original) {
            if (isset($index['media'][$original])) {
                return $index['media'][$original] . $this->remapQueryUrls($suffix);
            }
        }

        foreach ($index['prefixes'] as $prefix => $target) {
            if (!str_starts_with($key, $prefix)) {
                continue;
            }
            $rest = substr($key, strlen($prefix));
            if ($rest !== '' && !in_array($rest[0], ['/', '?', '#'], true)) {
                continue;
            }

            return $target . $this->remapQueryUrls($this->remapIdQuery($rest));
        }

        return null;
    }

    /**
     * A URL read to its natural end swallows any URL inside its query - the demo's
     * own address in `wp-login.php?redirect_to=http%3A%2F%2Fdemo.test%2F` - so the
     * query gets a pass of its own.
     */
    private function remapQueryUrls(string $rest): string
    {
        $cut = strcspn($rest, '?');

        return $cut === strlen($rest) ? $rest : substr($rest, 0, $cut + 1) . $this->remapUrls(substr($rest, $cut + 1));
    }

    /**
     * `?page_id=12`, `?p=12`, `?attachment_id=5` on the site root: the id is the
     * link. An unmapped one is removed, so the link lands on the home page rather
     * than on whatever post holds that number here.
     */
    private function remapIdQuery(string $rest): string
    {
        $cut   = strcspn($rest, '?');
        $path  = substr($rest, 0, $cut);
        $query = substr($rest, $cut);
        if ($query === '' || !in_array($path, ['', '/', '/index.php'], true)) {
            return $rest;
        }

        $fragment = '';
        if (($hash = strpos($query, '#')) !== false) {
            $fragment = substr($query, $hash);
            $query    = substr($query, 0, $hash);
        }

        $params = [];
        $changed = false;
        foreach (explode('&', ltrim($query, '?')) as $pair) {
            [$name, $value] = array_pad(explode('=', $pair, 2), 2, null);
            $namespace = match ($name) {
                'page_id', 'p'  => IdMap::POSTS,
                'attachment_id' => IdMap::ATTACHMENTS,
                default         => null,
            };
            if ($namespace !== null && is_string($value) && ctype_digit($value)) {
                $changed = true;
                $target  = $this->id((int) $value, $namespace, 'link:' . $name);
                if ($target === null) {
                    continue;
                }
                $pair = $name . '=' . $target;
            }
            $params[] = $pair;
        }

        if (!$changed) {
            return $rest;
        }

        return $path . ($params === [] ? '' : '?' . implode('&', $params)) . $fragment;
    }

    /**
     * Whether a URL points at a file or path of the SOURCE site (a shipped
     * attachment, or anything under its uploads base).
     */
    public function pointsIntoSource(string $url): bool
    {
        $canonical = self::canonical($url);
        if ($canonical === null) {
            return false;
        }

        $index = $this->urlIndex();
        $base  = substr($canonical['key'], 0, strcspn($canonical['key'], '?#'));
        if (isset($index['media'][$base])) {
            return true;
        }
        foreach (array_keys($this->map->prefixes()) as $prefix) {
            $key = self::canonical($prefix);
            if ($key !== null && str_contains($key['key'], '/uploads') && str_starts_with($base, $key['key'] . '/')) {
                return true;
            }
        }

        return false;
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

        $result = preg_replace_callback(
            self::BLOCK_DELIMITER,
            function (array $m) use ($surface): string {
                $name = $this->qualifyBlockName($m[1]);
                $specs = $this->blockRefs[$name] ?? null;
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
                $encoded = $attrs === [] ? '{}' : self::encodeBlockAttributes($attrs);
                if ($encoded === null) {
                    return $m[0];
                }

                return '<!-- wp:' . $m[1] . ' ' . $encoded . ' ' . $m[3] . '-->';
            },
            $html,
        );

        return is_string($result) ? $result : $html;
    }

    /**
     * Encode attrs the way the block editor does (`serialize_block_attributes()`):
     * slashes and non-ASCII kept as they are, and `--`, `<`, `>`, `&`, `"` escaped so
     * the JSON can never close the comment it sits in. Plain `wp_json_encode()` wrote
     * `https:\/\/`, which the URL pass after it no longer recognised.
     *
     * @param array<string,mixed> $attrs
     */
    private static function encodeBlockAttributes(array $attrs): ?string
    {
        if (function_exists('serialize_block_attributes')) {
            return serialize_block_attributes($attrs);
        }

        $encoded = json_encode($attrs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if (!is_string($encoded)) {
            return null;
        }

        return str_replace(['--', '<', '>', '&', '\\"'], ['\\u002d\\u002d', '\\u003c', '\\u003e', '\\u0026', '\\u0022'], $encoded);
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

        if ($namespace === self::STYLESHEET) {
            $path = $spec['path'];
            if ($this->stylesheet === '' || !isset($attrs[$path]) || $attrs[$path] === $this->stylesheet) {
                return false;
            }
            $attrs[$path] = $this->stylesheet;

            return true;
        }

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
                    $isId   = false;
                    $target = $this->leaf($value, $namespace, $surface, $isId);
                    $changed = $changed || $isId;
                    if (!$isId) {
                        $kept[$key] = $value;
                    } elseif ($target !== null) {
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
     *
     * The target for one id leaf, in the type it was stored as: a picker attribute
     * declared as `string` that comes back an int fails WordPress's attribute type
     * check and renders its default, which empties a correctly remapped field.
     */
    private function leaf(mixed $value, string $namespace, string $surface, bool &$changed): int|string|null
    {
        if (!is_int($value) && !(is_string($value) && ctype_digit($value))) {
            return null;
        }

        $sourceId = (int) $value;
        if ($sourceId <= 0) {
            return null;
        }

        $changed = true;
        $target  = $this->id($sourceId, $namespace, $surface);

        return $target !== null && is_string($value) ? (string) $target : $target;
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
        $html = $this->remapImageDataIds($html, $surface);
        $html = $this->remapCaptionShortcode($html, $surface);

        return $this->remapGalleryShortcode($html, $surface);
    }

    /**
     * `data-id` / `data-attachment-id` on an `<img>` - the gallery v1 markup the
     * editor rebuilds a gallery from. Only on images, and only numeric: builders use
     * `data-id` for their own hex element ids.
     */
    private function remapImageDataIds(string $html, string $surface): string
    {
        if (!str_contains($html, 'data-id=') && !str_contains($html, 'data-attachment-id=')) {
            return $html;
        }

        $result = preg_replace_callback(
            '/<img\b[^>]*>/i',
            function (array $img) use ($surface): string {
                return (string) preg_replace_callback(
                    '/\bdata-(id|attachment-id)=(["\'])(\d+)\2/',
                    function (array $m) use ($surface): string {
                        $target = $this->id((int) $m[3], IdMap::ATTACHMENTS, $surface);

                        return $target === null ? '' : 'data-' . $m[1] . '=' . $m[2] . $target . $m[2];
                    },
                    $img[0],
                );
            },
            $html,
        );

        return is_string($result) ? $result : $html;
    }

    /** `[caption id="attachment_12"]` - the id WordPress resolves the caption's image by. */
    private function remapCaptionShortcode(string $html, string $surface): string
    {
        if (!str_contains($html, '[caption')) {
            return $html;
        }

        $result = preg_replace_callback(
            '/(\[caption\b[^\]]*\bid=(["\']))attachment_(\d+)\2/',
            function (array $m) use ($surface): string {
                $target = $this->id((int) $m[3], IdMap::ATTACHMENTS, $surface);

                return $target === null ? $m[1] . $m[2] : $m[1] . 'attachment_' . $target . $m[2];
            },
            $html,
        );

        return is_string($result) ? $result : $html;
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
        if (!str_contains($html, '[gallery') && !str_contains($html, '[playlist')) {
            return $html;
        }

        // Every attachment-id list a media shortcode takes: `ids`, and the `include` /
        // `exclude` filters that pick from the attached images.
        $result = preg_replace_callback(
            '/\[(gallery|playlist)\b[^\]]*\]/',
            function (array $tag) use ($surface): string {
                return (string) preg_replace_callback(
                    '/\b(ids|include|exclude)=(["\'])([\d,\s]*)\2/',
                    function (array $m) use ($surface): string {
                        $ids = [];
                        foreach (explode(',', $m[3]) as $raw) {
                            $sourceId = (int) trim($raw);
                            $target   = $sourceId > 0 ? $this->id($sourceId, IdMap::ATTACHMENTS, $surface) : null;
                            if ($target !== null) {
                                $ids[] = $target;
                            }
                        }

                        return $m[1] . '=' . $m[2] . implode(',', $ids) . $m[2];
                    },
                    $tag[0],
                );
            },
            $html,
        );

        return is_string($result) ? $result : $html;
    }
}
