<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Pack;

/**
 * Thrown from inside a step once another request has cancelled the run, so the
 * step stops at the item it is on instead of working out its time budget.
 */
final class ImportCancelled extends \RuntimeException
{
}
