<?php

declare(strict_types=1);

namespace JkdToolkit;

/**
 * Thrown by the {@see \JkdToolkit\AI} facade's strict path
 * ({@see \JkdToolkit\AI::generateOrFail()}) when AI is unavailable or a model
 * call fails.
 *
 * Lives in core so theme/integration code can `catch (\JkdToolkit\AiException)`
 * in ANY tier without depending on the Pro AI package's internal exception type
 * (the facade translates the backing client's failure into this one).
 */
final class AiException extends \RuntimeException
{
}
