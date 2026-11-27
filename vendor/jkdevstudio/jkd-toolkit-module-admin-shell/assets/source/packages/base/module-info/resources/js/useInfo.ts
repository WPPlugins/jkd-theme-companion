import { useQuery } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

export type InfoRowStatus = 'ok' | 'warning' | 'inactive';

export interface InfoRow {
  label: string;
  value: string;
  status?: InfoRowStatus;
  /** Optional one-line explanation surfaced via an info-icon tooltip. */
  tooltip?: string;
}

export interface InfoBlock {
  id: string;
  label: string;
  rows: InfoRow[];
}

export interface InfoData {
  blocks: InfoBlock[];
}

interface UseInfoReturn {
  data: InfoData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * System Info / Status data. Auto-fetches on mount (passive read). The payload
 * is server-assembled (environment, server, PHP limits + any blocks other
 * modules add via the `jkd-toolkit/info/blocks` filter), so the page is fully
 * data-driven.
 */
export function useInfo(): UseInfoReturn {
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ['info'],
    queryFn: () => apiFetchData<InfoData>('info', undefined, __('Failed to load system info.', 'jkd-toolkit')),
    staleTime: 5 * 60 * 1000,
  });

  return {
    data: data ?? null,
    loading: isFetching,
    error: error?.message ?? null,
    refetch,
  };
}
