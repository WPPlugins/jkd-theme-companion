module.exports = {
  plugins: {
    // Tailwind CSS v4 runs through its own PostCSS plugin (vendoring autoprefixer
    // internally). postcss-rtlcss still runs after it to emit RTL overrides.
    '@tailwindcss/postcss': {},
    // JkdToolkit admin RTL support. postcss-rtlcss appends `[dir="rtl"]`
    // override rules in-place for every directional declaration (margin /
    // padding / float / text-align / transform / border-radius / etc.),
    // so the single built CSS bundle works for both directions. The SPA
    // root sets `dir="rtl"` when WP's is_rtl() is true (see
    // packages/base/module-admin-shell/templates/admin-shell.php), and
    // every rule is automatically scoped under #jkd-toolkit-app by
    // tailwindcss-scoped-preflight — so we never paint WP-admin chrome.
    // Symmetric utilities (anything that does not mention a side) are
    // left untouched; brand icons (Lucide stays LTR-correct by design)
    // are not flipped, which is what we want.
    'postcss-rtlcss': {
      mode: 'combined',
      ltrPrefix: '[dir="ltr"]',
      rtlPrefix: '[dir="rtl"]',
      bothPrefix: '[dir]',
      processUrls: false,
    },
  },
};
