import { afterEach, describe, expect, it, vi } from 'vitest';
import { isQueryDevtoolsEnabled } from './queryDevtools';

describe('isQueryDevtoolsEnabled', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is off in plain dev mode', () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_QUERY_DEVTOOLS', '');
    expect(isQueryDevtoolsEnabled()).toBe(false);
  });

  it('is on in dev mode with the opt-in flag', () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_QUERY_DEVTOOLS', 'true');
    expect(isQueryDevtoolsEnabled()).toBe(true);
  });

  it('stays off in production even with the flag', () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_QUERY_DEVTOOLS', 'true');
    expect(isQueryDevtoolsEnabled()).toBe(false);
  });
});
