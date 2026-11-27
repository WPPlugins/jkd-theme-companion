import { lazy, Suspense } from 'react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface CodeControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

// CodeMirror 6 (~150KB gz with grammars) is loaded only when a code control
// is actually rendered.
const LazyCode = lazy(() =>
  import('./CodeControl.lazy').then((m) => ({ default: m.CodeControl })),
);

export function CodeControl(props: CodeControlProps) {
  return (
    <Suspense
      fallback={
        <div className="h-[280px] animate-pulse rounded-lg border border-border bg-muted" />
      }
    >
      <LazyCode {...props} />
    </Suspense>
  );
}
