<?php

declare(strict_types=1);

namespace JkdToolkit\Controls;

/**
 * Evaluates a control's `condition` expression against the current map of stored values.
 *
 * Used server-side wherever a hidden control must not count: the CSS output (a
 * control whose condition fails emits no CSS), the Custom Fields save and the
 * block attribute sanitizer.
 *
 * The admin app mirrors this logic in `resources/js/utils/conditions.ts`, the
 * Customizer in `module-customizer/assets/customizer-conditions.js`.
 *
 * Condition shapes:
 *
 * Single:
 *   [ 'control' => 'parent_id', 'op' => '=' | '!=' | 'in' | 'not_in' | 'contains' | 'not_contains'
 *     | '>' | '<' | '>=' | '<=', 'value' => mixed ]
 *
 * Compound:
 *   [ 'relation' => 'and' | 'or', 'conditions' => [ <condition>, <condition>, ... ] ]
 *
 * Failure modes:
 *   - Missing parent value (control id not present in $values) > true (fail-open; show).
 *     Silently hiding caused dependent controls to disappear when their parent id had a typo
 *     or referenced a control registered in a different section. Mirrors the JS evaluator.
 *   - Unknown operator > true (fail-open; show).
 *   - Unknown shape > true (fail-open; show).
 *
 * Hiding is transitive: pass the ids of controls that are themselves hidden as
 * `$hiddenControls` and every condition reading one of them fails, so a whole
 * branch collapses with its parent instead of gating on a value nobody can
 * reach. The evaluator only sees values, never the control graph, so the caller
 * owns that set - {@see \JkdToolkit\Modules\CustomFields\SaveHandler} builds it
 * by running the group to a fixed point.
 */
class ConditionEvaluator
{
    /**
     * @param  array<string, mixed> $condition
     * @param  array<string, mixed> $values
     * @param  array<string, bool>  $hiddenControls control id => true for controls that are hidden themselves
     */
    public function evaluate(array $condition, array $values, array $hiddenControls = []): bool
    {
        if (isset($condition['relation'], $condition['conditions'])) {
            return $this->evaluateCompound($condition, $values, $hiddenControls);
        }

        if (isset($condition['control'], $condition['op'])) {
            return $this->evaluateSingle($condition, $values, $hiddenControls);
        }

        return true;
    }

    /**
     * @param  array<string, mixed> $condition
     * @param  array<string, mixed> $values
     * @param  array<string, bool>  $hiddenControls
     */
    private function evaluateCompound(array $condition, array $values, array $hiddenControls): bool
    {
        $relation   = strtolower((string) $condition['relation']);
        $conditions = (array) $condition['conditions'];

        if ($conditions === []) {
            return true;
        }

        if ($relation === 'and') {
            foreach ($conditions as $sub) {
                if (!is_array($sub) || !$this->evaluate($sub, $values, $hiddenControls)) {
                    return false;
                }
            }
            return true;
        }

        if ($relation === 'or') {
            foreach ($conditions as $sub) {
                if (is_array($sub) && $this->evaluate($sub, $values, $hiddenControls)) {
                    return true;
                }
            }
            return false;
        }

        return true;
    }

    /**
     * @param  array<string, mixed> $condition
     * @param  array<string, mixed> $values
     * @param  array<string, bool>  $hiddenControls
     */
    private function evaluateSingle(array $condition, array $values, array $hiddenControls): bool
    {
        $controlId = (string) $condition['control'];

        if (!empty($hiddenControls[$controlId])) {
            return false;
        }

        if (!array_key_exists($controlId, $values)) {
            return true;
        }

        $actual   = $this->canonicalActual($values[$controlId], $condition);
        $op       = (string) $condition['op'];
        $expected = $condition['value'] ?? null;

        return match ($op) {
            '='     => $this->looseEquals($actual, $expected),
            '!='    => !$this->looseEquals($actual, $expected),
            'in'    => is_array($expected) && $this->isOneOf($actual, $expected),
            'not_in' => is_array($expected) && !$this->isOneOf($actual, $expected),
            'contains'     => $this->arrayContains($actual, $expected),
            'not_contains' => !$this->arrayContains($actual, $expected),
            '>'     => is_numeric($actual) && is_numeric($expected) && $actual > $expected,
            '<'     => is_numeric($actual) && is_numeric($expected) && $actual < $expected,
            '>='    => is_numeric($actual) && is_numeric($expected) && $actual >= $expected,
            '<='    => is_numeric($actual) && is_numeric($expected) && $actual <= $expected,
            default => true,
        };
    }

    /**
     * The one comparison every equality-shaped operator runs through.
     *
     * PHP's own `==` casts a string to bool when the other side is one, so a
     * toggle checked against `'no'` matched (a non-empty string is true) while
     * `'yes'` and `'no'` were indistinguishable. JS casts the other way - both
     * sides to number - so the SAME condition that matched here silently hid the
     * control in the editor, forever and with nothing in the console.
     *
     * Resolving the string through a word list instead makes both evaluators
     * agree AND makes the author's intent the answer. An unrecognised word keeps
     * PHP's cast, so the two stay in step there too; the JS mirror warns about it.
     */
    private function looseEquals(mixed $actual, mixed $expected): bool
    {
        if (is_bool($actual) && is_string($expected)) {
            return $actual === $this->stringAsBool($expected);
        }

        if (is_bool($expected) && is_string($actual)) {
            return $expected === $this->stringAsBool($actual);
        }

        return $actual == $expected;
    }

    private function stringAsBool(string $raw): bool
    {
        $word = strtolower(trim($raw));

        if (in_array($word, ['1', 'true', 'yes', 'on'], true)) {
            return true;
        }

        if (in_array($word, ['', '0', 'false', 'no', 'off'], true)) {
            return false;
        }

        return $word !== '';
    }

    /**
     * @param array<array-key, mixed> $expected
     */
    private function isOneOf(mixed $actual, array $expected): bool
    {
        foreach ($expected as $candidate) {
            if ($this->looseEquals($actual, $candidate)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Membership test for array-valued controls (multi_select): TRUE when any of
     * the expected needle(s) is present among the control's selected values.
     *
     * - `$actual` is normalized to a list (scalar -> single element; empty/null/''
     *   -> []; a JSON-array string is decoded), so an unselected multi_select
     *   yields [] and `contains` is FALSE - "empty group = feature off" without a
     *   separate master toggle.
     * - `$expected` may be a scalar ('gallery') or a list (['image','gallery']);
     *   a list matches any-of (the set intersection is non-empty).
     */
    private function arrayContains(mixed $actual, mixed $expected): bool
    {
        if (is_string($actual) && isset($actual[0]) && $actual[0] === '[') {
            $decoded = json_decode($actual, true);
            if (is_array($decoded)) {
                $actual = $decoded;
            }
        }

        if (is_array($actual)) {
            $haystack = array_values($actual);
        } elseif ($actual === null || $actual === '') {
            $haystack = [];
        } else {
            $haystack = [$actual];
        }

        $needles = is_array($expected) ? $expected : [$expected];

        foreach ($needles as $needle) {
            if ($this->isOneOf($needle, $haystack)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Reduce a responsive control's value to the single leg a condition gates on.
     *
     * A responsive control stores a `{ desktop, tablet, mobile }` map (an array
     * here; tolerated as a JSON string for parity with the JS evaluator, which sees
     * the live-edited JSON.stringify() form). Conditions compare against ONE leg -
     * the canonical `desktop` (the base value) by default, or an explicit
     * `breakpoint` on the condition, whose unset leg resolves to the next wider one. Without this, `$actual == 'custom'` is always
     * false against the whole map, fail-closing every dependent control the moment
     * its parent becomes responsive. A non-responsive value passes through unchanged.
     *
     * @param array<string, mixed> $condition
     */
    private function canonicalActual(mixed $actual, array $condition): mixed
    {
        if (is_string($actual) && isset($actual[0]) && $actual[0] === '{') {
            $decoded = json_decode($actual, true);
            if (is_array($decoded)) {
                $actual = $decoded;
            }
        }

        if (is_array($actual) && ResponsiveDefaults::isResponsiveShape($actual)) {
            $bp  = isset($condition['breakpoint']) ? (string) $condition['breakpoint'] : 'desktop';
            $all = Breakpoints::all();
            $at  = array_search($bp, $all, true);

            // An unset leg follows the next wider one, the same cascade the emitters use.
            for ($i = $at === false ? 0 : $at; $i >= 0; $i--) {
                if (array_key_exists($all[$i], $actual)) {
                    return $actual[$all[$i]];
                }
            }
        }

        return $actual;
    }
}
