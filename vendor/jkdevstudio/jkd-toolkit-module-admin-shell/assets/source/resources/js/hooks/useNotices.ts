import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetch } from '../api/client';
import { jkdToast } from '../lib/toast';
import type { ApiResponse } from '../types/api';

export interface Notice {
  // 'success' is emitted by the Notifications module's banner items (merged
  // into this same NoticeBar); the core /notices feed only uses the other three.
  type: 'warning' | 'info' | 'error' | 'success';
  id: string;
  message: string;
  action_url?: string;
  /** Action link text (e.g. "Renew Support"); falls back to "View". */
  action_label?: string;
  /** Lucide icon name shown in the banner ONLY (the inbox page has no icons). */
  icon?: string;
  // When false, the banner has no dismiss control and persists while its
  // condition holds (e.g. the non-dismissible license grace banner). Absent or
  // true => dismissible.
  dismissable?: boolean;
}

export function useNotices() {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notices'],
    queryFn: async () => {
      const response = await apiFetch<ApiResponse<{ notices: Notice[] }>>('notices');
      if (!response.success) {
        return [];
      }
      return response.data.notices;
    },
  });

  const dismissMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch('notices/dismiss', {
        method: 'POST',
        body: JSON.stringify({ notice_id: id }),
      }),
    onMutate: async (id: string) => {
      // Optimistic update - remove immediately, snapshotting the prior list so a
      // failed POST (expired nonce, server error) can roll it back instead of
      // leaving the notice gone in the UI but alive server-side (it would silently
      // reappear on the next reload).
      const previous = queryClient.getQueryData<Notice[]>(['notices']);
      queryClient.setQueryData<Notice[]>(['notices'], (old) =>
        old?.filter((n) => n.id !== id) ?? []
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['notices'], context.previous);
      }
      jkdToast({ type: 'error', message: __('Could not dismiss - please try again.', 'jkd-toolkit') });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notices'] }),
  });

  return {
    notices: data ?? [],
    loading: isLoading,
    dismiss: dismissMutation.mutate,
    refetch,
  };
}
