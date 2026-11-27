import { useState } from 'react';
import { __, _x, sprintf } from '@wordpress/i18n';
import { Download, Loader2, Lock } from 'lucide-react';
import { useBackup } from '../useBackup';
import type { BackupSection } from '../useBackup';
import { useAppStore } from '@/store/appStore';
import { useProLock } from '@/components/access/useProLock';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UpgradeButton } from '@/components/access/UpgradeButton';
import { Checkbox } from '@/components/ui/checkbox';
import { ProChip } from '@/components/access/ProChip';
import { proName } from '@/lib/proName';
import { jkdToast } from '@/lib/toast';

interface SectionDef {
  key: BackupSection;
  label: string;
  /** Module slug whose presence makes this section exportable. */
  requires?: string;
  /** Premium section: exportable only with an active license. */
  pro?: boolean;
}

// Each section maps to a server-side `jkd-toolkit/backup/sections` registration.
// Sections flagged `pro` are locked unless the license is active.
function getSections(): SectionDef[] {
  return [
    // Theme Options is a Pro-only module; its server section registers only when
    // the module ships, so gate the row on presence (absent in Lite).
    { key: 'theme_options', label: __('Theme Options', 'jkd-toolkit'), requires: 'theme_options' },
    // Present whenever the Customizer module ships.
    { key: 'customizer', label: __('Customizer', 'jkd-toolkit'), requires: 'customizer' },
    { key: 'settings', label: __('Preferences', 'jkd-toolkit'), requires: 'pro_bridge', pro: true },
    { key: 'integrations', label: __('Integrations', 'jkd-toolkit'), requires: 'integrations', pro: true },
    { key: 'fonts_library', label: __('Fonts Library', 'jkd-toolkit'), pro: true },
  ];
}

export default function ExportCard() {
  const { exportMutation } = useBackup();
  const { availableModules, disabledModules } = useAppStore();
  // `useProLock` is the single source for the unlock state; `reason` splits the
  // locked label into marketing / License-required / Companion-required.
  const { shouldLock, reason } = useProLock();

  const isAvailable = (s: SectionDef): boolean => {
    // A section with `requires` needs its backing module present.
    if (s.requires && availableModules[s.requires] !== true) return false;
    if (!s.pro) return true;
    return !shouldLock;
  };

  const [checkedSections, setCheckedSections] = useState<Record<BackupSection, boolean>>({
    theme_options: true,
    customizer: true,
    settings: true,
    integrations: true,
    fonts_library: true,
  });

  const toggle = (key: BackupSection) => {
    setCheckedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Only available + checked sections are sent.
  // A module the theme switched off has no row at all.
  const sections = getSections().filter((s) => !disabledModules.includes(s.requires ?? s.key));
  const getSelectedSections = (): BackupSection[] =>
    sections.filter((s) => isAvailable(s) && checkedSections[s.key]).map((s) => s.key);

  const noneChecked = getSelectedSections().length === 0;

  const handleExport = () => {
    jkdToast({ type: 'success', message: __('Download started', 'jkd-toolkit') });
    exportMutation.mutate(getSelectedSections(), {
      onError: () => jkdToast({ type: 'error', message: __('Export failed. Please try again.', 'jkd-toolkit') }),
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download size={20} />
            {__('Export Data', 'jkd-toolkit')}
          </CardTitle>
          <CardDescription>{__('Download your theme settings as a file you can import later.', 'jkd-toolkit')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sections.map((section) => {
              const { key, label, pro } = section;
              const available = isAvailable(section);

              // Locked premium row - visible but not exportable. A PRO badge is
              // shown for the marketing nudge; otherwise just the lock icon.
              if (!available && pro) {
                const isMarketing = reason === 'marketing';
                const lockLabel =
                  reason === 'companion'
                    ? sprintf(/* translators: %s: Pro plugin name */ __('%s required', 'jkd-toolkit'), proName())
                    : reason === 'license'
                      ? __('License required', 'jkd-toolkit')
                      : _x('Pro', 'edition badge', 'jkd-toolkit');
                return (
                  <div
                    key={key}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                    title={lockLabel}
                  >
                    <Lock size={16} className="shrink-0 text-muted-foreground" aria-label={`${label} (${lockLabel})`} />
                    <span>{label}</span>
                    {/* PRO badge only for the marketing nudge. */}
                    {isMarketing && <ProChip className="ml-1" />}
                  </div>
                );
              }

              if (!available) return null;

              return (
                <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={checkedSections[key]}
                    onCheckedChange={() => toggle(key)}
                  />
                  {label}
                </label>
              );
            })}
            {/* One way in for every locked row, not a button per row. */}
            {reason === 'marketing' && sections.some((s) => s.pro && !isAvailable(s)) && <UpgradeButton />}
          </div>
          <Button
            className="mt-5"
            variant="primary"
            disabled={noneChecked || exportMutation.isPending}
            onClick={handleExport}
            aria-label={exportMutation.isPending ? __('Downloading data, please wait', 'jkd-toolkit') : undefined}
          >
            {exportMutation.isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {__('Downloading...', 'jkd-toolkit')}
              </>
            ) : (
              <>
                <Download size={16} />
                {__('Download Data', 'jkd-toolkit')}
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
