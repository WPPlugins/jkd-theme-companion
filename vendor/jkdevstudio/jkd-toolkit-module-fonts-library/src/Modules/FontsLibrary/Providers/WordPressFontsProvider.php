<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;

/**
 * Reads the fonts INSTALLED in WordPress's Font Library (Appearance > Fonts) -
 * the `wp_font_family` + child `wp_font_face` posts - directly.
 *
 * Deliberately NOT `WP_Theme_JSON_Resolver::get_merged_data()`: the merged
 * theme.json flattens ALL origins (default / theme / user), so it surfaces
 * non-removable WP-core + theme-bundled families AND it is cached by WordPress -
 * a font DELETED in Appearance > Fonts kept lingering in the picker (it was a
 * theme-origin entry, or the resolver cache was stale). Reading the posts shows
 * exactly the user-installed, deletable families and reflects a deletion at once.
 *
 * Returns an empty list before WP 6.5 (no `wp_font_family` post type). These
 * families are never addable Catalog cards; FontCatalogService::wordpressFamilies()
 * offers them to font pickers as a separate group alongside the Fonts Library.
 */
class WordPressFontsProvider implements FontProviderInterface
{
    public function slug(): string  { return 'wordpress'; }
    public function label(): string { return __('WordPress Fonts Library', 'jkd-toolkit'); }

    public function needsAuth(): bool { return false; }
    public function isConfigured(): bool { return true; }

    /** @return list<FontFamily> */
    public function fetch(): array
    {
        if (!function_exists('get_posts') || !function_exists('post_type_exists') || !post_type_exists('wp_font_family')) {
            return [];
        }

        $families = get_posts([
            'post_type'      => 'wp_font_family',
            'post_status'    => 'publish',
            'posts_per_page' => 200,
            'orderby'        => 'title',
            'order'          => 'ASC',
        ]);

        $out = [];
        foreach ($families as $family) {
            $name = trim((string) $family->post_title);
            if ($name === '') {
                $data = json_decode((string) $family->post_content, true);
                $name = is_array($data) ? trim((string) ($data['fontFamily'] ?? '')) : '';
                // "Geist, sans-serif" -> "Geist" (drop the generic fallback stack).
                if ($name !== '' && str_contains($name, ',')) {
                    $name = trim(explode(',', $name)[0], " \t\n\r\0\x0B\"'");
                }
            }
            if ($name === '') {
                continue;
            }

            $variants = [];
            $seen     = [];
            foreach (get_posts([
                'post_type'      => 'wp_font_face',
                'post_parent'    => $family->ID,
                'post_status'    => 'publish',
                'posts_per_page' => 200,
            ]) as $face) {
                $fd = json_decode((string) $face->post_content, true);
                if (!is_array($fd)) {
                    continue;
                }
                $variant = self::variant($fd);
                $key     = $variant->label();
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $variants[] = $variant;
            }
            if ($variants === []) {
                $variants[] = new FontVariant(400, 'normal', '');
            }

            $out[] = new FontFamily(
                family:   $name,
                source:   'wordpress',
                category: '',
                variants: $variants,
                subsets:  [],
            );
        }

        return $out;
    }

    /**
     * One installed face as a FontVariant. WordPress accepts any CSS weight
     * (350, 950) and `oblique`; FontVariant takes only 100..900 in hundreds and
     * normal/italic, so the weight snaps to the nearest hundred and oblique reads
     * as italic.
     *
     * @param array<string, mixed> $fontFace The face post's decoded content.
     */
    private static function variant(array $fontFace): FontVariant
    {
        $weightRaw = $fontFace['fontWeight'] ?? '400';
        $weight    = is_numeric($weightRaw) ? max(100, min(900, (int) round((float) $weightRaw / 100) * 100)) : 400;
        $style     = strtolower(trim((string) ($fontFace['fontStyle'] ?? 'normal')));

        return new FontVariant($weight, ($style === 'italic' || str_starts_with($style, 'oblique')) ? 'italic' : 'normal', '');
    }
}
