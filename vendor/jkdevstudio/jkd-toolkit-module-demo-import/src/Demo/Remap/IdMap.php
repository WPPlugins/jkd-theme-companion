<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Remap;

/**
 * The source->target translation table for one import run.
 *
 * A pack carries the SOURCE site's numeric ids. On the target site those ids are
 * already taken by unrelated content, so every reference the pack makes must be
 * translated before it is written. This object is that translation, and it is the
 * ONLY thing {@see IdRemapper} is allowed to read.
 *
 * Namespaces are kept apart on purpose: post 12 and term 12 are different things,
 * and conflating them is exactly how an importer ends up pointing a menu at a
 * stranger's draft.
 *
 * Users and stylesheets are keyed by NAME, never by id - a numeric user id is
 * meaningless across sites (and on multisite it is actively misleading, since
 * `wp_users` is network-wide but membership is per-site).
 */
final class IdMap
{
    public const POSTS       = 'posts';
    public const ATTACHMENTS = 'attachments';
    public const TERMS       = 'terms';
    public const COMMENTS    = 'comments';

    /** Integer id namespaces. Anything else passed to {@see get()} is a bug. */
    private const NAMESPACES = [self::POSTS, self::ATTACHMENTS, self::TERMS, self::COMMENTS];

    /** @var array<string, array<int, int>> namespace => [ sourceId => targetId ] */
    private array $ids = [
        self::POSTS       => [],
        self::ATTACHMENTS => [],
        self::TERMS       => [],
        self::COMMENTS    => [],
    ];

    /** @var array<string, string> source URL => target URL, longest source first. */
    private array $urls = [];

    /** @var array<string, int> user_login => target user id */
    private array $users = [];

    /** @var array<string, string> source URL prefix => target URL prefix (uploads base, home). */
    private array $prefixes = [];

    public function set(string $namespace, int $sourceId, int $targetId): void
    {
        if (!in_array($namespace, self::NAMESPACES, true)) {
            throw new \InvalidArgumentException('Unknown id namespace: ' . esc_html($namespace));
        }
        if ($sourceId > 0 && $targetId > 0) {
            $this->ids[$namespace][$sourceId] = $targetId;
        }
    }

    /** The translated id, or null when the source id has no mapping (= DROP). */
    public function get(string $namespace, int $sourceId): ?int
    {
        return $this->ids[$namespace][$sourceId] ?? null;
    }

    public function has(string $namespace, int $sourceId): bool
    {
        return isset($this->ids[$namespace][$sourceId]);
    }

    /**
     * Record that a source media URL now lives at a target URL.
     *
     * Both are needed because a sideloaded file almost never keeps its address:
     * WordPress files it under the CURRENT year/month, and renames it on a
     * filename collision (hero.jpg -> hero-1.jpg). Rewriting the site host alone -
     * the naive fix - therefore produces a 404 for every image.
     */
    public function setUrl(string $sourceUrl, string $targetUrl): void
    {
        if ($sourceUrl !== '' && $targetUrl !== '' && $sourceUrl !== $targetUrl) {
            $this->urls[$sourceUrl] = $targetUrl;
        }
    }

    /**
     * URL pairs sorted LONGEST SOURCE FIRST.
     *
     * Order is load-bearing: `.../hero.jpg` is a substring of `.../hero.jpg.webp`,
     * so replacing the short one first would corrupt the long one.
     *
     * @return array<string, string>
     */
    public function urls(): array
    {
        $urls = $this->urls;
        uksort($urls, static fn(string $a, string $b): int => strlen($b) <=> strlen($a));

        return $urls;
    }

    /**
     * Record that everything under a source URL prefix lives under a target prefix:
     * the uploads base (media the pack did not ship) and the home URL (links).
     *
     * Kept apart from {@see setUrl()} because a prefix matches only on a path
     * boundary - `https://demo.test/verba` must not swallow `/verba-dark`.
     */
    public function setPrefix(string $sourcePrefix, string $targetPrefix): void
    {
        $sourcePrefix = rtrim($sourcePrefix, '/');
        $targetPrefix = rtrim($targetPrefix, '/');
        if ($sourcePrefix !== '' && $targetPrefix !== '' && $sourcePrefix !== $targetPrefix) {
            $this->prefixes[$sourcePrefix] = $targetPrefix;
        }
    }

    /** @return array<string, string> source prefix => target prefix */
    public function prefixes(): array
    {
        return $this->prefixes;
    }

    public function setUser(string $login, int $targetId): void
    {
        if ($login !== '' && $targetId > 0) {
            $this->users[$login] = $targetId;
        }
    }

    public function user(string $login): ?int
    {
        return $this->users[$login] ?? null;
    }

    /**
     * Rehydrate from the persisted job row.
     *
     * @param array<string,mixed> $state
     */
    public static function fromArray(array $state): self
    {
        $map = new self();

        foreach (self::NAMESPACES as $namespace) {
            foreach ((array) ($state[$namespace] ?? []) as $sourceId => $targetId) {
                $map->set($namespace, (int) $sourceId, (int) $targetId);
            }
        }
        foreach ((array) ($state['urls'] ?? []) as $source => $target) {
            $map->setUrl((string) $source, (string) $target);
        }
        foreach ((array) ($state['users'] ?? []) as $login => $id) {
            $map->setUser((string) $login, (int) $id);
        }
        foreach ((array) ($state['prefixes'] ?? []) as $source => $target) {
            $map->setPrefix((string) $source, (string) $target);
        }

        return $map;
    }

    /** @return array<string,mixed> */
    public function toArray(): array
    {
        return $this->ids + ['urls' => $this->urls, 'users' => $this->users, 'prefixes' => $this->prefixes];
    }
}
