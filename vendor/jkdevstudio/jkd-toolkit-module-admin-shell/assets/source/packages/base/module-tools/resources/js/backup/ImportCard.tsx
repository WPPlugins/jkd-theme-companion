import { useState } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Upload, UploadCloud, AlertCircle, Check } from 'lucide-react';
import { useBackup, parseBackupFile } from '../useBackup';
import type { BackupPayload, BackupSection, ImportResult, ImportWarning } from '../useBackup';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { UploadZone } from '@/components/ui/upload-zone';
import ImportPreview from './ImportPreview';

type CardState = 'idle' | 'preview' | 'success';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function ImportCard() {
  const { importMutation } = useBackup();

  const [cardState, setCardState] = useState<CardState>('idle');
  const [parsedPayload, setParsedPayload] = useState<BackupPayload | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [clientWarnings, setClientWarnings] = useState<ImportWarning[]>([]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    try {
      const payload = await parseBackupFile(file);

      // Derive client-side warnings
      const warnings: ImportWarning[] = [];
      const currentVersion = (window as any).__JKD_TOOLKIT__?.version;
      if (currentVersion && payload._meta.JkdToolkit_version && payload._meta.JkdToolkit_version !== currentVersion) {
        warnings.push({ type: 'version_mismatch' });
      }

      setClientWarnings(warnings);
      setParsedPayload(payload);
      setParseError(null);
      setCardState('preview');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : __('Failed to read file.', 'jkd-toolkit'));
      setParsedPayload(null);
      setCardState('idle');
    }
  };

  const handleApply = (sections: BackupSection[]) => {
    if (!parsedPayload) return;

    importMutation.mutate(
      { payload: parsedPayload, sections },
      {
        onSuccess: (data) => {
          // Merge server-returned warnings with client warnings
          const allWarnings = [...clientWarnings, ...(data.warnings ?? [])];
          setClientWarnings(allWarnings);
          setImportResult(data);
          setCardState('success');
        },
        onError: (err) => {
          setParseError(err instanceof Error ? err.message : __('Import failed.', 'jkd-toolkit'));
        },
      }
    );
  };

  const handleDiscard = () => {
    setParsedPayload(null);
    setParseError(null);
    setClientWarnings([]);
    setCardState('idle');
  };

  // State 3: Success
  if (cardState === 'success' && importResult) {
    const sectionCount = importResult.sections_applied.length;
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-10 gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center">
            <Check size={24} className="text-emerald-600" />
          </div>
          <div className="text-center">
            <p className="text-[15px] font-bold text-gray-900">{__('Data applied', 'jkd-toolkit')}</p>
            <p className="text-sm text-gray-500 mt-1">
              {sprintf(
                _n('%1$s was restored successfully.', '%1$s were restored successfully.', sectionCount, 'jkd-toolkit'),
                importResult.sections_applied.map(capitalize).join(', ')
              )}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // State 2: Preview
  if (cardState === 'preview' && parsedPayload) {
    return (
      <Card>
        <ImportPreview
          payload={parsedPayload}
          warnings={clientWarnings}
          onApply={handleApply}
          onDiscard={handleDiscard}
          isApplying={importMutation.isPending}
        />
        {parseError && (
          <div className="px-6 pb-4">
            <p className="text-sm text-red-600 flex items-center gap-2" role="alert">
              <AlertCircle size={14} />
              {parseError}
            </p>
          </div>
        )}
      </Card>
    );
  }

  // State 1: Drop Zone (idle)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload size={20} />
          {__('Import Data', 'jkd-toolkit')}
        </CardTitle>
        <CardDescription>{__('Restore settings from a file you exported earlier.', 'jkd-toolkit')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <UploadZone
          icon={UploadCloud}
          accept=".json"
          ariaLabel={__('Upload a configuration file - drop a JSON file here or press Enter to browse.', 'jkd-toolkit')}
          onFiles={(files) => handleFile(files?.[0] ?? undefined)}
          className="flex-1"
        >
          {__('Drop a .json data file here,', 'jkd-toolkit')}
          <br />
          {/* translators: "click to browse" is a clickable link; the full sentence is "or click to browse" */}
          {__('or', 'jkd-toolkit')}{' '}
          <span className="text-foreground underline underline-offset-2">{__('click to browse', 'jkd-toolkit')}</span>
        </UploadZone>
        {parseError && (
          <p className="text-sm text-red-600 flex items-center gap-2 mt-3" role="alert">
            <AlertCircle size={14} />
            {parseError}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
