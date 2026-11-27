<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\Providers\CustomUploadsProvider;
use JkdToolkit\Modules\FontsLibrary\Providers\GoogleFontsProvider;
use JkdToolkit\Modules\FontsLibrary\Providers\SystemFontsProvider;
use JkdToolkit\Modules\FontsLibrary\Providers\WordPressFontsProvider;
use JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage;
use JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage;
use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * FontsLibraryModule
 *
 * Wires built-in providers (System, Google, WordPress, CustomUploads) into the
 * ProviderRegistry and exposes the `jkd-toolkit/fonts/providers/register` filter so
 * Pro provider packages (module-fonts-typekit) and other extenders can register
 * their own providers. REST routes are registered
 * separately via FontsRoutes (wired in bootstrap.php) so this module only owns
 * the domain wiring.
 */
class FontsLibraryModule implements ModuleInterface
{
    public function __construct(
        private readonly ProviderRegistry $registry,
        private readonly FontProviderConfigStorage $config,
        private readonly ?FontUploadStorage $uploadStorage = null,
        private readonly bool $proKeyEnabled = false,
    ) {}

    public function register(): void
    {
        $this->registry->register(new SystemFontsProvider($this->config));
        $this->registry->register(new GoogleFontsProvider($this->config, null, null, $this->proKeyEnabled));
        $this->registry->register(new WordPressFontsProvider());
        if ($this->uploadStorage !== null) {
            $this->registry->register(new CustomUploadsProvider($this->uploadStorage));
        }
    }

    public function boot(): void
    {
        if (function_exists('apply_filters')) {
            apply_filters('jkd-toolkit/fonts/providers/register', $this->registry);
        }
    }
}
