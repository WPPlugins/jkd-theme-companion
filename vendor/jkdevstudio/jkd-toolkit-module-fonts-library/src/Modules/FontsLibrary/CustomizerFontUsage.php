<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage;
use JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage;
use JkdToolkit\Services\CustomizerService;

/**
 * Registers the Customizer's `font_picker` / `typography` selections into the
 * usage index, so FontEnqueueService loads them on the front end exactly like a
 * Theme Options selection, with full source handling (Google CDN / local self-host,
 * custom uploads, Typekit).
 *
 * The Customizer stores in its own `customizer.*` container, which the Theme
 * Options usage tracker never sees: without this a family picked here from the
 * library would preview but never load on the public site.
 */
final class CustomizerFontUsage
{
    /** Prefix for the Customizer's control ids in the usage index. */
    private const CONTROL_PREFIX = 'customizer:';

    public function __construct(
        private readonly CustomizerService $customizer,
        private readonly FontUsageStorage $usage,
        private readonly FontLibraryStorage $library,
    ) {}

    /** Re-read every font selection (defaults included) and write the usage index. */
    public function sync(): void
    {
        $librarySlugs = array_keys($this->library->getAll());

        foreach ($this->customizer->fields() as $id => $field) {
            $type = (string) ($field['type'] ?? '');
            if ($type !== 'font_picker' && $type !== 'typography') {
                continue;
            }
            // A customizer-scoped control id never collides with a Theme Options
            // control of the same id, and an empty selection cleanly untracks.
            $this->usage->setControlFonts(
                self::CONTROL_PREFIX . $id,
                $this->slugsForValue($this->customizer->value((string) $id), $type, $librarySlugs)
            );
        }
    }

    /**
     * The library slug(s) a font value references, keyed by FontFamily::slugify like the library.
     * Handles a `font_picker` selection, a `typography` composite whose family may be a
     * nested selection, and a responsive typography value (every breakpoint leg).
     *
     * ONLY library-loaded sources (google / typekit / custom) are returned. A `wordpress`
     * pick is printed by WordPress itself and `system` needs no load; registering either
     * would make FontEnqueueService double-load a SAME-NAMED library family from Google
     * even though the user picked the native one.
     *
     * A family with NO source (a typography value stores just the name) counts when that
     * name is in the library, matched through FontFamily::slugify, the library's own key.
     *
     * @param  list<string> $librarySlugs Keys of `fonts.library`.
     * @return list<string>
     */
    public function slugsForValue(mixed $value, string $type, array $librarySlugs): array
    {
        if (!is_array($value)) {
            return [];
        }

        $values = [$value];
        if ($type === 'typography') {
            foreach (\JkdToolkit\Controls\Breakpoints::all() as $bp) {
                if (is_array($value[$bp] ?? null)) {
                    $values[] = $value[$bp];
                }
            }
        }

        $slugs = [];
        foreach ($values as $v) {
            $family = $v['family'] ?? null;
            $source = $v['source'] ?? null;
            if (is_array($family)) {
                $source = $family['source'] ?? $source;
                $family = $family['family'] ?? null;
            }
            if (!is_string($family) || trim($family) === '') {
                continue;
            }

            if ($source === null || $source === '') {
                $slug = FontFamily::slugify($family);
                if (in_array($slug, $librarySlugs, true)) {
                    $slugs[] = $slug;
                }
            } elseif (in_array((string) $source, ['google', 'typekit', 'custom'], true)) {
                $slugs[] = FontFamily::slugify($family);
            }
        }

        return array_values(array_unique($slugs));
    }
}
