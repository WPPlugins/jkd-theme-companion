<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;

interface FontProviderInterface
{
    /** Machine slug, matches FontFamily::source for catalog entries from this provider. */
    public function slug(): string;

    /** Display label for admin UI. */
    public function label(): string;

    /** Whether this provider requires admin-supplied credentials before fetch() works. */
    public function needsAuth(): bool;

    /**
     * Whether the current stored configuration is sufficient to call fetch().
     * Should not perform any network call.
     */
    public function isConfigured(): bool;

    /**
     * Synchronous catalog fetch. Implementations MUST raise
     * \JkdToolkit\Modules\FontsLibrary\Providers\ProviderException on transport
     * errors, auth errors, or malformed responses.
     *
     * @return list<FontFamily>
     */
    public function fetch(): array;
}
