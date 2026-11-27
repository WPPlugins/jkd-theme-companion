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

// The AI Assistant card (provider-dependent text generation) lives in
// module-ai-assistant. Lazy import only fetches when the Assistant tab is shown
// with the module present (gated below).
const AICard = lazy(
  () => import('@packages/module-ai-assistant/resources/js/AICard').then((m) => ({ default: m.AICard }))
);

// The MCP card lives in module-mcp (Pro only); fetched only when that module is present.
const McpCard = lazy(
  () => import('@packages/module-mcp/resources/js/McpCard').then((m) => ({ default: m.McpCard }))
);

const AI_TABS = ['mcp', 'assistant'] as const;

// A gated (locked) tab stays selectable but must not borrow the brand active
// state (it would read as "available"); it gets a neutral gray active instead.
const LOCKED_TAB = 'opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400';

/**
 * AI page. Two tabs:
 *   - Assistant: the provider/model config (module-ai-assistant). Gated to a
 *     placeholder when the module is absent, and to "Activate License" until the
 *     license is active.
 *   - MCP: the MCP server card (module-mcp, Pro only). A placeholder where the
 *     module is absent (JKD Theme Companion).
 */
export default function AIPage() {
  const kbUrl = useAppStore((s) => s.knowledgeBase).ai;
  const hasAssistant = useAppStore((s) => s.availableModules.ai_assistant === true);
  const hasMcp = useAppStore((s) => s.availableModules.mcp === true);

  // The Assistant tab is "gated" (padlock + neutral active) whenever its body
  // would show a placeholder: the module is absent OR present but the license is
  // inactive. `loading` keeps it unlocked during the status fetch to avoid a
  // flash, mirroring the LicenseGate pass-through.
  const { isActive, loading } = useLicenseGate();
  const assistantGated = !hasAssistant || (!isActive && !loading);

  const [tab, setTab] = useTabParam('mcp');
  const activeTab = (AI_TABS as readonly string[]).includes(tab) ? tab : 'mcp';

  return (
    <div className="@container/page space-y-6">
      <PageHeader
        title={__('AI Features', 'jkd-toolkit')}
        description={__('Set up the AI provider your site features use, and let AI assistants connect to your site.', 'jkd-toolkit')}
        hint={kbUrl ? { url: kbUrl } : undefined}
      />

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="mcp" className={cn('gap-1.5', !hasMcp && LOCKED_TAB)}>
            {!hasMcp && <Lock size={12} aria-hidden />}
            {__('MCP', 'jkd-toolkit')}
          </TabsTrigger>
          <TabsTrigger value="assistant" className={cn('gap-1.5', assistantGated && LOCKED_TAB)}>
            {assistantGated && <Lock size={12} aria-hidden />}
            {__('Assistant', 'jkd-toolkit')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mcp" className="space-y-6">
          {hasMcp ? (
            <Suspense fallback={<Skeleton className="h-64 w-full max-w-card-action" />}>
              <McpCard />
            </Suspense>
          ) : (
            <FeatureGate feature="mcp" />
          )}
        </TabsContent>

        <TabsContent value="assistant" className="space-y-6">
          {hasAssistant ? (
            <LicenseGate feature="ai-assistant">
              <Suspense fallback={<Skeleton className="h-64 w-full max-w-card-action" />}>
                <AICard />
              </Suspense>
            </LicenseGate>
          ) : (
            <FeatureGate feature="ai-assistant" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
