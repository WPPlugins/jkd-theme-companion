import { __ } from '@wordpress/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetchData } from '@/api/client';
import { jkdToast } from '@/lib/toast';
import { gatedLoading } from '@/hooks/gatedLoading';

export interface ChangelogEntry {
  type: string;
  description: string;
}

export interface ChangelogVersion {
  version: string;
  date: string;
  // Release type: 'theme' | 'plugin' from the Hub feed, 'lite' from the
  // companion readme, empty when a release carries none.
  kind: string;
  entries: ChangelogEntry[];
}

export interface ChangelogData {
  versions: ChangelogVersion[];
  refreshed_at?: number;
}

function formatPublishedAt(value: unknown): string {
  if (typeof value === 'number') return new Date(value * 1000).toLocaleDateString();
  // ISO datetime -> keep the date part; plain date strings pass through.
  if (typeof value === 'string') return value.slice(0, 10);
  return '';
}

/**
 * The V1 split-package changelog returns `releases`, each
 * `{type, version, published_at, changelog:[{type, description}]}` - normalise
 * to our shape (`date` from published_at, `kind` from the release type).
 */
function normalizeChangelog(raw: Record<string, unknown>): ChangelogData {
  const releases = Array.isArray(raw.releases) ? raw.releases : [];
  return {
    versions: releases.map((r: Record<string, unknown>) => ({
      version: String(r.version ?? ''),
      kind: String(r.type ?? ''),
      date: formatPublishedAt(r.published_at ?? r.date),
      entries: Array.isArray(r.changelog)
        ? r.changelog.map((e: Record<string, unknown>) => ({
            type: String(e.type ?? ''),
            description: String(e.description ?? ''),
          }))
        : [],
    })),
    refreshed_at: typeof raw.refreshed_at === 'number' ? raw.refreshed_at : undefined,
  };
}

interface UseChangelogReturn {
  data: ChangelogData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  refresh: () => void;
  refreshing: boolean;
}

export function useChangelog(): UseChangelogReturn {
  const queryClient = useQueryClient();

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['changelog'],
    queryFn: async () =>
      normalizeChangelog(
        await apiFetchData<Record<string, unknown>>('changelog', undefined, __('Could not load the release notes.', 'jkd-toolkit'))
      ),
  });

  const refreshMutation = useMutation({
    mutationFn: () =>
      apiFetchData<Record<string, unknown>>('changelog/refresh', { method: 'POST' }),
    onSuccess: (data) => {
      queryClient.setQueryData(['changelog'], normalizeChangelog(data));
      jkdToast({ type: 'success', message: __('Release notes updated.', 'jkd-toolkit') });
    },
    onError: () => {
      jkdToast({ type: 'error', message: __('Could not refresh. Try again.', 'jkd-toolkit') });
    },
  });

  return {
    data: data ?? null,
    loading: isPending,
    error: error?.message ?? null,
    refetch,
    refresh: refreshMutation.mutate,
    refreshing: refreshMutation.isPending,
  };
}

interface UseLiteChangelogReturn {
  data: ChangelogData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * JKD Theme Companion's changelog, parsed from the active Lite plugin's readme.txt
 * (wordpress.org plugins have no changelog API). Fetched lazily - pass
 * `enabled = false` when the Lite tab is not shown so a bundled/Pro install
 * never calls it.
 */
export function useLiteChangelog(enabled: boolean): UseLiteChangelogReturn {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['changelog-lite'],
    enabled,
    queryFn: async () =>
      normalizeChangelog(
        await apiFetchData<Record<string, unknown>>('changelog/lite', undefined, __('Could not load the JKD Theme Companion release notes.', 'jkd-toolkit'))
      ),
  });

  return {
    data: data ?? null,
    loading: gatedLoading(enabled, isPending),
    error: error?.message ?? null,
    refetch,
  };
}
