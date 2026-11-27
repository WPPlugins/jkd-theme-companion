/**
 * po-to-jed - convert a compiled `.po` into the Jed/`setLocaleData` JSON that
 * WordPress's `wp_set_script_translations()` loads for the `jkd-toolkit-app` handle.
 *
 * Why not `wp i18n make-json`: it names output files by the md5 of each source
 * file reference (the webpack per-file model). Our JS is exposed as a small set
 * of script handles, each relying on the single shared `wp.i18n` instance, so a
 * file must be named by handle: `jkd-toolkit-<locale>-<handle>.json`. This script
 * emits one per handle, carrying the locale's plural-forms header so `_n()` works.
 *
 * Usage: node tools/i18n/po-to-jed.mjs <path-to.po> [outputDir]
 *   Locale is parsed from the filename `jkd-toolkit-<locale>.po`.
 */
import fs from 'node:fs';
import path from 'node:path';
import gettextParser from 'gettext-parser';

// One JED per script handle that calls wp_set_script_translations(). They share
// the same catalogue: the strings all come from the same .po.
const HANDLES = ['jkd-toolkit-app', 'jkd-toolkit-blocks'];
const DOMAIN = 'jkd-toolkit';
const CONTEXT_GLUE = ''; // gettext context separator used by Tannin/@wordpress/i18n

const poPath = process.argv[2];
if (!poPath) {
  console.error('Usage: node tools/i18n/po-to-jed.mjs <path-to.po> [outputDir]');
  process.exit(1);
}

const fileName = path.basename(poPath);
const m = fileName.match(/^jkd-toolkit-(.+)\.po$/);
if (!m) {
  console.error(`Expected a file named jkd-toolkit-<locale>.po, got "${fileName}"`);
  process.exit(1);
}
const locale = m[1];
const outDir = process.argv[3] || path.dirname(poPath);

const parsed = gettextParser.po.parse(fs.readFileSync(poPath));
const headers = parsed.headers || {};

const messages = {
  '': {
    domain: 'messages',
    lang: headers.language || headers.Language || locale,
    'plural-forms':
      headers['plural-forms'] || headers['Plural-Forms'] || 'nplurals=2; plural=(n != 1);',
  },
};

for (const [context, entries] of Object.entries(parsed.translations || {})) {
  for (const [msgid, entry] of Object.entries(entries)) {
    if (msgid === '') continue; // header block
    const msgstr = (entry.msgstr || []).filter((s) => s !== '');
    if (msgstr.length === 0) continue; // untranslated -> let it fall through to source
    const key = context ? context + CONTEXT_GLUE + msgid : msgid;
    messages[key] = entry.msgstr;
  }
}

const jed = {
  'translation-revision-date': new Date().toISOString(),
  generator: 'jkd-toolkit po-to-jed',
  domain: 'messages',
  locale_data: { messages },
};

const payload = JSON.stringify(jed);

for (const handle of HANDLES) {
  const outPath = path.join(outDir, `${DOMAIN}-${locale}-${handle}.json`);
  fs.writeFileSync(outPath, payload, 'utf8');
  console.log(`Wrote ${outPath} (${Object.keys(messages).length - 1} translated strings)`);
}
