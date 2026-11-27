import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { build } from 'vite';

const outDir = mkdtempSync(join(tmpdir(), 'jkd-devtools-build-'));

afterAll(() => rmSync(outDir, { recursive: true, force: true }));

it('production build ships no Query Devtools, even with the opt-in flag', async () => {
  // Vitest runs with NODE_ENV=test, which would make vite emit a dev build.
  const nodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  process.env.VITE_QUERY_DEVTOOLS = 'true';
  try {
    await build({
      configFile: resolve(__dirname, '../../../vite.config.ts'),
      mode: 'production',
      logLevel: 'silent',
      build: { outDir, emptyOutDir: true },
    });
  } finally {
    process.env.NODE_ENV = nodeEnv;
    delete process.env.VITE_QUERY_DEVTOOLS;
  }

  const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name));
  const leaks = files.filter((f) =>
    /query-devtools|ReactQueryDevtools|tsqd-/.test(f + readFileSync(f, 'utf8')),
  );
  expect(leaks).toEqual([]);
}, 300_000);
