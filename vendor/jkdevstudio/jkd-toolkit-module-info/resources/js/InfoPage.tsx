import { useState } from 'react';
import { Link } from 'react-router';
import { Check, Copy, Stethoscope, Server, Info, Layers } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { PageHeader } from '@/components/ui/page-header';
import { jkdToast } from '@/lib/toast';
import { copyToClipboard } from '@/lib/clipboard';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import { useInfo, type InfoBlock, type InfoRow, type InfoRowStatus } from './useInfo';
import LogsCard from './LogsCard';

/**
 * System Info / Status page - BASE.
 *
 * Top: an "Installation" card with button-pill indicators for the parts that make
 * up the install (the theme, JKD Theme Companion, the Pro plugin) - so the user sees at a
 * glance what is present. A bundled build (License module shipped in the theme)
 * hides the JKD Theme Companion pill entirely, so a customer who bought Pro outright isn't
 * told about a free companion they never needed.
 *
 * Below: a single Environment card merging every server-assembled block
 * (Environment / server / PHP limits + any Pro-contributed block). Fully
 * data-driven. The footer "Copy" button serializes the payload to plain text.
 */
const STATUS_VARIANT: Record<InfoRowStatus, 'success' | 'warning' | 'secondary'> = {
  ok: 'success',
  warning: 'warning',
  inactive: 'secondary',
};

type PartState = 'active' | 'installed' | 'missing';

const PART_DOT: Record<PartState, string> = {
  active: 'bg-emerald-500',
  installed: 'bg-amber-500',
  missing: 'bg-muted-foreground/30',
};

function StatusPill({ label, state }: { label: string; state: PartState }) {
  const text =
    state === 'active'
      ? __('Active', 'jkd-toolkit')
      : state === 'installed'
      ? __('Inactive', 'jkd-toolkit')
      : __('Not installed', 'jkd-toolkit');
  return (
    <span
      className={cn(
        // A slab, like every other raised surface in the SPA - a bare
        // `border border-border` was the flat exception.
        'jkd-slab [--slab-depth:1px] inline-flex h-[30px] items-center gap-2 rounded-full bg-background px-3 text-sm',
        state === 'missing' && 'opacity-60'
      )}
    >
      <span className={cn('size-2 shrink-0 rounded-full', PART_DOT[state])} aria-hidden />
      <span className="font-medium text-foreground">{label}</span>
      <span className="text-xs text-muted-foreground">{text}</span>
    </span>
  );
}

function Row({ row }: { row: InfoRow }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        {row.label}
        {row.tooltip && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className="inline-flex text-muted-foreground/70 transition-colors hover:text-foreground" aria-label={row.label}>
                <Info size={13} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-[260px]">{row.tooltip}</TooltipContent>
          </Tooltip>
        )}
      </span>
      {row.status ? (
        <Badge variant={STATUS_VARIANT[row.status]} size="sm">
          {row.value}
        </Badge>
      ) : (
        <span className="text-sm text-muted-foreground tabular-nums">{row.value}</span>
      )}
    </div>
  );
}

/**
 * Serialize the blocks into an aligned plain-text report. Column-aligned
 * label/value pairs keep it scannable when pasted into a ticket or chat.
 */
function buildReport(blocks: InfoBlock[]): string {
  const lines: string[] = [__('Toolkit System Info', 'jkd-toolkit'), ''];
  for (const block of blocks) {
    lines.push(block.label, '-'.repeat(block.label.length));
    const width = block.rows.reduce((max, r) => Math.max(max, r.label.length), 0);
    for (const row of block.rows) {
      lines.push(`${row.label.padEnd(width)}  ${row.value}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

export default function InfoPage() {
  const { data, loading, error, refetch } = useInfo();
  const { availableModules } = useAppStore();
  const themeBaseName = useAppStore((s) => s.themeBaseName);
  const [copied, setCopied] = useState(false);

  // Diagnostics is Pro-only - the CTA appears solely when the module is present.
  const hasDiagnostics = availableModules.diagnostics === true;

  // Installation parts. A bundled build (License module present) is past the
  // freemium funnel, so it normally never mentions JKD Theme Companion - only the theme
  // + Pro. BUT if JKD Theme Companion is genuinely active (its bridge module loaded), we
  // show it truthfully even there: a customer who somehow runs Lite alongside a
  // bundled build should see the real installed state, not a hidden one.
  const hasLicenseModule = availableModules.license === true;
  const liteActive = availableModules.lite_bridge === true;
  const liteState: PartState =
    liteActive
      ? 'active'
      : window.__JKD_TOOLKIT__?.lite?.state === 'installed'
      ? 'installed'
      : 'missing';
  const proState: PartState =
    availableModules.pro_bridge === true
      ? 'active'
      : window.__JKD_TOOLKIT__?.companion?.state === 'installed'
      ? 'installed'
      : 'missing';
  const themeLabel = themeBaseName
    ? sprintf(/* translators: %s: theme name */ __('%s Theme', 'jkd-toolkit'), themeBaseName)
    : __('Theme', 'jkd-toolkit');
  const proLabel = themeBaseName
    ? sprintf(/* translators: %s: theme name */ __('%s Pro', 'jkd-toolkit'), themeBaseName)
    : __('Pro Plugin', 'jkd-toolkit');

  const handleCopy = async () => {
    if (!data) return;
    if (await copyToClipboard(buildReport(data.blocks))) {
      setCopied(true);
      jkdToast({ type: 'success', message: __('System info copied to clipboard.', 'jkd-toolkit') });
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      jkdToast({ type: 'error', message: __('Could not copy to clipboard.', 'jkd-toolkit') });
    }
  };

  return (
    <TooltipProvider delayDuration={100}>
    <div className="@container/page space-y-6">
      <PageHeader
        title={__('System Info', 'jkd-toolkit')}
        description={__('Your server details and limits. Copy them into a support message when you need help.', 'jkd-toolkit')}
      />

      {loading && (
        <Card className="max-w-card-action">
          <CardContent className="space-y-3 py-6">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      )}

      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <div className="grid max-w-card-action grid-cols-1 gap-4">
          {/* Installation parts - button pills, only the relevant set. */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers size={16} className="text-muted-foreground" aria-hidden />
                {__('Installation', 'jkd-toolkit')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <StatusPill label={themeLabel} state="active" />
                {(!hasLicenseModule || liteActive) && (
                  <StatusPill label={__('JKD Theme Companion', 'jkd-toolkit')} state={liteState} />
                )}
                <StatusPill label={proLabel} state={proState} />
              </div>
            </CardContent>
          </Card>

          {/* Logs - summary of the toolkit log file + detail modal + download. */}
          <LogsCard />

          {/* Environment - one card, every server block merged under it. */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server size={16} className="text-muted-foreground" aria-hidden />
                {__('Environment', 'jkd-toolkit')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {data.blocks.map((block) => (
                <div key={block.id}>
                  {data.blocks.length > 1 && (
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {block.label}
                    </p>
                  )}
                  {block.rows.map((row, idx) => (
                    <Row key={`${block.id}-${idx}`} row={row} />
                  ))}
                </div>
              ))}

              {/* Actions live with the Environment data they act on. */}
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" onClick={handleCopy}>
                  {copied ? <Check className="text-emerald-600" /> : <Copy />}
                  {copied ? __('Copied', 'jkd-toolkit') : __('Copy system info', 'jkd-toolkit')}
                </Button>
                {hasDiagnostics && (
                  <Button asChild variant="secondary">
                    <Link to="/tools?tab=diagnostics">
                      <Stethoscope />
                      {__('Run diagnostics', 'jkd-toolkit')}
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
    </TooltipProvider>
  );
}
