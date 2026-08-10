import { useQuery } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

export interface LogSummary {
  exists: boolean;
  total: number;
  errors: number;
  warnings: number;
  size: number;
  /** Unix timestamp (seconds, UTC) of the last write, or null when absent. */
  modified: number | null;
  /** Path relative to wp-content, for display. */
  path: string;
}

export interface LogsData {
  summary: LogSummary;
  lines: string[];
}

interface UseLogsReturn {
  data: LogsData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Toolkit log summary + a tail of recent records for the System Info Logs card.
 * Auto-fetches on mount (passive read of the local log file).
 */
export function useLogs(): UseLogsReturn {
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ['logs'],
    queryFn: () => apiFetchData<LogsData>('logs', undefined, __('Failed to load logs.', 'jkd-toolkit')),
    staleTime: 60 * 1000,
  });

  return {
    data: data ?? null,
    loading: isFetching,
    error: error?.message ?? null,
    refetch,
  };
}

/**
 * Fetch the full log contents for download. Called on demand (button click), so
 * the heavy payload is never loaded with the page.
 */
export function fetchLogDownload(): Promise<{ filename: string; content: string }> {
  return apiFetchData<{ filename: string; content: string }>(
    'logs/download',
    undefined,
    __('Failed to download the log.', 'jkd-toolkit')
  );
}
