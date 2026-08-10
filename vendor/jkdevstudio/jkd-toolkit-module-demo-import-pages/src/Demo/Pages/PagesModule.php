<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Pages;

/**
 * Presence marker for the Pages demo-import add-on. Bound in the container so
 * AvailableModulesRegistry (slug `demo_import_pages`) reports the type as
 * available, which drives the Pages rail item + gallery in the SPA. The type
 * itself is registered into DemoTypeRegistry by this package's bootstrap.
 */
final class PagesModule
{
}
