import { toast } from 'sonner';

/**
 * Unified toast API for the JkdToolkit admin SPA.
 *
 * One entry point so every surface fires the SAME toast (sonner, bottom-center,
 * per-type accent IconBox - see components/ui/sonner.tsx). NEVER hand-roll a
 * fixed-position notification <div>; call this instead.
 *
 *   jkdToast({ type: 'success', message: 'Settings saved' });
 *   jkdToast({ type: 'error', title: 'Import failed', message: err.message });
 */
export type JkdToolkitToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface JkdToolkitToastOptions {
  type: JkdToolkitToastType;
  message: string;
  /** Optional bold heading; when set, `message` renders as the description. */
  title?: string;
}

export function jkdToast({ type, message, title }: JkdToolkitToastOptions): void {
  const heading = title ?? message;
  const description = title ? message : undefined;
  toast[type](heading, description ? { description } : undefined);
}
