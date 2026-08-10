import { __, sprintf } from '@wordpress/i18n';
import { ArrowRight, ArrowUpCircle, Check, Loader2, Lock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { ProChip } from '@/components/access/ProChip';
import { jkdToast } from '@/lib/toast';
import { useNativeUpdates, useRunNativeUpdate, type NativeArtifact } from './useNativeUpdates';

/** A wp.org artifact row: version badges + an inline native Update button. */
function NativeRow({
  label,
  data,
  busy,
  onUpdate,
}: {
  label: string;
  data: NativeArtifact;
  busy: boolean;
  onUpdate: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-white p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-sm text-muted-foreground">
          {__('Installed:', 'jkd-toolkit')}{' '}
          <Badge variant="secondary" size="sm" className="ml-0.5 align-middle">{data.current || '-'}</Badge>
          {data.update_available && (
            <>
              {' '}
              <ArrowRight size={14} className="inline align-middle text-muted-foreground" aria-hidden />{' '}
              <Badge variant="info" size="sm" className="align-middle">{data.latest}</Badge>
            </>
          )}
        </span>
      </div>
      <div className="sm:w-44 sm:text-right">
        {data.update_available ? (
          <Button type="button" disabled={busy} onClick={onUpdate}>
            {busy ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                {__('Updating...', 'jkd-toolkit')}
              </>
            ) : (
              <>
                <ArrowUpCircle aria-hidden />
                {sprintf(__('Update to %s', 'jkd-toolkit'), data.latest)}
              </>
            )}
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Check className="size-3.5 text-emerald-600" aria-hidden />
            {__('Up to date', 'jkd-toolkit')}
          </span>
        )}
      </div>
    </div>
  );
}

interface NativeUpdatesTabProps {
  themeLabel: string;
  pluginLabel: string;
}

/**
 * Native (wordpress.org) Updates surface for a JKD Theme Companion install. Three blocks:
 * the active theme + JKD Theme Companion (inline native upgrade against wp.org) and the
 * Pro companion as a gated upsell. The automatic-check interval is a gated Pro
 * control; there is no "last checked" line and no manual check button (WordPress
 * checks on its own schedule).
 */
export function NativeUpdatesTab({ themeLabel, pluginLabel }: NativeUpdatesTabProps) {
  const { data: status, isPending, error, refetch } = useNativeUpdates();
  const run = useRunNativeUpdate();

  if (isPending) {
    return (
      <Card className="max-w-card-action">
        <CardContent className="space-y-3 pt-6">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error || !status) {
    return (
      <ErrorState
        title={__('Could not load update status.', 'jkd-toolkit')}
        message={error instanceof Error ? error.message : __('Try again in a moment.', 'jkd-toolkit')}
        onRetry={() => refetch()}
      />
    );
  }

  const onUpdate = (target: 'theme' | 'plugin') =>
    run.mutate(target, {
      onSuccess: (r) => {
        if (r.success) {
          jkdToast({ type: 'success', message: r.message });
          setTimeout(() => window.location.reload(), 600);
        } else {
          jkdToast({ type: 'error', message: r.message });
        }
      },
      onError: (e) => jkdToast({ type: 'error', message: (e as Error).message }),
    });

  const runningTarget = run.isPending ? run.variables : null;

  return (
    <Card className="max-w-card-action">
      <CardHeader>
        <CardTitle>{__('Updates', 'jkd-toolkit')}</CardTitle>
        <CardDescription>
          {__('Your theme and JKD Theme Companion update through WordPress.org. Install the latest here, or from the Themes and Plugins pages.', 'jkd-toolkit')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <NativeRow
          label={themeLabel}
          data={status.theme}
          busy={runningTarget === 'theme'}
          onUpdate={() => onUpdate('theme')}
        />
        <NativeRow
          label={__('JKD Theme Companion', 'jkd-toolkit')}
          data={status.plugin}
          busy={runningTarget === 'plugin'}
          onUpdate={() => onUpdate('plugin')}
        />

        {/* Pro companion - gated upsell row (no native package; needs the Pro plugin). */}
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-3 opacity-90 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
            <span className="flex items-center gap-1.5">
              <Lock size={13} className="shrink-0 text-muted-foreground" aria-hidden />
              <span className="text-sm font-medium text-foreground">{pluginLabel}</span>
              <ProChip />
            </span>
            <span className="text-sm text-muted-foreground">
              {__('Pro updates come through the companion plugin.', 'jkd-toolkit')}
            </span>
          </div>
          <div className="sm:w-44 sm:text-right">
            <span className="text-sm text-muted-foreground">
              {__('Available in the Pro version.', 'jkd-toolkit')}
            </span>
          </div>
        </div>

        {/* Automatic check interval - gated Pro control. */}
        <div className="flex flex-col gap-2 pt-2 opacity-60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5">
              <Lock size={13} className="shrink-0 text-muted-foreground" aria-hidden />
              <Label className="text-sm font-medium">{__('Automatic checks', 'jkd-toolkit')}</Label>
              <ProChip />
            </span>
            <span className="text-sm text-muted-foreground">
              {__('Choosing how often to check is a Pro feature. For now, WordPress checks on its own schedule.', 'jkd-toolkit')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Input type="number" value="12" disabled className="w-20" aria-label={__('Check interval in hours', 'jkd-toolkit')} />
            <span className="text-sm text-muted-foreground">{__('hours', 'jkd-toolkit')}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
