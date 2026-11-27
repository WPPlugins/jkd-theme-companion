<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;

class SystemFontsProvider extends AbstractFontProvider
{
    public function slug(): string  { return 'system'; }
    public function label(): string { return __('System fonts', 'jkd-toolkit'); }

    /** @return list<FontFamily> */
    public function fetch(): array
    {
        $stack = static fn(int $weight) => new FontVariant($weight, 'normal', '');

        return [
            new FontFamily('System UI',       'system', 'sans-serif', [$stack(400), $stack(700)], []),
            new FontFamily('Georgia',         'system', 'serif',      [$stack(400), $stack(700)], []),
            new FontFamily('Times New Roman', 'system', 'serif',      [$stack(400), $stack(700)], []),
            new FontFamily('Arial',           'system', 'sans-serif', [$stack(400), $stack(700)], []),
            new FontFamily('Helvetica',       'system', 'sans-serif', [$stack(400), $stack(700)], []),
            new FontFamily('Courier New',     'system', 'monospace',  [$stack(400), $stack(700)], []),
            new FontFamily('Verdana',         'system', 'sans-serif', [$stack(400), $stack(700)], []),
        ];
    }
}
