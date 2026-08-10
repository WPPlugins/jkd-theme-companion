import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { CheckCircle2, XCircle, Upload, UploadCloud } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { UploadZone } from '@/components/ui/upload-zone';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useTabParam } from '@/lib/useTabParam';
import { ExportBuilder } from './ExportBuilder';

/** The import `type` keys an uploaded file must declare to be valid. */
const VALID_TYPES = ['demo', 'page'] as const;

type DetectResult =
  | { state: 'idle' }
  | { state: 'valid'; type: string }
  | { state: 'invalid'; reason: string };

/**
 * Manual import: drop / browse a JkdToolkit import file - the SAME drop-zone UX as
 * Dashboard > Tools > Import. The type is detected from the file's top-level
 * `type` key (demo / page); anything else is rejected.
 *
 * Detection + validation run client-side here; applying the file is wired with
 * the typed importer engine in a later round.
 */
function ImportTab() {
  const [result, setResult] = useState<DetectResult>({ state: 'idle' });

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    let text: string;
    try {
      text = await file.text();
    } catch {
      setResult({ state: 'invalid', reason: __('Could not read the file.', 'jkd-toolkit') });
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setResult({ state: 'invalid', reason: __('Not a valid JSON file.', 'jkd-toolkit') });
      return;
    }

    const type = (parsed as { type?: unknown })?.type;
    if (typeof type === 'string' && (VALID_TYPES as readonly string[]).includes(type)) {
      setResult({ state: 'valid', type });
    } else {
      setResult({
        state: 'invalid',
        reason: __("This file isn't a demo or page export.", 'jkd-toolkit'),
      });
    }
  };

  return (
    <Card className="max-w-card-action">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload size={20} />
          {__('Import a file', 'jkd-toolkit')}
        </CardTitle>
        <CardDescription>
          {__("Upload an import file you exported from another site. We check it and skip anything we can't read.", 'jkd-toolkit')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <UploadZone
          icon={UploadCloud}
          accept=".json"
          ariaLabel={__('Upload a toolkit import file - drop a JSON file here or press Enter to browse.', 'jkd-toolkit')}
          onFiles={(files) => handleFile(files?.[0] ?? undefined)}
        >
          {__('Drop a .json import file here,', 'jkd-toolkit')}
          <br />
          {__('or', 'jkd-toolkit')}{' '}
          <span className="text-foreground underline underline-offset-2">{__('click to browse', 'jkd-toolkit')}</span>
        </UploadZone>

        {result.state === 'valid' && (
          <p className="flex items-center gap-1.5 text-sm text-emerald-700">
            <CheckCircle2 size={16} aria-hidden />
            {__('Valid file. Detected type:', 'jkd-toolkit')} <code className="font-mono">{result.type}</code>
          </p>
        )}
        {result.state === 'invalid' && (
          <p className="flex items-center gap-1.5 text-sm text-destructive" role="alert">
            <XCircle size={16} aria-hidden />
            {result.reason}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

const TOOLS_TABS = ['import', 'export'] as const;

/**
 * Demo Import - Tools page. Two persistent tabs: Import (manual file import) and
 * Export (the developer pack builder). Import is the default.
 */
export function DemoTools() {
  const [tab, setTab] = useTabParam('import');
  const activeTab = (TOOLS_TABS as readonly string[]).includes(tab) ? tab : 'import';

  return (
    <div className="@container/page space-y-6">
      <PageHeader
        title={__('Tools', 'jkd-toolkit')}
        description={__('Import a file directly, or build an export pack from this site.', 'jkd-toolkit')}
      />

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="import">{__('Import', 'jkd-toolkit')}</TabsTrigger>
          <TabsTrigger value="export">{__('Export', 'jkd-toolkit')}</TabsTrigger>
        </TabsList>

        <TabsContent value="import" className="space-y-6">
          <ImportTab />
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          <ExportBuilder />
        </TabsContent>
      </Tabs>
    </div>
  );
}
