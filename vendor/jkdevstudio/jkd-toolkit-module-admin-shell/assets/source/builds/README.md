# JkdToolkit Build Manifests

Composer `require` fragments for JkdToolkit framework consumers. Each bundle has a
fixed package list - themes and companion plugins copy these into their own
`composer.json`.

| File | Consumer | Ships in | Packages |
|------|----------|----------|----------|
| `base.json` | freemium base theme (wp.org) | the free theme | 7 (fundamentals only) |
| `lite.json` | JkdToolkit Lite (generic freemium companion) | the JkdToolkit Lite plugin (wp.org) | 15 (functional set) |
| `bundled.json` | direct-purchase base theme | the bundled theme | 9 (base - upgrade + License + style-kits) |
| `pro.json` | theme-specific Pro Companion | the Pro Companion plugin | 33 (every module except upgrade) |

Consumer topology: a **freemium** site runs the base theme + JkdToolkit Lite; a
**direct-purchase** site runs the bundled theme + the Pro Companion (which
connects every module). The base theme ships only fundamentals - all functional
features come from a companion.

> These files ARE the build "blocks". They are generated from each package's
> `extra.jkd-toolkit.bundles` membership by `php tools/list-tiers.php --regenerate`,
> so they never drift from the source tree. Do not hand-edit the `require` blocks.

## Physical grouping (packages/base + packages/pro)

The package source is grouped on disk by tier:

```
packages/
  base/   ← FREE block — everything a free theme bundles
    core/
    module-admin-shell/  module-dashboard/  module-theme-options/
    module-fonts-library/  module-tools/  module-free-vs-pro/  module-learn/
  pro/    ← PRO block — Core-plugin-only, Hub/license/paid features
    module-license/  module-hub-client/  module-version-control/
    module-changelog/  module-integrations/
    module-demo-import/  module-custom-fields/  module-migration/
    module-preferences/  module-fonts-typekit/  module-fonts-uploads/
```

The package **names are unchanged** (`jkdevstudio/jkd-toolkit-*`) — only the folder
they live in encodes the tier. Three signals tell you a package's edition the
moment you see it:

1. **Folder** — `packages/base/*` vs `packages/pro/*`.
2. **Description label** — every package's `composer.json` `description` starts
   with `[BASE]` or `[PRO]`, so `composer show jkdevstudio/jkd-toolkit-module-license`
   immediately prints `[PRO] License activation …`.
3. **Metadata** — `extra.jkd-toolkit.tier` (`base` | `pro`), the machine-readable
   source of truth that drives `list-tiers.php` and these manifests.

So if you see `license` while wiring a theme, you know at a glance it is a
**PRO** package and belongs in the Core plugin, never in the free theme.

## How to use

In your consumer `composer.json`, declare BOTH tier path repositories, then
merge the `require` block from the relevant manifest:

```jsonc
{
    "name": "jkdevstudio/verba",
    "type": "wordpress-theme",
    "repositories": [
        { "type": "path", "url": "../../../../jkd-toolkit/packages/base/*", "options": { "symlink": true } },
        { "type": "path", "url": "../../../../jkd-toolkit/packages/pro/*",  "options": { "symlink": true } }
    ],
    "require": {
        "php": "^8.1",
        // ↓ copied from builds/base.json
        "jkdevstudio/jkd-toolkit-core": "@dev",
        "jkdevstudio/jkd-toolkit-module-admin-shell": "@dev"
        // ... etc
    }
}
```

During development the framework lives in this monorepo and is consumed via the
two path repositories (`@dev`). For **release**, `bin/jkd-toolkit install` writes the
consumer composer.json from one of these fragments and runs `composer install`,
so JkdToolkit lands in the consumer's `vendor/` (no encapsulation). The free theme /
Lite carry no Pro source - the physical absence is the freemium model's hard
guarantee. See the `jkd-toolkit-distribution` skill and `tools/build-lite.php` (the
JkdToolkit Lite wp.org build).

## Tier model

The authoritative per-package tier + bundle membership lives in
`docs/MODULE_MAP.md` and in each package's `extra.jkd-toolkit.{tier,bundles}`. Run
`php tools/list-tiers.php` to print the inventory. Do NOT duplicate the module
list here - it drifts.

## Tier metadata

Every package's `composer.json` declares its tier in `extra.jkd-toolkit.tier`
(`base` or `pro`). Run `php tools/list-tiers.php` to audit the inventory
(it fails on drift) and `php tools/list-tiers.php --regenerate` to rewrite
`builds/base.json` and `builds/pro.json` from package metadata.

## Pro consumer scaffold

A working reference Pro consumer lives in `../examples/pro-plugin-template/`
— a copy-paste scaffold for theme-specific Pro Companion plugins. It demonstrates
the consumer bootstrap (a thin root `jkd-toolkit.php` loader that requires the
version-coherent coordinator shipped in `vendor/jkdevstudio/jkd-toolkit-core/coordinator.php`
and registers a candidate over the composer `vendor/` tree) and
`Bootstrap::uninstall()` on `register_uninstall_hook`.

## History

These manifests formalize the freemium distribution boundary between base and
Pro packages. Day-to-day development consumes the packages via the two path
repositories above; releases `composer install` the same package sets into the
consumer's `vendor/` via `bin/jkd-toolkit install`. The package *structure* remains
real and is what these manifests track.
