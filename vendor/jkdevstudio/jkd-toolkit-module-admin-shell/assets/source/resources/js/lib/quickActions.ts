/**
 * Quick Actions deep-route resolver.
 *
 * A Quick Action's `route` is a colon-delimited string from the framework-owned
 * Quick Actions set (the fixed `tiles` list in QuickActionsCard.tsx). It is resolved to a hash-router
 * href so a single action can target ANY framework page, not just Theme Options.
 *
 * | route                                   | href                                  |
 * |-----------------------------------------|---------------------------------------|
 * | `license`                               | `/license`                            |
 * | `preferences`                           | `/preferences`                        |
 * | `theme-options:general`                 | `/theme-options/general`              |
 * | `theme-options:general:site`            | `/theme-options/general/site`         |
 * | `theme-options:style:colors:primary`    | `/theme-options/style/colors#group:primary` |
 * | `tools:diagnostics`                     | `/tools?tab=diagnostics`              |
 * | `fonts:catalog`                         | `/fonts/catalog`                      |
 * | `version-control:updates`               | `/version-control?tab=updates`        |
 * | `ai:mcp`                                | `/ai?tab=mcp`                         |
 * | `a:b:c` (other heads)                   | `/a/b/c`                              |
 *
 * The `customize` route is special: it is an EXTERNAL admin URL (customize.php),
 * not a hash route, so QuickActionsCard handles it directly (window.location).
 */

const TOOLS_TABS = ['import-export', 'diagnostics', 'white-label'] as const;

export function resolveQuickActionHref(route: string): string {
  const trimmed = (route ?? '').trim();
  if (trimmed === '') return '/';

  if (!trimmed.includes(':')) {
    return `/${trimmed}`;
  }

  const [head, ...rest] = trimmed.split(':');

  switch (head) {
    case 'theme-options': {
      const [page, subpage, group] = rest;
      let path = '/theme-options';
      if (page) path += `/${page}`;
      if (subpage) path += `/${subpage}`;
      return group ? `${path}#group:${group}` : path;
    }
    case 'tools': {
      const tab = rest[0];
      return tab && (TOOLS_TABS as readonly string[]).includes(tab)
        ? `/tools?tab=${tab}`
        : '/tools';
    }
    case 'fonts': {
      const tab = rest[0];
      return tab ? `/fonts/${tab}` : '/fonts';
    }
    case 'version-control': {
      const tab = rest[0];
      return tab ? `/version-control?tab=${tab}` : '/version-control';
    }
    case 'ai': {
      const tab = rest[0];
      return tab ? `/ai?tab=${tab}` : '/ai';
    }
    default:
      // Generic path mapping: `a:b:c` -> `/a/b/c`.
      return `/${[head, ...rest].join('/')}`;
  }
}
