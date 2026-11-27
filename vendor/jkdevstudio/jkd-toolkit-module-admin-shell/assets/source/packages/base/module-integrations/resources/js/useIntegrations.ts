import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetch, apiFetchData } from '@/api/client';
import { jkdToast } from '@/lib/toast';
import type { ApiResponse } from '@/types/api';

export type IntegrationType = 'built-in' | 'external';

export type IntegrationState =
  | 'dependency_missing'
  | 'dependency_inactive'
  | 'available'
  | 'installed'
  | 'active'
  | 'inactive'
  | 'unavailable'
  | 'gated'
  /** Built against a newer toolkit than this site runs - held back, not broken. */
  | 'toolkit_outdated'
  /** The Hub does not link this integration to the active theme - locked off. */
  | 'unsupported';

export interface IntegrationDependency {
  /** 'plugin' deps can be missing/inactive/active; 'theme' deps are missing/active. */
  type: 'plugin' | 'theme';
  slug: string;
  name: string;
  status: 'missing' | 'inactive' | 'active';
  /** Declared logo, else (plugins only) the cached wp.org icon URL; null when neither. */
  icon?: string | null;
}

export interface Integration {
  slug: string;
  /** Minimum toolkit version the integration declares; null when it declares none. */
  requires_toolkit?: string | null;
  /** An update exists but needs a newer toolkit than this site runs, so it is not offered. */
  update_withheld?: boolean;
  name: string;
  description: string;
  color: string;
  type: IntegrationType;
  state: IntegrationState;
  enabled: boolean;
  detected: boolean;
  requires: {
    theme: { slug: string; name: string; logo: string | null }[];
    plugin: { slug: string; name: string; logo: string | null }[];
  };
  dependencies: IntegrationDependency[];
  guidelines_url: string | null;
  /** Current version, detected natively from the integration plugin header. */
  version?: string | null;
  thumbnail?: string | null;
  companion_file?: string | null;
  update_available?: boolean;
  latest_version?: string | null;
  /** Pro-only public-catalog integration (no free download). */
  gated?: boolean;
  /**
   * Listed, but not part of THIS licence - Hub's per-row answer for a
   * marketplace key. Not the same question as `gated`, which is only about where
   * the download comes from; every catalogue row reads `gated` before the Hub
   * has said anything, so entitlement has to be its own flag.
   */
  withheld?: boolean;
  /** The Hub has never answered for this product - a local toggle, shown with a dashed border. */
  offline?: boolean;
  /**
   * The installed plugin does not declare itself as this registered integration
   * (missing `JkdToolkit Integration` header) - highlighted as invalid.
   */
  invalid?: boolean;
}

interface IntegrationsData {
  integrations: Integration[];
}

interface TogglePayload {
  slug: string;
  enabled: boolean;
}

export type InstallPhase =
  | 'pending'
  | 'downloading'
  | 'extracting'
  | 'installing'
  | 'done'
  | 'failed';

export interface InstallProgress {
  phase: InstallPhase;
  updated_at?: number;
  plugin_file?: string;
  error?: string;
  code?: string;
}

export function useIntegrations() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['integrations'],
    queryFn: async () =>
      (await apiFetchData<IntegrationsData>('integrations', undefined, __('Failed to load integrations.', 'jkd-toolkit')))
        .integrations,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ slug, enabled }: TogglePayload) =>
      apiFetch<ApiResponse<IntegrationsData>>(`integrations/${slug}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ enabled }),
      }),
    // Optimistic UI: flip the switch in the cache the instant it is clicked, so
    // the toggle responds immediately; the server processes in the background and
    // onSettled reconciles the full state (activation, dependencies, ...).
    onMutate: async ({ slug, enabled }: TogglePayload) => {
      await queryClient.cancelQueries({ queryKey: ['integrations'] });
      const previous = queryClient.getQueryData<Integration[]>(['integrations']);
      queryClient.setQueryData<Integration[] | undefined>(['integrations'], (old) =>
        old?.map((i) => (i.slug === slug ? { ...i, enabled } : i)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      // Roll the optimistic flip back and surface the failure.
      const previous = (context as { previous?: Integration[] } | undefined)?.previous;
      if (previous) {
        queryClient.setQueryData(['integrations'], previous);
      }
      jkdToast({ type: 'error', message: __('Could not update the integration.', 'jkd-toolkit') });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });

  const installMutation = useMutation({
    mutationFn: (slug: string) =>
      apiFetch<ApiResponse<{ plugin_file: string; integrations: Integration[] }>>(
        `integrations/${slug}/install`,
        { method: 'POST' },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
    },
    onError: (e, slug) => {
      const message = e instanceof Error && e.message ? e.message : __('Could not install the integration.', 'jkd-toolkit');
      // Polling stops when the request settles, often before it reads the
      // `failed` phase - record it so the card can show what happened.
      queryClient.setQueryData<InstallProgress>(['integrations', 'install-progress', slug], {
        phase: 'failed',
        error: message,
      });
      jkdToast({ type: 'error', message });
    },
  });

  // Activate is followed by a hard page reload - WP needs a clean
  // request for the newly active plugin to bind its hooks. So we don't
  // bother invalidating queries here; the reload does the equivalent.
  const activateMutation = useMutation({
    mutationFn: (slug: string) =>
      apiFetch<ApiResponse<{ integrations: Integration[] }>>(`integrations/${slug}/activate`, {
        method: 'POST',
      }),
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error && e.message ? e.message : __('Could not activate the integration.', 'jkd-toolkit'),
      }),
  });

  // Update an installed external integration's companion plugin (native WP
  // upgrade). The version source is a Hub abstraction; the button only shows
  // when the status payload reports update_available.
  const updateMutation = useMutation({
    mutationFn: (slug: string) =>
      apiFetch<ApiResponse<{ integrations: Integration[] }>>(`integrations/${slug}/update`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      jkdToast({ type: 'success', message: __('Integration updated.', 'jkd-toolkit') });
    },
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('Could not update the integration.', 'jkd-toolkit'),
      }),
  });

  // Remove (deactivate + delete) an external integration's own plugin while it is off.
  const removeMutation = useMutation({
    mutationFn: (slug: string) =>
      apiFetch<ApiResponse<IntegrationsData>>(`integrations/${slug}/remove`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      jkdToast({ type: 'success', message: __('Integration removed.', 'jkd-toolkit') });
    },
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('Could not remove the integration.', 'jkd-toolkit'),
      }),
  });

  // Manual Hub catalogue re-sync. Server-side rate-limited (a 429 toast tells
  // the user to wait); on success the integrations list re-fetches.
  const refreshMutation = useMutation({
    mutationFn: () =>
      apiFetch<ApiResponse<IntegrationsData>>('integrations/refresh', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      jkdToast({ type: 'success', message: __('Integrations refreshed.', 'jkd-toolkit') });
    },
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('Could not refresh integrations.', 'jkd-toolkit'),
      }),
  });

  return {
    integrations: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    toggle: toggleMutation.mutate,
    isToggling: toggleMutation.isPending,
    togglingSlug: toggleMutation.isPending ? toggleMutation.variables?.slug ?? null : null,
    install: installMutation.mutateAsync,
    isInstalling: installMutation.isPending,
    installError: installMutation.error,
    activate: activateMutation.mutateAsync,
    isActivating: activateMutation.isPending,
    activateError: activateMutation.error,
    update: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updatingSlug: updateMutation.isPending ? updateMutation.variables : null,
    remove: removeMutation.mutate,
    isRemoving: removeMutation.isPending,
    removingSlug: removeMutation.isPending ? removeMutation.variables : null,
    refresh: refreshMutation.mutate,
    isRefreshing: refreshMutation.isPending,
  };
}

/**
 * Poll the install progress endpoint while `enabled` is true. Returns
 * the latest phase so the card can render "Downloading..." etc.
 */
export function useInstallProgress(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: ['integrations', 'install-progress', slug],
    queryFn: async () =>
      (await apiFetchData<{ progress: InstallProgress }>(
        `integrations/${slug}/install/progress`,
        undefined,
        __('Failed to read install progress.', 'jkd-toolkit')
      )).progress,
    enabled,
    refetchInterval: enabled ? 1000 : false,
  });
}
