import { useState } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Loader2 } from 'lucide-react';
import type { BackupPayload, BackupSection, ImportWarning } from '../useBackup';
import { CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { useAppStore } from '@/store/appStore';

interface ImportPreviewProps {
  payload: BackupPayload;
  warnings: ImportWarning[];
  onApply: (sections: BackupSection[]) => void;
  onDiscard: () => void;
  isApplying: boolean;
}

function getSectionDefs(): { key: BackupSection; label: string; unit: string }[] {
  return [
    { key: 'theme_options', label: __('Theme Options', 'jkd-toolkit'), unit: __('values', 'jkd-toolkit') },
    { key: 'customizer', label: __('Customizer', 'jkd-toolkit'), unit: __('values', 'jkd-toolkit') },
    { key: 'settings', label: __('Preferences', 'jkd-toolkit'), unit: __('values', 'jkd-toolkit') },
    { key: 'integrations', label: __('Integrations', 'jkd-toolkit'), unit: __('states', 'jkd-toolkit') },
    { key: 'fonts_library', label: __('Fonts Library', 'jkd-toolkit'), unit: __('fonts', 'jkd-toolkit') },
  ];
}

function getSectionCount(payload: BackupPayload, key: BackupSection): number {
  const section = payload[key];
  if (!section || typeof section !== 'object') return 0;
  // Fonts Library nests its entries under `library`; the rest are flat maps.
  if (key === 'fonts_library') {
    const library = (section as { library?: Record<string, unknown> }).library;
    return library && typeof library === 'object' ? Object.keys(library).length : 0;
  }
  return Object.keys(section).length;
}

export default function ImportPreview({ payload, warnings, onApply, onDiscard, isApplying }: ImportPreviewProps) {
  // A module the theme switched off has no backup section to import into.
  const disabledModules = useAppStore((s) => s.disabledModules);
  const visibleDefs = getSectionDefs().filter((s) => !disabledModules.includes(s.key));

  // Initialize checked state from sections present in payload
  const [checkedSections, setCheckedSections] = useState<Record<BackupSection, boolean>>(() => {
    const initial: Record<BackupSection, boolean> = { theme_options: false, customizer: false, settings: false, integrations: false, fonts_library: false };
    for (const { key } of visibleDefs) {
      initial[key] = getSectionCount(payload, key) > 0;
    }
    return initial;
  });

  const toggle = (key: BackupSection) => {
    setCheckedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getSelectedSections = (): BackupSection[] =>
    visibleDefs.filter((s) => checkedSections[s.key] && getSectionCount(payload, s.key) > 0).map((s) => s.key);

  const noneChecked = getSelectedSections().length === 0;

  // Available sections (those present in payload)
  const availableSections = visibleDefs.filter((s) => getSectionCount(payload, s.key) > 0);

  return (
    <>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {__('Review Import', 'jkd-toolkit')}
        </CardTitle>
        <CardDescription>{__('The following sections will replace your current settings.', 'jkd-toolkit')}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Version mismatch warning */}
        {warnings.some((w) => w.type === 'version_mismatch') && (
          <div className="mb-4">
            <Alert variant="warning" role="alert">
              {__('This data file was created with a different version. Some values may not apply.', 'jkd-toolkit')}
            </Alert>
          </div>
        )}

        {/* Unknown keys warnings */}
        {warnings
          .filter((w): w is Extract<ImportWarning, { type: 'unknown_keys' }> => w.type === 'unknown_keys')
          .map((w, i) => (
            <div key={`unknown-${i}`} className="mb-4">
              <Alert variant="warning" role="alert">
                {sprintf(
                  _n('%1$d unrecognized key was found and will be skipped: %2$s.', '%1$d unrecognized keys were found and will be skipped: %2$s.', w.keys.length, 'jkd-toolkit'),
                  w.keys.length,
                  w.keys.join(', ')
                )}
              </Alert>
            </div>
          ))}

        {/* Missing plugins warnings */}
        {warnings
          .filter((w): w is Extract<ImportWarning, { type: 'missing_plugins' }> => w.type === 'missing_plugins')
          .map((w, i) => (
            <div key={`plugins-${i}`} className="mb-4">
              <Alert variant="warning" role="alert">
                {sprintf(
                  __('These integrations are in the data file but their plugins are not installed: %s. Toggle states will be imported as-is.', 'jkd-toolkit'),
                  w.slugs.join(', ')
                )}
              </Alert>
            </div>
          ))}

        {/* Section checkboxes with counts */}
        <p className="text-sm text-gray-600 mb-4">{__('Select which sections to apply:', 'jkd-toolkit')}</p>
        <div className="space-y-3">
          {availableSections.map(({ key, label, unit }) => {
            const count = getSectionCount(payload, key);
            return (
              <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox
                  checked={checkedSections[key]}
                  onCheckedChange={() => toggle(key)}
                  disabled={isApplying}
                />
                {sprintf(__('%1$s (%2$d %3$s)', 'jkd-toolkit'), label, count, unit)}
              </label>
            );
          })}
        </div>
      </CardContent>
      <CardFooter className="justify-start gap-4 border-t-0 bg-transparent px-4 pt-0 pb-4">
        <Button
          variant="primary"
          onClick={() => onApply(getSelectedSections())}
          disabled={noneChecked || isApplying}
          aria-label={isApplying ? __('Applying data, please wait', 'jkd-toolkit') : undefined}
        >
          {isApplying ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              {__('Applying...', 'jkd-toolkit')}
            </>
          ) : (
            __('Apply Data', 'jkd-toolkit')
          )}
        </Button>
        <Button
          variant="link"
          className="h-auto p-0 text-muted-foreground underline hover:text-destructive"
          onClick={onDiscard}
          disabled={isApplying}
        >
          {__('Discard Import', 'jkd-toolkit')}
        </Button>
      </CardFooter>
    </>
  );
}
