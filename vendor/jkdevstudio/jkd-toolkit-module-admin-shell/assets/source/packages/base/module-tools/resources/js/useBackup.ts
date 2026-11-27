import { useMutation } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

// --- Type definitions ---

export interface BackupMeta {
  schema_version:   string;
  JkdToolkit_version: string;
  theme_slug:       string;
  theme_version:    string;
  exported_at:      string;
}

export interface BackupPayload {
  _meta:          BackupMeta;
  theme_options?: Record<string, unknown>;
  customizer?:    Record<string, unknown>;
  settings?:      Record<string, unknown>;
  integrations?:  Record<string, boolean>;
  fonts_library?: { library?: Record<string, unknown>; settings?: Record<string, unknown> };
}

export interface ImportResult {
  sections_applied: string[];
  counts: { theme_options?: number; customizer?: number; settings?: number; integrations?: number; fonts_library?: number };
  warnings: ImportWarning[];
}

export type ImportWarning =
  | { type: 'version_mismatch' }
  | { type: 'unknown_keys';    section: string; keys: string[] }
  | { type: 'missing_plugins'; slugs: string[] };

export type BackupSection = 'theme_options' | 'customizer' | 'settings' | 'integrations' | 'fonts_library';

// --- Helpers ---

/**
 * Parse and validate a backup JSON file on the client side.
 * Throws descriptive errors for invalid files or theme slug mismatches.
 */
export function parseBackupFile(file: File): Promise<BackupPayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);

        // Validate _meta exists and is an object
        if (!parsed._meta || typeof parsed._meta !== 'object' || Array.isArray(parsed._meta)) {
          reject(new Error(__('The backup file is not in a recognized format. Export a new backup and try again.', 'jkd-toolkit')));
          return;
        }

        // Validate theme slug matches current theme
        const currentSlug = (window as any).__JKD_TOOLKIT__?.theme_slug;
        if (currentSlug && parsed._meta.theme_slug && parsed._meta.theme_slug !== currentSlug) {
          reject(new Error(__('This backup was created for a different theme and cannot be imported.', 'jkd-toolkit')));
          return;
        }

        resolve(parsed as BackupPayload);
      } catch {
        reject(new Error(__('Invalid file. Please select a valid .json backup file.', 'jkd-toolkit')));
      }
    };

    reader.onerror = () => {
      reject(new Error(__('Invalid file. Please select a valid .json backup file.', 'jkd-toolkit')));
    };

    reader.readAsText(file);
  });
}

// --- Hook ---

export function useBackup() {
  const exportMutation = useMutation({
    mutationFn: (sections: BackupSection[]) =>
      apiFetchData<BackupPayload>(
        `backup/export?sections=${sections.join(',')}`,
        undefined,
        __('Export failed.', 'jkd-toolkit')
      ),
    onSuccess: (data) => {
      const slug = data._meta.theme_slug;
      const date = new Date().toISOString().slice(0, 10);
      const filename = `${slug}-backup-${date}.json`;

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href     = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    },
  });

  const importMutation = useMutation({
    mutationFn: ({ payload, sections }: { payload: BackupPayload; sections: BackupSection[] }) =>
      apiFetchData<ImportResult>(
        `backup/import?sections=${sections.join(',')}`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        __('Import failed.', 'jkd-toolkit')
      ),
  });

  return { exportMutation, importMutation };
}
