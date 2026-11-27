/**
 * TanStack Query Devtools are opt-in even in `npm run dev`: set
 * `VITE_QUERY_DEVTOOLS=true` to mount the floating button. A production build
 * folds `import.meta.env.DEV` to `false`, so the devtools chunk is never emitted.
 */
export const isQueryDevtoolsEnabled = (): boolean =>
  import.meta.env.DEV && import.meta.env.VITE_QUERY_DEVTOOLS === 'true';
