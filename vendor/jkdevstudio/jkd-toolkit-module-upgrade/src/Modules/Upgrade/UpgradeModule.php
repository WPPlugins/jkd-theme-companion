<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Upgrade;

use JkdToolkit\Config\ConfigManager;

/**
 * Upgrade + marketing module.
 *
 * Acts as the marker class so the host knows the marketing layer is
 * present (probed via the container by AvailableModulesRegistry) and
 * the Upgrade / Free vs Pro surfaces should render. Feature data flows
 * through \JkdToolkit\Support\UpgradeOffer (read by AssetManager); this class only signals
 * presence. Marketing-layer distros bundle this package; bundled/Pro
 * distros omit it (License module present) and the surfaces disappear.
 */
final class UpgradeModule
{
    public function __construct(private readonly ConfigManager $config) {}
}
