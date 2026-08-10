<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Storage;

use JkdToolkit\Storage\OptionStorage;

/**
 * Per-site font usage index.
 *
 * Stored under `fonts.usage` inside the theme's single `<slug>_settings`
 * wp_options row (owned by OptionStorage). Autoload:no.
 *
 * Shape - reverse index: font slug > list of control IDs using it.
 * [
 *   'inter' => ['header_font', 'body_font'],
 *   'playfair-display' => ['heading_font'],
 * ]
 */
class FontUsageStorage
{
    private const NAMESPACE = 'fonts.usage';

    private OptionStorage $storage;

    public function __construct(string $slug)
    {
        $this->storage = new OptionStorage($slug);
    }

    /**
     * @return array<string, list<string>>
     */
    public function getAll(): array
    {
        return $this->storage->namespaceAll(self::NAMESPACE);
    }

    /**
     * @return list<string>
     */
    public function getControlsForFont(string $slug): array
    {
        return $this->getAll()[$slug] ?? [];
    }

    /**
     * @return list<string> All font slugs currently in use.
     */
    public function getUsedSlugs(): array
    {
        return array_keys($this->getAll());
    }

    /**
     * Record that $controlId uses the font identified by $slug.
     */
    public function track(string $slug, string $controlId): void
    {
        $controls = $this->getControlsForFont($slug);
        if (!in_array($controlId, $controls, true)) {
            $controls[] = $controlId;
        }
        $this->storage->set(self::NAMESPACE, $slug, $controls);
    }

    /**
     * Remove a control's usage entry for a specific font.
     * Auto-removes the slug key when no controls remain.
     */
    public function untrack(string $slug, string $controlId): void
    {
        $controls = $this->getControlsForFont($slug);
        if ($controls === []) {
            return;
        }
        $remaining = array_values(array_filter(
            $controls,
            fn(string $id) => $id !== $controlId,
        ));
        if ($remaining === []) {
            $this->storage->delete(self::NAMESPACE, $slug);
        } else {
            $this->storage->set(self::NAMESPACE, $slug, $remaining);
        }
    }

    /**
     * Remove all usage records for a given control across every font.
     */
    public function untrackControl(string $controlId): void
    {
        $all = $this->getAll();
        foreach ($all as $slug => $controls) {
            $remaining = array_values(array_filter(
                $controls,
                fn(string $id) => $id !== $controlId,
            ));
            if ($remaining === []) {
                unset($all[$slug]);
            } else {
                $all[$slug] = $remaining;
            }
        }
        $this->storage->set(self::NAMESPACE, '', $all);
    }

    /**
     * Replace the full usage map for a control in one write.
     * Removes the control from any previously-tracked slugs not in $slugs.
     *
     * @param list<string> $slugs
     */
    public function setControlFonts(string $controlId, array $slugs): void
    {
        $all = $this->getAll();

        // Untrack from slugs no longer used by this control.
        foreach ($all as $slug => $controls) {
            if (!in_array($slug, $slugs, true)) {
                $remaining = array_values(array_filter(
                    $controls,
                    fn(string $id) => $id !== $controlId,
                ));
                if ($remaining === []) {
                    unset($all[$slug]);
                } else {
                    $all[$slug] = $remaining;
                }
            }
        }

        // Track each new slug.
        foreach ($slugs as $slug) {
            if (!isset($all[$slug])) {
                $all[$slug] = [];
            }
            if (!in_array($controlId, $all[$slug], true)) {
                $all[$slug][] = $controlId;
            }
        }

        $this->storage->set(self::NAMESPACE, '', $all);
    }
}
