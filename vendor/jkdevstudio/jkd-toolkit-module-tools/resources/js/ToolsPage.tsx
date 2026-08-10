import { lazy, Suspense } from 'react';
import { __ } from '@wordpress/i18n';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTabParam } from '@/lib/useTabParam';
import { PageHeader } from '@/components/ui/page-header';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/appStore';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { FeatureGate } from '@/components/access/ProFeatureScreen';
import { LicenseGate } from '@/components/access/LicenseGate';
import ImportExportTab from './tools/ImportExportTab';

// The lazy import only fetches when the matching module is present (gated
// below); otherwise the tab shows a locked placeholder.
const DiagnosticsTab = lazy(
  () => import('@packages/module-diagnostics/resources/js/DiagnosticsTab')
);
const WhiteLabelTab = lazy(
  () => import('@packages/module-white-label/resources/js/ChildThemeTab')
);

const TOOLS_TABS = ['import-export', 'diagnostics', 'white-label'] as const;

// Gated (locked) tabs stay selectable but use a neutral gray active state
// (text + underline) instead of the brand color.
const LOCKED_TAB = 'opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400';

export default function ToolsPage() {
  const { availableModules, knowledgeBase } = useAppStore();
  const hasDiagnostics = availableModules.diagnostics === true;
  const hasWhiteLabel = availableModules.white_label === true;

  // A tab is "gated" (padlock + neutral active style) when its body would show
  // a placeholder instead of the real tool: the module is absent, or present
  // but the license is inactive. `loading` keeps the tab unlocked during the
  // status fetch to avoid a flash.
  const { isActive, loading } = useLicenseGate();
  const gated = (present: boolean) => !present || (!isActive && !loading);

  // The active tab lives in the `?tab=` query param (see useTabParam).
  const [tab, setTab] = useTabParam('import-export');
  const activeTab = (TOOLS_TABS as readonly string[]).includes(tab) ? tab : 'import-export';

  return (
    <div className="@container/page space-y-6">
      <PageHeader
        title={__('Tools', 'jkd-toolkit')}
        description={__('Back up your settings, run health checks, or rebrand the theme as your own.', 'jkd-toolkit')}
        hint={knowledgeBase.tools ? { url: knowledgeBase.tools } : undefined}
      />

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="import-export">{__('Import / Export', 'jkd-toolkit')}</TabsTrigger>
          <TabsTrigger value="diagnostics" className={cn('gap-1.5', gated(hasDiagnostics) && LOCKED_TAB)}>
            {gated(hasDiagnostics) && <Lock size={12} aria-hidden />}
            {__('Diagnostics', 'jkd-toolkit')}
          </TabsTrigger>
          <TabsTrigger value="white-label" className={cn('gap-1.5', gated(hasWhiteLabel) && LOCKED_TAB)}>
            {gated(hasWhiteLabel) && <Lock size={12} aria-hidden />}
            {__('White-Label', 'jkd-toolkit')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="import-export" className="space-y-6">
          <ImportExportTab />
        </TabsContent>

        <TabsContent value="diagnostics" className="space-y-6">
          {hasDiagnostics ? (
            // Module present: LicenseGate shows the real tab when licensed,
            // an "activate license" screen otherwise.
            <LicenseGate feature="diagnostics">
              <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                <DiagnosticsTab />
              </Suspense>
            </LicenseGate>
          ) : (
            <FeatureGate feature="diagnostics" requiresLicense />
          )}
        </TabsContent>

        <TabsContent value="white-label" className="space-y-6">
          {hasWhiteLabel ? (
            <LicenseGate feature="white-label">
              <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                <WhiteLabelTab />
              </Suspense>
            </LicenseGate>
          ) : (
            <FeatureGate feature="white-label" requiresLicense />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
