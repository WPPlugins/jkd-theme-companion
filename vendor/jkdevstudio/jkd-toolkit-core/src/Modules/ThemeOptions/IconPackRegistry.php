<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Registry of icon packs available to the icon_picker control.
 *
 * Built-in pack `lucide` is always present; its actual icon set lives on the
 * frontend (the lucide-react whitelist in `resources/js/lib/iconRegistry.ts`)
 * because PHP doesn't render React icons. PHP-side validation for `lucide`
 * therefore accepts any non-empty icon name (frontend falls back to Settings
 * for unknown names - soft fail). NOTE: `lucide` is a KNOWN pack (getPacks /
 * hasPack / the shared sanitizer), but it is NOT OFFERED in any picker - the
 * theme front-end has no lucide to render a pick, so every picker draws its
 * offered list from getRenderablePacks() (which drops icon-less packs).
 *
 * Themes register custom packs via the filter:
 *
 *   add_filter('jkd-toolkit/icons/packs/register', function (array $packs) {
 *       // Preferred: a local JSON MAP file ({ "id": "<svg>" }) - keeps the theme
 *       // PHP clean and is review-friendly (e.g. a Tabler-style icons.json).
 *       $packs['my_brand'] = [
 *           'name'       => 'My Brand Icons',
 *           'icons_json' => get_template_directory() . '/assets/icons/my-brand.json',
 *       ];
 *       // Or inline (discouraged for large sets):
 *       $packs['inline'] = [
 *           'name'  => 'Inline',
 *           'icons' => [ 'logo' => '<svg ...></svg>' ],
 *       ];
 *       return $packs;
 *   });
 *
 * This registry is core-level: it powers the icon_picker in BOTH Theme Options
 * and the Customizer, so the hook is NOT scoped to the Theme Options module.
 *
 * Two pack kinds are supported (the normalized pack carries a `type`):
 *
 *   - **`svg`** (default): an `icons` map of `id => svg_string` (or an `icons_json`
 *     MAP file). The SVG is rendered as raw HTML in the picker - themes are
 *     responsible for trusted markup.
 *   - **`font`**: an icon FONT. The pack declares `class_template`, so the picker
 *     renders each cell as `<i class="...">` instead of inline SVG, and `icons` is
 *     a LIST of icon NAMES (not a map). The font stylesheet is declared via
 *     `font_css` (a registered style handle OR a URL) and enqueued where the picker
 *     is drawn (the Customizer controls frame + the block editor):
 *
 *       $packs['mytheme-tabler'] = [
 *           'name'           => 'Tabler',
 *           'font_css'       => 'tabler-icons',          // handle OR stylesheet URL
 *           'class_template' => 'ti ti-{id}',            // {id} -> the icon name
 *           'icons'          => ['check', 'star', ...],  // names only (a LIST)
 *           // or 'icons_json' => '<path>/names.json'    // a JSON LIST of names
 *       ];
 *
 * The stored value stays the canonical `"<pack>:<id>"` string for BOTH kinds, so
 * validation (IconPickerSanitizer) and storage are unchanged.
 */
class IconPackRegistry
{
    private static ?self $instance = null;

    /**
     * @var array<string, array{name: string, type?: string, icons: array<string, string>|null, font_css?: string, class_template?: string}>
     */
    private array $packs = [];

    private bool $built = false;

    private function __construct() {}

    public static function getInstance(): static
    {
        if (self::$instance === null) {
            self::$instance = new static();
        }

        return self::$instance;
    }

    public static function reset(): void
    {
        self::$instance = null;
    }

    /**
     * Lazy-builds the pack list. Idempotent.
     */
    public function build(): void
    {
        if ($this->built) {
            return;
        }

        $this->packs = [
            'lucide' => [
                'name'  => 'Lucide',
                'type'  => 'svg',
                'icons' => null,
            ],
        ];

        if (function_exists('apply_filters')) {
            // Core-level hook, shared by Theme Options + Customizer.
            $filtered = apply_filters('jkd-toolkit/icons/packs/register', $this->packs);
            if (is_array($filtered)) {
                $this->packs = $this->normalizePacks($filtered);
            }
        }

        $this->built = true;
    }

    /**
     * @return array<string, array{name: string, type?: string, icons: array<string, string>|null, font_css?: string, class_template?: string}>
     */
    public function getPacks(): array
    {
        $this->build();
        return $this->packs;
    }

    /**
     * Packs offerable in an icon_picker: `getPacks()` minus any pack that carries
     * no renderable icon data (`icons` null or an empty map).
     *
     * The built-in `lucide` pack is React-only - its icon set lives in the admin
     * SPA (`iconRegistry.ts`), and the theme FRONT-END ships no lucide (no font, no
     * SVG), so a value picked from it could never render on the site. It (and any
     * mis-registered icon-less theme pack) is therefore excluded from every picker:
     * the SPA (Theme Options), the Customizer, and the Custom Fields metabox all
     * draw their offered pack list from here. `lucide` stays a KNOWN pack in
     * getPacks()/hasPack() (the shared sanitizer + sidebar icon resolution are
     * unaffected); it is simply never OFFERED as a choice.
     *
     * @return array<string, array{name: string, type?: string, icons: array<string, string>|null, font_css?: string, class_template?: string}>
     */
    public function getRenderablePacks(): array
    {
        return array_filter(
            $this->getPacks(),
            static fn(array $pack): bool => is_array($pack['icons'] ?? null) && $pack['icons'] !== []
        );
    }

    /**
     * {@see getRenderablePacks()} flattened into the JS-facing shape every picker
     * outside the admin SPA consumes: the Custom Fields metabox and the block
     * editor inspector both render tiles from this.
     *
     * A `font` pack ships its icon NAMES as a list plus the class template; an
     * `svg` pack ships the id => markup map. Keeping the shape in one place is
     * what stops the two pickers from drifting apart.
     *
     * @return array<string, array{name: string, type: string, classTemplate: string|null, icons: array<string, string>|list<string>|null}>
     */
    public function renderablePacksPayload(): array
    {
        $out = [];

        foreach ($this->getRenderablePacks() as $packId => $pack) {
            if (($pack['type'] ?? 'svg') === 'font') {
                $out[(string) $packId] = [
                    'name'          => (string) $pack['name'],
                    'type'          => 'font',
                    'classTemplate' => (string) ($pack['class_template'] ?? ''),
                    'icons'         => array_map('strval', array_keys((array) ($pack['icons'] ?? []))),
                ];
                continue;
            }

            $icons = $pack['icons'];
            $out[(string) $packId] = [
                'name'          => (string) $pack['name'],
                'type'          => 'svg',
                'classTemplate' => null,
                'icons'         => is_array($icons) ? $icons : null,
            ];
        }

        return $out;
    }

    /**
     * Turn a stored `"<pack>:<icon>"` value into markup.
     *
     * The stored string is meaningless on its own, and how it renders is the
     * PACK's business, not the consumer's: a `font` pack becomes an `<i class>`
     * built from its `class_template`, an `svg` pack returns its authored markup.
     * Every consumer that wrote this itself assumed the font form and re-derived
     * the class prefix - which is how a value can fail its own validation and
     * render as "nothing was picked".
     *
     * Returns '' when the value is empty, malformed, names an unknown pack, or
     * names an icon the pack does not carry - never a broken tag.
     *
     * `$attrs` are merged onto the `<i>` of a font pack (`class` is appended to the
     * pack's own, never replaces it). They are ignored by an SVG pack, whose markup
     * the theme authored.
     *
     * @param array<string, string|null> $attrs
     */
    public function render(string $stored, array $attrs = []): string
    {
        [$packId, $iconId] = $this->split($stored);
        if ($packId === '') {
            return '';
        }

        $pack = $this->getRenderablePacks()[$packId] ?? null;
        if ($pack === null || !isset($pack['icons'][$iconId])) {
            return '';
        }

        if (($pack['type'] ?? 'svg') !== 'font') {
            // SVG packs hold theme-authored markup - the same trust model every
            // picker already applies when it previews a tile.
            return (string) $pack['icons'][$iconId];
        }

        $class = trim(str_replace('{id}', $iconId, (string) ($pack['class_template'] ?? '')));
        if ($class === '') {
            return '';
        }

        $extraClass = isset($attrs['class']) ? trim((string) $attrs['class']) : '';
        if ($extraClass !== '') {
            $class .= ' ' . $extraClass;
        }
        unset($attrs['class']);

        $rendered = ['class' => $class, 'aria-hidden' => 'true'];
        foreach ($attrs as $name => $value) {
            $name = (string) $name;
            if ($name === '' || $value === null) {
                continue;
            }
            $rendered[$name] = (string) $value;
        }

        $html = '';
        foreach ($rendered as $name => $value) {
            $html .= ' ' . $this->escAttrName($name) . '="' . $this->escAttr($value) . '"';
        }

        return '<i' . $html . '></i>';
    }

    /**
     * The icon-font class a stored value resolves to - `"verba-icons:briefcase"`
     * -> `"ti ti-briefcase"` - for the callers that need to put it on their own
     * element instead of taking the registry's `<i>`.
     *
     * `$fallback` is returned when the value is empty, unknown, or belongs to an
     * SVG pack (which has no class at all); it is returned VERBATIM, so a caller
     * asking for a default glyph gets exactly what it asked for.
     */
    public function className(string $stored, string $fallback = ''): string
    {
        [$packId, $iconId] = $this->split($stored);
        if ($packId === '') {
            return $fallback;
        }

        $pack = $this->getRenderablePacks()[$packId] ?? null;
        if ($pack === null || ($pack['type'] ?? 'svg') !== 'font' || !isset($pack['icons'][$iconId])) {
            return $fallback;
        }

        $class = trim(str_replace('{id}', $iconId, (string) ($pack['class_template'] ?? '')));

        return $class === '' ? $fallback : $class;
    }

    /**
     * Split a stored value into `[pack, icon]`, or `['', '']` when it is not a
     * `"<pack>:<icon>"` pair. A bare icon name is NOT guessed into a pack: which
     * pack it belongs to is exactly the thing the consumer could not know.
     *
     * @return array{0: string, 1: string}
     */
    public function split(string $stored): array
    {
        $stored = trim($stored);
        if ($stored === '' || !str_contains($stored, ':')) {
            return ['', ''];
        }

        [$packId, $iconId] = explode(':', $stored, 2);
        $packId = trim($packId);
        $iconId = trim($iconId);

        return ($packId === '' || $iconId === '') ? ['', ''] : [$packId, $iconId];
    }

    private function escAttr(string $value): string
    {
        return function_exists('esc_attr')
            ? esc_attr($value)
            : htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
    }

    /** Attribute NAMES are not escaped by WP; anything unexpected is dropped. */
    private function escAttrName(string $name): string
    {
        return preg_replace('/[^A-Za-z0-9_:.-]/', '', $name) ?? '';
    }

    public function hasPack(string $packId): bool
    {
        $this->build();
        return isset($this->packs[$packId]);
    }

    /**
     * Deliver every icon-FONT pack to the block-editor CANVAS.
     *
     * The canvas is its own iframe, so a stylesheet enqueued for the editor page
     * never reaches it. `Icons::render()` emits a correct `<i class="ti ti-send">`
     * that renders on the published page and shows a tofu box while editing -
     * which reads as a broken block, not a missing stylesheet.
     *
     * The obvious fix, `add_editor_style()`, is a trap: core INLINES that file
     * into the iframe with no base URL, so a `@font-face` with a relative
     * `src: url("./fonts/tabler-icons.woff2")` resolves against `/wp-admin/` and
     * 404s. `enqueue_block_assets` keeps the stylesheet a LINK, so its own URL is
     * the base and relative paths inside it resolve where the pack put them.
     *
     * Registering a pack with a `font_css` is therefore all a theme has to do:
     * the pack already told the framework where its font lives, and it should not
     * also have to know that this particular pack is a font rather than SVG.
     */
    public function registerEditorFonts(string $ver = '1.0.0'): void
    {
        if (!function_exists('add_action')) {
            return;
        }

        add_action('enqueue_block_assets', function () use ($ver): void {
            // Admin only: the front end gets its icon font from the theme's own
            // stylesheet, and this hook fires there too.
            if (!function_exists('is_admin') || !is_admin()) {
                return;
            }

            $this->enqueueJkdToolkitAdminFonts($ver);
        });
    }

    /**
     * Enqueue every registered icon-FONT pack's stylesheet so a `font` pack's
     * `<i class="...">` glyphs render WHERE A PICKER IS DRAWN. This is the ONE place
     * the rule lives, called from each admin surface that hosts an icon_picker: the
     * SPA admin page (Theme Options), the Customizer controls frame + block editor,
     * and the Custom Fields metabox. `font_css` is a registered style handle
     * (enqueued by handle) OR a stylesheet URL (registered + enqueued ad hoc). SVG
     * packs and the React-only `lucide` pack carry no font and are skipped.
     */
    public function enqueueJkdToolkitAdminFonts(string $ver = '1.0.0'): void
    {
        if (!function_exists('wp_enqueue_style')) {
            return;
        }

        // Two packs can be two faces of ONE stylesheet - an icon set and a social
        // set built from the same font are the ordinary case. The browser fetches
        // that file once either way, but two <link>s for it in the head is us
        // saying the same thing twice.
        $seen = [];

        foreach ($this->getPacks() as $packId => $pack) {
            if (($pack['type'] ?? 'svg') !== 'font') {
                continue;
            }
            $css = (string) ($pack['font_css'] ?? '');
            if ($css === '' || isset($seen[$css])) {
                continue;
            }
            $seen[$css] = true;

            if (function_exists('wp_style_is') && (wp_style_is($css, 'registered') || wp_style_is($css, 'enqueued'))) {
                wp_enqueue_style($css);
                continue;
            }

            // A consumer that already enqueues the same URL under its own handle
            // keeps it - enqueueing it twice would ship the font twice. Our own
            // handle is checked for the same reason, since a page can draw a
            // picker and the canvas in one request.
            $handle = 'jkd-toolkit-iconfont-' . (function_exists('sanitize_key') ? sanitize_key((string) $packId) : (string) $packId);
            if (function_exists('wp_style_is') && wp_style_is($handle, 'enqueued')) {
                continue;
            }

            wp_enqueue_style($handle, $css, [], $ver);
        }
    }

    /**
     * Returns true if the icon exists in the named pack.
     *
     * For the built-in `lucide` pack (whose icons live on the frontend), any
     * non-empty icon name passes - frontend handles fallback for unknown names.
     */
    public function hasIcon(string $packId, string $iconId): bool
    {
        $this->build();

        if (!isset($this->packs[$packId])) {
            return false;
        }

        $icons = $this->packs[$packId]['icons'];

        if ($icons === null) {
            return $iconId !== '';
        }

        return isset($icons[$iconId]);
    }

    /**
     * @param  array<mixed> $packs
     * @return array<string, array{name: string, type: string, icons: array<string, string>|null, font_css?: string, class_template?: string}>
     */
    private function normalizePacks(array $packs): array
    {
        $normalized = [];

        foreach ($packs as $id => $pack) {
            $packId = (string) $id;
            if ($packId === '' || !is_array($pack)) {
                continue;
            }

            $name = (string) ($pack['name'] ?? $packId);

            // Font pack: signalled by a `class_template`. Icons are a LIST of names
            // (the picker renders `<i class="...">`, not inline SVG), normalized to a
            // membership MAP (`name => ''`) so hasIcon()'s isset() validates a pick.
            $classTemplate = isset($pack['class_template']) && is_string($pack['class_template'])
                ? trim($pack['class_template'])
                : '';
            if ($classTemplate !== '') {
                $iconMap = [];
                foreach ($this->resolveFontIconNames($pack) as $iconName) {
                    $iconMap[$iconName] = '';
                }
                $normalized[$packId] = [
                    'name'           => $name,
                    'type'           => 'font',
                    'icons'          => $iconMap,
                    'font_css'       => isset($pack['font_css']) && is_string($pack['font_css'])
                        ? trim($pack['font_css'])
                        : '',
                    'class_template' => $classTemplate,
                ];
                continue;
            }

            $icons = $pack['icons'] ?? null;

            // A pack may ship its icons as a JSON MAP file ({ "id": "<svg>" })
            // instead of a wall of inline SVG in PHP - cleaner for themes and far
            // more review-friendly (e.g. a Tabler-style icons.json). Read locally;
            // no remote fetch.
            if ($icons === null && isset($pack['icons_json']) && is_string($pack['icons_json'])) {
                $icons = $this->loadIconsJson($pack['icons_json']);
            }

            if ($icons !== null) {
                if (!is_array($icons)) {
                    continue;
                }
                $cleanIcons = [];
                foreach ($icons as $iconId => $svg) {
                    $iconId = (string) $iconId;
                    if ($iconId !== '' && is_string($svg)) {
                        $cleanIcons[$iconId] = $svg;
                    }
                }
                $icons = $cleanIcons;
            }

            $normalized[$packId] = [
                'name'  => $name,
                'type'  => 'svg',
                'icons' => $icons,
            ];
        }

        // Always preserve built-in lucide pack
        if (!isset($normalized['lucide'])) {
            $normalized['lucide'] = [
                'name'  => 'Lucide',
                'type'  => 'svg',
                'icons' => null,
            ];
        }

        return $normalized;
    }

    /**
     * Resolve a font pack's icon NAMES from its `icons` (a LIST of names) or an
     * `icons_json` file (a JSON LIST of names). A map is also tolerated - its KEYS
     * are taken as names. Returns a de-duplicated list of non-empty names.
     *
     * @param  array<string, mixed> $pack
     * @return list<string>
     */
    private function resolveFontIconNames(array $pack): array
    {
        $icons = $pack['icons'] ?? null;
        if (!is_array($icons) && isset($pack['icons_json']) && is_string($pack['icons_json'])) {
            $icons = $this->loadIconsJson($pack['icons_json']);
        }
        if (!is_array($icons)) {
            return [];
        }

        $names = [];
        foreach ($icons as $key => $value) {
            // List form ([0 => 'check']) -> the value is the name; map form
            // (['check' => ...]) -> the key is the name.
            $name = is_int($key) ? (is_string($value) ? $value : '') : (string) $key;
            $name = trim($name);
            if ($name !== '') {
                $names[$name] = true;
            }
        }

        return array_keys($names);
    }

    /**
     * Load a pack's icons from a JSON map file: `{ "<id>": "<svg>" }`. Local +
     * readable only (no remote). Returns null on any failure so the pack simply
     * carries no icons.
     *
     * @return array<string, string>|null
     */
    private function loadIconsJson(string $path): ?array
    {
        if ($path === '' || !is_readable($path)) {
            return null;
        }

        $decoded = json_decode((string) file_get_contents($path), true);

        return is_array($decoded) ? $decoded : null;
    }
}
