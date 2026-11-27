import type { Breakpoint, Condition, CompoundCondition, SingleCondition } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { ALL_BREAKPOINTS, isResponsiveValue } from './responsive';

/**
 * Evaluates a control's `condition` against the current map of all values.
 *
 * Mirrors `packages/base/core/src/Controls/ConditionEvaluator.php`.
 *
 * Failure modes:
 *  - Missing parent value > true (fail-open; show + console.warn in dev).
 *    Silently hiding on missing parent caused empty groups when a control
 *    referenced a parent id that wasn't registered (typo / cross-section ref).
 *    Visible-with-warning is better than invisible-without-trace.
 *  - Unknown operator > true (fail-open; show).
 *  - Unknown shape > true.
 *  - Boolean compared against a string > resolved through a word list, not
 *    JS's number cast (see looseEquals). The cast was the one failure that left
 *    no trace: it hid the dependent control while PHP kept showing it.
 */
export function evaluateCondition(
  condition: Condition | null | undefined,
  values: Record<string, unknown>
): boolean {
  if (!condition) {
    return true;
  }

  if (isCompound(condition)) {
    return evaluateCompound(condition, values);
  }

  if (isSingle(condition)) {
    return evaluateSingle(condition, values);
  }

  return true;
}

function isCompound(c: Condition): c is CompoundCondition {
  return (c as CompoundCondition).relation !== undefined &&
    Array.isArray((c as CompoundCondition).conditions);
}

function isSingle(c: Condition): c is SingleCondition {
  const s = c as SingleCondition;
  return typeof s.control === 'string' && typeof s.op === 'string';
}

function evaluateCompound(c: CompoundCondition, values: Record<string, unknown>): boolean {
  const relation = c.relation.toLowerCase();
  const conds = c.conditions ?? [];

  if (conds.length === 0) {
    return true;
  }

  if (relation === 'and') {
    return conds.every((sub) => evaluateCondition(sub, values));
  }

  if (relation === 'or') {
    return conds.some((sub) => evaluateCondition(sub, values));
  }

  return true;
}

function evaluateSingle(c: SingleCondition, values: Record<string, unknown>): boolean {
  if (!Object.prototype.hasOwnProperty.call(values, c.control)) {
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      console.warn(
        `[JkdToolkit] Theme Options condition references unknown control "${c.control}". ` +
        `Showing dependent control. Check the parent id is registered in the same registry.`
      );
    }
    return true;
  }

  const actual = oneLeg(values[c.control], c.breakpoint);
  const expected = c.value;

  switch (c.op) {
    case '=':
      return looseEquals(actual, expected, c.control);
    case '!=':
      return !looseEquals(actual, expected, c.control);
    case 'in':
      return Array.isArray(expected) && isOneOf(actual, expected, c.control);
    case 'not_in':
      return Array.isArray(expected) && !isOneOf(actual, expected, c.control);
    case 'contains':
      return arrayContains(actual, expected, c.control);
    case 'not_contains':
      return !arrayContains(actual, expected, c.control);
    case '>':
      return isNumeric(actual) && isNumeric(expected) && Number(actual) > Number(expected);
    case '<':
      return isNumeric(actual) && isNumeric(expected) && Number(actual) < Number(expected);
    case '>=':
      return isNumeric(actual) && isNumeric(expected) && Number(actual) >= Number(expected);
    case '<=':
      return isNumeric(actual) && isNumeric(expected) && Number(actual) <= Number(expected);
    default:
      return true;
  }
}

/**
 * A responsive parent holds a per-breakpoint map; the condition tests ONE leg -
 * `breakpoint` (an unset leg resolves to the next wider one), else desktop. Comparing the whole map against a scalar is always
 * false and hid every dependent control. Mirrors PHP `canonicalActual`.
 */
function oneLeg(actual: unknown, breakpoint?: Breakpoint): unknown {
  if (!isResponsiveValue(actual)) return actual;
  const legs = actual as Record<string, unknown>;
  // An unset leg follows the next wider one, the same cascade the emitters use.
  const wider = ALL_BREAKPOINTS.slice(0, Math.max(0, ALL_BREAKPOINTS.indexOf(breakpoint ?? 'desktop')) + 1).reverse();
  const hit = wider.find((bp) => bp in legs);
  return hit ? legs[hit] : actual;
}

/**
 * Membership test for array-valued controls (multi_select): TRUE when any of the
 * expected needle(s) is present among the control's selected values.
 *
 * - `actual` is normalized to an array (scalar > single-element; empty/nullish
 *   > []), so an unselected multi_select yields [] and `contains` is FALSE -
 *   "empty group = feature off" without a separate master toggle.
 * - `expected` may be a scalar ('gallery') or a list (['image','gallery']); a
 *   list matches any-of (set intersection is non-empty).
 */
function arrayContains(actual: unknown, expected: unknown, control: string): boolean {
  const haystack = Array.isArray(actual)
    ? actual
    : actual === null || actual === undefined || actual === ''
      ? []
      : [actual];
  const needles = Array.isArray(expected) ? expected : [expected];

  return needles.some((needle) => isOneOf(needle, haystack, control));
}

const TRUE_WORDS = ['1', 'true', 'yes', 'on'];
const FALSE_WORDS = ['', '0', 'false', 'no', 'off'];

/**
 * The one comparison every equality-shaped operator runs through.
 *
 * JS `==` casts both sides to number, so `true == 'yes'` is FALSE and a toggle
 * checked against 'yes' hid its dependent control forever - with nothing in the
 * console, unlike an unknown control id. PHP casts the other way (the string
 * becomes a bool), so the same condition passed on the server: the editor and the
 * renderer disagreed about the same field.
 *
 * Resolving the string through a word list makes both evaluators agree AND makes
 * the author's intent the answer - 'no' means false here, where PHP's cast made
 * it true. An unrecognised word keeps PHP's cast (non-empty is true) so the two
 * stay in step, and warns: that is the case nobody meant to write.
 */
function looseEquals(actual: unknown, expected: unknown, control: string): boolean {
  if (typeof actual === 'boolean' && typeof expected === 'string') {
    return actual === stringAsBool(expected, control);
  }

  if (typeof expected === 'boolean' && typeof actual === 'string') {
    return expected === stringAsBool(actual, control);
  }

  // eslint-disable-next-line eqeqeq
  return actual == expected;
}

function isOneOf(actual: unknown, candidates: unknown[], control: string): boolean {
  return candidates.some((candidate) => looseEquals(actual, candidate, control));
}

const warnedWords = new Set<string>();

function stringAsBool(raw: string, control: string): boolean {
  const word = raw.trim().toLowerCase();

  if (TRUE_WORDS.includes(word)) return true;
  if (FALSE_WORDS.includes(word)) return false;

  warnOnce(control, word);

  return word !== '';
}

function warnOnce(control: string, word: string): void {
  const key = `${control}:${word}`;

  if (warnedWords.has(key) || typeof console === 'undefined' || typeof console.warn !== 'function') {
    return;
  }

  warnedWords.add(key);
  console.warn(
    `[JkdToolkit] Condition on "${control}" compares a boolean against "${word}", ` +
      `which is neither true nor false. Use a boolean, or one of ` +
      `${[...TRUE_WORDS, ...FALSE_WORDS.slice(1)].join(' / ')}.`
  );
}

function isNumeric(v: unknown): boolean {
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v !== '' && !isNaN(Number(v));
  return false;
}
