import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { Loader2, XCircle, Upload, UploadCloud } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { UploadZone } from '@/components/ui/upload-zone';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useTabParam } from '@/lib/useTabParam';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import { DemoImportModal } from '../DemoImportModal';
import type { CatalogEntry, CatalogType } from '../useDemoCatalog';
import { ExportBuilder } from './ExportBuilder';

/** The import `type` keys an uploaded file must declare to be valid. */
const VALID_TYPES = ['demo', 'page'] as const;

/**
 * Manual import: drop / browse a pack file exported from another site. The file
 * is checked here (JSON, a `demo` / `page` type), sent to the server to keep for
 * the run, and then imported through the same modal and step machine as a
 * catalogue demo.
 */
function ImportTab() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [upload, setUpload] = useState<{ entry: CatalogEntry; type: CatalogType } | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');

    let text: string;
    try {
      text = await file.text();
    } catch {
      setError(__('Could not read the file.', 'jkd-toolkit'));
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError(__('Not a valid JSON file.', 'jkd-toolkit'));
      return;
    }

    const type = (parsed as { type?: unknown })?.type;
    if (typeof type !== 'string' || !(VALID_TYPES as readonly string[]).includes(type)) {
      setError(__("This file isn't a demo or page export.", 'jkd-toolkit'));
      return;
    }

    setBusy(true);
    try {
      const res = await apiFetch<ApiResponse<{ slug: string; type: CatalogType; name: string }>>('demo/pack/upload', {
        method: 'POST',
        body: text,
      });
      setUpload({
        type: res.data.type,
        entry: {
          slug: res.data.slug,
          name: res.data.name || file.name.replace(/\.json$/i, ''),
          category: '',
          thumbnail: '',
          url: '',
          preview_url: '',
          imported: false,
          installable: true,
        },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : __('Could not upload the file.', 'jkd-toolkit'));
    } finally {
      setBusy(false);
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
          {__('Upload a demo or page file you exported from another site, then pick what to import.', 'jkd-toolkit')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <UploadZone
          icon={UploadCloud}
          accept=".json"
          ariaLabel={__('Upload an import file - drop a JSON file here or press Enter to browse.', 'jkd-toolkit')}
          onFiles={(files) => handleFile(files?.[0] ?? undefined)}
        >
          {__('Drop a .json import file here,', 'jkd-toolkit')}
          <br />
          {__('or', 'jkd-toolkit')}{' '}
          <span className="text-foreground underline underline-offset-2">{__('click to browse', 'jkd-toolkit')}</span>
        </UploadZone>

        {busy && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Loader2 size={16} className="animate-spin" aria-hidden />
            {__('Uploading the file...', 'jkd-toolkit')}
          </p>
        )}
        {error && (
          <p className="flex items-center gap-1.5 text-sm text-destructive" role="alert">
            <XCircle size={16} aria-hidden />
            {error}
          </p>
        )}
      </CardContent>

      <DemoImportModal
        entry={upload?.entry ?? null}
        type={upload?.type ?? 'demos'}
        selectable
        onClose={() => setUpload(null)}
      />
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
