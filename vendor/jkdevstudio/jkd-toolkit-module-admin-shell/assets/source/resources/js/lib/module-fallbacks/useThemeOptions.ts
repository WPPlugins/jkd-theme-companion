/**
 * Build-time fallback for `useThemeOptions` when module-theme-options is
 * excluded from a bundle (Theme Options is Pro-only). No schema -> the host
 * sidebar/breadcrumbs render no Theme Options nav, matching a base install.
 */
export function useThemeOptions() {
  return {
    schema: undefined as unknown[] | undefined,
    values: undefined as Record<string, unknown> | undefined,
    localValues: {} as Record<string, unknown>,
    setLocalValue: (_id: string, _value: unknown) => {},
    isDirty: false,
    isPending: false,
    error: null as Error | null,
    save: () => {},
    reset: () => {},
    saveSuccess: false,
    isSaving: false,
    isResetting: false,
    refetch: () => {},
    importMutation: { mutate: () => {}, isPending: false } as never,
  };
}
