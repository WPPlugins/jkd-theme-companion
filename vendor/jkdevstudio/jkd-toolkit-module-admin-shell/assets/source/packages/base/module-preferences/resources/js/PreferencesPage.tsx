import { useState, useEffect, type FormEvent } from 'react';
import { __ } from '@wordpress/i18n';
import { Check } from 'lucide-react';
import { useSettings, type PreferenceField, type SettingsValues } from './useSettings';
import { ResetDataBlock } from './DangerZone';
import { InvalidateCaches, RegenerateCss } from './CacheTools';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/ui/page-header';

/**
 * Preferences SPA page - one card, two blocks.
 *
 * The page reads the field schema from the server and renders the registered
 * fields (via the PHP `jkd-toolkit/preferences/register` filter) inside an
 * "Advanced" block, alongside the Refresh downloaded data and Rebuild styles
 * actions; a second "Reset Data" block sits below a divider. The page is only
 * reachable once the Preferences module is present (JKD Theme Companion / Pro) -
 * a bundled theme shows the gated placeholder instead.
 */
export default function PreferencesPage() {
  const {
    data,
    schema,
    loading,
    error,
    refetch,
    save,
    saving,
    saveError,
    saveSuccess,
  } = useSettings();

  const [form, setForm] = useState<SettingsValues | null>(null);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const isUnchanged =
    data && form
      ? schema.every((field) => form[field.id] === data[field.id])
      : true;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (form) save(form);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={__('Preferences', 'jkd-toolkit')}
        description={__('Fine-tune how the toolkit behaves across your site.', 'jkd-toolkit')}
        actions={
          !loading && !error && form && schema.length > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={saving || isUnchanged}
              onClick={() => save(form)}
            >
              {saving ? (
                __('Saving...', 'jkd-toolkit')
              ) : saveSuccess ? (
                <>
                  <Check size={14} />
                  {__('Saved', 'jkd-toolkit')}
                </>
              ) : (
                __('Save Preferences', 'jkd-toolkit')
              )}
            </Button>
          )
        }
      />

      <div className="max-w-card-action">
        {loading && (
          <Card>
            <CardContent className="space-y-6 pt-6">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-3 w-64" />
            </CardContent>
          </Card>
        )}

        {!loading && error && <ErrorState message={error} onRetry={refetch} />}

        {!loading && !error && form && (
          <Card>
            {/* Card root already carries vertical padding (py-4); no extra pt
                here or the block reads top-heavy. */}
            <CardContent className="space-y-8">
              {/* Block 1 - Advanced: registered settings + the cache action. */}
              <section>
                <div className="mb-5">
                  <h3 className="text-base font-semibold leading-none text-foreground">
                    {__('Advanced', 'jkd-toolkit')}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {__('How the toolkit stores data and cleans up after itself.', 'jkd-toolkit')}
                  </p>
                </div>

                <form onSubmit={handleSubmit}>
                  {schema.map((field) => (
                    <FieldRow
                      key={field.id}
                      field={field}
                      value={form[field.id]}
                      onChange={(next) =>
                        setForm((prev) => (prev ? { ...prev, [field.id]: next } : prev))
                      }
                    />
                  ))}
                </form>

                <InvalidateCaches />

                <RegenerateCss />

                {saveError && (
                  <Alert variant="error" className="mt-4">
                    {saveError}
                  </Alert>
                )}
              </section>

              <Separator />

              {/* Block 2 - Reset Data: destructive full reset. */}
              <section className="space-y-4">
                <h3 className="text-base font-semibold leading-none text-destructive">
                  {__('Reset Data', 'jkd-toolkit')}
                </h3>
                <ResetDataBlock />
              </section>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

interface FieldRowProps {
  field: PreferenceField;
  value: number | string | boolean | string[] | undefined;
  onChange: (next: number | string | boolean) => void;
}

function FieldRow({ field, value, onChange }: FieldRowProps) {
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border py-4 first:border-t-0 first:pt-0 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-8">
      <div>
        <Label htmlFor={field.id} className="block leading-snug">
          {field.label ?? field.id}
        </Label>
        {field.description && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{field.description}</p>
        )}
      </div>
      <div>
        {field.type === 'integer' && (
          <>
            <div className="relative">
              <Input
                id={field.id}
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={typeof value === 'number' ? value : Number(value ?? field.default ?? 0)}
                onChange={(e) => {
                  const next = parseInt(e.target.value, 10);
                  onChange(
                    Number.isFinite(next)
                      ? Math.max(field.min ?? -Infinity, Math.min(field.max ?? Infinity, next))
                      : (field.default as number) ?? 0,
                  );
                }}
                placeholder={String(field.default ?? '')}
                className={field.unit ? 'pr-16' : undefined}
              />
              {field.unit && (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  {field.unit}
                </span>
              )}
            </div>
            {field.help && <p className="mt-1.5 text-sm text-muted-foreground">{field.help}</p>}
          </>
        )}

        {field.type === 'string' && (
          <Input
            id={field.id}
            type="text"
            value={typeof value === 'string' ? value : String(value ?? field.default ?? '')}
            onChange={(e) => onChange(e.target.value)}
            placeholder={String(field.default ?? '')}
          />
        )}

        {field.type === 'bool' && (
          <Switch
            id={field.id}
            checked={!!value}
            onCheckedChange={(checked) => onChange(checked)}
          />
        )}
      </div>
    </div>
  );
}
