<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\I18n;

/**
 * Collects the translation declarations contributed by the modules that own the
 * data. base never reaches into Pro (Custom Fields) directly - each owning
 * module hooks these filters and returns its own keys:
 *
 *   - jkd-toolkit/i18n/custom_fields       => [ meta_key => action ]  (post-level)
 *   - jkd-toolkit/i18n/custom_term_fields  => [ meta_key => action ]
 *   - jkd-toolkit/i18n/admin_texts         => [ option => [ namespace => [keys] ] ]
 *
 * `action` is one of translate|copy|copy-once|ignore.
 */
class TranslationSources
{
    /**
     * @return array{custom_fields: array<string,string>, custom_term_fields: array<string,string>, admin_texts: array<string,mixed>}
     */
    public function collect(): array
    {
        return [
            'custom_fields'      => (array) apply_filters('jkd-toolkit/i18n/custom_fields', []),
            'custom_term_fields' => (array) apply_filters('jkd-toolkit/i18n/custom_term_fields', []),
            'admin_texts'        => (array) apply_filters('jkd-toolkit/i18n/admin_texts', []),
        ];
    }
}
