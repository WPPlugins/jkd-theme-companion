import { ExternalLink, Link as LinkIcon } from 'lucide-react';
import { Input } from '../ui/input';
import { Checkbox } from '../ui/checkbox';
import { cn } from '../../lib/utils';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface UrlControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

interface UrlValue {
  url: string;
  is_external: boolean;
  nofollow: boolean;
}

function coerce(raw: unknown): UrlValue {
  if (typeof raw === 'string') {
    return { url: raw, is_external: false, nofollow: false };
  }
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    url: typeof v.url === 'string' ? v.url : '',
    is_external: typeof v.is_external === 'boolean' ? v.is_external : false,
    nofollow: typeof v.nofollow === 'boolean' ? v.nofollow : false,
  };
}

export function UrlControl({ value, onChange, control }: UrlControlProps) {
  const url = coerce(value);

  const update = (next: Partial<UrlValue>) => {
    onChange({ ...url, ...next });
  };

  const extId = `url-ext-${control.id}`;
  const nofollowId = `url-nofollow-${control.id}`;

  return (
    <div className="space-y-2">
      <div className="relative">
        <LinkIcon
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="url"
          inputMode="url"
          value={url.url}
          onChange={(e) => update({ url: e.target.value })}
          placeholder="https://example.com"
          className="pl-9"
        />
      </div>

      <div className="flex items-center gap-4 pt-0.5">
        <label
          htmlFor={extId}
          className={cn(
            'inline-flex items-center gap-2 cursor-pointer select-none text-xs',
            url.is_external ? 'text-primary' : 'text-muted-foreground'
          )}
        >
          <Checkbox
            id={extId}
            checked={url.is_external}
            onCheckedChange={(c) => update({ is_external: Boolean(c) })}
          />
          <ExternalLink size={12} aria-hidden="true" />
          <span>Open in new tab</span>
        </label>

        <label
          htmlFor={nofollowId}
          className={cn(
            'inline-flex items-center gap-2 cursor-pointer select-none text-xs',
            url.nofollow ? 'text-primary' : 'text-muted-foreground'
          )}
        >
          <Checkbox
            id={nofollowId}
            checked={url.nofollow}
            onCheckedChange={(c) => update({ nofollow: Boolean(c) })}
          />
          <span>nofollow</span>
        </label>
      </div>
    </div>
  );
}
