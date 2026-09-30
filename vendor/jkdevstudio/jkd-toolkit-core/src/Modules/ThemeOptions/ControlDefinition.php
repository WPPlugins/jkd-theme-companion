<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Immutable value object representing a single control (field) definition.
 *
 * Built-in types: text, textarea, color, image, toggle, select, number, range, radio.
 * Extended types added in v2.1: icon_picker, dimensions, typography, repeater, multi_select,
 * gallery, url, code, choose, date. Later: select2 (searchable single/multiple dropdown).
 */
class ControlDefinition
{
    /**
     * Memoized result of {@see resolvedChoices()}. Non-readonly (the callback is
     * invoked lazily, once per request-lived instance). Never serialized.
     *
     * @var array<int|string, string>|null
     */
    private ?array $resolvedChoicesCache = null;

    /**
     * Companion to {@see $resolvedChoicesCache}: optional per-option left-of-label
     * icon/HTML ({value => trusted-html}), harvested from the same choices_callback
     * output. Empty for plain {value => label} callbacks. Never serialized directly.
     *
     * @var array<string, string>|null
     */
    private ?array $resolvedChoiceIconsCache = null;

    /**
     * @param string                            $id          Unique control identifier
     * @param string                            $type        Control type
     * @param string                            $label       Human-readable label
     * @param string                            $description Optional description shown below the control
     * @param mixed                             $default     Default value used when no stored value exists.
     *                                                       For a responsive control this may be a SCALAR (same default
     *                                                       for every breakpoint) OR a per-breakpoint map
     *                                                       { desktop?, tablet?, mobile? } - each breakpoint gets its own
     *                                                       default, inheriting (mobile <- tablet <- desktop) for absent keys.
     * @param array<string, string>             $choices     Value => label pairs (for select, radio, multi_select, choose)
     * @param int|float|null                    $min         Minimum value (for number, range)
     * @param int|float|null                    $max         Maximum value (for number, range)
     * @param int|float|null                    $step        Step increment (for number, range). Float (e.g. 0.1) enables float values.
     * @param bool                              $sensitive   Whether the value should be masked in UI
     * @param array<int, array<string, mixed>>  $output      CSS output bindings: [['selector' => '.x', 'property' => 'color', 'value_pattern' => '{value}px', 'media' => '(min-width: 768px)'], ...]
     * @param array<string, mixed>|null         $condition   Conditional render expression - single {control, op, value} or compound {relation, conditions}
     * @param bool                              $responsive  When true, value is structured as a per-breakpoint map
     * @param list<string>                      $breakpoints The breakpoints the value carries, in cascade order. Empty
     *                                                       means the core three ({@see Breakpoints}); a control opts into
     *                                                       `laptop` / `tablet_portrait` by declaring
     *                                                       `'responsive' => ['laptop', ...]`, which the registrar resolves
     *                                                       into this list. Read it through activeBreakpoints().
     * @param string|null                       $units       CSS unit suffix appended automatically when output binding has no value_pattern (px, rem, %, em, etc.)
     * @param string|null                       $selector    Default CSS selector for output bindings (defaults to ':root')
     * @param string|null                       $cssToken    Declarative CSS custom-property name this control's value is written to,
     *                                                       e.g. '--fontSize-h1'. When set, the control emits
     *                                                       `{scope} { {cssToken}: {value}{units} }` instead of the implicit
     *                                                       `--jkd-{id}` variable, and that declaration is routed to the
     *                                                       `$cssFileSlug` stylesheet via wp_add_inline_style(). This removes the
     *                                                       need for a theme-side manual value->token mapping. Applies to scalar
     *                                                       style controls (color, number, range, ...) and font_picker.
     * @param string                            $scope       Selector the css_token is written to. 'root' (default) -> `:root`;
     *                                                       any other value is used verbatim as a CSS selector, e.g. '.jkd-postGrid'.
     *                                                       Ignored unless $cssToken is set.
     * @param string|null                       $cssFileSlug Registered stylesheet handle the css_token CSS is attached to via
     *                                                       wp_add_inline_style() (correct cascade order, after the file loads).
     *                                                       May name MULTIPLE handles comma-separated ('jkd-main, jkd-editor') -
     *                                                       the same token CSS attaches to each, so a token can be mirrored into
     *                                                       e.g. the front-end sheet AND a block-editor sheet. When null, the CSS
     *                                                       is injected into a dedicated jkd-toolkit-managed virtual stylesheet
     *                                                       instead. Ignored unless $cssToken is set.
     * @param array<string, mixed>              $extra       Type-specific configuration bag (icon pack id, repeater rows schema, typography fields, dimensions allowed_units, etc.)
     * @param callable|null                     $choicesCallback Lazy option resolver for large `select2` sets (authors, terms, posts).
     *                                                       Stored uninvoked at registration - so the `register` filter running on
     *                                                       every request costs nothing - and called ONLY when the admin schema is
     *                                                       serialized or a value is sanitized on save/import (see resolvedChoices()).
     *                                                       Its return value ({key => label}) is appended after any static $choices.
     * @param callable|null                     $searchCallback  AJAX remote-search resolver for UNBOUNDED `select2` sets (posts).
     *                                                       Signature `(string $query, int $limit): array` returning {value => label}
     *                                                       (or a list of {value, label}). Invoked ONLY by the select2 search REST
     *                                                       route, never at registration or on the front end. When set, no full
     *                                                       option set ships in the schema - the SPA fetches matches on demand.
     * @param callable|null                     $resolveCallback Companion to $searchCallback: `(array<string> $values): array`
     *                                                       returning {value => label} for ALREADY-SELECTED values, so the picker can
     *                                                       label its current chips without a full option set. Optional - labels fall
     *                                                       back to the raw value when absent.
     * @param callable|null                     $actionCallback  Handler for a `button` control - an arbitrary callable invoked with a
     *                                                       single {@see \JkdToolkit\Modules\ThemeOptions\Action\ActionContext} when the
     *                                                       button is pressed. Stored uninvoked at registration (like $searchCallback)
     *                                                       and run ONLY by the action REST route. The handler is generic - it is not
     *                                                       bound to Theme Options storage or any concrete feature; it drives the
     *                                                       context (log / progress / continue / success / error) and the button reacts.
     * @param bool|string                       $exposeToJs  Opt-in: hand this control's value to front-end JS through
     *                                                       {@see \JkdToolkit\Theme::exposeSettingsTo()}. `true` uses the control
     *                                                       id as the key, a string renames it. Default false - anything a theme
     *                                                       has not marked stays out of the page source.
     * @param callable|null                     $activeCallback  `(): bool` - whether the control is shown right now. Asked when the
     *                                                       admin schema is serialized, never at registration: registration can run
     *                                                       before `init` has finished, so state that only settles on `init` (a
     *                                                       connected AI provider, an active plugin) reads wrong there. Same idea as
     *                                                       the native Customizer's `active_callback`. The value is kept either way.
     */
    public function __construct(
        public readonly string $id,
        public readonly string $type,
        public readonly string $label,
        public readonly string $description = '',
        public readonly mixed $default = '',
        public readonly array $choices = [],
        public readonly int|float|null $min = null,
        public readonly int|float|null $max = null,
        public readonly int|float|null $step = null,
        public readonly bool $sensitive = false,
        public readonly array $output = [],
        public readonly ?array $condition = null,
        public readonly bool $responsive = false,
        public readonly ?string $units = null,
        public readonly ?string $selector = null,
        public readonly ?string $cssToken = null,
        public readonly string $scope = 'root',
        public readonly ?string $cssFileSlug = null,
        public readonly array $extra = [],
        public readonly ?bool $translatable = null,
        public readonly string $hintText = '',
        public readonly string $hintUrl = '',
        public readonly bool $readonly = false,
        public readonly string $readonlyNote = '',
        public readonly mixed $choicesCallback = null,
        public readonly mixed $searchCallback = null,
        public readonly mixed $resolveCallback = null,
        public readonly mixed $actionCallback = null,
        public readonly bool|string $exposeToJs = false,
        public readonly array $breakpoints = [],
        public readonly mixed $activeCallback = null,
    ) {}

    /**
     * The breakpoints this control authors, in cascade order - empty when the
     * control is not responsive. A responsive control that named no extras gets
     * the core three, so every consumer can iterate this one list instead of
     * branching on whether the extras were declared.
     *
     * `desktop` is the base block and is always in the list, named or not - the
     * same guarantee {@see Breakpoints::resolve()} makes, so a definition built by
     * hand (a block field) cannot end up with overrides and no base to override.
     *
     * @return list<string>
     */
    public function activeBreakpoints(): array
    {
        if (!$this->responsive) {
            return [];
        }

        return $this->breakpoints === []
            ? Breakpoints::core()
            : Breakpoints::order(array_merge([Breakpoints::DESKTOP], $this->breakpoints));
    }

    /**
     * Control types whose stored value is a credential.
     *
     * The single list consulted by every pass that decides whether a value may
     * LEAVE the site - the three front-end exposure collectors and the demo-pack
     * exporter - so adding a type here closes all of them at once instead of one
     * guard at a time. (The encrypt-on-save path in `ThemeOptionsStorage` is
     * separate: it is tied to what `SecretService` can actually encrypt.)
     *
     * @var list<string>
     */
    public const SECRET_TYPES = ['password'];

    /**
     * The key this control publishes under in the front-end settings payload, or
     * null when it is not exposed.
     *
     * A secret is never exposed, flag or no flag: Theme::option() hands `password`
     * controls back DECRYPTED, and the payload is printed into the page source.
     */
    public function exposedJsKey(): ?string
    {
        if ($this->exposeToJs === false || $this->exposeToJs === '') {
            return null;
        }

        if ($this->isSecret()) {
            return null;
        }

        return is_string($this->exposeToJs) ? $this->exposeToJs : $this->id;
    }

    /**
     * Whether this control's value must never leave the site: a credential type
     * (directly or nested) or a control the theme flagged `sensitive`. Read by the
     * front-end exposure collector, the backup export and the demo-pack export.
     */
    public function isSecret(): bool
    {
        return $this->sensitive || self::holdsSecret($this->type, $this->extra);
    }

    /**
     * Whether a control of this type/extra shape holds a credential - directly, or
     * inside its declared sub-fields.
     *
     * The nested scan is not hypothetical: a `repeater` row schema takes arbitrary
     * inner types, and `RepeaterSanitizer` has no `password` branch - such a
     * sub-value is sanitized as plain text and stored UNENCRYPTED, since
     * `ThemeOptionsStorage` only encrypts top-level `password` controls. Exposing
     * the row array would put that plaintext straight into the page source.
     *
     * @param array<string, mixed> $extra Type-specific config bag.
     */
    public static function holdsSecret(string $type, array $extra = []): bool
    {
        if (in_array($type, self::SECRET_TYPES, true)) {
            return true;
        }

        // Only a row/child SCHEMA ({id, type, ...}) can carry a nested control
        // type; `typography` declares `fields` as a flat list of axis names.
        foreach ((array) ($extra['fields'] ?? []) as $field) {
            if (is_array($field) && in_array((string) ($field['type'] ?? ''), self::SECRET_TYPES, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Coerce a declared `expose_to_js` to the bool|string the property accepts:
     * a non-empty string is an alias, anything else is a plain on/off flag.
     */
    public static function normalizeExposeToJs(mixed $value): bool|string
    {
        if (is_string($value)) {
            return $value === '' ? false : $value;
        }

        return (bool) $value;
    }

    /**
     * Effective choices for this control: the static `$choices` map with the
     * `$choicesCallback` result appended (memoized per instance).
     *
     * The callback is invoked here and NOWHERE else, so it runs only on the
     * admin surfaces that call this (schema serialization in toArray(), plus
     * save/import sanitization) - never on the front-end read path, which reads
     * the static `$choices` directly and skips callback-driven controls.
     *
     * @return array<int|string, string>
     */
    public function resolvedChoices(): array
    {
        if ($this->choicesCallback === null) {
            return $this->choices;
        }

        if ($this->resolvedChoicesCache !== null) {
            return $this->resolvedChoicesCache;
        }

        $data = $this->normalizeOptionData(
            is_callable($this->choicesCallback) ? (array) call_user_func($this->choicesCallback) : [],
        );

        // Static choices keep their position/precedence; the callback appends.
        $this->resolvedChoicesCache     = $this->choices + $data['labels'];
        $this->resolvedChoiceIconsCache = $data['icons'];

        return $this->resolvedChoicesCache;
    }

    /**
     * Optional per-option left-of-label icon/HTML for the resolved choices
     * ({value => trusted-html}). Only choices_callback rows carrying an `icon`
     * (or `html`) key populate this; a plain {value => label} callback yields [].
     *
     * @return array<string, string>
     */
    public function resolvedChoiceIcons(): array
    {
        if ($this->choicesCallback === null) {
            return [];
        }
        if ($this->resolvedChoiceIconsCache === null) {
            $this->resolvedChoices();
        }

        return $this->resolvedChoiceIconsCache ?? [];
    }

    /**
     * Whether the control is shown now - see $activeCallback.
     */
    public function isActive(): bool
    {
        return !is_callable($this->activeCallback) || (bool) call_user_func($this->activeCallback);
    }

    /**
     * Whether this control resolves its options lazily via a callback.
     */
    public function hasChoicesCallback(): bool
    {
        return $this->choicesCallback !== null;
    }

    /**
     * Whether this control fetches its options over AJAX (remote search) rather
     * than shipping a full option set in the schema.
     */
    public function hasSearchCallback(): bool
    {
        return $this->searchCallback !== null;
    }

    /**
     * Whether this control (a `button`) carries an action handler to run when
     * pressed. Stored uninvoked at registration, run only by the action route.
     */
    public function hasActionCallback(): bool
    {
        return $this->actionCallback !== null;
    }

    /**
     * Whether this control's choices are registered contextually (block
     * patterns, Elementor templates, ...) and so can be ABSENT or incomplete on
     * the request that validates a save or read. When true the stored value is
     * trusted as an opaque key: choice-membership validation is skipped on save,
     * read-coercion and import - mirroring how a remote `select2` already trusts
     * its keys - so a valid selection is never reset to the default merely
     * because its source was not registered in the current request context.
     * Opt-in via `extra.dynamic_choices`.
     */
    public function hasDynamicChoices(): bool
    {
        return !empty($this->extra['dynamic_choices']);
    }

    /**
     * Run the AJAX search callback for a query. Returns a list of
     * {value, label, icon?} rows (icon = trusted left-of-label HTML, present only
     * when the callback supplies it). Empty when no callback is set.
     *
     * @return list<array{value: string, label: string, icon?: string}>
     */
    public function searchOptions(string $query, int $limit): array
    {
        if (!is_callable($this->searchCallback)) {
            return [];
        }

        return $this->normalizeOptionRows((array) call_user_func($this->searchCallback, $query, $limit));
    }

    /**
     * Resolve labels (and optional icons) for already-selected values, for chip
     * display. Falls back to value-as-label when no resolve callback is set.
     *
     * @param  list<string> $values
     * @return list<array{value: string, label: string, icon?: string}>
     */
    public function resolveOptions(array $values): array
    {
        if (!is_callable($this->resolveCallback)) {
            $out = [];
            foreach ($values as $v) {
                $out[] = ['value' => (string) $v, 'label' => (string) $v];
            }
            return $out;
        }

        return $this->normalizeOptionRows(
            (array) call_user_func($this->resolveCallback, array_map('strval', $values)),
        );
    }

    /**
     * Accept either an associative {value => label} map or a list of
     * {value, label, icon?} rows and split it into parallel label + icon maps.
     * The `icon` (or legacy `html`) key is trusted theme-authored markup shown to
     * the left of the label; absent for plain string maps.
     *
     * @param  array<int|string, mixed> $raw
     * @return array{labels: array<string, string>, icons: array<string, string>}
     */
    private function normalizeOptionData(array $raw): array
    {
        $labels = [];
        $icons  = [];

        foreach ($raw as $key => $val) {
            if (is_array($val) && array_key_exists('value', $val)) {
                $value          = (string) $val['value'];
                $labels[$value] = (string) ($val['label'] ?? $val['value']);
                $icon           = $val['icon'] ?? ($val['html'] ?? null);
                if (is_string($icon) && $icon !== '') {
                    $icons[$value] = $icon;
                }
                continue;
            }

            if (is_scalar($val)) {
                $labels[(string) $key] = (string) $val;
            }
        }

        return ['labels' => $labels, 'icons' => $icons];
    }

    /**
     * Normalize raw callback output to a list of {value, label, icon?} rows.
     *
     * @param  array<int|string, mixed> $raw
     * @return list<array{value: string, label: string, icon?: string}>
     */
    private function normalizeOptionRows(array $raw): array
    {
        $data = $this->normalizeOptionData($raw);
        $rows = [];
        foreach ($data['labels'] as $value => $label) {
            $row = ['value' => (string) $value, 'label' => $label];
            if (isset($data['icons'][$value])) {
                $row['icon'] = $data['icons'][$value];
            }
            $rows[] = $row;
        }

        return $rows;
    }

    /**
     * Whether this control's stored string value should be registered for
     * translation (WPML/Polylang `<admin-texts>`). Explicit `$translatable`
     * wins; otherwise text-bearing controls default to translatable, everything
     * else (colors, numbers, images, toggles...) does not.
     */
    public function isTranslatable(): bool
    {
        if ($this->translatable !== null) {
            return $this->translatable;
        }

        return in_array($this->type, ['text', 'textarea'], true);
    }

    /**
     * Control types that hold a structured (multi-part or list) value, or hold no
     * value at all. A read-only lock only makes sense for a single scalar value,
     * so these types are excluded from the read-only capability.
     *
     * @var list<string>
     */
    private const NON_SCALAR_TYPES = [
        'dimensions',
        'typography',
        'repeater',
        'gallery',
        'multi_select',
        'post_object',
        'notice',
        'heading',
        'button',
    ];

    /**
     * Whether this control holds a single scalar value (so it can be locked).
     * A `select2` in multiple mode stores a list, so it is treated as non-scalar.
     */
    public function isScalarType(): bool
    {
        if (in_array($this->type, self::NON_SCALAR_TYPES, true)) {
            return false;
        }

        if ($this->type === 'select2' && !empty($this->extra['multiple'])) {
            return false;
        }

        return true;
    }

    /**
     * Whether the read-only lock is in effect: requested AND the control holds a
     * single scalar value. Requesting read-only on a non-scalar control is a
     * no-op, so the flag reported to the SPA and enforced on save is this one.
     */
    public function isReadonlyEffective(): bool
    {
        return $this->readonly && $this->isScalarType();
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id'          => $this->id,
            'type'        => $this->type,
            'label'       => $this->label,
            'description' => $this->description,
            'default'     => $this->default,
            // resolvedChoices() runs any lazy choices_callback here - toArray() is
            // reached only when building the admin schema payload, so the callback's
            // DB work stays off the front-end read path.
            'choices'     => $this->resolvedChoices(),
            // Optional per-option left-of-label icon/HTML for select2 choices
            // (choices_callback rows carrying an `icon`). Empty for plain choices.
            'choice_icons' => $this->resolvedChoiceIcons(),
            'min'         => $this->min,
            'max'         => $this->max,
            'step'        => $this->step,
            'sensitive'   => $this->sensitive,
            'output'      => $this->output,
            'condition'   => $this->condition,
            'responsive'  => $this->responsive,
            'breakpoints' => $this->activeBreakpoints(),
            'units'       => $this->units,
            'selector'    => $this->selector,
            'css_token'   => $this->cssToken,
            'scope'       => $this->scope,
            'css_file_slug' => $this->cssFileSlug,
            'extra'       => $this->schemaExtra(),
            'translatable' => $this->isTranslatable(),
            'hint_text'   => $this->hintText,
            'hint_url'    => $this->hintUrl,
            'readonly'    => $this->isReadonlyEffective(),
            'readonly_note' => $this->readonlyNote,
        ];
    }

    /**
     * `extra` as the admin schema sees it.
     *
     * A media control declares `preview_size` as a WordPress size SLUG, which the
     * SPA cannot turn into pixels on its own - registered sizes live in PHP. So the
     * slug is resolved here, once, and the resulting box rides along as
     * `preview_box`. The declaration stays a slug everywhere an author touches it.
     *
     * @return array<string, mixed>
     */
    private function schemaExtra(): array
    {
        $extra = $this->extra;

        // A repeater sub-field is a raw array, so it never reaches
        // resolvedChoices() on its own - its `choices_callback` would never run and
        // the picker would offer whatever was baked in at registration. Resolve it
        // here, where the admin schema is built (the same moment a top-level
        // control's callback fires), and drop the callable, which is not a JSON
        // value.
        if (isset($extra['fields']) && is_array($extra['fields'])) {
            $extra['fields'] = SubFieldChoices::applyAll($extra['fields']);
        }

        if (!in_array($this->type, ['image', 'gallery'], true)) {
            return $extra;
        }

        $box = PreviewSize::declaredBox($extra);
        if ($box !== null) {
            $extra['preview_box'] = $box;
        }

        return $extra;
    }

    /**
     * Return a new ControlDefinition with the given fields overridden - used by
     * the `jkd-toolkit/theme_options/control/{id}` filter to mutate registered
     * controls without breaking the readonly invariant. Unknown overrides
     * (including attempts to change `id` or `type`) are silently ignored; the
     * pair `id+type` is the control's identity and must never change after
     * registration or the storage whitelist breaks.
     *
     * @param array<string, mixed> $overrides
     */
    public function with(array $overrides): self
    {
        // id/type are identity - never overridable from a filter.
        unset($overrides['id'], $overrides['type']);

        return new self(
            id:          $this->id,
            type:        $this->type,
            label:       array_key_exists('label',       $overrides) ? (string) $overrides['label']       : $this->label,
            description: array_key_exists('description', $overrides) ? (string) $overrides['description'] : $this->description,
            default:     array_key_exists('default',     $overrides) ?          $overrides['default']     : $this->default,
            choices:     array_key_exists('choices',     $overrides) ? (array)  $overrides['choices']     : $this->choices,
            min:         array_key_exists('min',         $overrides) ?          $overrides['min']         : $this->min,
            max:         array_key_exists('max',         $overrides) ?          $overrides['max']         : $this->max,
            step:        array_key_exists('step',        $overrides) ?          $overrides['step']        : $this->step,
            sensitive:   array_key_exists('sensitive',   $overrides) ? (bool)   $overrides['sensitive']   : $this->sensitive,
            output:      array_key_exists('output',      $overrides) ? (array)  $overrides['output']      : $this->output,
            condition:   array_key_exists('condition',   $overrides) ? ($overrides['condition'] === null ? null : (array) $overrides['condition']) : $this->condition,
            responsive:  array_key_exists('responsive',  $overrides) ? Breakpoints::resolve($overrides['responsive']) !== [] : $this->responsive,
            units:       array_key_exists('units',       $overrides) ? ($overrides['units']    === null ? null : (string) $overrides['units'])    : $this->units,
            selector:    array_key_exists('selector',    $overrides) ? ($overrides['selector'] === null ? null : (string) $overrides['selector']) : $this->selector,
            cssToken:    array_key_exists('css_token',   $overrides) ? ($overrides['css_token'] === null ? null : (string) $overrides['css_token']) : $this->cssToken,
            scope:       array_key_exists('scope',       $overrides) ? (string) $overrides['scope']       : $this->scope,
            cssFileSlug: array_key_exists('css_file_slug', $overrides) ? ($overrides['css_file_slug'] === null ? null : (string) $overrides['css_file_slug']) : $this->cssFileSlug,
            extra:       array_key_exists('extra',       $overrides) ? (array)  $overrides['extra']       : $this->extra,
            translatable: array_key_exists('translatable', $overrides) ? ($overrides['translatable'] === null ? null : (bool) $overrides['translatable']) : $this->translatable,
            hintText:    array_key_exists('hint_text',   $overrides) ? (string) $overrides['hint_text']   : $this->hintText,
            hintUrl:     array_key_exists('hint_url',    $overrides) ? (string) $overrides['hint_url']    : $this->hintUrl,
            readonly:    array_key_exists('readonly',    $overrides) ? (bool)   $overrides['readonly']    : $this->readonly,
            readonlyNote: array_key_exists('readonly_note', $overrides) ? (string) $overrides['readonly_note'] : $this->readonlyNote,
            choicesCallback: array_key_exists('choices_callback', $overrides) ? $overrides['choices_callback'] : $this->choicesCallback,
            searchCallback:  array_key_exists('search_callback',  $overrides) ? $overrides['search_callback']  : $this->searchCallback,
            resolveCallback: array_key_exists('resolve_callback', $overrides) ? $overrides['resolve_callback'] : $this->resolveCallback,
            actionCallback:  array_key_exists('action',           $overrides) ? $overrides['action']           : $this->actionCallback,
            exposeToJs:      array_key_exists('expose_to_js',     $overrides) ? self::normalizeExposeToJs($overrides['expose_to_js']) : $this->exposeToJs,
            // A `responsive` override may itself name the extras, so it re-derives the
            // list unless an explicit `breakpoints` override already settled it.
            breakpoints:     array_key_exists('breakpoints',      $overrides) ? Breakpoints::order((array) $overrides['breakpoints'])
                : (array_key_exists('responsive', $overrides) ? Breakpoints::resolve($overrides['responsive']) : $this->breakpoints),
            activeCallback:  array_key_exists('active_callback',  $overrides) ? $overrides['active_callback']  : $this->activeCallback,
        );
    }

    /**
     * Resolve $scope to a CSS selector: ''/'root' -> ':root', else verbatim.
     */
    public function scopeSelector(): string
    {
        $scope = trim($this->scope);

        if ($scope === '' || strtolower($scope) === 'root') {
            return ':root';
        }

        return $scope;
    }

    /**
     * Whether $step makes this a float control (non-integer step -> float values).
     */
    public function isFloatStep(): bool
    {
        if ($this->step === null) {
            return false;
        }

        return is_float($this->step) && fmod($this->step, 1.0) !== 0.0;
    }
}
