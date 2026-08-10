import { useParams } from 'react-router';
import { __ } from '@wordpress/i18n';
import { RequirementsAlert } from '@packages/module-diagnostics/resources/js/RequirementsAlert';
import { CatalogGallery } from './sections/CatalogGallery';
import { DemoTools } from './sections/DemoTools';
import { DemoSettings } from './sections/DemoSettings';

/**
 * Demo Import - section router. The scope's in-app rail (subPageScopes) drives
 * the sections via the `:section` route param:
 *   demos | pages   -> catalogue galleries
 *   tools           -> manual Import + Export builder
 *   settings        -> import-tuning settings
 *
 * Galleries are sourced from the theme's typed `demo_import.<type>` JkdToolkit
 * Config (free demos with a public url). Import EXECUTION against the typed
 * format is wired in a later round - the galleries here are the catalogue view.
 */
export default function DemoImportPage() {
  const { section } = useParams<{ section?: string }>();

  // Server-capability pre-flight: warns when this host's limits/extensions sit
  // below what a reliable import needs (no-op without diagnostics / when green).
  // Settings is the only non-import section, so it skips the banner.
  const banner =
    section === 'settings' ? null : (
      <RequirementsAlert feature="demo-import" />
    );

  let content: JSX.Element;
  switch (section) {
    case 'pages':
      content = (
        <CatalogGallery
          type="pages"
          title={__('Pages', 'jkd-toolkit')}
          subtitle={__('Import individual pre-built pages into your site.', 'jkd-toolkit')}
          emptyMessage={__('No pages are available for this theme yet.', 'jkd-toolkit')}
        />
      );
      break;
    case 'tools':
      content = <DemoTools />;
      break;
    case 'settings':
      content = <DemoSettings />;
      break;
    case 'demos':
    default:
      content = (
        <CatalogGallery
          type="demos"
          title={__('Demos', 'jkd-toolkit')}
          subtitle={__('Import a full demo site - pages, content, media, and settings in one place.', 'jkd-toolkit')}
          emptyMessage={__('No demos are available for this theme yet.', 'jkd-toolkit')}
        />
      );
  }

  if (!banner) return content;
  return (
    <div className="space-y-4">
      {banner}
      {content}
    </div>
  );
}
