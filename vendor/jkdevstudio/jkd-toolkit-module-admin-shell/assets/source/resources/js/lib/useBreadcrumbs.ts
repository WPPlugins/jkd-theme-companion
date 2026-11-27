import { useLocation, useParams } from 'react-router';
import { useThemeOptions } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { getExtensions } from './extensions';

export interface Crumb {
  label: string;
  to?: string;
}

/**
 * A section registered without an explicit label falls back to its raw id
 * (e.g. `theme_options`). The sidebar hides such labels; the breadcrumb must
 * do the same so the slug never leaks into the trail.
 */
const isRawSlug = (s: string): boolean => /^[a-z0-9_]+$/.test(s);

const STATIC_LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/license': 'License',
  '/version-control': 'Version Control',
  '/changelog': 'Changelog',
  '/preferences': 'Preferences',
  '/plugins': 'Plugins',
  '/tools': 'Tools',
  '/info': 'System Info',
  '/notifications': 'Notifications',
  '/ai': 'AI',
  '/integrations': 'Integrations',
  '/demo-import': 'Demo Import',
  '/rollback': 'Rollback',
  '/fonts': 'Fonts Library',
};

/**
 * Route -> label map, with labels for optional-module routes merged in from the
 * extension registry (e.g. the marketing module's comparison page) so the host
 * carries no route literals for absent packages.
 */
function resolveLabels(): Record<string, string> {
  const labels = { ...STATIC_LABELS };
  for (const ext of getExtensions().navItems) {
    labels[ext.item.to] = ext.item.label;
  }
  return labels;
}

export function useBreadcrumbs(): Crumb[] {
  const location = useLocation();
  const params = useParams<{ pageId?: string; subPageId?: string }>();
  const { schema } = useThemeOptions();

  if (location.pathname === '/') return [];

  if (location.pathname.startsWith('/theme-options/') && params.pageId && schema) {
    for (const section of schema) {
      const page = section.pages.find((p) => p.id === params.pageId);
      if (!page) continue;
      const crumbs: Crumb[] = [{ label: 'Dashboard', to: '/' }];
      if (!isRawSlug(section.label)) {
        crumbs.push({ label: section.label });
      }
      if (params.subPageId && page.tabs && page.tabs.length > 0) {
        crumbs.push({
          label: page.label,
          to: `/theme-options/${page.id}/${page.tabs[0].id}`,
        });
        const sub = page.tabs.find((t) => t.id === params.subPageId);
        crumbs.push({ label: sub?.label ?? params.subPageId });
      } else {
        crumbs.push({ label: page.label });
      }
      return crumbs;
    }
  }

  if (location.pathname.startsWith('/fonts/')) {
    const tab = location.pathname.split('/')[2] ?? '';
    const FONT_TAB_LABELS: Record<string, string> = {
      library: 'Library',
      catalog: 'Catalog',
      uploads: 'Uploads',
      providers: 'Providers',
      settings: 'Settings',
    };
    const tabLabel = FONT_TAB_LABELS[tab];
    if (tabLabel) {
      return [
        { label: 'Dashboard', to: '/' },
        { label: 'Fonts Library', to: '/fonts/library' },
        { label: tabLabel },
      ];
    }
  }

  if (location.pathname.startsWith('/demo-import/')) {
    const section = location.pathname.split('/')[2] ?? '';
    const DEMO_SECTION_LABELS: Record<string, string> = {
      demos: 'Demos',
      pages: 'Pages',
      tools: 'Tools',
      settings: 'Settings',
    };
    const sectionLabel = DEMO_SECTION_LABELS[section];
    if (sectionLabel) {
      return [
        { label: 'Dashboard', to: '/' },
        { label: 'Demo Import', to: '/demo-import/demos' },
        { label: sectionLabel },
      ];
    }
  }

  const label = resolveLabels()[location.pathname];
  return label ? [{ label: 'Dashboard', to: '/' }, { label }] : [];
}
