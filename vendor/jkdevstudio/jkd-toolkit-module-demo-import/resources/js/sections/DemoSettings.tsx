import { useEffect, useState, type ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { Check, RefreshCw } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { jkdToast } from '@/lib/toast';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import { useDemoSettings } from '../useDemoSettings';
import { useDemoCatalog } from '../useDemoCatalog';
import type { DemoSettings as DemoSettingsValues } from '../useDemoSettings';

/**
 * One unified settings row - label + description on the left, control on the
 * right - matching Theme Options / Preferences (the SPA-wide settings layout).
 */
function SettingRow({
  htmlFor,
  label,
  description,
  children,
}: {
  htmlFor: string;
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border py-5 first:border-t-0 first:pt-0 sm:grid-cols-2 sm:gap-12">
      <div>
        <Label htmlFor={htmlFor} className="block leading-snug">
          {label}
        </Label>
        {description && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}

/**
 * Demo Import - Settings. Import-tuning knobs a user can adjust when an import
 * struggles on their host (PHP time limit, batch size). Persisted under
 * `<slug>_settings.demo_import`; defaults come from the theme config.
 */
export function DemoSettings() {
  const { query, saveMutation } = useDemoSettings();
  const queryClient = useQueryClient();
  const catalog = useDemoCatalog();
  const [form, setForm] = useState<DemoSettingsValues>({ php_time_limit: 0, batch_size: 20 });
  const [saveSuccess, setSaveSuccess] = useState(false);

  // The Hub demo stock (and its refresh control) only exists once Hub-served
  // demos are present - payload presence, no edition check.
  const hasHubDemos = Object.values(catalog.data ?? {}).some((list) =>
    (list as Array<{ requires_download?: boolean }>).some((e) => e.requires_download)
  );

  const refreshStock = useMutation({
    mutationFn: () => apiFetch<ApiResponse<{ refreshed: boolean }>>('demo/refresh', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demo-catalog'] });
      jkdToast({ type: 'success', message: __('Demo stock refreshed.', 'jkd-toolkit') });
    },
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('Could not refresh demos.', 'jkd-toolkit'),
      }),
  });

  // Seed the form once the server value arrives.
  useEffect(() => {
    if (query.data) {
      setForm(query.data);
    }
  }, [query.data]);

  const isUnchanged = query.data
    ? form.php_time_limit === query.data.php_time_limit && form.batch_size === query.data.batch_size
    : true;

  const onSave = () => {
    saveMutation.mutate(form, {
      onSuccess: () => {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      },
      onError: () => jkdToast({ type: 'error', message: __('Could not save settings.', 'jkd-toolkit') }),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={__('Settings', 'jkd-toolkit')}
        description={__('Tune how demo content is imported on your server.', 'jkd-toolkit')}
        actions={
          <>
            {hasHubDemos && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => refreshStock.mutate()}
                disabled={refreshStock.isPending}
              >
                <RefreshCw size={15} aria-hidden className={cn(refreshStock.isPending && 'animate-spin')} />
                {__('Refresh demos', 'jkd-toolkit')}
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onSave}
              disabled={saveMutation.isPending || isUnchanged || query.isLoading}
            >
            {saveMutation.isPending ? (
              __('Saving...', 'jkd-toolkit')
            ) : saveSuccess ? (
              <>
                <Check size={14} />
                {__('Saved', 'jkd-toolkit')}
              </>
            ) : (
              __('Save settings', 'jkd-toolkit')
            )}
            </Button>
          </>
        }
      />

      <Card className="max-w-card-action">
        <CardHeader>
          <CardTitle>{__('Import behavior', 'jkd-toolkit')}</CardTitle>
          <CardDescription>
            {__('Adjust these only if an import struggles to finish on your host.', 'jkd-toolkit')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {query.isLoading ? (
            <Skeleton className="h-24 rounded-lg" />
          ) : (
            <>
              <SettingRow
                htmlFor="demo-php-time-limit"
                label={__('PHP time limit (seconds)', 'jkd-toolkit')}
                description={__('Give each import step more time to run. 0 keeps your server default.', 'jkd-toolkit')}
              >
                <Input
                  id="demo-php-time-limit"
                  type="number"
                  min={0}
                  value={form.php_time_limit}
                  onChange={(e) => setForm((f) => ({ ...f, php_time_limit: Number(e.target.value) }))}
                  className="max-w-[200px]"
                />
              </SettingRow>

              <SettingRow
                htmlFor="demo-batch-size"
                label={__('Batch size', 'jkd-toolkit')}
                description={__('How many items to import at once. Lower this if your host runs low on memory.', 'jkd-toolkit')}
              >
                <Input
                  id="demo-batch-size"
                  type="number"
                  min={1}
                  value={form.batch_size}
                  onChange={(e) => setForm((f) => ({ ...f, batch_size: Number(e.target.value) }))}
                  className="max-w-[200px]"
                />
              </SettingRow>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
