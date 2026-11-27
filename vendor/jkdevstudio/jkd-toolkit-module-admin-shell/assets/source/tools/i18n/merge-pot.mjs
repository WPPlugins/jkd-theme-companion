/**
 * merge-pot - union the PHP POT (from `wp i18n make-pot`) and the JS POT (from
 * extract-js.mjs) into a single `languages/jkd-toolkit.pot`. Done in Node via
 * gettext-parser so we don't depend on the gettext `msgcat` binary being on PATH.
 *
 * Entries are keyed by context+msgid; references and extracted comments from
 * both sources are merged. The PHP POT's header is used as the base.
 */
import fs from 'node:fs';
import gettextParser from 'gettext-parser';

// Output dir overridable for release/bundle staging (JKD_TOOLKIT_POT_OUTDIR), so a
// module-filtered POT never clobbers the shared tree dev consumers read.
const DIR = (process.env.JKD_TOOLKIT_POT_OUTDIR ?? '').trim() || 'packages/base/module-admin-shell/languages';
const PHP = `${DIR}/jkd-toolkit-php.pot`;
const JS = `${DIR}/jkd-toolkit-js.pot`;
const OUT = `${DIR}/jkd-toolkit.pot`;

const parsePot = (p) =>
  fs.existsSync(p) ? gettextParser.po.parse(fs.readFileSync(p)) : { headers: {}, translations: { '': {} } };

const php = parsePot(PHP);
const js = parsePot(JS);

// Base on the PHP POT (its header carries the canonical project metadata).
const merged = {
  charset: 'utf-8',
  headers: {
    ...js.headers,
    ...php.headers,
    'project-id-version': 'JkdToolkit',
    'content-type': 'text/plain; charset=UTF-8',
    'x-domain': 'jkd-toolkit',
  },
  translations: {},
};

const dedupe = (arr) => [...new Set((arr || []).filter(Boolean))];

const addAll = (src) => {
  for (const [context, entries] of Object.entries(src.translations || {})) {
    merged.translations[context] = merged.translations[context] || {};
    for (const [msgid, entry] of Object.entries(entries)) {
      const existing = merged.translations[context][msgid];
      if (!existing) {
        merged.translations[context][msgid] = {
          ...entry,
          comments: { ...(entry.comments || {}) },
        };
        continue;
      }
      // Merge references + extracted comments from both sources.
      const refs = dedupe([
        ...(existing.comments?.reference?.split('\n') || []),
        ...(entry.comments?.reference?.split('\n') || []),
      ]).join('\n');
      existing.comments = existing.comments || {};
      if (refs) existing.comments.reference = refs;
      if (entry.msgid_plural && !existing.msgid_plural) existing.msgid_plural = entry.msgid_plural;
    }
  }
};

addAll(php);
addAll(js);

// Ensure the mandatory empty header entry exists.
merged.translations[''] = merged.translations[''] || {};
merged.translations[''][''] = merged.translations[''][''] || { msgid: '', msgstr: [''] };

fs.writeFileSync(OUT, gettextParser.po.compile(merged), 'utf8');

const count = Object.values(merged.translations).reduce(
  (n, ctx) => n + Object.keys(ctx).filter((k) => k !== '').length,
  0,
);
console.log(`Wrote ${OUT} (${count} unique strings from PHP + JS)`);
