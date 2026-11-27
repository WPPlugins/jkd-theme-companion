import { useRouteError, isRouteErrorResponse, useNavigate } from 'react-router';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

function extractMessage(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${error.status} ${error.statusText}${error.data ? ` - ${String(error.data)}` : ''}`;
  }
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return __( 'Unknown error', 'jkd-toolkit' );
  }
}

function extractStack(error: unknown): string | null {
  if (error instanceof Error && error.stack) return error.stack;
  return null;
}

export function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();
  const message = extractMessage(error);
  const stack = extractStack(error);
  const isDev = import.meta.env.DEV;

  return (
    <div className="flex items-center justify-center min-h-[60vh] px-6 py-12">
      <Card className="w-full max-w-2xl">
        <CardContent className="p-8">
          <div className="flex items-start gap-4">
            <div className="shrink-0 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle size={22} className="text-destructive" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-semibold text-foreground">
                {__( 'Something went wrong on this page', 'jkd-toolkit' )}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {__( 'This page ran into an error. Try reloading, or go back.', 'jkd-toolkit' )}
              </p>

              <div className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-mono text-foreground/80 break-words">
                {message}
              </div>

              {isDev && stack && (
                <details className="mt-3 text-xs">
                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground transition-colors">
                    {__( 'Stack trace', 'jkd-toolkit' )}
                  </summary>
                  <pre className="mt-2 max-h-[280px] overflow-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed text-foreground/80 whitespace-pre-wrap">
                    {stack}
                  </pre>
                </details>
              )}

              <div className="mt-6 flex flex-wrap gap-2">
                <Button onClick={() => window.location.reload()} size="sm">
                  <RefreshCw aria-hidden />
                  {__( 'Reload', 'jkd-toolkit' )}
                </Button>
                <Button onClick={() => navigate(-1)} size="sm" variant="dark">
                  <ArrowLeft aria-hidden />
                  {__( 'Go back', 'jkd-toolkit' )}
                </Button>
                <Button onClick={() => navigate('/')} size="sm" variant="ghost">
                  {__( 'Dashboard', 'jkd-toolkit' )}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
