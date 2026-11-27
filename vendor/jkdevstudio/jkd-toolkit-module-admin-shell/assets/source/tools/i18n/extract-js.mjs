/**
 * extract-js - extract translatable strings from the React SPA (TS/TSX) into a
 * POT. Uses gettext-extractor (TypeScript-native parser), so `.tsx` type syntax
 * and JSX parse cleanly - unlike `wp i18n make-pot`'s JS parser.
 *
 * Recognised calls (domain arg is ignored - every string belongs to `jkd-toolkit`):
 *   __( text )            _x( text, context )
 *   _n( text, plural, n ) _nx( text, plural, n, context )
 *
 * Output: packages/base/module-admin-shell/languages/jkd-toolkit-js.pot
 * Merged with the PHP POT by tools/i18n/merge-pot.mjs.
 */
import { GettextExtractor, JsExtractors } from 'gettext-extractor';

// Output dir overridable for release/bundle staging (JKD_TOOLKIT_POT_OUTDIR), so a
// module-filtered POT never clobbers the shared tree dev consumers read.
const OUT_DIR = (process.env.JKD_TOOLKIT_POT_OUTDIR ?? '').trim() || 'packages/base/module-admin-shell/languages';
const OUT = `${OUT_DIR}/jkd-toolkit-js.pot`;

const extractor = new GettextExtractor();

const parser = extractor.createJsParser([
  JsExtractors.callExpression('__', { arguments: { text: 0 } }),
  JsExtractors.callExpression('_x', { arguments: { text: 0, context: 1 } }),
  JsExtractors.callExpression('_n', { arguments: { text: 0, textPlural: 1 } }),
  JsExtractors.callExpression('_nx', { arguments: { text: 0, textPlural: 1, context: 3 } }),
]);

// Bundle-aware: when JKD_TOOLKIT_BUNDLE_MODULES is set (csv of module-* dir names,
// same env the Vite build uses), only the host SPA + those modules are scanned,
// so a base/Lite POT carries no Pro-only strings. Unset => every module (dev).
const allow = (process.env.JKD_TOOLKIT_BUNDLE_MODULES ?? '').trim();
parser.parseFilesGlob('resources/js/**/*.{ts,tsx}');
if (allow === '') {
  parser.parseFilesGlob('packages/*/*/resources/js/**/*.{ts,tsx}');
} else {
  for (const m of allow.split(',').map((s) => s.trim()).filter(Boolean)) {
    parser.parseFilesGlob(`packages/*/${m}/resources/js/**/*.{ts,tsx}`);
  }
}

extractor.savePotFile(OUT);
extractor.printStats();
console.log(`Wrote ${OUT}`);
