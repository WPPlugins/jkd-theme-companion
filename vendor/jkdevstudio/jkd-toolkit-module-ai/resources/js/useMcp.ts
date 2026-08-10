import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { __ } from '@wordpress/i18n';
import { apiFetchData } from '@/api/client';

export type McpToolOp = 'read' | 'write' | 'action';

/** Coarse grouping key. The card owns the wording so it can be translated. */
export type McpToolDomain = 'design' | 'setup' | 'maintenance' | 'info';

/** What makes a tool worth a second thought before turning it on. */
export type McpToolWarning = 'deletes' | 'installs' | 'overwrites';

export interface McpTool {
  id: string;
  label: string;
  domain: McpToolDomain;
  /** Operation kind: read | write | action. */
  op: McpToolOp;
  /** Set when the tool needs a deliberate yes - it also defaults OFF. */
  warn: McpToolWarning | null;
  enabled: boolean;
  registered: boolean;
  /** Belongs to the Pro-only ability surface. */
  pro: boolean;
  /** Pro tool when unlicensed: padlocked + disabled, never exposed. */
  locked: boolean;
}

export interface McpAppPassword {
  name: string;
  created: number;
}

/** One recorded tool call, newest first in `McpStatus.audit`. */
export interface McpAuditEntry {
  tool: string;
  status: 'success' | 'error' | 'blocked';
  /** Which surface it came in on: the MCP server or the abilities REST route. */
  surface: 'mcp' | 'rest';
  detail: string | null;
  user: string;
  /** Unix timestamp, UTC. */
  time: number;
}

export interface McpStatus {
  /** The MCP adapter (wordpress/mcp-adapter) is available. */
  mcp_supported: boolean;
  /** Master kill-switch state. */
  mcp_enabled: boolean;
  server_url: string;
  /** Which adapter is in effect: bundled (Composer), an external plugin, or none. */
  adapter_source: 'bundled' | 'plugin' | 'none';
  /** Admin URL to the Application Passwords section of the user profile. */
  app_password_url: string;
  tools: McpTool[];
  ip_allowlist: string[];
  user: { login: string; app_passwords: McpAppPassword[] };
  /** Recent tool calls, newest first. Capped server-side. */
  audit: McpAuditEntry[];
}

export interface McpSettingsInput {
  enabled?: boolean;
  tools?: Record<string, boolean>;
  ip_allowlist?: string[];
}

const STATUS_KEY = ['mcp-status'] as const;

/** MCP server status: adapter presence, master toggle, tools, IP allowlist, user. */
export function useMcpStatus() {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => apiFetchData<McpStatus>('ai/mcp/status', undefined, __('Failed to load MCP status.', 'jkd-toolkit')),
    staleTime: 60 * 1000,
  });
}

/** Persist MCP hardening settings; the endpoint returns the fresh status. */
export function useSaveMcpSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: McpSettingsInput) =>
      apiFetchData<McpStatus>(
        'ai/mcp/settings',
        { method: 'POST', body: JSON.stringify(input) },
        __('Failed to save MCP settings.', 'jkd-toolkit'),
      ),
    onSuccess: (status) => qc.setQueryData(STATUS_KEY, status),
  });
}

/** Empty the activity log; the endpoint returns the fresh status. */
export function useClearMcpAudit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetchData<McpStatus>(
        'ai/mcp/audit/clear',
        { method: 'POST' },
        __('Failed to clear the activity log.', 'jkd-toolkit'),
      ),
    onSuccess: (status) => qc.setQueryData(STATUS_KEY, status),
  });
}

/** Self-check that the MCP server is reachable + exposing tools. */
export function useTestMcp() {
  return useMutation({
    mutationFn: () =>
      apiFetchData<{ ok: boolean; tools_count: number; server_url: string; message: string }>(
        'ai/mcp/test',
        { method: 'POST' },
        __('MCP test failed.', 'jkd-toolkit'),
      ),
  });
}

// ---------------------------------------------------------------------------
// Design-preview overrides (no network) - shares the ?ai_preview= param.
//   mcp-no-adapter | mcp-disabled | mcp-ready (+ AI modes map to a ready MCP)
// ---------------------------------------------------------------------------

const PREVIEW_TOOLS: McpTool[] = [
  { id: 'jkd-toolkit/theme-options-get', label: 'Get theme options', domain: 'design', op: 'read', warn: null, enabled: false, registered: false, pro: true, locked: true },
  { id: 'jkd-toolkit/theme-options-save', label: 'Save theme options', domain: 'design', op: 'write', warn: null, enabled: false, registered: false, pro: true, locked: true },
  { id: 'jkd-toolkit/customizer-get', label: 'Get customizer settings', domain: 'design', op: 'read', warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/customizer-save', label: 'Save customizer settings', domain: 'design', op: 'write', warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/fonts-remove', label: 'Remove a font', domain: 'design', op: 'action', warn: 'deletes', enabled: false, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/integrations-list', label: 'List integrations', domain: 'setup', op: 'read', warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/integrations-install', label: 'Install an integration', domain: 'setup', op: 'action', warn: 'installs', enabled: false, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/integrations-remove', label: 'Remove an integration', domain: 'setup', op: 'action', warn: 'deletes', enabled: false, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/backup-export', label: 'Export settings', domain: 'maintenance', op: 'read', warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/get-status', label: 'Get site status', domain: 'info', op: 'read', warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: 'jkd-toolkit/license-status', label: 'License status', domain: 'info', op: 'read', warn: null, enabled: false, registered: false, pro: true, locked: true },
];

/**
 * A believable session for design review: one assistant working through a setup,
 * hitting a tool that is turned off, and a provider failure in the middle. Covers
 * all three statuses, both surfaces, two users, a long tool id and a long failure
 * message, because those are what break the row layout.
 *
 * Timestamps descend from a fixed point - the list is newest-first and the code
 * must not depend on the clock.
 */
const PREVIEW_AUDIT: McpAuditEntry[] = [
  { tool: 'jkd-toolkit/theme-options-save', status: 'success', surface: 'mcp', detail: null, user: 'admin', time: 1781004900 },
  { tool: 'jkd-toolkit/custom-field-groups-list', status: 'success', surface: 'mcp', detail: null, user: 'admin', time: 1781004720 },
  { tool: 'jkd-toolkit/backup-import', status: 'blocked', surface: 'rest', detail: 'jkd_toolkit_tool_off', user: 'admin', time: 1781004510 },
  { tool: 'jkd-toolkit/fonts-add', status: 'error', surface: 'mcp', detail: 'Could not reach the font provider after three attempts', user: 'admin', time: 1781004300 },
  { tool: 'jkd-toolkit/style-kits-apply', status: 'success', surface: 'mcp', detail: null, user: 'admin', time: 1781003940 },
  { tool: 'jkd-toolkit/customizer-save', status: 'success', surface: 'mcp', detail: null, user: 'admin', time: 1781003700 },
  { tool: 'jkd-toolkit/customizer-get', status: 'success', surface: 'mcp', detail: null, user: 'admin', time: 1781003580 },
  { tool: 'jkd-toolkit/fonts-remove', status: 'blocked', surface: 'mcp', detail: 'jkd_toolkit_tool_off', user: 'admin', time: 1781003100 },
  { tool: 'jkd-toolkit/integrations-toggle', status: 'success', surface: 'mcp', detail: null, user: 'editor-anna', time: 1781002500 },
  { tool: 'jkd-toolkit/integrations-list', status: 'success', surface: 'rest', detail: null, user: 'editor-anna', time: 1781002380 },
  { tool: 'jkd-toolkit/diagnostics-run', status: 'success', surface: 'mcp', detail: null, user: 'admin', time: 1781001600 },
  { tool: 'jkd-toolkit/get-status', status: 'success', surface: 'rest', detail: null, user: 'admin', time: 1781001000 },
];

function previewStatus(enabled: boolean, supported = true): McpStatus {
  return {
    mcp_supported: supported,
    mcp_enabled: enabled,
    server_url: 'https://example.com/wp-json/jkd-toolkit/mcp',
    adapter_source: supported ? 'bundled' : 'none',
    app_password_url: 'https://example.com/wp-admin/profile.php#application-passwords-section',
    tools: PREVIEW_TOOLS,
    ip_allowlist: enabled ? ['203.0.113.10', '10.0.0.0/8'] : [],
    user: {
      login: 'admin',
      app_passwords: [{ name: 'Claude Desktop', created: 1781000000 }],
    },
    audit: enabled ? PREVIEW_AUDIT : [],
  };
}

export function useMcpPreview(): McpStatus | null {
  const [params] = useSearchParams();
  const mode = params.get('ai_preview');
  if (!mode) return null;

  switch (mode) {
    case 'mcp-no-adapter':
    case 'no-client':
      return previewStatus(true, false);
    case 'mcp-disabled':
    case 'mcp-off':
      return previewStatus(false);
    default:
      // AI-focused modes (no-credentials, ready, ...) - MCP is independent, ready.
      return previewStatus(true);
  }
}
