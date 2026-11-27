import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { apiFetch } from '@/api/client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FontVariantItem {
  weight: number;
  style: 'normal' | 'italic';
  file_url: string;
}

export interface FontFamilyItem {
  family: string;
  slug: string;
  source: string;
  category: string;
  subsets: string[];
  variants: FontVariantItem[];
}

// Variable axis ranges the family can be loaded at, keyed by axis tag
// ('wght', 'wdth', 'opsz', 'slnt'). Empty when the family has no variable file.
export type FontAxes = Record<string, [number, number]>;

export interface FontLibraryItem {
  family: string;
  slug: string;
  source: string;
  category: string;
  // Full available set from the catalog.
  subsets: string[];
  variants: FontVariantItem[];
  // The admin's stored selection ([] means "all are active").
  selected_variants: string[];
  selected_subsets: string[];
  axes: FontAxes;
  // Load the one variable file instead of a static face per weight.
  variable: boolean;
  available: boolean;
}

export interface FontCatalogParams {
  page?: number;
  per_page?: number;
  search?: string;
  source?: string;
}

export interface FontProvider {
  slug: string;
  label: string;
  enabled: boolean;
  needs_auth: boolean;
  configured: boolean;
  credentials: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useFontsLibrary(enabled = true) {
  return useQuery({
    queryKey: ['fonts', 'library'],
    enabled,
    // `items` = the editable curated library; `native` = the live WordPress fonts
    // (Appearance > Fonts), which only the font pickers merge in (the Library page
    // ignores `native`).
    queryFn: () => apiFetch<{ items: FontLibraryItem[]; native?: FontLibraryItem[] }>('fonts/library'),
  });
}

export function useFontsCatalog(params: FontCatalogParams = {}) {
  const searchParams = new URLSearchParams();
  if (params.page)     searchParams.set('page',     String(params.page));
  if (params.per_page) searchParams.set('per_page', String(params.per_page));
  if (params.search)   searchParams.set('search',   params.search);
  if (params.source)   searchParams.set('source',   params.source);
  const qs = searchParams.toString();

  return useQuery({
    queryKey: ['fonts', 'catalog', params],
    queryFn: () => apiFetch<{ total: number; page: number; per_page: number; items: FontFamilyItem[] }>(
      `fonts/catalog${qs ? `?${qs}` : ''}`
    ),
  });
}

export function useFontsProviders() {
  return useQuery({
    queryKey: ['fonts', 'providers'],
    queryFn: () => apiFetch<{ providers: FontProvider[] }>('fonts/providers'),
  });
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useAddToLibrary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { slug: string; variants?: string[]; subsets?: string[] }) =>
      apiFetch<{ added: boolean; family: FontFamilyItem }>('fonts/library', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fonts', 'library'] });
      qc.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
}

export function useRemoveFromLibrary() {
  // Cache effects are owned by the caller: the Library page removes the row
  // optimistically (with an exit animation) and invalidates onboarding, so this
  // hook stays a plain mutation - auto-invalidating the library here would
  // refetch and yank the row out before its animation could play.
  return useMutation({
    mutationFn: (slug: string) =>
      apiFetch<{ removed: boolean }>(`fonts/library/${slug}`, { method: 'DELETE' }),
  });
}

export function useUpdateLibraryEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { slug: string; variants: string[]; subsets: string[]; variable: boolean }) =>
      apiFetch<{ updated: boolean }>(`fonts/library/${payload.slug}`, {
        method: 'PATCH',
        body: JSON.stringify({
          variants: payload.variants,
          subsets: payload.subsets,
          variable: payload.variable,
        }),
      }),
    onSuccess: (_data, variables) => {
      // Write the saved selection straight into the cached list so re-opening the
      // edit modal shows the new variants/subsets immediately. The GET /fonts/library
      // refetch rebuilds the whole catalog (slow, and it retains the previous data
      // on error), so relying on invalidation alone left the modal showing the stale
      // selection until a full page reload. The client's variant keys / subset ids
      // are the exact strings the server stores and returns, so this matches the
      // refetch that follows (which then reconciles - e.g. if the server dropped a
      // value not in the catalog).
      qc.setQueryData<{ items: FontLibraryItem[]; native?: FontLibraryItem[] }>(
        ['fonts', 'library'],
        (old) =>
          old
            ? {
                ...old,
                items: old.items.map((it) =>
                  it.slug === variables.slug
                    ? {
                        ...it,
                        selected_variants: variables.variants,
                        selected_subsets: variables.subsets,
                        variable: variables.variable,
                      }
                    : it,
                ),
              }
            : old,
      );
      qc.invalidateQueries({ queryKey: ['fonts', 'library'] });
    },
  });
}

export function useUploadFont() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(
        `${window.__JKD_TOOLKIT__?.rest_url ?? '/wp-json/jkd-toolkit/v1/'}fonts/upload`,
        {
          method: 'POST',
          headers: { 'X-WP-Nonce': window.__JKD_TOOLKIT__?.nonce ?? '' },
          credentials: 'same-origin',
          body: formData,
        }
      );
      let payload: unknown = null;
      try { payload = await response.json(); } catch { /* non-JSON body */ }
      if (!response.ok) {
        const message =
          (payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string')
            ? (payload as { error: string }).error
            : sprintf(__('Upload failed (HTTP %d).', 'jkd-toolkit'), response.status);
        throw new Error(message);
      }
      return payload as { uploaded: boolean; slug: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fonts', 'library'] });
      qc.invalidateQueries({ queryKey: ['fonts', 'catalog'] });
      qc.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
}

export function useDeleteUpload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, variant, style }: { slug: string; variant?: number; style?: string }) => {
      const qs = variant ? `?variant=${variant}&style=${style ?? 'normal'}` : '';
      return apiFetch<{ removed: string }>(`fonts/uploads/${slug}${qs}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fonts', 'library'] });
    },
  });
}

export function useConfigureProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, credentials }: { slug: string; credentials: Record<string, string> }) =>
      apiFetch<unknown>(`fonts/providers/${slug}/configure`, {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fonts', 'providers'] });
    },
  });
}

export function useTestProvider() {
  return useMutation({
    mutationFn: (slug: string) =>
      apiFetch<{ ok: boolean; error: string | null }>(`fonts/providers/${slug}/test`, {
        method: 'POST',
      }),
  });
}

export function useRefreshCatalog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provider?: string) =>
      apiFetch<{ refreshed: boolean }>('fonts/catalog/refresh', {
        method: 'POST',
        body: JSON.stringify(provider ? { provider } : {}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fonts', 'catalog'] });
    },
  });
}
