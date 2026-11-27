<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;
use JkdToolkit\Controls\IconPackRegistry;

/**
 * Lookup of per-type SanitizerInterface implementations, shared by every
 * settings store through FieldPipeline. Every value-holding type is registered
 * in the core bootstrap, whichever packages are loaded.
 */
class SanitizerRegistry
{
    /** @var array<string, SanitizerInterface> */
    private array $sanitizers = [];

    public function register(string $type, SanitizerInterface $sanitizer): void
    {
        $this->sanitizers[$type] = $sanitizer;
    }

    public function get(string $type): ?SanitizerInterface
    {
        return $this->sanitizers[$type] ?? null;
    }

    public function has(string $type): bool
    {
        return isset($this->sanitizers[$type]);
    }

    /** The registry with every built-in type, as the core bootstrap binds it. */
    public static function createDefault(?IconPackRegistry $icons = null): self
    {
        $registry = new self();

        // IconPickerSanitizer is stateless; build it once and reuse it
        // for both the icon_picker control and the repeater dispatcher.
        $iconSanitizer = new IconPickerSanitizer(
            $icons ?? IconPackRegistry::getInstance()
        );

        $registry->register('icon_picker', $iconSanitizer);

        $registry->register('dimensions',   new DimensionsSanitizer());
        $registry->register('typography',   new TypographySanitizer());
        $registry->register('multi_select', new MultiSelectSanitizer());
        $registry->register('select2',      new Select2Sanitizer());
        $registry->register('gallery',      new GallerySanitizer());
        $registry->register('url',          new UrlSanitizer());
        $registry->register('choose',       new ChooseSanitizer());
        $registry->register('date',         new DateSanitizer());
        $registry->register('editor',       new EditorSanitizer());
        $registry->register('code',         new CodeSanitizer());
        $registry->register('font_picker',  new FontPickerSanitizer());
        $registry->register('email',        new EmailSanitizer());
        $registry->register('taxonomy',     new TaxonomySanitizer());
        $registry->register('post_object',  new PostObjectSanitizer());
        $registry->register('text',         new TextSanitizer());
        $registry->register('textarea',     new TextSanitizer(multiline: true));
        $registry->register('color',        new ColorSanitizer());
        $registry->register('toggle',       new ToggleSanitizer());

        $number = new NumberSanitizer();
        $registry->register('number', $number);
        $registry->register('range',  $number);

        // select / radio and the Customizer's styled single-pick variants
        // store the same scalar key.
        $choice = new ChoiceSanitizer();
        foreach (['select', 'radio', 'radio_group', 'buttons_group'] as $type) {
            $registry->register($type, $choice);
        }
        $registry->register('checkbox_group', $registry->get('multi_select'));

        $attachment = new AttachmentSanitizer();
        foreach (['image', 'media', 'file'] as $type) {
            $registry->register($type, $attachment);
        }

        // Repeater receives an inner-dispatcher that delegates
        // icon_picker rows to the icon sanitizer (built above).
        $registry->register(
            'repeater',
            new RepeaterSanitizer(
                static function (string $type, mixed $value, array $fieldDef) use ($iconSanitizer) {
                    if ($type === 'icon_picker') {
                        $synthetic = new ControlDefinition(
                            id:      $fieldDef['id']      ?? 'icon',
                            type:    'icon_picker',
                            label:   $fieldDef['label']   ?? '',
                            default: $fieldDef['default'] ?? '',
                            extra:   $fieldDef['extra']   ?? [],
                        );
                        return $iconSanitizer->sanitize($value, $synthetic);
                    }
                    return null;
                },
            ),
        );

        return $registry;
    }
}
