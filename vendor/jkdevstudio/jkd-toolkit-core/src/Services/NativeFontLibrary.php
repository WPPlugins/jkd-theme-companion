<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * The one writer for WordPress's own Font Library (Appearance > Fonts): the
 * `wp_font_family` posts and their `wp_font_face` children.
 *
 * Every face it writes is a LOCAL file in `wp_get_font_dir()`, the folder the Font
 * Library screen itself installs Google fonts into. A face whose `src` stays on
 * fonts.gstatic.com makes every visitor's browser call Google, which hands their IP
 * address to a third party (what the GDPR rulings against embedded Google Fonts are
 * about) and breaks the day the remote URL changes.
 *
 * Lives in core because demo import needs it in the Lite bundle, which has no
 * Customizer module. Needs WordPress 6.5+; below that every install returns false.
 * Never throws.
 */
final class NativeFontLibrary
{
    private const EXTENSIONS = ['woff2', 'woff', 'ttf', 'otf'];

    /** Leading bytes of a woff2, woff, TrueType ("\0\1\0\0" or "true") and OpenType file. */
    private const SIGNATURES = ['wOF2', 'wOFF', "\x00\x01\x00\x00", 'true', 'OTTO'];

    /** True when a `wp_font_family` with this name or slug exists. */
    public function has(string $family): bool
    {
        return $this->findFamily(trim($family)) !== null;
    }

    /**
     * Install a Google family as local files: the declared variants, only the
     * declared subsets. An existing family gets only the faces it is missing.
     *
     * @param list<string> $variants Google labels ('400', '700italic'); [] = 400.
     * @param list<string> $subsets  Subset names ('latin', 'cyrillic'); [] = latin.
     */
    public function installGoogle(string $family, array $variants = [], array $subsets = []): bool
    {
        $family = trim($family);
        if ($family === '' || $this->fontDir() === null) {
            return false;
        }

        return $this->installFaces($family, $this->fetchGoogleFaces($family, $variants, $subsets));
    }

    /**
     * Download each face into the font folder and register it. A face already
     * stored as a local file is skipped; one still pointing at a remote URL is
     * replaced once its local copy is written.
     *
     * @param list<array{weight?:string,style?:string,url?:string,unicodeRange?:string}> $faces
     */
    public function installFaces(string $family, array $faces): bool
    {
        $family = trim($family);
        $dir    = $this->fontDir();
        if ($family === '' || $dir === null) {
            return false;
        }

        $post     = $this->findFamily($family);
        $familyId = $post !== null ? (int) $post->ID : 0;
        $local    = [];
        $remote   = [];
        foreach ($familyId > 0 ? $this->faces($familyId, $dir['url']) : [] as $face) {
            if ($face['local']) {
                $local[$face['weight'] . '|' . $face['style'] . '|' . $face['range']] = true;
            } else {
                $remote[$face['weight'] . '|' . $face['style']][] = $face['id'];
            }
        }

        $slug = sanitize_title($family);
        foreach ($faces as $face) {
            $weight = trim((string) ($face['weight'] ?? ''));
            $weight = $weight !== '' ? $weight : '400';
            $style  = ($face['style'] ?? '') === 'italic' ? 'italic' : 'normal';
            $range  = (string) ($face['unicodeRange'] ?? '');
            $url    = trim((string) ($face['url'] ?? ''));
            if ($url === '' || isset($local[$weight . '|' . $style . '|' . $range])) {
                continue;
            }

            $name = $this->download(
                $url,
                $dir['path'],
                $slug . '-' . preg_replace('/[^a-z0-9]+/', '-', strtolower($weight . '-' . $style)) . '-' . substr(md5($url), 0, 8)
            );
            if ($name === null) {
                continue;
            }

            if ($familyId === 0) {
                $familyId = $this->insertPost([
                    'post_type'    => 'wp_font_family',
                    'post_title'   => $family,
                    'post_name'    => $slug,
                    'post_content' => (string) wp_json_encode([
                        'fontFamily' => $family . ', sans-serif',
                        'name'       => $family,
                        'slug'       => $slug,
                    ]),
                ]);
                if ($familyId === 0) {
                    wp_delete_file($dir['path'] . '/' . $name);
                    return false;
                }
            }

            $content = [
                'fontFamily' => $family,
                'fontStyle'  => $style,
                'fontWeight' => $weight,
                'src'        => $dir['url'] . '/' . $name,
            ];
            if ($range !== '') {
                $content['unicodeRange'] = $range;
            }
            $faceId = $this->insertPost([
                'post_type'    => 'wp_font_face',
                'post_parent'  => $familyId,
                'post_title'   => $family . ' ' . $weight . ' ' . $style,
                'post_content' => (string) wp_json_encode($content),
            ]);
            if ($faceId === 0) {
                wp_delete_file($dir['path'] . '/' . $name);
                continue;
            }
            // WordPress deletes the file with the face when this meta names it.
            update_post_meta($faceId, '_wp_font_face_file', ltrim($dir['subdir'] . '/' . $name, '/'));

            $local[$weight . '|' . $style . '|' . $range] = true;
            foreach ($remote[$weight . '|' . $style] ?? [] as $oldId) {
                wp_delete_post($oldId, true);
            }
            unset($remote[$weight . '|' . $style]);
        }

        return $local !== [] || $remote !== [];
    }

    /**
     * Google labels ('400', '700italic') of the family's faces that are not local
     * files - the variants installGoogle() needs to replace them.
     *
     * @return list<string>
     */
    public function remoteVariants(string $family): array
    {
        $dir  = $this->fontDir();
        $post = $dir !== null ? $this->findFamily(trim($family)) : null;
        if ($post === null) {
            return [];
        }

        $out = [];
        foreach ($this->faces((int) $post->ID, $dir['url']) as $face) {
            if (!$face['local']) {
                $out[] = $face['weight'] . ($face['style'] === 'italic' ? 'italic' : '');
            }
        }

        return array_values(array_unique($out));
    }

    private function findFamily(string $family): ?object
    {
        $slug = sanitize_title($family);
        if ($slug === '') {
            return null;
        }

        foreach (get_posts([
            'post_type'      => 'wp_font_family',
            'post_status'    => 'any',
            'posts_per_page' => -1,
            'no_found_rows'  => true,
        ]) as $post) {
            // By title too: a manual install may carry a different slug.
            if ($post->post_name === $slug || strcasecmp(trim((string) $post->post_title), $family) === 0) {
                return $post;
            }
        }

        return null;
    }

    /** @return list<array{id:int,weight:string,style:string,range:string,local:bool}> */
    private function faces(int $familyId, string $localUrl): array
    {
        $out = [];
        foreach (get_posts([
            'post_type'      => 'wp_font_face',
            'post_status'    => 'any',
            'post_parent'    => $familyId,
            'posts_per_page' => -1,
            'no_found_rows'  => true,
        ]) as $post) {
            $data = json_decode((string) $post->post_content, true);
            if (!is_array($data)) {
                continue;
            }
            $src   = is_array($data['src'] ?? null) ? ($data['src'][0] ?? '') : ($data['src'] ?? '');
            $out[] = [
                'id'     => (int) $post->ID,
                'weight' => (string) ($data['fontWeight'] ?? '400'),
                'style'  => (string) ($data['fontStyle'] ?? 'normal'),
                'range'  => (string) ($data['unicodeRange'] ?? ''),
                'local'  => is_string($src) && str_starts_with($src, $localUrl . '/'),
            ];
        }

        return $out;
    }

    /** @param array<string, mixed> $post */
    private function insertPost(array $post): int
    {
        // wp_insert_post() unslashes its input, which would eat the JSON's backslashes.
        $id = wp_insert_post(wp_slash($post + ['post_status' => 'publish']), true);

        return is_wp_error($id) ? 0 : (int) $id;
    }

    /**
     * Download a font file into $dir as "$base.<ext>". Returns the file name, or
     * null for a disallowed extension, a failed request, or a body that is not a
     * font (a 404 page still downloads "successfully").
     */
    private function download(string $url, string $dir, string $base): ?string
    {
        $ext = strtolower(pathinfo((string) wp_parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION));
        if (!in_array($ext, self::EXTENSIONS, true) || !wp_mkdir_p($dir)) {
            return null;
        }

        if (!function_exists('download_url')) {
            require_once ABSPATH . 'wp-admin/includes/file.php';
        }
        $tmp = download_url($url, 30);
        if (is_wp_error($tmp)) {
            return null;
        }

        $name  = $base . '.' . $ext;
        $fs    = \JkdToolkit\Support\Filesystem::get();
        $bytes = $fs !== null && is_file($tmp) ? (string) $fs->get_contents($tmp) : '';
        $ok    = in_array(substr($bytes, 0, 4), self::SIGNATURES, true)
            && $fs->copy($tmp, $dir . '/' . $name, true);
        wp_delete_file($tmp);

        return $ok ? $name : null;
    }

    /** @return array{path:string,url:string,subdir:string}|null */
    private function fontDir(): ?array
    {
        if (!function_exists('wp_get_font_dir')) {
            return null; // The Font Library arrived in WordPress 6.5.
        }
        $dir = wp_get_font_dir();
        if (!empty($dir['error']) || empty($dir['path']) || empty($dir['url'])) {
            return null;
        }

        return [
            'path'   => rtrim((string) $dir['path'], '/\\'),
            'url'    => rtrim((string) $dir['url'], '/'),
            'subdir' => (string) ($dir['subdir'] ?? ''),
        ];
    }

    /**
     * Fetch the requested variants from Google Fonts CSS2. The discrete
     * `ital,wght@` tuples make Google return one static instance per requested
     * weight/style (per subset) - even for a variable family.
     *
     * @param  list<string> $variants
     * @param  list<string> $subsets
     * @return list<array{weight:string,style:string,url:string,unicodeRange:string}>
     */
    private function fetchGoogleFaces(string $family, array $variants, array $subsets): array
    {
        $tuples = [];
        foreach ($variants as $variant) {
            $n = $this->normalizeVariant((string) $variant);
            $tuples[($n['style'] === 'italic' ? '1' : '0') . ',' . $n['weight']] = true;
        }
        if ($tuples === []) {
            $tuples['0,400'] = true;
        }
        $tuples = array_keys($tuples);
        sort($tuples);

        $css = $this->httpGet(
            'https://fonts.googleapis.com/css2?family=' . str_replace(' ', '+', $family)
            . ':ital,wght@' . implode(';', $tuples) . '&display=swap'
        );

        return $css !== '' ? $this->parseFontFaces($css, $subsets) : [];
    }

    /**
     * Split a variant label (`400`, `regular`, `italic`, `600italic`) into a
     * `{weight, style}` pair.
     *
     * @return array{weight:string,style:string}
     */
    private function normalizeVariant(string $variant): array
    {
        $variant = strtolower(trim($variant));
        if ($variant === '' || $variant === 'regular') {
            return ['weight' => '400', 'style' => 'normal'];
        }
        if ($variant === 'italic') {
            return ['weight' => '400', 'style' => 'italic'];
        }
        $weight = preg_replace('/[^0-9]/', '', $variant);

        return [
            'weight' => $weight !== '' ? $weight : '400',
            'style'  => str_contains($variant, 'italic') ? 'italic' : 'normal',
        ];
    }

    /** GET a URL with a modern UA (so Google serves woff2). '' on any failure. */
    private function httpGet(string $url): string
    {
        $response = wp_remote_get($url, [
            'timeout'    => 15,
            'user-agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        ]);
        if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) !== 200) {
            return '';
        }

        return (string) wp_remote_retrieve_body($response);
    }

    /**
     * Parse the @font-face blocks of a Google Fonts CSS2 stylesheet, keeping ONLY
     * the requested subsets. Google emits one @font-face per (weight x subset),
     * each preceded by a `/* <subset> *\/` comment; without filtering, one weight
     * would install as a wall of identical-looking faces. `$subsets` empty -> latin.
     *
     * @param  list<string> $subsets
     * @return list<array{weight:string,style:string,url:string,unicodeRange:string}>
     */
    private function parseFontFaces(string $css, array $subsets): array
    {
        if (!preg_match_all(
            '/(?:\/\*\s*([a-z0-9-]+)\s*\*\/\s*)?@font-face\s*\{([^}]*)\}/i',
            $css,
            $blocks,
            PREG_SET_ORDER
        )) {
            return [];
        }

        $allow = array_values(array_filter(array_map('strtolower', $subsets)));
        if ($allow === []) {
            $allow = ['latin'];
        }

        $out = [];
        foreach ($blocks as $match) {
            $label = strtolower(trim($match[1] ?? ''));
            $block = $match[2] ?? '';
            // A block without a subset comment passes.
            if ($label !== '' && !in_array($label, $allow, true)) {
                continue;
            }
            if (!preg_match('/src\s*:\s*url\(([^)]+)\)/i', $block, $m) || trim($m[1], "'\" ") === '') {
                continue;
            }

            $weight = $this->cssValue($block, 'font-weight');
            $style  = $this->cssValue($block, 'font-style');
            $out[]  = [
                'weight'       => $weight !== '' ? $weight : '400',
                'style'        => $style !== '' ? $style : 'normal',
                'url'          => trim($m[1], "'\" "),
                'unicodeRange' => $this->cssValue($block, 'unicode-range'),
            ];
        }

        return $out;
    }

    private function cssValue(string $block, string $prop): string
    {
        if (preg_match('/' . preg_quote($prop, '/') . '\s*:\s*([^;]+);/i', $block, $m)) {
            return trim($m[1]);
        }

        return '';
    }
}
