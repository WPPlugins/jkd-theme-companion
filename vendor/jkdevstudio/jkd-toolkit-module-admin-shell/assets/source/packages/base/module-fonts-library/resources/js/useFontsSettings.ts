import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';

export interface FontsLocalCacheSettings {
  load_locally: boolean;
  preload: boolean;
}

export function useFontsSettings() {
  return useQuery({
    queryKey: ['fonts', 'settings'],
    queryFn: () => apiFetch<FontsLocalCacheSettings>('fonts/settings'),
  });
}

export function useUpdateFontsSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<FontsLocalCacheSettings>) =>
      apiFetch<FontsLocalCacheSettings>('fonts/settings', {
        method: 'POST',
        body: JSON.stringify(patch),
      }),
    onSuccess: (next) => {
      qc.setQueryData(['fonts', 'settings'], next);
    },
  });
}

export function useFlushFontsCache() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ flushed: true }>('fonts/cache/flush', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fonts', 'library'] });
    },
  });
}
