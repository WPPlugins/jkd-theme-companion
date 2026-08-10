import { useQuery, useMutation } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

/** One exportable post type with its hand-pickable items. */
export interface ExportContentType {
  type: string;
  label: string;
  items: { id: number; title: string }[];
}

/** An installed wordpress.org-origin plugin (active or not) selectable as a demo requirement. */
export interface ExportPlugin {
  slug: string;
  name: string;
}

/** A JkdToolkit integration (from JkdToolkit > Integrations) selectable as a requirement. */
export interface ExportIntegration {
  slug: string;
  name: string;
}

export interface ExportContent {
  types: ExportContentType[];
  media_total: number;
  has_settings: boolean;
  /** Whether the site has block-widget areas to ship. */
  has_widgets: boolean;
  /** Number of widget areas with block widgets. */
  widget_count: number;
  /** Whether the theme has stored Theme Options. */
  has_theme_options: boolean;
  /** Whether the theme has stored Customizer settings. */
  has_customizer: boolean;
  /** Whether the site has navigation menus to ship. */
  has_menus: boolean;
  menu_count: number;
  /** Whether the site has block-theme templates / synced patterns to ship. */
  has_templates: boolean;
  template_count: number;
  /** Plugins installed from wordpress.org, active or inactive (custom plugins excluded). */
  plugins: ExportPlugin[];
  /** Integrations currently registered in JkdToolkit > Integrations. */
  integrations: ExportIntegration[];
}

export type MediaMode = 'all' | 'used' | 'none';

export interface BuildRequest {
  type: string;
  post_ids: number[];
  media: MediaMode;
  settings: boolean;
  /** Ship block-widget areas (sidebars_widgets + widget_block instances). */
  widgets: boolean;
  /** Ship the theme's Theme Options container. */
  theme_options: boolean;
  /** Ship the theme's Customizer settings container. */
  customizer: boolean;
  /** Ship every navigation menu and its items (a menu is only meaningful whole). */
  menus: boolean;
  /** Ship block-theme templates, template parts, global styles and synced patterns. */
  templates: boolean;
  /** Selected wordpress.org plugin slugs to record as demo requirements. */
  required_plugins: string[];
  /** Selected JkdToolkit integration slugs to record as demo requirements. */
  required_integrations: string[];
}

export interface BuildResult {
  filename: string;
  type: string;
  json: string;
  counts: { posts: number; media: number };
}

/** Trigger a client-side download of a generated pack string. */
function downloadPack(result: BuildResult): void {
  const blob = new Blob([result.json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = result.filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function useDemoExport() {
  const contentQuery = useQuery({
    queryKey: ['demo-export-content'],
    queryFn: () =>
      apiFetchData<ExportContent>(
        'demo/export/content',
        undefined,
        __('Could not load exportable content.', 'jkd-toolkit')
      ),
  });

  const buildMutation = useMutation({
    mutationFn: (req: BuildRequest) =>
      apiFetchData<BuildResult>(
        'demo/export/build',
        { method: 'POST', body: JSON.stringify(req) },
        __('Export failed.', 'jkd-toolkit')
      ),
    onSuccess: downloadPack,
  });

  return { contentQuery, buildMutation };
}
