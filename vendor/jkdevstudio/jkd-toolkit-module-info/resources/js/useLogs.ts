import { useQuery } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData, apiFetchRaw } from '@/api/client';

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
 * Fetch the log file for download, as a Blob.
 *
 * The route streams raw text rather than wrapping it in JSON: the file may be
 * 50MB, and a string that size in a response body costs several times its own
 * weight in memory on the server.
 */
export async function fetchLogDownload(): Promise<{ filename: string; blob: Blob }> {
  const response = await apiFetchRaw('logs/download');

  if (!response.ok) {
    throw new Error(__('Failed to download the log.', 'jkd-toolkit'));
  }

  return {
    filename: `jkd-toolkit-log-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}.log`,
    blob: await response.blob(),
  };
}
