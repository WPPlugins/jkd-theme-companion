import { describe, it, expect, vi } from 'vitest';
import { evaluateCondition } from './conditions';

// Parity tests for the TS condition evaluator, mirroring
// tests/Unit/ConditionEvaluatorTest.php so the two implementations (preview vs
// saved-output) cannot drift silently.

describe('evaluateCondition', () => {
  it('returns true for null/undefined/empty condition', () => {
    expect(evaluateCondition(null, {})).toBe(true);
    expect(evaluateCondition(undefined, {})).toBe(true);
    expect(evaluateCondition({} as never, {})).toBe(true);
  });

  it('= operator', () => {
    expect(evaluateCondition({ control: 'enabled', op: '=', value: true }, { enabled: true })).toBe(true);
    expect(evaluateCondition({ control: 'enabled', op: '=', value: true }, { enabled: false })).toBe(false);
  });

  it('!= operator', () => {
    expect(evaluateCondition({ control: 'mode', op: '!=', value: 'off' }, { mode: 'on' })).toBe(true);
    expect(evaluateCondition({ control: 'mode', op: '!=', value: 'off' }, { mode: 'off' })).toBe(false);
  });

  it('in operator', () => {
    expect(evaluateCondition({ control: 'layout', op: 'in', value: ['grid', 'masonry'] }, { layout: 'grid' })).toBe(true);
    expect(evaluateCondition({ control: 'layout', op: 'in', value: ['grid', 'masonry'] }, { layout: 'list' })).toBe(false);
  });

  it('not_in operator', () => {
    expect(evaluateCondition({ control: 'layout', op: 'not_in', value: ['grid', 'masonry'] }, { layout: 'list' })).toBe(true);
    expect(evaluateCondition({ control: 'layout', op: 'not_in', value: ['grid', 'masonry'] }, { layout: 'grid' })).toBe(false);
  });

  it('contains operator (multi_select membership)', () => {
    // scalar needle present / absent in the control's array value
    expect(evaluateCondition({ control: 'parts_meta', op: 'contains', value: 'author' }, { parts_meta: ['author', 'date'] })).toBe(true);
    expect(evaluateCondition({ control: 'parts_meta', op: 'contains', value: 'comments' }, { parts_meta: ['author', 'date'] })).toBe(false);
  });

  it('contains is false for an empty/unselected multi_select (empty group = off)', () => {
    expect(evaluateCondition({ control: 'parts_format_view', op: 'contains', value: 'gallery' }, { parts_format_view: [] })).toBe(false);
    expect(evaluateCondition({ control: 'parts_format_view', op: 'contains', value: 'gallery' }, { parts_format_view: '' })).toBe(false);
  });

  it('contains with a list needle matches any-of', () => {
    expect(evaluateCondition({ control: 'parts_format_view', op: 'contains', value: ['image', 'gallery'] }, { parts_format_view: ['gallery', 'video'] })).toBe(true);
    expect(evaluateCondition({ control: 'parts_format_view', op: 'contains', value: ['image', 'audio'] }, { parts_format_view: ['gallery', 'video'] })).toBe(false);
  });

  it('not_contains operator (negation of contains)', () => {
    expect(evaluateCondition({ control: 'parts_meta', op: 'not_contains', value: 'comments' }, { parts_meta: ['author', 'date'] })).toBe(true);
    expect(evaluateCondition({ control: 'parts_meta', op: 'not_contains', value: 'author' }, { parts_meta: ['author', 'date'] })).toBe(false);
    // empty selection -> not_contains is true
    expect(evaluateCondition({ control: 'parts_meta', op: 'not_contains', value: 'author' }, { parts_meta: [] })).toBe(true);
  });

  it('numeric comparison operators', () => {
    expect(evaluateCondition({ control: 'size', op: '>', value: 10 }, { size: 20 })).toBe(true);
    expect(evaluateCondition({ control: 'size', op: '>', value: 10 }, { size: 5 })).toBe(false);
    expect(evaluateCondition({ control: 'size', op: '>=', value: 10 }, { size: 10 })).toBe(true);
    expect(evaluateCondition({ control: 'size', op: '<', value: 10 }, { size: 5 })).toBe(true);
    expect(evaluateCondition({ control: 'size', op: '<=', value: 10 }, { size: 10 })).toBe(true);
  });

  it('numeric comparison requires numeric operands (fails on non-numeric)', () => {
    expect(evaluateCondition({ control: 'size', op: '>', value: 10 }, { size: 'big' })).toBe(false);
  });

  it('missing parent value is fail-open (true) and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(evaluateCondition({ control: 'missing', op: '=', value: true }, {})).toBe(true);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('a boolean compared against a truthy word matches, and warns for neither', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(evaluateCondition({ control: 'on', op: '=', value: 'yes' }, { on: true })).toBe(true);
    expect(evaluateCondition({ control: 'on', op: '=', value: 'no' }, { on: true })).toBe(false);
    expect(evaluateCondition({ control: 'on', op: '=', value: 'off' }, { on: false })).toBe(true);
    // The stored value may be the string side.
    expect(evaluateCondition({ control: 'on', op: '=', value: true }, { on: 'true' })).toBe(true);
    expect(warn).not.toHaveBeenCalled();

    // Neither true nor false: PHP's own cast (non-empty is true), plus a warning.
    expect(evaluateCondition({ control: 'maybe', op: '=', value: 'perhaps' }, { maybe: true })).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockRestore();
  });

  it('in / contains compare loosely, like in_array(strict: false)', () => {
    expect(evaluateCondition({ control: 'n', op: 'in', value: ['1', '2'] }, { n: 1 })).toBe(true);
    expect(evaluateCondition({ control: 'on', op: 'in', value: ['yes'] }, { on: true })).toBe(true);
    expect(evaluateCondition({ control: 'parts', op: 'contains', value: 'gallery' }, { parts: ['gallery'] })).toBe(true);
  });

  it('unknown operator is fail-open (true)', () => {
    expect(evaluateCondition({ control: 'mode', op: '???' as never, value: true }, { mode: 'on' })).toBe(true);
  });

  it('compound AND requires every sub-condition', () => {
    const cond = {
      relation: 'and' as const,
      conditions: [
        { control: 'a', op: '=' as const, value: true },
        { control: 'b', op: '=' as const, value: 'x' },
      ],
    };
    expect(evaluateCondition(cond, { a: true, b: 'x' })).toBe(true);
    expect(evaluateCondition(cond, { a: true, b: 'y' })).toBe(false);
  });

  it('compound OR needs at least one sub-condition', () => {
    const cond = {
      relation: 'or' as const,
      conditions: [
        { control: 'a', op: '=' as const, value: true },
        { control: 'b', op: '=' as const, value: 'x' },
      ],
    };
    expect(evaluateCondition(cond, { a: false, b: 'x' })).toBe(true);
    expect(evaluateCondition(cond, { a: false, b: 'y' })).toBe(false);
  });
});

describe('responsive parent', () => {
  const ratio = { desktop: 'custom', tablet: '16/9' };

  it('tests the desktop leg by default', () => {
    expect(evaluateCondition({ control: 'r', op: '=', value: 'custom' }, { r: ratio })).toBe(true);
    expect(evaluateCondition({ control: 'r', op: 'in', value: ['custom'] }, { r: ratio })).toBe(true);
  });

  it('tests the named breakpoint; an unset leg follows the next wider one', () => {
    expect(evaluateCondition({ control: 'r', op: '=', value: '16/9', breakpoint: 'tablet' }, { r: ratio })).toBe(true);
    expect(evaluateCondition({ control: 'r', op: '=', value: '16/9', breakpoint: 'mobile' }, { r: ratio })).toBe(true);
    expect(evaluateCondition({ control: 'r', op: '=', value: 'custom', breakpoint: 'laptop' }, { r: ratio })).toBe(true);
  });
});
