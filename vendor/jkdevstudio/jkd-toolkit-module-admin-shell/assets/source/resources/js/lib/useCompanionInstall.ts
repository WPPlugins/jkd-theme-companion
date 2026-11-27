import { useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { Download, PackagePlus, Upload, type LucideIcon } from 'lucide-react';
import { apiFetch } from '@/api/client';
import { jkdToast } from '@/lib/toast';
import { proName } from '@/lib/proName';
import type { ApiResponse } from '@/types/api';

/**
 * Shared Companion-plugin install/activate action - the SINGLE source for every
 * surface that mirrors the install/activate flow (the dashboard banner, the
 * gated placeholder screen, the setup-checklist row). All of them must trigger
 * the exact same REST call and reload, so the logic lives here once.
 *
 * The `companion` payload is seeded by the License module ONLY when the license
 * is active, so its presence is the "an action is offered" signal:
 *   - state 'missing'   -> Install  (Hub signed-zip download + install + activate)
 *   - state 'installed' -> Activate (already on disk, just activate)
 *   - state 'active'    -> nothing to do (`canAct` false)
 *
 * On success the page reloads so the now-active Companion re-seeds the whole
 * bootstrap (edition, modules, payloads).
 */
export function useCompanionInstall(): {
  state: 'active' | 'installed' | 'missing' | undefined;
  installing: boolean;
  manual: boolean;
  canAct: boolean;
  busy: boolean;
  label: string;
  Icon: LucideIcon;
  run: () => Promise<void>;
} {
  const companion = window.__JKD_TOOLKIT__?.companion;
  const state = companion?.state;
  const [busy, setBusy] = useState(false);

  const pro = proName();
  const installing = state === 'missing';
  // Hub does not serve the zip to this licence (Envato Regular), so a one-click
  // install can only fail: send the user to the upload screen instead.
  const manual = installing && companion?.manual === true && Boolean(companion.upload_url);
  const canAct = state === 'missing' || state === 'installed';
  const Icon: LucideIcon = installing ? (manual ? Upload : Download) : PackagePlus;
  const label = manual
    ? sprintf(/* translators: %s: Pro plugin name */ __('Upload %s', 'jkd-toolkit'), pro)
    : installing
      ? sprintf(/* translators: %s: Pro plugin name */ __('Install %s', 'jkd-toolkit'), pro)
      : sprintf(/* translators: %s: Pro plugin name */ __('Activate %s', 'jkd-toolkit'), pro);

  const run = async (): Promise<void> => {
    if (!canAct) {
      return;
    }
    if (manual) {
      window.location.assign(companion!.upload_url!);
      return;
    }
    setBusy(true);
    try {
      const endpoint = installing ? 'companion/install' : 'companion/activate';
      const res = await apiFetch<ApiResponse<{ state: string }>>(endpoint, { method: 'POST' });
      if (!res.success) {
        throw new Error(res.message || 'failed');
      }
      jkdToast({
        type: 'success',
        message: installing
          ? sprintf(/* translators: %s: Pro plugin name */ __('%s installed and activated.', 'jkd-toolkit'), pro)
          : sprintf(/* translators: %s: Pro plugin name */ __('%s activated.', 'jkd-toolkit'), pro),
      });
      // Reload so the now-active Companion re-seeds edition/modules/payloads.
      setTimeout(() => window.location.reload(), 600);
    } catch (e) {
      // The server says why (Hub refusal, filesystem, activation error); the
      // fallback only covers a response with no message at all.
      const detail = e instanceof Error && e.message && e.message !== 'failed' ? e.message : '';
      jkdToast({
        type: 'error',
        message: detail || (installing
          ? sprintf(/* translators: %s: Pro plugin name */ __('Could not install %s.', 'jkd-toolkit'), pro)
          : sprintf(/* translators: %s: Pro plugin name */ __('Could not activate %s.', 'jkd-toolkit'), pro)),
      });
      setBusy(false);
    }
  };

  return { state, installing, manual, canAct, busy, label, Icon, run };
}
