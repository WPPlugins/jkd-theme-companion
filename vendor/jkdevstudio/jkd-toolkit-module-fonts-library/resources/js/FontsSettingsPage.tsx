import { Trash2 } from 'lucide-react';
import { jkdToast } from '@/lib/toast';
import { __ } from '@wordpress/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import {
  useFontsSettings,
  useUpdateFontsSettings,
  useFlushFontsCache,
} from './useFontsSettings';

// ---------------------------------------------------------------------------
// A canonical settings row - label + description on the left, control on the
// right. Matches the SPA-wide settings layout (Preferences / Demo Settings).
// ---------------------------------------------------------------------------

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (next: boolean) => void;
}

function ToggleRow({ id, label, description, checked, disabled, onCheckedChange }: ToggleRowProps) {
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border py-5 first:border-t-0 first:pt-0 sm:grid-cols-2 sm:gap-12">
      <div>
        <Label htmlFor={id} className="block leading-snug">
          {label}
        </Label>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

function PerformanceSection() {
  const { data, isPending, error } = useFontsSettings();
  const update = useUpdateFontsSettings();

  if (isPending) {
    return (
      <div className="py-5 space-y-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState title={__('Failed to load font settings.', 'jkd-toolkit')} message={__('Try reloading the page.', 'jkd-toolkit')} />;
  }

  const isPreloadAvailable = data.load_locally;

  return (
    <div>
      <ToggleRow
        id="fonts-load-locally"
        label={__('Load fonts locally', 'jkd-toolkit')}
        description={__('Store the font files on your site and serve them from your own domain instead of the provider.', 'jkd-toolkit')}
        checked={data.load_locally}
        disabled={update.isPending}
        onCheckedChange={(next) =>
          update.mutate(
            { load_locally: next },
            {
              onSuccess: () => jkdToast({ type: 'success', message: next ? __('Local font cache enabled.', 'jkd-toolkit') : __('Local font cache disabled.', 'jkd-toolkit') }),
              onError:   () => jkdToast({ type: 'error', message: __('Could not update fonts settings.', 'jkd-toolkit') }),
            }
          )
        }
      />

      <ToggleRow
        id="fonts-preload"
        label={__('Pre-load local fonts', 'jkd-toolkit')}
        description={__('Load stored fonts early so text does not flash a fallback on first load. Applies to stored provider fonts, not uploads. Needs Load fonts locally turned on.', 'jkd-toolkit')}
        checked={data.preload}
        disabled={update.isPending || !isPreloadAvailable}
        onCheckedChange={(next) =>
          update.mutate(
            { preload: next },
            {
              onSuccess: () => jkdToast({ type: 'success', message: next ? __('Font preload enabled.', 'jkd-toolkit') : __('Font preload disabled.', 'jkd-toolkit') }),
              onError:   () => jkdToast({ type: 'error', message: __('Could not update fonts settings.', 'jkd-toolkit') }),
            }
          )
        }
      />

      <CacheRow />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cache flush - a peer settings row (label + description left, destructive
// action right), matching ToggleRow geometry for a uniform rhythm.
// ---------------------------------------------------------------------------

function CacheRow() {
  const flush = useFlushFontsCache();

  const onFlush = () => {
    const ok = window.confirm(
      __('Clear the stored fonts? The next page load will download them again from the provider.', 'jkd-toolkit')
    );
    if (!ok) return;
    flush.mutate(undefined, {
      onSuccess: () => jkdToast({ type: 'success', message: __('Local fonts cache cleared.', 'jkd-toolkit') }),
      onError:   () => jkdToast({ type: 'error', message: __('Could not clear the cache.', 'jkd-toolkit') }),
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border py-5 sm:grid-cols-2 sm:gap-12">
      <div>
        <Label className="block leading-snug">
          {__('Local fonts cache', 'jkd-toolkit')}
        </Label>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {__('Delete the stored font files. Handy after the provider updates a font.', 'jkd-toolkit')}
        </p>
      </div>
      <Button
        type="button"
        variant="destructive"
        disabled={flush.isPending}
        onClick={onFlush}
      >
        <Trash2 aria-hidden />
        {__('Clear local fonts cache', 'jkd-toolkit')}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page - Performance (load / preload / cache) in one card. The card drops its
// own vertical padding; each settings row owns its py-5 rhythm.
// ---------------------------------------------------------------------------

export default function FontsSettingsPage() {
  return (
    <div className="space-y-6">
      <Card className="max-w-card-action py-0">
        <CardContent>
          <PerformanceSection />
        </CardContent>
      </Card>
    </div>
  );
}
