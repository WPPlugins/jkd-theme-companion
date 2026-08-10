<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\LiteBridge;

/**
 * Container marker for the extension host.
 *
 * Presence in the container drives the `lite_bridge` slug in
 * AvailableModulesRegistry. It carries no behaviour of its own; any
 * cross-cutting glue is registered from bootstrap.php through public
 * extension points (filters/actions).
 */
final class LiteBridgeModule
{
}
