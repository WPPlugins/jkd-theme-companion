import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';

/** Import-tuning settings persisted under `<slug>_settings.demo_import`. */
export interface DemoSettings {
  /** Seconds to raise PHP max_execution_time to during a run; 0 = leave as-is. */
  php_time_limit: number;
  /** Items processed per import chunk. */
  batch_size: number;
}

export function useDemoSettings() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['demo-settings'],
    queryFn: () => apiFetch<ApiResponse<DemoSettings>>('demo/settings').then((r) => r.data),
  });

  const saveMutation = useMutation({
    mutationFn: (settings: DemoSettings) =>
      apiFetch<ApiResponse<DemoSettings>>('demo/settings', {
        method: 'POST',
        body: JSON.stringify(settings),
      }).then((r) => r.data),
    onSuccess: (data) => {
      queryClient.setQueryData(['demo-settings'], data);
    },
  });

  return { query, saveMutation };
}
