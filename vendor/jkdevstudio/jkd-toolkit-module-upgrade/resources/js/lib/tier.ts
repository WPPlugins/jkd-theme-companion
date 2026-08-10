import { useAppStore } from '@/store/appStore';

export type Tier = 'base' | 'lite' | 'pro';

/** Current owned tier. On marketing pages this is always 'base' or 'lite'
 * (a Pro build hides the whole marketing layer). */
export function useCurrentTier(): Tier {
  const liteActive = useAppStore((s) => s.availableModules.lite_bridge === true);
  return liteActive ? 'lite' : 'base';
}
