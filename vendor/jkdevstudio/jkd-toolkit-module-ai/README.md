# jkdevstudio/jkd-toolkit-module-ai

## What it does

The AI page of the toolkit admin app and the `jkd-toolkit/get-status` ability.
The page is a shell with two tabs, MCP and Assistant; their content comes from
`module-mcp` and `module-ai-assistant` (both Pro only). Where those packages are
absent the tabs show a locked placeholder. The ability and the WP-CLI command
return the same system report as the System Info page.

The folder is `packages/pro`, but the bundles (`extra.jkd-toolkit.bundles`) are
`lite` (the JKD Theme Companion plugin) and `pro`. It is not in the free theme or
the bundled theme. Requires `jkdevstudio/jkd-toolkit-module-info`.

## Where it runs

- Admin screens: the toolkit app's AI page (route `#/ai`, `AIPage.tsx`).
- Abilities API: `jkd-toolkit/get-status`, reachable at
  `/wp-json/wp-abilities/v1/abilities/jkd-toolkit/get-status/run` when the
  Abilities API exists (WordPress 6.9+). `module-mcp`, when present, offers it as
  an MCP tool.
- WP-CLI: `wp jkd-toolkit status [--block=<id>]`.
- No REST routes of its own, no front end, Customizer, editor, admin-ajax or cron.

## Data it stores

Nothing.

## Network requests

None.

## Security

- Ability `jkd-toolkit/get-status`: `permission_callback` requires
  `edit_theme_options`; it takes no input and is read-only.
- The ability is registered with `meta.show_in_rest = true` and without
  `meta.public`.
- WP-CLI `--block` is only compared against block ids; an unknown id ends with
  `WP_CLI::error()`.
- The page itself calls no endpoint of this package.

## Hooks

Adds:
- `jkd-toolkit/register_modules` - binds the module marker, pushes the ability to
  the core-app `AbilityRegistry` and the command to the core-app `CliRegistry`.

Offers no hooks of its own.

## Translations

Text domain `jkd-toolkit` (PHP and the React page).

## Files

- `bootstrap.php` - bindings, ability, CLI.
- `src/Modules/AI/AIModule.php` - presence marker (slug `ai`).
- `src/Modules/AI/StatusAbility.php` - the `get-status` ability over
  `InfoService::get()`.
- `src/Cli/StatusCli.php` - `wp jkd-toolkit status`.
- `resources/js/AIPage.tsx` - the page shell.
