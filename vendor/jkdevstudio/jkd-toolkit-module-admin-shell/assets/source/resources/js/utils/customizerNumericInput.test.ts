import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The guard ships as a browser IIFE under the Customizer package's assets/, not
// as a module: run it against a stub window and pull the rule off the global it
// defines. No DOM needed - the rule itself is pure.
const ASSET = '../../../packages/base/module-customizer/assets/customizer-numeric-input.js';

function loadAccepts() {
  const src = readFileSync(new URL(ASSET, import.meta.url), 'utf8');
  const win: Record<string, any> = {};
  new Function('window', 'jQuery', src)(win, function () {});
  return win.jkdToolkitNumericInput.accepts as (
    value: string,
    start: number | null,
    end: number | null,
    data: string,
  ) => boolean;
}

const accepts = loadAccepts();

// Typing one character at the end of what is already there.
const typed = (value: string, char: string) => accepts(value, value.length, value.length, char);

describe('numeric input guard', () => {
  it('refuses letters, which used to be kept on screen and dropped on save', () => {
    expect(typed('', 'a')).toBe(false);
    expect(typed('13', 'p')).toBe(false);
    // `type="number"` lets this one through in Chrome, which is why the guard
    // covers number inputs too.
    expect(typed('1', 'e')).toBe(false);
  });

  it('accepts digits, one decimal separator and a leading minus', () => {
    expect(typed('1', '3')).toBe(true);
    expect(typed('1', '.')).toBe(true);
    expect(typed('1,', '2')).toBe(true);
    expect(typed('', '-')).toBe(true);
    expect(typed('-0', '.')).toBe(true);
  });

  it('refuses a second decimal separator and a minus mid-number', () => {
    expect(typed('1.2', '.')).toBe(false);
    expect(typed('12', '-')).toBe(false);
  });

  it('vets a paste against the whole resulting value, not the pasted text alone', () => {
    // What matters is what the field would END UP holding, not whether the
    // pasted text looks numeric on its own.
    expect(accepts('13', 0, 2, '20')).toBe(true);
    expect(accepts('13', 0, 2, '1.5')).toBe(true);
    expect(accepts('13', 0, 2, '16px')).toBe(false);
    expect(accepts('1.', 2, 2, '2.3')).toBe(false);
  });

  it('falls back to vetting the characters when the browser hides the selection', () => {
    // Chrome throws on selectionStart for type="number".
    expect(accepts('', null, null, '16')).toBe(true);
    expect(accepts('', null, null, 'px')).toBe(false);
  });
});
