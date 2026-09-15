import { __, sprintf } from '@wordpress/i18n';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/appStore';
import { cn } from '@/lib/utils';
import { useCurrentTier } from './lib/tier';
import { useLite } from './lib/liteInstall';
import { useUpgradeCta } from './lib/upgradeCta';

export interface TierMatrixProps {
  variant: 'compact' | 'full';
}

type TierKey = 'base' | 'lite' | 'pro';

// Per-tier value color: base reads in the normal text color, Lite in green, Pro
// in the WP admin theme color (brand = --primary). A crossed-out (absent) value
// is always muted regardless of tier.
const TIER_VALUE_CLASS: Record<TierKey, string> = {
  base: 'text-foreground',
  lite: 'text-emerald-600',
  pro: 'text-primary',
};
const TIER_CHECK_CLASS: Record<TierKey, string> = {
  base: 'text-foreground/70',
  lite: 'text-emerald-600',
  pro: 'text-primary',
};

function Cell({ value, tier }: { value: boolean | string; tier: TierKey }) {
  if (typeof value === 'boolean') {
    return value ? (
      <Check size={15} aria-hidden className={cn('mx-auto shrink-0', TIER_CHECK_CLASS[tier])} />
    ) : (
      <X size={14} aria-hidden className="mx-auto shrink-0 text-muted-foreground/40" />
    );
  }
  return <span className={cn('text-sm font-medium', TIER_VALUE_CLASS[tier])}>{value}</span>;
}

function LiteCta({ state, installUrl }: { state: 'active' | 'installed' | 'missing'; installUrl: string }) {
  if (state === 'active') {
    return <span className="text-sm text-muted-foreground">{__('Installed', 'jkd-toolkit')}</span>;
  }
  // Link style (NOT a secondary button - that reads near-invisible on the gray
  // header block); triggers the native install/activate round-trip directly.
  return (
    <a
      href={installUrl}
      className="text-sm font-medium text-primary underline underline-offset-2 hover:decoration-2"
    >
      {state === 'installed' ? __('Activate JKD Theme Companion', 'jkd-toolkit') : __('Install JKD Theme Companion', 'jkd-toolkit')}
    </a>
  );
}

export function TierMatrix({ variant }: TierMatrixProps) {
  const features = useAppStore((s) => s.features);
  const themeBaseName = useAppStore((s) => s.themeBaseName);
  const currentTier = useCurrentTier();
  const lite = useLite();
  const { cta, resolveUrl } = useUpgradeCta();

  const rows = (features ?? []).filter((f) => (variant === 'compact' ? f.brief : true));
  const upgradeUrl = cta?.direct_url || resolveUrl();
  const price = cta?.price ?? null;

  const proName = sprintf(/* translators: %s: theme name */ __('%s Pro', 'jkd-toolkit'), themeBaseName || __('Theme', 'jkd-toolkit'));

  const cols: TierKey[] = ['base', 'lite', 'pro'];

  return (
    // Left-aligned, full width. Plan columns are a fixed 200px each; the feature
    // column takes whatever remains.
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[640px] table-auto border-separate border-spacing-0 text-sm">
        <colgroup>
          <col />
          <col className="w-[200px]" />
          <col className="w-[200px]" />
          <col className="w-[200px]" />
        </colgroup>
        <thead>
          <tr>
            <th className="pb-4" />
            {/* Base - neutral gray block. */}
            <th className="px-1.5 pb-4 align-bottom">
              <div className="flex h-full flex-col gap-2 rounded-lg bg-gray-50 p-3 text-center">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">{__('Free', 'jkd-toolkit')}</p>
                  <p className="text-sm font-normal text-muted-foreground">{__('Free theme', 'jkd-toolkit')}</p>
                </div>
                <div className="mt-auto pt-1">
                  {currentTier === 'base' ? (
                    <p className="text-sm text-muted-foreground">{__('Current plan', 'jkd-toolkit')}</p>
                  ) : (
                    <div className="h-5" />
                  )}
                </div>
              </div>
            </th>
            {/* JKD Theme Companion - neutral gray block. */}
            <th className="px-1.5 pb-4 align-bottom">
              <div className="flex h-full flex-col gap-2 rounded-lg bg-gray-50 p-3 text-center">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">{__('JKD Theme Companion', 'jkd-toolkit')}</p>
                  <p className="text-sm font-normal text-muted-foreground">{__('Free companion', 'jkd-toolkit')}</p>
                </div>
                <div className="mt-auto pt-1">
                  {currentTier === 'lite' ? (
                    <p className="text-sm text-muted-foreground">{__('Current plan', 'jkd-toolkit')}</p>
                  ) : (
                    <LiteCta state={lite.state} installUrl={lite.installUrl} />
                  )}
                </div>
              </div>
            </th>
            {/* Pro - premium block, WP admin theme color background. */}
            <th className="px-1.5 pb-4 align-bottom">
              <div className="flex h-full flex-col gap-2 rounded-lg bg-primary p-3 text-center text-primary-foreground">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">
                    {proName}
                    {price && <span className="font-normal opacity-80"> ({price})</span>}
                  </p>
                  <p className="text-sm font-normal text-primary-foreground/80">
                    {__('Premium Extension', 'jkd-toolkit')}
                  </p>
                </div>
                <div className="mt-auto pt-1">
                  <Button
                    asChild={!!upgradeUrl}
                    size="sm"
                    disabled={!upgradeUrl}
                    className="w-full bg-white text-primary hover:bg-white/90"
                  >
                    {upgradeUrl ? (
                      <a href={upgradeUrl} target="_blank" rel="noopener noreferrer">
                        {__('Upgrade to Pro', 'jkd-toolkit')}
                      </a>
                    ) : (
                      <span>{__('Upgrade to Pro', 'jkd-toolkit')}</span>
                    )}
                  </Button>
                </div>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={cn(idx % 2 === 0 ? 'bg-muted/30' : 'bg-transparent')}>
              <td className="py-2.5 pl-2 pr-4 font-medium text-foreground/80">{row.feature}</td>
              {cols.map((key) => (
                <td key={key} className="px-1.5 py-2.5 text-center">
                  <Cell value={row[key]} tier={key} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
