export type LiteState = 'active' | 'installed' | 'missing';

export function useLite(): { state: LiteState; installUrl: string } {
  const lite = window.__JKD_TOOLKIT__?.lite;
  return { state: lite?.state ?? 'missing', installUrl: lite?.install_url ?? '' };
}
