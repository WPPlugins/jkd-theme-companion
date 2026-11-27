import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

export interface NativeArtifact {
  current: string;
  latest: string | null;
  update_available: boolean;
}

export interface NativeUpdatesStatus {
  theme: NativeArtifact & { slug: string };
  plugin: NativeArtifact & { file: string; active: boolean };
}

const STATUS_KEY = ['native-updates'] as const;

/** Native (wordpress.org) update status for the theme + JKD Theme Companion plugin. */
export function useNativeUpdates() {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: () =>
      apiFetchData<NativeUpdatesStatus>('updates/native', undefined, __('Failed to load updates.', 'jkd-toolkit')),
    staleTime: 60 * 1000,
  });
}

/** Run the native upgrade for one artifact (theme | plugin) against wp.org. */
export function useRunNativeUpdate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (target: 'theme' | 'plugin') =>
      apiFetchData<{ success: boolean; message: string }>(
        'updates/native/run',
        { method: 'POST', body: JSON.stringify({ target }) },
        __('Update failed.', 'jkd-toolkit'),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}
