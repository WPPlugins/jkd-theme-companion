<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * The one sanitize / validate path every settings store goes through: Theme
 * Options, the Customizer, Custom Fields and block attributes.
 *
 * A store only decides its storage FORMAT (see UrlSanitizer's `url_format`);
 * what counts as a valid value of a type, and what an invalid one becomes, is
 * decided here once.
 */
final class FieldPipeline
{
    /** Layout controls that hold no value; whatever a payload carries for them is harmless. */
    private const VALUELESS_TYPES = ['notice', 'heading', 'button', 'divider', 'tab', 'message'];

    public function __construct(
        private readonly SanitizerRegistry $registry,
        private readonly ResponsiveSanitizer $responsive = new ResponsiveSanitizer(),
    ) {}

    public function supports(string $type): bool
    {
        return $this->registry->has($type);
    }

    public function sanitize(mixed $value, ControlDefinition $def): mixed
    {
        if ($def->responsive) {
            return $this->responsive->wrap($value, $def, fn(mixed $leg, ControlDefinition $legDef): mixed => $this->sanitizeOne($leg, $legDef));
        }

        return $this->sanitizeOne($value, $def);
    }

    /** Null when the value is valid for the control, otherwise why it is not. */
    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!$def->responsive) {
            return $this->typeCheckOne($value, $def);
        }

        $breakpoints = $def->activeBreakpoints();

        if (!is_array($value)) {
            return 'must be a responsive value object { ' . implode(', ', $breakpoints) . ' }';
        }

        foreach ($breakpoints as $bp) {
            if (array_key_exists($bp, $value) && ($err = $this->typeCheckOne($value[$bp], $def)) !== null) {
                return "{$bp}: {$err}";
            }
        }

        return null;
    }

    /** Validate and sanitize one value; `$id` names the field in the result. */
    public function check(string $id, mixed $value, ControlDefinition $def): FieldResult
    {
        $error     = $this->typeCheck($value, $def);
        $sanitized = $this->sanitize($value, $def);

        if ($error !== null) {
            return new FieldResult($id, FieldResult::COERCED, $value, $sanitized, $error);
        }

        return new FieldResult($id, $sanitized === $value ? FieldResult::OK : FieldResult::NORMALIZED, $value, $sanitized);
    }

    private function sanitizeOne(mixed $value, ControlDefinition $def): mixed
    {
        $sanitizer = $this->registry->get($def->type);

        // An undeclared type stores as plain text rather than as whatever arrived.
        return $sanitizer !== null
            ? $sanitizer->sanitize($value, $def)
            : sanitize_text_field(is_scalar($value) ? (string) $value : '');
    }

    private function typeCheckOne(mixed $value, ControlDefinition $def): ?string
    {
        $sanitizer = $this->registry->get($def->type);

        if ($sanitizer !== null) {
            return $sanitizer->typeCheck($value, $def);
        }

        return in_array($def->type, self::VALUELESS_TYPES, true) ? null : "unsupported field type: {$def->type}";
    }
}
