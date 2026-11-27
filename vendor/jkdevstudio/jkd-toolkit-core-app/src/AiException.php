<?php

declare(strict_types=1);

namespace JkdToolkit;

/**
 * Thrown by the {@see \JkdToolkit\AI} facade's strict path
 * ({@see \JkdToolkit\AI::generateOrFail()}) when AI is unavailable or a model
 * call fails.
 *
 * Lives in core-app (bundled, Lite, Pro) next to the facade, so theme/integration
 * code can `catch (\JkdToolkit\AiException)` without depending on the Pro AI
 * package's internal exception type (the facade translates the backing client's
 * failure into this one).
 */
final class AiException extends \RuntimeException
{
}
