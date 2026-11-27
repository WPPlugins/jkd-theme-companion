import { describe, expect, it } from 'vitest';
import { isNavItemListed } from './edition';

describe('isNavItemListed', () => {
  const mirror = { requires: 'tools', gated: true };
  const plain = { requires: 'license' };

  it('keeps a locked mirror whether or not its module is present', () => {
    expect(isNavItemListed(mirror, { tools: false })).toBe(true);
    expect(isNavItemListed(mirror, {})).toBe(true);
    expect(isNavItemListed(mirror, { tools: true })).toBe(true);
  });

  it('hides a plain page whose module is absent', () => {
    expect(isNavItemListed(plain, { license: false })).toBe(false);
  });

  it('lists a plain page whose module is present or unknown', () => {
    expect(isNavItemListed(plain, { license: true })).toBe(true);
    expect(isNavItemListed(plain, {})).toBe(true);
  });
});
