<?php

declare(strict_types=1);

namespace JkdToolkit\Services\AI;

/**
 * The shape a structured AI answer must have, and the two things that need it:
 * an instruction the model can follow, and a check the result has to pass.
 *
 * A model returns text. Asking one for several fields at once means asking for
 * JSON and then hoping - so the hope is replaced by a declared shape, expressed
 * the way theme code already declares things:
 *
 *     ['title' => 'string', 'score' => 'int', 'tags' => 'string[]',
 *      'meta' => ['author' => 'string', 'draft' => 'bool?']]
 *
 * Types: `string`, `int`, `float`, `bool`, `mixed`, their `[]` list forms, and a
 * nested map (an array of the same shape). A trailing `?` makes a key OPTIONAL -
 * it may be absent, and absent is not the same as present-and-wrong.
 *
 * Deliberately NOT JSON Schema: the framework would then own a validator for a
 * spec it uses one corner of, and a theme author would write six lines of
 * envelope to declare two fields.
 */
final class JsonShape
{
    /**
     * The instruction appended to the system prompt. Written as a contract rather
     * than a request - "ONLY" is the part that keeps prose and code fences out of
     * the answer, and the printed shape is what makes the key names unambiguous.
     *
     * @param array<string, mixed> $schema
     */
    public static function instruction(array $schema): string
    {
        return "Answer with a single JSON value and NOTHING else - no prose, no code fences, no trailing commentary.\n"
            . "It must match this shape exactly, using these key names:\n"
            . self::describe($schema)
            . "A key marked ? may be omitted. Do not add keys that are not listed.";
    }

    /**
     * Validate + coerce a decoded value against the shape.
     *
     * Coercion is narrow on purpose: a numeric string becomes a number and a bare
     * scalar becomes a one-item list, because those are the two things a model
     * actually gets wrong. Anything else is a mismatch, reported with the PATH to
     * the offending key - a caller debugging "it returned nothing" needs to know
     * which field.
     *
     * @param  array<string, mixed> $schema
     * @return array<string, mixed>
     * @throws \RuntimeException on any mismatch.
     */
    public static function coerce(mixed $data, array $schema, string $path = ''): array
    {
        if (!is_array($data)) {
            throw new \RuntimeException(self::at($path) . 'expected an object');
        }

        $out = [];
        foreach ($schema as $key => $type) {
            $key      = (string) $key;
            $optional = is_string($type) && str_ends_with($type, '?');
            $bare     = $optional ? substr($type, 0, -1) : $type;
            $here     = $path === '' ? $key : $path . '.' . $key;

            if (!array_key_exists($key, $data)) {
                if ($optional) {
                    continue;
                }
                throw new \RuntimeException(self::at($here) . 'missing');
            }

            $out[$key] = is_array($bare)
                ? self::coerce($data[$key], $bare, $here)
                : self::coerceScalarOrList($data[$key], (string) $bare, $here);
        }

        return $out;
    }

    /**
     * The first JSON value in a model's answer, decoded.
     *
     * Models wrap JSON in code fences and introduce it with a sentence however
     * firmly they are told not to, and a caller can do nothing useful with that
     * text - so the envelope is stripped here rather than in every feature.
     *
     * @throws \RuntimeException when there is no JSON in the answer at all.
     */
    public static function decode(string $raw): mixed
    {
        $text = trim($raw);

        if (preg_match('/```(?:json)?\s*(.+?)```/is', $text, $m) === 1) {
            $text = trim($m[1]);
        }

        $decoded = json_decode($text, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            return $decoded;
        }

        // Fall back to the outermost object/array in the text.
        $start = strcspn($text, '{[');
        if ($start < strlen($text)) {
            $close = $text[$start] === '{' ? '}' : ']';
            $end   = strrpos($text, $close);
            if ($end !== false && $end > $start) {
                $decoded = json_decode(substr($text, $start, $end - $start + 1), true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    return $decoded;
                }
            }
        }

        throw new \RuntimeException('the answer was not JSON');
    }

    private static function coerceScalarOrList(mixed $value, string $type, string $path): mixed
    {
        if (str_ends_with($type, '[]')) {
            $inner = substr($type, 0, -2);
            $list  = is_array($value) ? array_values($value) : [$value];

            $out = [];
            foreach ($list as $i => $item) {
                $out[] = self::coerceScalar($item, $inner, $path . "[{$i}]");
            }

            return $out;
        }

        return self::coerceScalar($value, $type, $path);
    }

    private static function coerceScalar(mixed $value, string $type, string $path): mixed
    {
        switch ($type) {
            case 'mixed':
                return $value;

            case 'string':
                if (is_string($value)) {
                    return $value;
                }
                if (is_int($value) || is_float($value)) {
                    return (string) $value;
                }
                throw new \RuntimeException(self::at($path) . 'expected a string');

            case 'int':
                if (is_int($value)) {
                    return $value;
                }
                if (is_float($value) && fmod($value, 1.0) === 0.0) {
                    return (int) $value;
                }
                if (is_string($value) && preg_match('/^-?\d+$/', trim($value)) === 1) {
                    return (int) trim($value);
                }
                throw new \RuntimeException(self::at($path) . 'expected an integer');

            case 'float':
                if (is_float($value) || is_int($value)) {
                    return (float) $value;
                }
                if (is_string($value) && is_numeric(trim($value))) {
                    return (float) trim($value);
                }
                throw new \RuntimeException(self::at($path) . 'expected a number');

            case 'bool':
                if (is_bool($value)) {
                    return $value;
                }
                if (is_int($value) && ($value === 0 || $value === 1)) {
                    return $value === 1;
                }
                if (is_string($value) && in_array(strtolower(trim($value)), ['true', 'false'], true)) {
                    return strtolower(trim($value)) === 'true';
                }
                throw new \RuntimeException(self::at($path) . 'expected a boolean');

            default:
                throw new \RuntimeException(self::at($path) . "unknown schema type \"{$type}\"");
        }
    }

    /**
     * @param array<string, mixed> $schema
     */
    private static function describe(array $schema, int $depth = 1): string
    {
        $pad = str_repeat('  ', $depth);
        $out = "{\n";
        foreach ($schema as $key => $type) {
            $out .= is_array($type)
                ? $pad . '"' . $key . '": ' . self::describe($type, $depth + 1)
                : $pad . '"' . $key . '": ' . (string) $type . "\n";
        }

        return $out . str_repeat('  ', $depth - 1) . "}\n";
    }

    private static function at(string $path): string
    {
        return $path === '' ? '' : "{$path}: ";
    }
}
