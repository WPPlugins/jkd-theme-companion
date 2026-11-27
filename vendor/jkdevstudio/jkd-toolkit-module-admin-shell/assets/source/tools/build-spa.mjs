/**
 * Per-bundle freemium-filtered admin SPA build - the single documented entrypoint.
 *
 *   node tools/build-spa.mjs --bundle <base|bundled|pro|lite> --out <dir>
 *
 * Computes the JKD_TOOLKIT_BUNDLE_MODULES allowlist for the bundle from the
 * committed builds/*.json manifests, then produces, into <dir>:
 *   - <dir>/languages/  a bundle-scoped jkd-toolkit.pot (via tools/i18n/build-pot.mjs)
 *   - <dir>/dist/       the Vite SPA build filtered to the bundle's modules
 *   - <dir>/source/     the sources that build was made from, plus the build config
 *                       (never written for pro); installed next to the dist, since
 *                       wp.org review requires the original of every built file
 *
 * The allowlist is the WHOLE point of this filter: a free/theme bundle stubs out
 * every Pro-only module so its JS never ships. bundled and lite get the FREE
 * SUPERSET (base union lite, plus bundled's extras); pro gets exactly the pro
 * module set. A site's admin app is read from the consumer that carries the most
 * of the toolkit, so each build only has to cover the sites where it is that
 * consumer. A bundle without module-admin-shell (base) has no app: the build
 * is skipped.
 *
 * CRITICAL: a filtered build stubs out excluded modules, so <dir> MUST be a
 * throwaway staging dir - NEVER the shared monorepo dist
 * (packages/base/module-admin-shell/assets/dist), which dev consumers read live via
 * symlink. The caller overlays <dir> onto the consumer's OWN vendor copy. The shared
 * dist stays the full dev build, owned exclusively by `npm run dev|build`.
 */

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
    const o = {};
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a.startsWith('--')) {
            const k = a.slice(2);
            const next = argv[i + 1];
            if (next !== undefined && !next.startsWith('--')) {
                o[k] = next;
                i++;
            } else {
                o[k] = true;
            }
        }
    }
    return o;
}

/** Module dir names (module-*) required by a given bundle manifest. */
function modulesOf(bundle) {
    const j = JSON.parse(readFileSync(resolve(ROOT, `builds/${bundle}.json`), 'utf8'));
    const out = [];
    for (const pkg of Object.keys(j.require ?? {})) {
        const m = pkg.match(/^jkdevstudio\/jkd-toolkit-(module-[a-z0-9-]+)$/);
        if (m) out.push(m[1]);
    }
    return out;
}

/** The allowlist visible to the @packages resolver for this bundle. */
function allowlistFor(bundle) {
    if (bundle === 'pro') {
        return [...new Set(modulesOf('pro'))].sort();
    }
    // Lite and bundled carry the free superset: either may be the widest
    // consumer on a site, and then it renders every free page.
    let allow = [...modulesOf('base'), ...modulesOf('lite')];
    if (bundle === 'bundled') {
        allow = [...allow, ...modulesOf('bundled')];
    }
    return [...new Set(allow)].sort();
}

const opts = parseArgs(process.argv.slice(2));
const bundle = String(opts.bundle ?? '');
const outDir = String(opts.out ?? '');

const KNOWN = ['base', 'bundled', 'pro', 'lite'];
if (!KNOWN.includes(bundle) || outDir === '' || opts.out === true) {
    process.stderr.write('Usage: node tools/build-spa.mjs --bundle <base|bundled|pro|lite> --out <dir>\n');
    process.exit(2);
}

if (!modulesOf(bundle).includes('module-admin-shell')) {
    process.stdout.write(`  skip SPA build: the ${bundle} bundle has no module-admin-shell\n`);
    process.exit(0);
}

const out = resolve(outDir);
const allow = allowlistFor(bundle);
const modulesEnv = allow.join(',');
// Only the Pro Companion is minified: it never sits in a review queue. Every
// other bundle stays readable because wp.org review requires the original of
// every built file.
const minify = bundle === 'pro' ? 'esbuild' : 'false';

mkdirSync(resolve(out, 'languages'), { recursive: true });

const childEnv = { ...process.env, JKD_TOOLKIT_BUNDLE_MODULES: modulesEnv };

// One canonical jkd-toolkit.pot, scoped to this bundle's modules, into the staging
// languages dir (overlaid onto the consumer vendor/, not the shared tree).
process.stdout.write(`  build POT (modules: ${allow.length}) ...\n`);
execFileSync('node', ['tools/i18n/build-pot.mjs'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...childEnv, JKD_TOOLKIT_POT_OUTDIR: resolve(out, 'languages') },
});

// Run the INSTALLED vite entry, not `npx vite`. On a runner without a TTY, npx
// that cannot resolve a local bin tries to fetch one, gets EOF on its prompt, and
// exits 1 having printed nothing - which is indistinguishable from a build that
// failed for a real reason.
const viteBin = resolve(ROOT, 'node_modules/vite/bin/vite.js');
if (!existsSync(viteBin)) {
    process.stderr.write(
        `ERROR: vite is not installed at ${viteBin}\n` +
        '       Run `npm ci` in the framework checkout before building the SPA.\n'
    );
    process.exit(1);
}

// Rollup ships its native binding as a PLATFORM-SPECIFIC optional dependency, and
// npm has a long-standing bug where a lockfile resolved on one platform installs
// no binding on another (npm/cli#4828). vite then dies on import with a message
// that never reaches a log which only tails the child's output. Say it here, up
// front, where the remedy fits on one line.
const rollupDir = resolve(ROOT, 'node_modules/@rollup');
const bindings = existsSync(rollupDir)
    ? readdirSync(rollupDir).filter((d) => d.startsWith('rollup-'))
    : [];
if (bindings.length === 0) {
    process.stderr.write(
        'ERROR: no @rollup/rollup-<platform> binding is installed.\n' +
        `       Platform: ${process.platform}-${process.arch}. npm skips the platform\n` +
        '       optional dependency when the lockfile was resolved elsewhere\n' +
        '       (npm/cli#4828). Remedy in CI: rm -rf node_modules package-lock.json\n' +
        '       && npm install, or install the binding for this platform explicitly.\n'
    );
    process.exit(1);
}

process.stdout.write(`  build SPA (modules: ${allow.length}, minify: ${minify}) -> ${out}/dist ...\n`);
try {
    execFileSync(process.execPath, [viteBin, 'build', '--outDir', resolve(out, 'dist'), '--emptyOutDir', '--minify', minify], {
        cwd: ROOT,
        stdio: 'inherit',
        env: childEnv,
    });
} catch (error) {
    process.stderr.write(
        `ERROR: vite build failed (exit ${error.status ?? '?'}` +
        `${error.signal ? `, signal ${error.signal}` : ''}).\n` +
        `       node ${viteBin} build --outDir ${resolve(out, 'dist')}\n` +
        `       rollup bindings present: ${bindings.join(', ') || 'none'}\n`
    );
    process.exit(1);
}

// The original sources of THIS build, laid out like the monorepo so the copy
// rebuilds with the same command. Only the allowlisted modules: a free build must
// not carry Pro sources. Pro is minified on purpose and never reviewed, so it
// gets no copy.
if (bundle !== 'pro') {
    const src = resolve(out, 'source');
    const copy = (rel) => {
        if (existsSync(resolve(ROOT, rel))) {
            cpSync(resolve(ROOT, rel), resolve(src, rel), {
                recursive: true,
                filter: (path) => !path.endsWith('.DS_Store'),
            });
        }
    };
    [
        'resources', 'builds', 'tools/build-spa.mjs', 'tools/i18n',
        'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json',
        'tailwind.config.js', 'postcss.config.js', 'components.json',
    ].forEach(copy);
    for (const module of allow) {
        for (const tier of ['base', 'pro']) {
            copy(`packages/${tier}/${module}/resources/js`);
        }
    }
    writeFileSync(resolve(src, 'README.md'), [
        '# Admin app sources',
        '',
        `The original sources of \`../dist/\` (the "${bundle}" build), with the build config.`,
        'Third-party libraries and their licenses are listed in `../dist/THIRD-PARTY.txt`.',
        '',
        'To rebuild:',
        '',
        '    npm ci',
        `    node tools/build-spa.mjs --bundle ${bundle} --out <dir>`,
        '',
    ].join('\n'));
    process.stdout.write(`  copy sources -> ${src}\n`);
}
