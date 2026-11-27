import { useQuery } from '@tanstack/react-query';
import { apiFetchData } from '@/api/client';

export interface OnboardingStep {
  id: string;
  label: string;
  description: string;
  gated: boolean;
  optional: boolean;
  done: boolean;
  route: string | null;
  icon: string;
}

export interface OnboardingProgress {
  steps: OnboardingStep[];
  completed: number;
  total: number;
  pct: number;
}

const EMPTY: OnboardingProgress = { steps: [], completed: 0, total: 0, pct: 0 };

/**
 * Setup-progress source of truth for both the rail Setup checklist and the
 * progress badge in the WelcomeBanner. Hydrates from the `window.__JKD_TOOLKIT__.onboarding`
 * bootstrap payload (no first-paint flash) and refetches `GET /onboarding` so
 * done-states stay fresh after actions like license activation.
 */
export function useOnboarding(): { data: OnboardingProgress; loading: boolean } {
  const seed = window.__JKD_TOOLKIT__?.onboarding;

  const { data, isPending } = useQuery({
    queryKey: ['onboarding'],
    queryFn: () => apiFetchData<OnboardingProgress>('onboarding', undefined, 'Failed to load setup progress.'),
    initialData: seed,
  });

  return { data: data ?? EMPTY, loading: isPending };
}
