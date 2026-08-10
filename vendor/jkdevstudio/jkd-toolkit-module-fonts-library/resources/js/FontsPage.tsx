import { Navigate, useParams } from 'react-router';
import { __, _x } from '@wordpress/i18n';
import { PageHeader } from '@/components/ui/page-header';
import { useAppStore } from '@/store/appStore';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { LicenseGate } from '@/components/access/LicenseGate';
import { FeatureGate } from '@/components/access/ProFeatureScreen';
import FontsLibraryPage from './FontsLibraryPage';
import FontsCatalogPage from './FontsCatalogPage';
import FontsUploadsPage from './FontsUploadsPage';
import FontsProvidersPage from './FontsProvidersPage';
import FontsSettingsPage from './FontsSettingsPage';

type TabId = 'library' | 'catalog' | 'uploads' | 'providers' | 'settings';

type PanelConfig = { component: React.ComponentType; title: () => string; description: () => string };

const PANELS: Record<TabId, PanelConfig> = {
  library: {
    component: FontsLibraryPage,
    title:       () => __('Library', 'jkd-toolkit'),
    description: () => __('Manage the fonts on your site.', 'jkd-toolkit'),
  },
  catalog: {
    component: FontsCatalogPage,
    title:       () => __('Catalog', 'jkd-toolkit'),
    description: () => __('Browse fonts and add them to your library.', 'jkd-toolkit'),
  },
  uploads: {
    component: FontsUploadsPage,
    title:       () => __('Uploads', 'jkd-toolkit'),
    description: () => __('Upload and manage custom font files.', 'jkd-toolkit'),
  },
  providers: {
    component: FontsProvidersPage,
    title:       () => __('Providers', 'jkd-toolkit'),
    description: () => __('Connect font providers and choose how fonts load.', 'jkd-toolkit'),
  },
  settings: {
    component: FontsSettingsPage,
    title:       () => _x('Settings', 'fonts tab label', 'jkd-toolkit'),
    description: () => __('Store fonts on your site and clear the cache.', 'jkd-toolkit'),
  },
};

function isTabId(value: string | undefined): value is TabId {
  return (
    value === 'library' ||
    value === 'catalog' ||
    value === 'uploads' ||
    value === 'providers' ||
    value === 'settings'
  );
}

/**
 * Uploads tab body. When the uploads module is present it gates on license;
 * otherwise it renders the upgrade screen inline.
 */
function GatedUploadsPanel() {
  const hasUploads = useAppStore((s) => s.availableModules.fonts_uploads === true);
  if (hasUploads) {
    return (
      <LicenseGate feature="fonts-uploads">
        <FontsUploadsPage />
      </LicenseGate>
    );
  }
  return <FeatureGate feature="fonts-uploads" requiresLicense />;
}

export default function FontsPage() {
  const { tab } = useParams<{ tab?: string }>();
  const hasUploads = useAppStore((s) => s.availableModules.fonts_uploads === true);
  const { isActive: licensed } = useLicenseGate();

  // An unknown/absent tab segment deep-links back to the first tab.
  if (!isTabId(tab)) {
    return <Navigate to="/fonts/library" replace />;
  }

  const { component: Panel, title: getTitle, description: getDescription } = PANELS[tab];
  const title = getTitle();
  const description = getDescription();
  // The Uploads tab renders a full-block gate whenever it isn't accessible.
  const uploadsGate = tab === 'uploads' && (!hasUploads || !licensed);
  // When a whole-tab gate is the only content, drop the page header so it
  // stands alone, full width.
  const isGate = uploadsGate;

  // KB link shows on the Library tab only.
  const kbUrl = useAppStore((s) => s.knowledgeBase).fonts_library;
  const hint = tab === 'library' && kbUrl ? { url: kbUrl } : undefined;

  return (
    <div className="space-y-6">
      {!isGate && <PageHeader title={title} description={description} hint={hint} />}

      {tab === 'uploads' ? <GatedUploadsPanel /> : <Panel />}
    </div>
  );
}
