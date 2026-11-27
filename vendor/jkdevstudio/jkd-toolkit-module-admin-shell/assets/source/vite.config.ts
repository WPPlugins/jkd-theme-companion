/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, basename } from 'path';
import { existsSync, readFileSync, readdirSync } from 'fs';

// Packages live in tier folders (packages/base/* and packages/pro/*), but
// imports stay tier-agnostic (`@packages/module-x/...`) so the JS layer never
// hardcodes a module's tier — that split is a Composer concern, not a build
// concern. This resolver maps `@packages/<pkg>/...` to whichever tier folder
// actually holds it, trying base first, then pro.
function jkdPackages(): Plugin {
  const tiers = ['base', 'pro'];

  // Per-bundle JS filter. When JKD_TOOLKIT_BUNDLE_MODULES is set (comma-separated
  // `module-*` dir names), modules NOT in the list are stubbed to an empty
  // component so their code never enters the build - the freemium guarantee
  // (a free/Lite bundle ships no Pro module JS). Unset => no filtering (the
  // monorepo dev build keeps every module).
  const rawAllow = (process.env.JKD_TOOLKIT_BUNDLE_MODULES ?? '').trim();
  const allow = rawAllow === '' ? null : new Set(rawAllow.split(',').map((s) => s.trim()).filter(Boolean));
  const STUB = '\0jkd-toolkit-empty-module';
  const fallbackDir = resolve(__dirname, 'resources/js/lib/module-fallbacks');
  const excludedModuleOf = (id: string): boolean => {
    if (!allow) return false;
    const m = id.match(/packages[\\/](?:base|pro)[\\/](module-[a-z0-9-]+)[\\/]/);
    return m ? !allow.has(m[1]) : false;
  };
  // For an excluded-module import like `/resources/js/useLicenseGate`, look for
  // resources/js/lib/module-fallbacks/useLicenseGate.ts; fall back to an empty
  // no-op module when no hand-written fallback exists (pages, register.tsx).
  const fallbackFor = (rest: string): string => {
    if (rest) {
      const name = basename(rest).replace(/\.(t|j)sx?$/, '');
      const candidate = resolve(fallbackDir, `${name}.ts`);
      if (existsSync(candidate)) return candidate;
    }
    return STUB;
  };

  return {
    name: 'jkd-toolkit-packages',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      const m = source.match(/^@packages\/([a-z0-9-]+)(\/.*)?$/);
      if (!m) return null;
      const [, pkg, rest = ''] = m;
      // Excluded module: resolve a host fallback (mirrors the module's
      // base-absent behaviour, e.g. useLicenseGate -> no-op) keyed by the
      // imported file's basename; otherwise an empty no-op component.
      if (allow && pkg.startsWith('module-') && !allow.has(pkg)) {
        return fallbackFor(rest);
      }
      for (const tier of tiers) {
        const rewritten = resolve(__dirname, 'packages', tier, pkg) + rest;
        const resolved = await this.resolve(rewritten, importer, { skipSelf: true, ...options });
        if (resolved) {
          return excludedModuleOf(resolved.id) ? fallbackFor(rest) : resolved;
        }
      }
      return null;
    },
    load(id) {
      // Stub excluded modules (the STUB virtual id AND any real file under an
      // excluded module dir, e.g. a register.tsx pulled in by the eager glob).
      // A valid no-op React component keeps default-imports (React.lazy) safe.
      if (id === STUB || excludedModuleOf(id)) {
        return 'export default () => null;';
      }
      return null;
    },
  };
}

// wp.org review asks for the license, copyright and source of every third-party
// library a build ships. Lists exactly the packages whose code or files ended up
// in THIS build's output (a free bundle never credits a Pro-only dependency), as
// THIRD-PARTY.txt next to the chunks, in the readme Resources form.
function thirdPartyCredits(): Plugin {
  const packageRoot = (path: string): string | null => {
    // Virtual ids (CommonJS proxies) carry a \0 prefix and a ?query suffix.
    const p = path.replace(/^\0/, '').replace(/\?.*$/, '').replace(/\\/g, '/');
    const at = p.lastIndexOf('/node_modules/');
    if (at === -1) return null;
    const rest = p.slice(at + '/node_modules/'.length).split('/');
    const name = rest[0].startsWith('@') ? rest.slice(0, 2).join('/') : rest[0];
    return p.slice(0, at) + '/node_modules/' + name;
  };
  const sourceUrl = (pkg: Record<string, unknown>): string => {
    const repo = pkg.repository as string | { url?: string } | undefined;
    let url = typeof repo === 'string' ? repo : (repo?.url ?? '');
    url = url.replace(/^git\+/, '').replace(/^git:\/\//, 'https://').replace(/\.git$/, '');
    if (/^(github:)?[\w.-]+\/[\w.-]+$/.test(url)) url = 'https://github.com/' + url.replace(/^github:/, '');
    return url || String(pkg.homepage ?? '');
  };
  const copyright = (root: string, pkg: Record<string, unknown>): string => {
    const file = readdirSync(root).find((f) => /^licen[cs]e/i.test(f));
    const line = file
      ? readFileSync(resolve(root, file), 'utf8').split('\n').find((l) => /copyright/i.test(l))
      : undefined;
    const author = pkg.author as string | { name?: string } | undefined;
    return (line ?? '').trim() || String(typeof author === 'string' ? author : (author?.name ?? ''));
  };

  return {
    name: 'jkd-third-party-credits',
    apply: 'build',
    generateBundle(_options, bundle) {
      const roots = new Set<string>();
      for (const file of Object.values(bundle)) {
        const paths = file.type === 'chunk'
          ? Object.entries(file.modules).filter(([, m]) => m.renderedLength > 0).map(([id]) => id)
          : (file.originalFileNames ?? []).map((n) => resolve(__dirname, n));
        for (const path of paths) {
          const root = packageRoot(path);
          if (root) roots.add(root);
        }
      }

      // Keyed by name@version: npm can nest the same package at several paths.
      const found = new Map<string, { pkg: Record<string, unknown>; holder: string; source: string }>();
      for (const root of roots) {
        const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as Record<string, unknown>;
        found.set(`${pkg.name}@${pkg.version}`, { pkg, holder: copyright(root, pkg), source: sourceUrl(pkg) });
      }
      // A monorepo's small packages often ship a LICENSE without the copyright
      // line (most of @radix-ui); their siblings from the same repo name it.
      const holderBySource = new Map<string, string>();
      for (const { holder, source } of found.values()) {
        if (holder && source && !holderBySource.has(source)) holderBySource.set(source, holder);
      }
      const entries = new Map<string, string>();
      for (const [key, { pkg, holder, source }] of found) {
        const license = pkg.license as string | { type?: string } | undefined;
        entries.set(key, [
          `* ${pkg.name} ${pkg.version}, ${holder || holderBySource.get(source) || 'see source'}`,
          `  License: ${typeof license === 'string' ? license : (license?.type ?? 'see source')}`,
          `  Source: ${source}`,
        ].join('\n'));
      }

      this.emitFile({
        type: 'asset',
        fileName: 'THIRD-PARTY.txt',
        source: 'Third-party libraries bundled in this admin app (assets/dist).\n'
          + 'The original sources of the app itself are in ../source/.\n\n'
          + [...entries.values()].sort().join('\n\n') + '\n',
      });
    },
  };
}

export default defineConfig({
  // Unit tests for the pure-logic utilities (no DOM needed). Seeded by the
  // PHP/TS logic-parity utils (conditions, responsive) so the two
  // implementations cannot drift silently. Component tests can switch to the
  // 'jsdom' environment later.
  test: {
    environment: 'node',
    include: ['resources/js/**/*.test.ts', 'packages/**/resources/js/**/*.test.ts'],
  },
  // Relative base so font / image url(...) emitted by the bundler resolve
  // against the CSS file location instead of the document root. JkdToolkit is
  // served from the consumer theme's vendor path, not /, so absolute paths
  // (Vite's default `base: '/'`) produce 404s for woff2 / images.
  base: './',
  // Styling is plain CSS now (Tailwind v4 via PostCSS). Custom CSS lives in
  // resources/css/* partials, imported AFTER Tailwind in app.css so their
  // unlayered #jkd-toolkit-app overrides keep winning. No sass preprocessing.
  plugins: [jkdPackages(), react(), thirdPartyCredits()],
  build: {
    outDir: resolve(__dirname, 'packages/base/module-admin-shell/assets/dist'),
    emptyOutDir: true,
    // Not Vite's default `.vite/manifest.json`: the wp.org deploy drops dot
    // directories, so the Companion from wp.org shipped without a manifest and
    // never enqueued the SPA - every toolkit page was blank.
    manifest: 'manifest.json',
    rollupOptions: {
      input: resolve(__dirname, 'resources/js/main.tsx'),
      output: {
        // Entry stays hash-free: AssetManager enqueues it with a ?ver cache-bust,
        // and the JS-i18n lookup keys on md5(entry src) which must stay stable.
        // CHUNKS + assets ARE content-hashed: main.js imports them by name with
        // NO ?ver, so a hash-free chunk is served stale from cache after a rebuild
        // (fresh main.js + old chunk) and crashes the SPA at startup. The hash
        // makes every rebuild emit fresh chunk URLs. Content is still un-minified
        // for wp.org / ThemeForest review - the hash is in the filename only.
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        // Phase I3 — split third-party deps into stable vendor chunks so
        // a page-level edit doesn't invalidate React or Radix bytes in
        // the browser cache. Page chunks themselves are already split by
        // React.lazy() per route (Phase I2). When packages/module-*/resources/js/
        // exists in Phase I4, the same fall-through handles per-module
        // grouping by inspecting the `id` path.
        manualChunks(id: string): string | undefined {
          // Host leaves that a module's register.tsx CALLS while it is being
          // evaluated: the i18n shim (`__()`) and the extension registry
          // (`registerExtension()`). Left unpinned, Rollup hoists each into
          // whichever module chunk it likes (they landed in module-license and
          // module-theme-options), the eagerly loaded module chunks import one
          // another in a cycle, and a register.tsx that runs before its host
          // chunk finished evaluating hits a TDZ - `Cannot access 'r' before
          // initialization` and a blank SPA in the free build, where
          // module-upgrade registers. Neither file imports anything at runtime,
          // so a chunk of their own sits outside every cycle.
          if (/resources\/js\/lib\/(wp-i18n-shim|extensions)\.ts$/.test(id)) {
            return 'host-runtime';
          }
          if (!id.includes('node_modules')) {
            // Files inside packages/module-*/resources/js/ — when Phase I4
            // moves page files there, route them to a per-module chunk so
            // the rest of the framework's bundle isn't invalidated when a
            // single module's JS changes.
            const moduleMatch = id.match(/packages\/(?:base|pro)\/(module-[a-z0-9-]+)\/resources\/js\//);
            if (moduleMatch) {
              return moduleMatch[1];
            }
            return undefined;
          }

          // Vendor split. Groups are small, hand-tuned: react family is
          // by far the largest single concern, query is the next, every
          // Radix primitive is bucketed together because they update
          // in lockstep, and the long tail goes to `vendor`.
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@tanstack/')) {
            return 'vendor-query';
          }
          if (id.includes('node_modules/@radix-ui/')) {
            return 'vendor-radix';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (id.includes('node_modules/zustand/')) {
            return 'vendor-state';
          }

          // Small CSS / style utility libraries that every shadcn primitive
          // pulls in. If we DON'T pin these to a single chunk, Rollup
          // ends up inlining a copy of `cva()` into both `main` and
          // each per-module page chunk that imports a shadcn primitive,
          // and the resulting chunk graph trips a TDZ error
          // (`Cannot access 'Xx' before initialization`) when a lazy
          // route chunk evaluates the duplicated `cva` factory before
          // the eager main chunk has finished hoisting its copy.
          if (
            id.includes('node_modules/clsx/') ||
            id.includes('node_modules/tailwind-merge/')
          ) {
            return 'vendor-style-utils';
          }

          // Everything else from node_modules — let Vite chunk it
          // naturally. Returning `undefined` here is critical: it lets
          // dynamic-import boundaries (e.g. CodeControl.lazy.tsx pulling
          // CodeMirror, EditorControl.lazy.tsx pulling TinyMCE) stay in
          // their own lazy chunks. Returning a fallback like `'vendor'`
          // pulls those heavy editors into eager bytes and quietly
          // regresses time-to-interactive by ~1 MB.
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    origin: 'http://localhost:5173',
    cors: true,
  },
  resolve: {
    // `@packages/*` is handled by the jkdPackages() resolver plugin above
    // (tier-aware base>pro lookup), not a static alias.
    alias: {
      '@': resolve(__dirname, 'resources/js'),
      // Route the canonical `@wordpress/i18n` specifier (kept in source so
      // makepot can extract strings) to a shim that forwards to the global
      // `window.wp.i18n` instance. One shared instance translates every lazy
      // chunk; see resources/js/lib/wp-i18n-shim.ts.
      '@wordpress/i18n': resolve(__dirname, 'resources/js/lib/wp-i18n-shim.ts'),
    },
  },
});
