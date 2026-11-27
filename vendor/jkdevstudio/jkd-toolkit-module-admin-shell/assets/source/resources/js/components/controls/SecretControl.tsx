import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface SecretControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

/**
 * The masked sentinel the server sends for a STORED secret. The real value
 * (plaintext or ciphertext) never reaches the browser - the sentinel only
 * carries a "set" flag and a last-4-chars hint. Posted back verbatim for an
 * unchanged field, which the server reads as "keep the existing secret".
 */
interface SecretSentinel {
  __jkd_secret: true;
  hint?: string;
}

function isSecretSet(value: unknown): value is SecretSentinel {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { __jkd_secret?: unknown }).__jkd_secret === true
  );
}

/**
 * Secret / API-key control. A stored value shows as asterisks + a last-4 hint
 * (never the real value); Replace swaps in an empty input
 * for a new key (leaving it blank and saving clears the stored secret). During
 * entry an eye toggle reveals what you type (only possible before saving - the
 * value is never sent back once stored).
 */
export function SecretControl({ value, onChange, control }: SecretControlProps) {
  const isSet = isSecretSet(value);
  const [editing, setEditing] = useState(false);
  const [reveal, setReveal] = useState(false);

  // A fresh sentinel means the field is saved/unchanged: return to the masked
  // view. Runs after a successful save too (the server re-sends the sentinel),
  // so the input collapses back to asterisks.
  useEffect(() => {
    if (isSecretSet(value)) {
      setEditing(false);
      setReveal(false);
    }
  }, [value]);

  // Masked view: a secret is stored and the user has not chosen to replace it.
  if (isSet && !editing) {
    const hint = typeof value.hint === 'string' ? value.hint : '';
    return (
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Input
            type="text"
            readOnly
            value={'*'.repeat(12) + hint}
            className="font-mono text-muted-foreground"
            aria-label={__( 'Stored secret (hidden)', 'jkd-toolkit' )}
          />
        </div>
        <Button
          type="button"
          variant="default"
          className="h-[35px]"
          onClick={() => setEditing(true)}
        >
          {__( 'Replace', 'jkd-toolkit' )}
        </Button>
      </div>
    );
  }

  // Edit / unset: real input with a reveal toggle. In "Replace" mode the parent
  // value stays the sentinel (preserve) until the user types; emptying the field
  // then leaves '' (wipe on save) - so Replace + save with a blank input clears
  // the stored secret.
  const str = typeof value === 'string' ? value : '';
  const placeholder =
    typeof control.extra?.placeholder === 'string'
      ? control.extra.placeholder
      : __( 'Enter secret value...', 'jkd-toolkit' );

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Input
          type={reveal ? 'text' : 'password'}
          value={str}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          className="pr-10 font-mono"
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setReveal((r) => !r)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          aria-label={reveal ? __( 'Hide value', 'jkd-toolkit' ) : __( 'Show value', 'jkd-toolkit' )}
        >
          {reveal ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}
