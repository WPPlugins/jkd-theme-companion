<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Remap;

/**
 * Every reference the importer had to DROP, so the run can tell the truth.
 *
 * A dropped reference is not an error - it is the correct, safe outcome when a
 * pack points at something that was not imported (the user deselected a group, an
 * image failed to download). But it IS a fact the user needs, because it is the
 * difference between "your demo imported" and "your demo imported, minus four
 * images and a menu link". Silence here is how an importer earns a support ticket.
 *
 * Capped, because a pack that drops everything must not write a multi-megabyte
 * job row on every batch.
 */
final class RemapWarnings
{
    private const CAP = 100;

    /** @var list<array{surface:string,namespace:string,source_id:int}> */
    private array $items = [];

    private int $dropped = 0;

    public function drop(string $surface, string $namespace, int $sourceId): void
    {
        $this->dropped++;

        if (count($this->items) < self::CAP) {
            $this->items[] = [
                'surface'   => $surface,
                'namespace' => $namespace,
                'source_id' => $sourceId,
            ];
        }
    }

    /** True when anything was dropped - drives the `complete_with_warnings` status. */
    public function any(): bool
    {
        return $this->dropped > 0;
    }

    public function count(): int
    {
        return $this->dropped;
    }

    /** @return list<array{surface:string,namespace:string,source_id:int}> */
    public function all(): array
    {
        return $this->items;
    }
}
