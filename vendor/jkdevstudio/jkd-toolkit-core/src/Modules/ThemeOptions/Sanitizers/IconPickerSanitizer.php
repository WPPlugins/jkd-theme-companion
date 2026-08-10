<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\IconPackRegistry;

/**
 * Sanitizer for `icon_picker` controls.
 *
 * Storage shape: `"<pack>:<icon>"` string (e.g. `"lucide:Settings"`,
 * `"my_brand:logo"`). Accepts:
 *   - `"<pack>:<icon>"` colon-separated string (canonical),
 *   - bare `"<icon>"` string (assumed to belong to the default pack from
 *     `extra.pack`),
 *   - `['pack' => '...', 'icon' => '...']` array form (UI parity).
 *
 * Default pack resolution from `$def->extra['pack']`:
 *   - missing > `'lucide'`,
 *   - string  > that pack id,
 *   - array   > first element.
 *
 * Validation: the resolved (pack, icon) pair MUST exist in IconPackRegistry.
 * Failures fall back to `$def->default`.
 */
class IconPickerSanitizer implements SanitizerInterface
{
    public function __construct(
        private readonly IconPackRegistry $registry,
    ) {}

    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        $defaultPack = $this->resolveDefaultPack($def);
        $parsed      = $this->parseValue($value, $defaultPack);

        if ($parsed === null) {
            return $this->fallback($def);
        }

        ['pack' => $pack, 'icon' => $icon] = $parsed;

        if (!$this->isPackAllowed($pack, $def)) {
            return $this->fallback($def);
        }

        if (!$this->registry->hasIcon($pack, $icon)) {
            return $this->fallback($def);
        }

        return $pack . ':' . $icon;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_string($value)) {
            return 'must be a string in the form "pack:icon"';
        }

        if (!str_contains($value, ':')) {
            // Bare icon name is allowed in storage if extra.pack is single-pack
            return null;
        }

        [$pack, $icon] = explode(':', $value, 2);
        if ($pack === '' || $icon === '') {
            return 'must be in the form "pack:icon" with non-empty parts';
        }

        if (!$this->registry->hasPack($pack)) {
            return "unknown icon pack: {$pack}";
        }

        if (!$this->registry->hasIcon($pack, $icon)) {
            return "unknown icon \"{$icon}\" in pack \"{$pack}\"";
        }

        return null;
    }

    /**
     * @return array{pack: string, icon: string}|null
     */
    private function parseValue(mixed $value, string $defaultPack): ?array
    {
        if (is_string($value)) {
            if ($value === '') {
                return null;
            }

            if (str_contains($value, ':')) {
                [$p, $i] = explode(':', $value, 2);
                if ($p === '' || $i === '') {
                    return null;
                }
                return ['pack' => $p, 'icon' => $i];
            }

            return ['pack' => $defaultPack, 'icon' => $value];
        }

        if (is_array($value) && isset($value['icon'])) {
            $icon = (string) $value['icon'];
            $pack = (string) ($value['pack'] ?? $defaultPack);

            if ($icon === '' || $pack === '') {
                return null;
            }

            return ['pack' => $pack, 'icon' => $icon];
        }

        return null;
    }

    private function resolveDefaultPack(ControlDefinition $def): string
    {
        $pack = $def->extra['pack'] ?? 'lucide';

        if (is_array($pack)) {
            $pack = $pack[0] ?? 'lucide';
        }

        $pack = (string) $pack;

        return $pack !== '' ? $pack : 'lucide';
    }

    private function isPackAllowed(string $pack, ControlDefinition $def): bool
    {
        $allowed = $def->extra['pack'] ?? null;

        if ($allowed === null) {
            return true;
        }

        if (is_string($allowed)) {
            return $allowed === $pack;
        }

        if (is_array($allowed)) {
            return in_array($pack, array_map('strval', $allowed), strict: true);
        }

        return true;
    }

    private function fallback(ControlDefinition $def): string
    {
        $default = is_string($def->default) ? $def->default : '';
        return $default;
    }
}
