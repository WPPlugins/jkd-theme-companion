import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Crown, Eye, EyeOff, Lock, Download, PackagePlus, ExternalLink } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { useAppStore } from '@/store/appStore';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { useProLock } from '@/components/access/useProLock';
import { useFontsProviders, useConfigureProvider, useTestProvider } from './useFonts';
import type { FontProvider } from './useFonts';
import { ProviderIcon } from './ProviderIcon';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { inputBaseClass, inputBorderClass } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Field, FieldDescription } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { jkdToast } from '@/lib/toast';
import { cn } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Per-provider field metadata
// ---------------------------------------------------------------------------

type FieldMeta = { label: string; placeholder?: string; help?: string };

function getFieldMeta(key: string): FieldMeta {
  const map: Record<string, FieldMeta> = {
    api_key: {
      label:       __('API key', 'jkd-toolkit'),
      placeholder: __('Paste API key...', 'jkd-toolkit'),
      help:        __('Saved securely on your site. It is never shown again after you save it.', 'jkd-toolkit'),
    },
    project_id: {
      label:       __('Kit ID', 'jkd-toolkit'),
      placeholder: __('e.g. abc1xyz', 'jkd-toolkit'),
      help:        __('Found in your Adobe Fonts (Typekit) project dashboard.', 'jkd-toolkit'),
    },
  };
  return map[key] ?? { label: key };
}

function fieldMeta(key: string) {
  return getFieldMeta(key);
}

// One-line description shown on EVERY provider card (above the credential entry
// / locked block), so no card is a bare title. Keyed by provider slug.
function providerDescription(slug: string): string | null {
  const map: Record<string, string> = {
    system: __('Fonts already installed on your visitors\' devices. Nothing to download, no speed cost.', 'jkd-toolkit'),
    google: __('The largest free font library. The built-in set works right away; the full live library needs an API key.', 'jkd-toolkit'),
    typekit: __('Use premium fonts from your Adobe Fonts (Typekit) kits.', 'jkd-toolkit'),
    custom: __('Upload your own font files (woff2, woff, ttf) and store them on your site.', 'jkd-toolkit'),
    wordpress: __('Fonts added through the WordPress Font Library. Available across your site.', 'jkd-toolkit'),
  };
  return map[slug] ?? null;
}

// ---------------------------------------------------------------------------
// Status badge - reflects the real connection state per provider.
//   - Google: works via the local cache without a key ("Local version"); once a
//     full API key is supplied it reads "Active".
//   - Auth providers (Typekit, ...): gray "Not connected" until configured,
//     then "Connected".
//   - Plain no-auth providers (System / Custom / WordPress): no badge.
// ---------------------------------------------------------------------------

type VerifyState = 'idle' | 'ok' | 'fail';

function StatusBadge({ provider, verify = 'idle' }: { provider: FontProvider; verify?: VerifyState }) {
  if (provider.slug === 'google') {
    // Google always works via the local catalog; a stored API key promotes it
    // to the full live list ("Active"). A live Verify wins over the stored hint:
    // a failed check drops it back to the self-hosted "Local version".
    const hasKey = !!provider.credentials?.api_key;
    const active = verify === 'ok' || (verify === 'idle' && hasKey);
    return active
      ? <Badge variant="success" size="sm">{__('Active', 'jkd-toolkit')}</Badge>
      : <Badge variant="secondary" size="sm">{__('Local version', 'jkd-toolkit')}</Badge>;
  }
  if (provider.needs_auth) {
    // A failed Verify forces the neutral "Not connected" regardless of what was
    // last saved; a passing Verify (or a stored, never-tested config) reads
    // "Connected".
    const connected = verify === 'ok' || (verify === 'idle' && provider.configured);
    return connected
      ? <Badge variant="success" size="sm">{__('Connected', 'jkd-toolkit')}</Badge>
      : <Badge variant="secondary" size="sm">{__('Not connected', 'jkd-toolkit')}</Badge>;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Card skeleton
// ---------------------------------------------------------------------------

function ProviderCardSkeleton() {
  return (
    <Card>
      <CardContent>
        <div className="flex items-start justify-between mb-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-8 w-32 rounded-lg mt-3" />
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Provider card
// ---------------------------------------------------------------------------

interface ProviderCardProps {
  provider: FontProvider;
  /**
   * When true, the credential entry is replaced by a locked "activate license"
   * note. Used for Google: it works locally for free, but the full live library
   * (API key) is gated on an active license.
   */
  credentialsLocked?: boolean;
}

function ProviderCard({ provider, credentialsLocked = false }: ProviderCardProps) {
  const configure = useConfigureProvider();
  const test = useTestProvider();
  // Live connection-check result, reflected in the status badge until the next
  // edit/save: 'fail' drops Google to "Local version" / Typekit to "Not connected".
  const [verify, setVerify] = useState<VerifyState>('idle');
  // The upsell adapts to the current lock reason (marketing / license /
  // companion).
  const { reason, lockHref } = useProLock();
  const companionState = window.__JKD_TOOLKIT__?.companion?.state;
  const isBaseEdition = reason === 'marketing';

  const fieldKeys = Object.keys(provider.credentials);
  const [credentials, setCredentials] = useState<Record<string, string>>(
    Object.fromEntries(fieldKeys.map((k) => [k, '']))
  );
  const [showFor, setShowFor] = useState<Record<string, boolean>>({});

  const dirty = fieldKeys.some((k) => (credentials[k] ?? '').trim() !== '');
  // Whether any credential is actually stored server-side (the saved value is
  // surfaced as a truthy marker in `credentials`). Drives the Verify gate: with
  // nothing saved there is nothing to verify - so Google with no API key can't
  // report a misleading "Connection verified" off its always-on local catalog.
  const hasSavedCreds = fieldKeys.some((k) => !!provider.credentials[k]);

  // Saving validates the credentials live server-side (configure tests the
  // provider and only persists when it works). Feedback is a push toast - a
  // success on a valid key, an error with the failure reason otherwise.
  const handleSave = () => {
    configure.mutate(
      { slug: provider.slug, credentials },
      {
        onSuccess: () => {
          jkdToast({ type: 'success', message: __('Credentials saved.', 'jkd-toolkit') });
          // Clear the local inputs - backend hides secrets server-side.
          setCredentials(Object.fromEntries(fieldKeys.map((k) => [k, ''])));
          // A fresh save supersedes any prior verify verdict.
          setVerify('idle');
        },
        onError: (e) =>
          jkdToast({ type: 'error', message: e instanceof Error ? e.message : __('Could not save credentials. Check the value and try again.', 'jkd-toolkit') }),
      }
    );
  };

  // Verify probes the SAVED connection live (no body - the server tests the
  // stored credentials) and reflects the verdict in the status badge + a toast.
  const handleVerify = () => {
    test.mutate(provider.slug, {
      onSuccess: (res) => {
        if (res?.ok) {
          setVerify('ok');
          jkdToast({ type: 'success', message: __('Connection verified.', 'jkd-toolkit') });
        } else {
          setVerify('fail');
          jkdToast({ type: 'error', message: res?.error || __('Connection failed. Check the credentials and try again.', 'jkd-toolkit') });
        }
      },
      onError: (e) => {
        setVerify('fail');
        jkdToast({ type: 'error', message: e instanceof Error ? e.message : __('Connection failed. Check the credentials and try again.', 'jkd-toolkit') });
      },
    });
  };

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col space-y-4">
        {/* Logo + name on the left, connection-state badge on the right. */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <ProviderIcon slug={provider.slug} />
            <p className="min-w-0 truncate text-sm font-medium text-foreground">{provider.label}</p>
          </div>
          <StatusBadge provider={provider} verify={verify} />
        </div>

        {/* Description on EVERY card. */}
        {providerDescription(provider.slug) && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {providerDescription(provider.slug)}
          </p>
        )}

        {credentialsLocked ? (
          // Two tiers in one card: the local catalog (free) and the full live
          // Google Fonts library via an API key. Pinned to the card bottom so it
          // aligns with the CTAs on sibling provider cards.
          <div className="mt-auto space-y-3 rounded-lg border border-dashed border-border px-3 py-3">
            <div className="flex items-center gap-2">
              {isBaseEdition && (
                <Badge variant="brand" size="sm" className="gap-1">
                  <Crown size={11} aria-hidden />
                  {__('Pro', 'jkd-toolkit')}
                </Badge>
              )}
              <span className="text-sm font-medium text-foreground">{__('Full live library', 'jkd-toolkit')}</span>
            </div>
            {reason === 'marketing' ? (
              <p className="text-sm text-muted-foreground">
                {__('Available in the Pro version.', 'jkd-toolkit')}
              </p>
            ) : reason === 'companion' ? (
              <Button asChild variant="primary" size="sm">
                <Link to={lockHref}>
                  {companionState === 'missing' ? (
                    <Download data-icon="inline-start" aria-hidden />
                  ) : (
                    <PackagePlus data-icon="inline-start" aria-hidden />
                  )}
                  {companionState === 'missing'
                    ? __('Install plugin', 'jkd-toolkit')
                    : __('Activate plugin', 'jkd-toolkit')}
                </Link>
              </Button>
            ) : (
              <Button asChild variant="secondary" size="sm">
                <Link to="/license">
                  <Lock data-icon="inline-start" aria-hidden />
                  {__('Activate license', 'jkd-toolkit')}
                </Link>
              </Button>
            )}
          </div>
        ) : provider.needs_auth ? (
          // Entire credential block (fields + description + actions) pinned to
          // the card bottom so inputs AND save buttons line up across cards
          // regardless of differing description heights above.
          <div className="mt-auto space-y-4">
            <div className="space-y-3">
              {fieldKeys.map((key) => {
                const meta = fieldMeta(key);
                const stored = provider.credentials[key];
                const reveal = showFor[key] === true;
                return (
                  <Field key={key}>
                    <Label htmlFor={`prov-${provider.slug}-${key}`}>{meta.label}</Label>
                    <div className="relative">
                      <input
                        id={`prov-${provider.slug}-${key}`}
                        type={reveal ? 'text' : 'password'}
                        autoComplete="off"
                        placeholder={stored ? __('•••••••• (saved)', 'jkd-toolkit') : meta.placeholder ?? __('Enter value...', 'jkd-toolkit')}
                        value={credentials[key] ?? ''}
                        onChange={(e) => {
                          setCredentials((prev) => ({ ...prev, [key]: e.target.value }));
                          // Editing invalidates the prior verify verdict.
                          setVerify('idle');
                        }}
                        className={cn(inputBaseClass, inputBorderClass, 'pr-10')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowFor((s) => ({ ...s, [key]: !reveal }))}
                        aria-label={reveal ? __('Hide value', 'jkd-toolkit') : __('Show value', 'jkd-toolkit')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1"
                      >
                        {reveal ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {meta.help && <FieldDescription>{meta.help}</FieldDescription>}
                  </Field>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSave}
                loading={configure.isPending}
                disabled={!dirty}
              >
                {__('Save', 'jkd-toolkit')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleVerify}
                loading={test.isPending}
                // Verify the STORED credentials: enabled only when something is
                // saved AND there are no pending edits (save first, then verify).
                disabled={!hasSavedCreds || dirty}
              >
                {__('Verify', 'jkd-toolkit')}
              </Button>
            </div>
          </div>
        ) : provider.slug === 'wordpress' ? (
          // Native WordPress Font Library: read-only, just a deep link to the
          // editor's Font Library screen (its fonts already appear in every font
          // picker as a separate group). Pinned to the bottom like the CTAs.
          <div className="mt-auto">
            <Button asChild variant="secondary" size="sm">
              <a href="site-editor.php?path=%2Ffont-library" target="_blank" rel="noopener noreferrer">
                <ExternalLink data-icon="inline-start" aria-hidden />
                {__('Open WordPress Font Library', 'jkd-toolkit')}
              </a>
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Locked Pro-provider stub
// ---------------------------------------------------------------------------

// Shown for Pro providers (Typekit, Custom uploads) when not accessible. The
// CTA adapts to the edition: upgrade in base, activate-license otherwise.
function LockedProviderCard({ slug, label, note }: { slug: string; label: string; note: string }) {
  const isBaseEdition = !!window.__JKD_TOOLKIT__?.upgradeCta;

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <ProviderIcon slug={slug} />
            <p className="min-w-0 truncate text-sm font-medium text-foreground">{label}</p>
          </div>
          {/* Promo badge only in base; pro-unlicensed gets a plain header. */}
          {isBaseEdition && (
            <Badge variant="brand" size="sm" className="gap-1">
              <Crown size={11} aria-hidden />
              {__('Pro', 'jkd-toolkit')}
            </Badge>
          )}
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground">{note}</p>

        {/* CTA pinned to the card bottom so it aligns across the provider grid. */}
        <div className="mt-auto">
          {isBaseEdition ? (
            <p className="text-sm text-muted-foreground">
              {__('Available in the Pro version.', 'jkd-toolkit')}
            </p>
          ) : (
            <Button asChild size="sm" variant="secondary">
              <Link to="/license">
                <Lock size={14} aria-hidden />
                {__('Activate license', 'jkd-toolkit')}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function FontsProvidersPage() {
  const { data, isLoading, isError, error, refetch } = useFontsProviders();
  const { isActive: licensed } = useLicenseGate();
  const hasUploadsModule = useAppStore((s) => s.availableModules.fonts_uploads === true);
  // The full live Google Fonts library (API key) unlocks only when the feature
  // is fully accessible (licensed AND Companion active); otherwise the card
  // shows the local + Pro two-tier with a reason-aware CTA.
  const { shouldLock } = useProLock();
  const googleApiLocked = shouldLock;

  // The whole provider landscape is always shown. Pro providers render as a real
  // configurable card when accessible (license + backing module present), else
  // as a locked stub.
  const rest = useMemo(() => data?.providers ?? [], [data]);
  const realSlugs = useMemo(() => new Set(rest.map((p) => p.slug)), [rest]);

  if (isLoading) {
    return (
      <div className="@container/page">
        <div className="grid gap-4 grid-cols-1 @sm/page:grid-cols-2 @lg/page:grid-cols-3 @2xl/page:grid-cols-4">
          <ProviderCardSkeleton />
          <ProviderCardSkeleton />
          <ProviderCardSkeleton />
          <ProviderCardSkeleton />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : __('Failed to load providers.', 'jkd-toolkit')}
        onRetry={() => refetch()}
      />
    );
  }

  // Per-Pro-provider accessibility. Typekit needs its module present (real REST
  // entry) + license. Custom uploads needs the fonts_uploads module + license.
  const typekitAccessible = licensed && realSlugs.has('typekit');
  const customAccessible = licensed && hasUploadsModule;

  // A locked Pro provider always appears, even when its module is absent (so it
  // never shows in the REST list) - synthesize a label so the stub renders.
  const lockedStubs: Array<{ slug: string; label: string; note: string }> = [];
  if (!typekitAccessible) {
    lockedStubs.push({
      slug: 'typekit',
      label: __('Typekit', 'jkd-toolkit'),
      note: __('Use premium fonts from your Adobe Fonts (Typekit) kits.', 'jkd-toolkit'),
    });
  }
  if (!customAccessible) {
    lockedStubs.push({
      slug: 'custom',
      label: __('Custom uploads', 'jkd-toolkit'),
      note: __('Upload your own font files (woff2, woff, ttf, otf) and store them on your site.', 'jkd-toolkit'),
    });
  }

  // Real, accessible cards - drop the Pro providers that are rendered as locked
  // stubs (typekit/custom). The native WordPress provider IS shown (read-only,
  // a deep link to the Font Library).
  const lockedSlugs = new Set(lockedStubs.map((s) => s.slug));
  const realCards = rest.filter((p) => !lockedSlugs.has(p.slug));

  // One canonical render order regardless of license state - a provider must not
  // jump position when Pro activation flips its card from a locked stub to a real
  // configurable card. Unknown slugs sort to the end in their incoming order.
  const PROVIDER_ORDER = ['system', 'google', 'typekit', 'custom', 'wordpress'];
  const orderIndex = (slug: string) => {
    const i = PROVIDER_ORDER.indexOf(slug);
    return i === -1 ? PROVIDER_ORDER.length : i;
  };
  type Entry =
    | { kind: 'real'; slug: string; provider: FontProvider }
    | { kind: 'locked'; slug: string; label: string; note: string };
  const entries: Entry[] = [
    ...realCards.map((p): Entry => ({ kind: 'real', slug: p.slug, provider: p })),
    ...lockedStubs.map((s): Entry => ({ kind: 'locked', slug: s.slug, label: s.label, note: s.note })),
  ];
  entries.sort((a, b) => orderIndex(a.slug) - orderIndex(b.slug));

  return (
    <div className="@container/page">
      <div className="grid gap-4 grid-cols-1 @sm/page:grid-cols-2 @lg/page:grid-cols-3 @2xl/page:grid-cols-4">
        {entries.map((entry) =>
          entry.kind === 'real' ? (
            <ProviderCard
              key={entry.slug}
              provider={entry.provider}
              // Google works locally for free; show the two-tier block whenever
              // the full live library (API key) is not usable.
              credentialsLocked={entry.slug === 'google' && googleApiLocked}
            />
          ) : (
            <LockedProviderCard key={entry.slug} slug={entry.slug} label={entry.label} note={entry.note} />
          ),
        )}
      </div>
    </div>
  );
}
