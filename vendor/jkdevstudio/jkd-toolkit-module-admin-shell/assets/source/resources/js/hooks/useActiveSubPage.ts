import { useLocation } from 'react-router';
import { resolveScope, type SubPageScope } from '../lib/subPageScopes';

/**
 * Returns the sub-page scope (top-level WP submenu area) that owns the
 * current route. Drives sidebar Level 2 item rendering - see Sidebar.tsx.
 */
export function useActiveSubPage(): SubPageScope {
  const { pathname } = useLocation();
  return resolveScope(pathname);
}
