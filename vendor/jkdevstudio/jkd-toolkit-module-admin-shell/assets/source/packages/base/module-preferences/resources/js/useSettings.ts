import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

/**
 * Preference field descriptor - modules register these via the PHP
 * `jkd-toolkit/preferences/register` filter. The SPA renders them dynamically.
 */
export interface PreferenceField {
  id: string;
  type: 'integer' | 'string' | 'bool';
  label?: string;
  description?: string;
  help?: string;
  group?: string;
  default?: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export type SettingsValues = Record<string, number | string | boolean | string[]>;

/**
 * The settings map with the host's `cache_ttl` key typed. Treat the rest as a
 * generic `SettingsValues` map; the registering module's schema is the source
 * of truth.
 */
export type Settings = SettingsValues & {
  cache_ttl?: number;
};

interface SettingsResponse {
  schema: PreferenceField[];
  values: SettingsValues;
}

interface UseSettingsReturn {
  data: Settings | null;
  schema: PreferenceField[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  save: (values: SettingsValues) => void;
  saving: boolean;
  saveError: string | null;
  saveSuccess: boolean;
}

export function useSettings(): UseSettingsReturn {
  const queryClient = useQueryClient();
  const [saveSuccess, setSaveSuccess] = useState(false);

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetchData<SettingsResponse>('settings', undefined, __('Failed to load settings.', 'jkd-toolkit')),
  });

  const saveMutation = useMutation({
    mutationFn: (values: SettingsValues) =>
      apiFetchData<SettingsResponse>('settings', {
        method: 'POST',
        body: JSON.stringify(values),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['settings'], data);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    },
  });

  return {
    data: (data?.values as Settings | undefined) ?? null,
    schema: data?.schema ?? [],
    loading: isPending,
    error: error?.message ?? null,
    refetch,
    save: saveMutation.mutate,
    saving: saveMutation.isPending,
    saveError: saveMutation.error?.message ?? null,
    saveSuccess,
  };
}
