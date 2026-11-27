import { useSearchParams } from 'react-router';

/**
 * Sync a shadcn <Tabs> active value to a URL query param so the selected tab
 * survives a page reload (and is deep-linkable / shareable).
 *
 * RULE: every tabbed page MUST drive its <Tabs> through this hook (or a route
 * param, as the Fonts page does) - never an uncontrolled `defaultValue`, which
 * is lost on reload. Usage:
 *
 *   const [tab, setTab] = useTabParam('overview');
 *   <Tabs value={tab} onValueChange={setTab}> ... </Tabs>
 *
 * Pass a distinct `param` when a page hosts more than one independent tab set.
 * Writes use `replace` so tab switches don't pollute browser history.
 */
export function useTabParam(defaultTab: string, param = 'tab'): [string, (value: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get(param) ?? defaultTab;

  const setValue = (next: string) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set(param, next);
        return params;
      },
      { replace: true },
    );
  };

  return [value, setValue];
}
