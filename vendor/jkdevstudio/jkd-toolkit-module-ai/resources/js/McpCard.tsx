import { useState, useEffect, useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import { Loader2, Check, ServerCog, ChevronRight, KeyRound, Trash2, TriangleAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { CopyButton } from '@/components/ui/copy-button';
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion';
import { jkdToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { useProLock } from '@/components/access/useProLock';
import { ProChip } from '@/components/access/ProChip';
import {
  useMcpStatus,
  useSaveMcpSettings,
  useTestMcp,
  useClearMcpAudit,
  useMcpPreview,
  type McpStatus,
  type McpTool,
  type McpToolDomain,
  type McpToolWarning,
  type McpAuditEntry,
} from './useMcp';

/**
 * Fixed group order. Reads top to bottom the way someone thinks about their site:
 * how it looks, what is installed on it, keeping it running, then plain facts.
 */
const DOMAIN_ORDER: McpToolDomain[] = ['design', 'setup', 'maintenance', 'info'];

const DOMAIN_LABELS: Record<McpToolDomain, string> = {
  design: __('Design and content', 'jkd-toolkit'),
  setup: __('Plugins and setup', 'jkd-toolkit'),
  maintenance: __('Maintenance', 'jkd-toolkit'),
  info: __('Site info', 'jkd-toolkit'),
};

const WARNING_LABELS: Record<McpToolWarning, string> = {
  deletes: __('deletes things', 'jkd-toolkit'),
  installs: __('installs plugin code', 'jkd-toolkit'),
  overwrites: __('overwrites your settings', 'jkd-toolkit'),
};

/** One short line per group - what it covers, not a roll call of every tool. */
const DOMAIN_DESCRIPTIONS: Record<McpToolDomain, string> = {
  design: __('Theme options, customizer, fonts, style kits and block settings.', 'jkd-toolkit'),
  setup: __('Integrations and child themes.', 'jkd-toolkit'),
  maintenance: __('Updates, backups, diagnostics and caches.', 'jkd-toolkit'),
  info: __('License, changelog, announcements and notifications.', 'jkd-toolkit'),
};

/**
 * Group tools into the four fixed buckets, dropping empty ones and pushing
 * fully-locked (Pro-unlicensed) groups last so usable ones read first.
 */
function groupToolsByDomain(tools: McpTool[]): Array<[McpToolDomain, McpTool[]]> {
  return DOMAIN_ORDER.map((d): [McpToolDomain, McpTool[]] => [d, tools.filter((t) => t.domain === d)])
    .filter(([, list]) => list.length > 0)
    .sort((a, b) => Number(a[1].every((t) => t.locked)) - Number(b[1].every((t) => t.locked)));
}

/**
 * One notice under the whole list instead of a tooltip beside every switch:
 * names the actions that stay off until someone deliberately turns them on.
 */
function RiskNotice({ tools }: { tools: McpTool[] }) {
  const risky = tools.filter((t) => t.warn && !t.locked);
  if (risky.length === 0) return null;

  return (
    <Alert variant="warning" icon={TriangleAlert}>
      <p>
        {__('These stay off until you turn them on, even with Change enabled:', 'jkd-toolkit')}{' '}
        {risky.map((t, i) => (
          <span key={t.id}>
            {i > 0 && ', '}
            {t.label} ({WARNING_LABELS[t.warn!]})
          </span>
        ))}
      </p>
    </Alert>
  );
}

/** Coarse permission buckets. `action` tools change things, so they ride with write. */
const OP_BUCKETS = ['read', 'write'] as const;
type OpBucket = (typeof OP_BUCKETS)[number];

const BUCKET_LABELS: Record<OpBucket, string> = {
  read: __('Read', 'jkd-toolkit'),
  write: __('Change', 'jkd-toolkit'),
};

function bucketOf(tool: McpTool): OpBucket {
  return tool.op === 'read' ? 'read' : 'write';
}

/**
 * One switch for every tool in a group that shares an operation kind. Off means
 * off for all of them; on turns the whole bucket on, warnings included - which
 * is exactly the deliberate yes those tools were waiting for.
 */
function BucketToggle({
  bucket,
  tools,
  values,
  onChange,
  disabled,
}: {
  bucket: OpBucket;
  tools: McpTool[];
  values: Record<string, boolean>;
  onChange: (next: Record<string, boolean>) => void;
  disabled: boolean;
}) {
  const usable = tools.filter((t) => !t.locked && t.registered);
  const on = usable.filter((t) => values[t.id] ?? t.enabled);
  const allOn = usable.length > 0 && on.length === usable.length;

  if (tools.length === 0) return null;

  return (
    <div className="flex w-20 flex-col items-center gap-1.5">
      <span className="text-sm font-medium text-muted-foreground">{BUCKET_LABELS[bucket]}</span>
      <Switch
        checked={allOn}
        onCheckedChange={(c) => onChange(Object.fromEntries(usable.map((t) => [t.id, c])))}
        disabled={disabled || usable.length === 0}
        aria-label={`${BUCKET_LABELS[bucket]} - ${tools.length}`}
      />
    </div>
  );
}

const AUDIT_STATUS_LABELS: Record<McpAuditEntry['status'], string> = {
  success: __('Done', 'jkd-toolkit'),
  blocked: __('Blocked', 'jkd-toolkit'),
  error: __('Failed', 'jkd-toolkit'),
};

/** Unix seconds to the site's own date + time format. */
function formatTime(unix: number): string {
  if (!unix) return '';
  return new Date(unix * 1000).toLocaleString();
}

function parseIps(text: string): string[] {
  return text
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Small numbered badge for the connect-your-client steps. */
function StepNumber({ n }: { n: number }) {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
      {n}
    </span>
  );
}

/**
 * MCP card - provider-INDEPENDENT server hardening: master kill-switch, per-tool
 * allowlist, IP allowlist, the connected user + their Application Passwords, and
 * a self-test. Renders on adapter presence alone (no AI provider required).
 */
export function McpCard() {
  const preview = useMcpPreview();
  const { data: realStatus, isLoading: realLoading } = useMcpStatus();
  const save = useSaveMcpSettings();
  const test = useTestMcp();
  const clearAudit = useClearMcpAudit();
  // The IP allowlist is a Pro-only hardening control; everything else in the MCP
  // card works unlicensed. Locked = not a licensed Pro build.
  const { shouldLock: ipLocked } = useProLock();

  const status: McpStatus | undefined = preview ?? realStatus;
  const isLoading = preview ? false : realLoading;

  const [enabled, setEnabled] = useState(false);
  const [tools, setTools] = useState<Record<string, boolean>>({});
  const [ipText, setIpText] = useState('');
  // Both lists are collapsed by default - they are long and secondary. In a
  // design preview they start open, since looking at them is the whole reason
  // for loading one.
  const [toolsOpen, setToolsOpen] = useState(!!preview);
  const [auditOpen, setAuditOpen] = useState(!!preview);

  useEffect(() => {
    if (!status) return;
    setEnabled(status.mcp_enabled);
    setTools(Object.fromEntries(status.tools.map((t) => [t.id, t.enabled])));
    setIpText(status.ip_allowlist.join('\n'));
  }, [status]);

  const dirty = useMemo(() => {
    if (!status) return false;
    if (enabled !== status.mcp_enabled) return true;
    if (parseIps(ipText).join(',') !== status.ip_allowlist.join(',')) return true;
    return status.tools.some((t) => (tools[t.id] ?? t.enabled) !== t.enabled);
  }, [status, enabled, tools, ipText]);

  if (isLoading) {
    return (
      <Card className="max-w-card-action">
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!status) return null;

  const onSave = () =>
    save.mutate(
      { enabled, tools, ip_allowlist: parseIps(ipText) },
      {
        onSuccess: () => jkdToast({ type: 'success', message: __('MCP settings saved.', 'jkd-toolkit') }),
        onError: (e) => jkdToast({ type: 'error', message: (e as Error).message }),
      },
    );

  const onTest = () =>
    test.mutate(undefined, {
      onSuccess: (r) =>
        jkdToast({
          type: r.ok ? 'success' : 'warning',
          message: r.message || (r.ok ? __('MCP server is active.', 'jkd-toolkit') : __('No tools are turned on.', 'jkd-toolkit')),
        }),
      onError: (e) => jkdToast({ type: 'error', message: (e as Error).message }),
    });

  // mcpServers config block for the user's AI client. The remote bridge
  // (@automattic/mcp-wordpress-remote) connects to our endpoint with the
  // current user's login + an Application Password they create.
  const mcpServerKey =
    (window.__JKD_TOOLKIT__?.theme_base_name || 'jkd-toolkit')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-+|-+$)/g, '') || 'jkd-toolkit';

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        [mcpServerKey]: {
          command: 'npx',
          args: ['-y', '@automattic/mcp-wordpress-remote@latest'],
          env: {
            WP_API_URL: status.server_url,
            WP_API_USERNAME: status.user.login || 'your-username',
            WP_API_PASSWORD: 'your-application-password',
          },
        },
      },
    },
    null,
    2,
  );

  // Common AI-client config locations (quick reference).
  const clientPaths: Array<{ name: string; path: string }> = [
    { name: __('Claude Code', 'jkd-toolkit'), path: '.mcp.json' },
    { name: __('Claude Desktop', 'jkd-toolkit'), path: 'claude_desktop_config.json' },
    { name: __('Cursor', 'jkd-toolkit'), path: '.cursor/mcp.json' },
    { name: __('VS Code', 'jkd-toolkit'), path: '.vscode/mcp.json' },
  ];

  return (
    <Card className="max-w-card-action">
      <CardHeader>
        <CardTitle>{__('MCP', 'jkd-toolkit')}</CardTitle>
        <CardDescription>
          {__('Let AI assistants like Claude or ChatGPT work with your site. Works on its own, no AI provider needed.', 'jkd-toolkit')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* The server needs WordPress 6.9 for its own tools API. Nothing to
            download - the rest of the toolkit works either way, this one card
            just waits for the update. */}
        {!status.mcp_supported && (
          <Alert variant="warning">
            <p className="text-sm">
              {__('This needs WordPress 6.9 or newer. Update WordPress and these settings will start working.', 'jkd-toolkit')}
            </p>
          </Alert>
        )}

        {/* Master kill-switch */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="mcp-enabled" className="text-sm font-medium">{__('Enable MCP server', 'jkd-toolkit')}</Label>
            <span className="text-sm text-muted-foreground">
              {__('When off, no AI assistant can reach your site.', 'jkd-toolkit')}
            </span>
          </div>
          <Switch
            id="mcp-enabled"
            checked={enabled}
            onCheckedChange={setEnabled}
            disabled={!status.mcp_supported || !!preview}
          />
        </div>

        {/* Server URL - a read-only field plus the icon-only copy control. */}
        {status.server_url && (
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={status.server_url}
              aria-label={__('MCP server URL', 'jkd-toolkit')}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 font-mono"
            />
            <CopyButton
              value={status.server_url}
              label={__('Copy server URL', 'jkd-toolkit')}
              size="icon"
            />
          </div>
        )}

        {status.adapter_source === 'plugin' && (
          <p className="-mt-3 text-sm text-muted-foreground">
            {__('Served by the active WP MCP Adapter plugin.', 'jkd-toolkit')}
          </p>
        )}

        {/* Access by group - two switches per group (read / change) instead of a
            toggle per tool. The tool SET is unchanged; only the controls are
            coarser, because thirty-two switches is a list nobody reads. */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setToolsOpen((o) => !o)}
            aria-expanded={toolsOpen}
            className="flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <ChevronRight
              size={16}
              className={cn('mt-0.5 shrink-0 text-muted-foreground transition-transform duration-200', toolsOpen && 'rotate-90')}
              aria-hidden
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">
                {__('What AI can do here', 'jkd-toolkit')}
                <span className="ml-1.5 font-normal text-muted-foreground">({status.tools.length})</span>
              </span>
              <span className="text-sm text-muted-foreground">
                {__('Reading is safe. Changing is not - keep it off where you want the last word.', 'jkd-toolkit')}
              </span>
            </span>
          </button>
          {toolsOpen && (
            <div className="overflow-hidden rounded-lg border border-border">
              {groupToolsByDomain(status.tools).map(([domain, groupTools], gi) => (
                <div key={domain} className={cn('px-3 py-3', gi > 0 && 'border-t border-border')}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="flex items-center gap-1.5">
                        <span className="text-sm font-medium text-foreground">{DOMAIN_LABELS[domain]}</span>
                        {groupTools.every((t) => t.locked) && <ProChip />}
                      </span>
                      <p className="text-sm text-muted-foreground">{DOMAIN_DESCRIPTIONS[domain]}</p>
                    </div>
                    <div className="flex shrink-0 items-start gap-5">
                      {OP_BUCKETS.map((bucket) => (
                        <BucketToggle
                          key={bucket}
                          bucket={bucket}
                          tools={groupTools.filter((t) => bucketOf(t) === bucket)}
                          values={tools}
                          onChange={(next) => setTools((prev) => ({ ...prev, ...next }))}
                          disabled={!enabled || !!preview}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {toolsOpen && <RiskNotice tools={status.tools} />}
        </div>

        {/* Activity - what assistants actually did, newest first. Collapsed by
            default; the count in the trigger is the reason to open it. */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setAuditOpen((o) => !o)}
            aria-expanded={auditOpen}
            className="flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <ChevronRight
              size={16}
              className={cn('mt-0.5 shrink-0 text-muted-foreground transition-transform duration-200', auditOpen && 'rotate-90')}
              aria-hidden
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">
                {__('Recent activity', 'jkd-toolkit')}
                {status.audit.length > 0 && (
                  <span className="ml-1.5 font-normal text-muted-foreground">({status.audit.length})</span>
                )}
              </span>
              <span className="text-sm text-muted-foreground">
                {__('What assistants have done here, newest first.', 'jkd-toolkit')}
              </span>
            </span>
          </button>
          {auditOpen && (
            status.audit.length === 0 ? (
              <p className="rounded-lg border border-border px-3 py-4 text-sm text-muted-foreground">
                {__('Nothing so far. Anything an assistant does will show up here.', 'jkd-toolkit')}
              </p>
            ) : (
              <div className="space-y-2">
                <div className="overflow-hidden rounded-lg border border-border py-1">
                  {status.audit.map((e, i) => (
                    <div key={`${e.time}-${e.tool}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <code className="truncate text-xs text-foreground">{e.tool}</code>
                        <span className="truncate text-sm text-muted-foreground">
                          {e.user}
                          {e.detail ? ` - ${e.detail}` : ''}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-sm text-muted-foreground">{formatTime(e.time)}</span>
                        <Badge
                          variant={e.status === 'success' ? 'success' : 'error'}
                          size="sm"
                        >
                          {AUDIT_STATUS_LABELS[e.status]}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => clearAudit.mutate()}
                  disabled={clearAudit.isPending || !!preview}
                >
                  {clearAudit.isPending
                    ? <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    : <Trash2 className="size-3.5" aria-hidden />}
                  {__('Clear', 'jkd-toolkit')}
                </Button>
              </div>
            )
          )}
        </div>

        {/* IP allowlist - Pro-only hardening control. */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="mcp-ips">{__('IP allowlist', 'jkd-toolkit')}</Label>
            {ipLocked && <ProChip />}
          </div>
          <Textarea
            id="mcp-ips"
            value={ipText}
            onChange={(e) => setIpText(e.target.value)}
            placeholder={__('One IP address or range per line. Leave empty to allow any address.', 'jkd-toolkit')}
            rows={3}
            disabled={!enabled || !!preview || ipLocked}
          />
          <p className="text-sm text-muted-foreground">
            {ipLocked
              ? __('Limiting access to specific IP addresses is a Pro feature. Upgrade to Pro to turn it on.', 'jkd-toolkit')
              : __('When set, only these addresses can connect, on top of the admin login requirement.', 'jkd-toolkit')}
          </p>
        </div>

        {/* Connect your AI client - collapsible walkthrough (collapsed by default
            so the card stays compact; the details live inside). */}
        <Accordion type="single" collapsible className="border-t border-border">
          <AccordionItem value="connect" className="border-0">
            <AccordionTrigger>{__('Connect your AI assistant', 'jkd-toolkit')}</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">

          {/* Step 1 - Application Password */}
          <div className="flex gap-3">
            <StepNumber n={1} />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm text-foreground">
                {__('Create an Application Password for your account.', 'jkd-toolkit')}
              </p>
              {status.user.app_passwords.length > 0 && (
                <ul className="space-y-1">
                  {status.user.app_passwords.map((p, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="size-4 text-emerald-600" aria-hidden />
                      <span className="text-foreground">{p.name || __('(unnamed)', 'jkd-toolkit')}</span>
                    </li>
                  ))}
                </ul>
              )}
              {status.app_password_url && (
                <Button variant="secondary" size="sm" asChild>
                  <a href={status.app_password_url} target="_blank" rel="noopener noreferrer">
                    <KeyRound className="size-3.5" aria-hidden />
                    {__('Open Application Passwords', 'jkd-toolkit')}
                  </a>
                </Button>
              )}
            </div>
          </div>

          {/* Step 2 - client config */}
          <div className="flex gap-3">
            <StepNumber n={2} />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm text-foreground">
                {__('Add this to your AI assistant config file:', 'jkd-toolkit')}
              </p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1">
                {clientPaths.map((c) => (
                  <li key={c.name} className="text-sm text-muted-foreground">
                    <span className="text-foreground">{c.name}</span>{' '}
                    <code className="text-xs">{c.path}</code>
                  </li>
                ))}
              </ul>
              {/* Honest limit: the connection runs through a small local bridge,
                  not a paste-the-URL remote connector. Web assistants that only
                  take a URL cannot reach the site yet. */}
              <p className="text-sm text-muted-foreground">
                {__('This works with assistants that run on your own computer. Ones that live in a browser and only ask for a link cannot reach your site.', 'jkd-toolkit')}
              </p>
              <div className="relative">
                <CopyButton
                  value={mcpConfigJson}
                  label={__('Copy config', 'jkd-toolkit')}
                  className="absolute right-2 top-2 z-10"
                />
                <pre className="overflow-x-auto rounded-lg border border-border bg-muted/50 p-3 pr-20 font-mono text-xs leading-relaxed text-foreground">
{mcpConfigJson}
                </pre>
              </div>
            </div>
          </div>

          {/* Step 3 - swap in the password */}
          <div className="flex gap-3">
            <StepNumber n={3} />
            <p className="min-w-0 flex-1 text-sm text-foreground">
              {__('Replace "your-application-password" with the password from step 1.', 'jkd-toolkit')}
            </p>
          </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Actions - pulled up so the collapsed "Connect your AI client"
            accordion trigger's padding doesn't add a wide gap above the buttons. */}
        <div className="flex items-center gap-2 -mt-2">
          <Button onClick={onSave} disabled={!dirty || save.isPending || !!preview}>
            {save.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {__('Saving...', 'jkd-toolkit')}
              </>
            ) : (
              __('Save', 'jkd-toolkit')
            )}
          </Button>
          <Button
            variant="secondary"
            onClick={onTest}
            disabled={!status.mcp_supported || !enabled || test.isPending || !!preview}
          >
            {test.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ServerCog className="size-4" aria-hidden />
            )}
            {__('Test MCP', 'jkd-toolkit')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
