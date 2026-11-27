<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

/**
 * Per-field outcome of one write to a settings store. Programmatic writers
 * (anything that stores values outside the settings screens) return it so a caller can tell a value
 * that was stored from one that was replaced or dropped.
 */
final class WriteReport
{
    /** Invalid values are replaced by a safe value and stored. */
    public const MODE_COERCE = 'coerce';

    /** One invalid value and nothing is written. */
    public const MODE_STRICT = 'strict';

    /** Nothing is written; the report says what a write would do. */
    public const MODE_DRY_RUN = 'dry_run';

    /** @param array<string, FieldResult> $results */
    public function __construct(
        public readonly string $mode,
        public readonly array $results,
        public readonly bool $written,
    ) {}

    /**
     * The report of a write that has not happened yet: in strict mode a coerced
     * field becomes rejected. Persist only when writable(), then call written().
     *
     * @param array<string, FieldResult> $results
     */
    public static function plan(string $mode, array $results): self
    {
        if ($mode === self::MODE_STRICT) {
            foreach ($results as $id => $r) {
                if ($r->status === FieldResult::COERCED) {
                    $results[$id] = new FieldResult($r->id, FieldResult::REJECTED, $r->input, null, $r->reason);
                }
            }
        }

        return new self($mode, $results, false);
    }

    /** Whether the planned write may go ahead: never in a dry run, never in strict mode with a refused field. */
    public function writable(): bool
    {
        if ($this->mode === self::MODE_DRY_RUN) {
            return false;
        }

        return $this->mode !== self::MODE_STRICT
            || array_filter($this->results, static fn(FieldResult $r): bool => !$r->stored()) === [];
    }

    public function written(bool $written = true): self
    {
        return new self($this->mode, $this->results, $written);
    }

    /** @return array<string, FieldResult> */
    public function withStatus(string ...$statuses): array
    {
        return array_filter($this->results, static fn(FieldResult $r): bool => in_array($r->status, $statuses, true));
    }

    public function hasProblems(): bool
    {
        return $this->withStatus(FieldResult::COERCED, FieldResult::REJECTED, FieldResult::UNKNOWN) !== [];
    }

    /** @return array<string, string> Field id => reason, for every coerced, rejected or unknown field. */
    public function errors(): array
    {
        return array_map(
            static fn(FieldResult $r): string => (string) $r->reason,
            $this->withStatus(FieldResult::COERCED, FieldResult::REJECTED, FieldResult::UNKNOWN),
        );
    }

    /** @return array<string, mixed> Field id => stored value, for every field that was (or in a dry run would be) stored. */
    public function values(): array
    {
        $out = [];
        foreach ($this->results as $id => $r) {
            if ($r->stored()) {
                $out[$id] = $r->value;
            }
        }

        return $out;
    }

    /** @return array{mode:string,written:bool,counts:array<string,int>,fields:list<array<string,mixed>>} */
    public function toArray(): array
    {
        $counts = array_fill_keys([FieldResult::OK, FieldResult::NORMALIZED, FieldResult::COERCED, FieldResult::REJECTED, FieldResult::UNKNOWN], 0);
        foreach ($this->results as $r) {
            $counts[$r->status]++;
        }

        return [
            'mode'    => $this->mode,
            'written' => $this->written,
            'counts'  => $counts,
            'fields'  => array_values(array_map(static fn(FieldResult $r): array => $r->toArray(), $this->results)),
        ];
    }
}
