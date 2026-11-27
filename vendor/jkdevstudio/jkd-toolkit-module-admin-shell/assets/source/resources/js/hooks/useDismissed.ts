import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import { useAppStore } from '@/store/appStore';

/**
 * Per-user, permanent dismissal of one promo surface. Every dismissible surface
 * shares one server-side list, so a surface only needs its own key.
 */
export function useDismissed(key: string): { dismissed: boolean; dismiss: () => void } {
  const dismissed = useAppStore((s) => s.dismissed.includes(key));
  const setDismissed = useAppStore((s) => s.setDismissed);

  const mutation = useMutation({
    mutationFn: () => apiFetch('/dismissals', { method: 'POST', body: JSON.stringify({ key }) }),
    // Optimistic, and the store stays the truth for this page: writing the
    // server's list back would let an earlier response undo a later dismissal.
    onMutate: () => {
      const previous = useAppStore.getState().dismissed;
      setDismissed([...previous.filter((k) => k !== key), key]);
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) setDismissed(ctx.previous);
    },
  });

  return { dismissed, dismiss: () => mutation.mutate() };
}
