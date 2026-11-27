import { useParams, Link } from 'react-router';
import { Crown } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';
import { getExtensions } from '@/lib/extensions';
import { GateShell } from '@/components/access/GateShell';
import { LicenseLockedScreen } from '@/components/access/LicenseLockedScreen';
import { CompanionOutdatedScreen } from '@/components/access/CompanionOutdatedScreen';
import { CompanionLockedScreen } from '@/components/access/CompanionLockedScreen';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { isCompanionActive } from '@/lib/companion';

/**
 * Shared "this is a Pro feature" upgrade block. ONE template for every locked
 * Pro surface - a routed `/upgrade/:feature` landing, a locked Tools tab, or a
 * whole gated page. It renders INLINE wherever it is placed (no navigation to
 * a separate screen). The block names the gated feature, gives a one-line
 * description, and offers a single upgrade path.
 *
 * Feature label/tagline come from FEATURE_DETAILS (add an entry per gated
 * feature); a generic fallback keeps a new teaser rendering something useful.
 * The icon is always a crown - the marketing block reads as one unified upsell,
 * not a per-feature glyph.
 */

function getFeatureDetails(): Record<
  string,
  { label: string; tagline: string }
> {
  return {
    'version-control': {
      label: __( 'Version Control', 'jkd-toolkit' ),
      tagline: __(
        'Track every release of your theme and roll back to any earlier version in one click, straight from your dashboard.',
        'jkd-toolkit'
      ),
    },
    'demo-import': {
      label: __( 'Demo Import', 'jkd-toolkit' ),
      tagline: __(
        'Spin up a polished, ready-to-edit site in minutes - import a full starter design with content, media and settings in one click.',
        'jkd-toolkit'
      ),
    },
    integrations: {
      label: __( 'Integrations', 'jkd-toolkit' ),
      tagline: __(
        'Toggle, install, and update the plugins your theme supports - right from the dashboard.',
        'jkd-toolkit'
      ),
    },
    tools: {
      label: __( 'Tools', 'jkd-toolkit' ),
      tagline: __(
        'Backup and restore your settings, run a full system health scan, and generate a white-label child theme - all in one place.',
        'jkd-toolkit'
      ),
    },
    preferences: {
      label: __( 'Preferences', 'jkd-toolkit' ),
      tagline: __(
        'Control how the toolkit works - how long data is cached, clearing that cache, cleanup when you uninstall, and a full data reset.',
        'jkd-toolkit'
      ),
    },
    'theme-options': {
      label: __( 'Theme Options', 'jkd-toolkit' ),
      tagline: __(
        "Theme Options is where you configure how your theme behaves - layouts, component options, navigation and other functional settings. It's a separate system from the Customizer, which handles visual styling (colors, typography, design tokens).",
        'jkd-toolkit'
      ),
    },
    'fonts-library': {
      label: __( 'Fonts Library', 'jkd-toolkit' ),
      tagline: __(
        'Build a font library, pair typefaces site-wide, and self-host them for speed and privacy - Google, Adobe Fonts and custom uploads.',
        'jkd-toolkit'
      ),
    },
    diagnostics: {
      label: __( 'Diagnostics', 'jkd-toolkit' ),
      tagline: __(
        'Run a full system health scan across server, WordPress, theme and Hub - and watch the trend over time.',
        'jkd-toolkit'
      ),
    },
    ai: {
      label: __( 'AI Features', 'jkd-toolkit' ),
      tagline: __(
        'Bring AI into your dashboard and let AI agents connect to it, using your own provider.',
        'jkd-toolkit'
      ),
    },
    mcp: {
      label: __( 'AI assistant connection', 'jkd-toolkit' ),
      tagline: __(
        'Connect Claude, Cursor or another MCP app so it can read and change your site settings for you.',
        'jkd-toolkit'
      ),
    },
    'ai-assistant': {
      label: __( 'AI Assistant', 'jkd-toolkit' ),
      tagline: __(
        'Pick the AI provider and model your site uses, with privacy filters and usage limits built in.',
        'jkd-toolkit'
      ),
    },
    notifications: {
      label: __( 'Notifications', 'jkd-toolkit' ),
      tagline: __(
        'A single inbox for everything the toolkit and your theme need to tell you - health alerts, import results and license notices.',
        'jkd-toolkit'
      ),
    },
    'fonts-uploads': {
      label: __( 'Custom Font Uploads', 'jkd-toolkit' ),
      tagline: __(
        'Self-host your own typefaces - upload woff2/woff/ttf/otf files and serve them directly from your site.',
        'jkd-toolkit'
      ),
    },
    'white-label': {
      label: __( 'White-Label', 'jkd-toolkit' ),
      tagline: __(
        'Rebrand the theme as your own - generate a ready-to-edit child theme so client sites ship under your name, not ours.',
        'jkd-toolkit'
      ),
    },
    updates: {
      label: __( 'Updates', 'jkd-toolkit' ),
      tagline: __(
        'Check for and install theme + companion updates in one place, with an auto-check interval - powered by Hub.',
        'jkd-toolkit'
      ),
    },
    rollback: {
      label: __( 'Rollback', 'jkd-toolkit' ),
      tagline: __(
        'Roll the theme or companion plugin back to a previous version when an update needs undoing.',
        'jkd-toolkit'
      ),
    },
  };
}

/**
 * `feature` can be supplied as a prop (rendered directly as a tab/page
 * placeholder) or read from the `:feature` route param (sidebar upgrade teaser).
 */
export function ProFeatureScreen({
  feature: featureProp,
  label: labelProp,
  tagline: taglineProp,
}: { feature?: string; label?: string; tagline?: string } = {}) {
  const params = useParams<{ feature?: string }>();
  const feature = featureProp ?? params.feature;
  const themeFullName = useAppStore((s) => s.themeFullName);
  const productName = themeFullName ? `${themeFullName} Pro` : 'Pro';

  const teaser = window.__JKD_TOOLKIT__?.proTeasers?.find((t) => t.id === feature);
  const FEATURE_DETAILS = getFeatureDetails();
  const details = feature ? FEATURE_DETAILS[feature] : undefined;
  const featureLabel = labelProp ?? details?.label ?? teaser?.label ?? __( 'This feature', 'jkd-toolkit' );
  const tagline =
    taglineProp ??
    details?.tagline ??
    sprintf(
      /* translators: 1: feature label, 2: product name (e.g. "Verba Pro") */
      __( '%1$s is part of %2$s. Upgrade to unlock it along with the entire Pro toolkit.', 'jkd-toolkit' ),
      featureLabel,
      productName
    );

  // The upsell call-to-action (Upgrade button + Compare link) is contributed by
  // the optional marketing module via the extension registry. Absent in licensed
  // builds, so the locked screen shows the feature copy with no upsell.
  const ext = getExtensions();
  const Cta = ext.lockedFeatureCta;
  const hasComparison = !!window.__JKD_TOOLKIT__?.features;
  // When the marketing CTA is absent but the License module is present
  // (bundled/Pro builds), the feature unlocks via license activation - offer a
  // neutral "Activate License" affordance instead of a marketing upsell.
  const hasLicense = useAppStore((s) => s.availableModules.license === true);

  return (
    <GateShell
      icon={Crown}
      tone="primary"
      title={sprintf(
        /* translators: %s: feature label */
        __( '%s is a Pro feature', 'jkd-toolkit' ),
        featureLabel
      )}
      description={tagline}
    >
      {Cta ? (
        <Cta feature={feature ?? ''} label={featureLabel} hasComparison={hasComparison} />
      ) : hasLicense ? (
        <Button asChild>
          <Link to="/license">{__( 'Activate License', 'jkd-toolkit' )}</Link>
        </Button>
      ) : null}
    </GateShell>
  );
}

/**
 * Single gate for a Pro feature surface. The layout is identical in every
 * edition; only the body copy differs:
 *   - base (upgradeCta payload present)        -> marketing ProFeatureScreen
 *   - pro, unlicensed (no upgradeCta)          -> dry LicenseLockedScreen
 *   - pro, licensed, Companion inactive        -> CompanionLockedScreen
 * `variant` forces the marketing/dry split; the default 'auto' picks marketing
 * by the edition signal (presence of the upgradeCta payload, base-only). The
 * dry branch then splits license-required vs Companion-required automatically.
 */
export function FeatureGate({
  feature,
  variant = 'auto',
  label,
  tagline,
}: {
  feature?: string;
  variant?: 'auto' | 'marketing' | 'dry';
  /** Override the marketing-branch title (e.g. a Theme Options page label). */
  label?: string;
  /** Override the marketing-branch description (e.g. a page subtitle). */
  tagline?: string;
}) {
  const params = useParams<{ feature?: string }>();
  const resolved = feature ?? params.feature;
  const { isActive } = useLicenseGate();
  // Freemium = no License module (upgradeCta present).
  const freemium = variant === 'auto' && !!window.__JKD_TOOLKIT__?.upgradeCta;

  // Forced marketing always shows the Upgrade screen.
  if (variant === 'marketing') {
    return <ProFeatureScreen feature={resolved} label={label} tagline={tagline} />;
  }

  // Freemium (the companion build): the only path forward is the Upgrade screen.
  if (freemium) {
    return <ProFeatureScreen feature={resolved} label={label} tagline={tagline} />;
  }

  // Dry branch (bundled/Pro), three states and they are NOT interchangeable:
  //  - not licensed                       -> activate the license
  //  - licensed, Companion inactive       -> install / activate the Companion
  //  - licensed, Companion ACTIVE         -> the plugin is here and simply does
  //    not carry this module, i.e. it is out of date. This used to fall through
  //    to "License required", which sent a customer with a valid, active license
  //    to the License page to fix a problem that was not there.
  if (isActive) {
    return isCompanionActive() ? <CompanionOutdatedScreen /> : <CompanionLockedScreen />;
  }
  return <LicenseLockedScreen />;
}
