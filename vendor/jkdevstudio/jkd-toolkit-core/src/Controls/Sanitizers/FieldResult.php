<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

/**
 * What a writer did with one incoming field value.
 *
 *   ok         - stored exactly as given
 *   normalized - valid, stored in its canonical form ('5' -> 5, '#FFF' -> '#fff')
 *   coerced    - invalid, replaced by a safe value (usually the default)
 *   rejected   - invalid, nothing stored (strict mode)
 *   unknown    - no such field, nothing stored
 */
final class FieldResult
{
    public const OK         = 'ok';
    public const NORMALIZED = 'normalized';
    public const COERCED    = 'coerced';
    public const REJECTED   = 'rejected';
    public const UNKNOWN    = 'unknown';

    public function __construct(
        public readonly string $id,
        public readonly string $status,
        public readonly mixed $input,
        public readonly mixed $value = null,
        public readonly ?string $reason = null,
    ) {}

    public function stored(): bool
    {
        return $this->status === self::OK || $this->status === self::NORMALIZED || $this->status === self::COERCED;
    }

    /** @return array{id:string,status:string,input:mixed,value:mixed,reason:?string} */
    public function toArray(): array
    {
        return ['id' => $this->id, 'status' => $this->status, 'input' => $this->input, 'value' => $this->value, 'reason' => $this->reason];
    }
}
