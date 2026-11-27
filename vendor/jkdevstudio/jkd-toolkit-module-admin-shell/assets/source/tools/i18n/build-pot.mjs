/**
 * build-pot - produce the single canonical `languages/jkd-toolkit.pot`, scoped to the
 * modules actually present in a bundle.
 *
 * One POT for the whole `jkdevstudio/jkd-toolkit` install, always rebuilt from the
 * bundle's own modules (base / bundled / lite / pro), placed once in the
 * admin-shell package's languages dir. Never N per-module POTs.
 *
 * Bundle scope comes from JKD_TOOLKIT_BUNDLE_MODULES (csv of `module-*` dir names -
 * the SAME env the Vite build uses). Unset => every package (dev/full).
 *
 * Steps: PHP extraction (wp i18n make-pot, scoped via --include) -> JS
 * extraction (extract-js.mjs, same env) -> merge (merge-pot.mjs).
 *
 * Usage: [JKD_TOOLKIT_BUNDLE_MODULES=module-a,module-b] node tools/i18n/build-pot.mjs
 */
import { execSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

// Output dir: the shared admin-shell languages dir by default; a release/bundle
// build overrides it (JKD_TOOLKIT_POT_OUTDIR -> a throwaway staging dir) so a
// module-filtered POT never clobbers the shared tree dev consumers read.
const DIR = (process.env.JKD_TOOLKIT_POT_OUTDIR ?? '').trim() || 'packages/base/module-admin-shell/languages';
const PHP_OUT = `${DIR}/jkd-toolkit-php.pot`;
const JS_OUT = `${DIR}/jkd-toolkit-js.pot`;

const allow = (process.env.JKD_TOOLKIT_BUNDLE_MODULES ?? '').trim();

// Resolve the PHP --include path set. core always ships; each allowed module
// resolves to whichever tier folder holds it (base first, then pro).
let include;
if (allow === '') {
  include = 'packages';
} else {
  const paths = ['packages/base/core'];
  for (const m of allow.split(',').map((s) => s.trim()).filter(Boolean)) {
    for (const tier of ['base', 'pro']) {
      const p = `packages/${tier}/${m}`;
      if (existsSync(p)) {
        paths.push(p);
        break;
      }
    }
  }
  include = [...new Set(paths)].join(',');
}

const sh = (cmd) => execSync(cmd, { stdio: 'inherit' });

console.log(`[pot] PHP extraction (include: ${allow === '' ? 'all packages' : include})`);
sh(`wp i18n make-pot . ${PHP_OUT} --domain=jkd-toolkit --skip-js --include=${include} --exclude=assets,node_modules,vendor,tests`);

console.log('[pot] JS extraction');
sh('node tools/i18n/extract-js.mjs');

console.log('[pot] merge');
sh('node tools/i18n/merge-pot.mjs');

// Keep only the single canonical jkd-toolkit.pot; the PHP/JS intermediates are build
// artifacts and must not ship in vendor/.
for (const f of [PHP_OUT, JS_OUT]) {
  if (existsSync(f)) rmSync(f);
}
