import { Info, TriangleAlert, OctagonAlert, type LucideIcon } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface NoticeControlProps {
  control: ControlDef;
}

// Maps the declared status to an Alert variant + icon. `danger` -> destructive.
const STATUS_MAP: Record<string, { variant: 'info' | 'warning' | 'destructive'; icon: LucideIcon }> = {
  info: { variant: 'info', icon: Info },
  warning: { variant: 'warning', icon: TriangleAlert },
  danger: { variant: 'destructive', icon: OctagonAlert },
};

/**
 * A value-less informational notice rendered inside a field group. Stores
 * nothing (never reports a value back), honours the control's `condition`
 * (evaluated by ControlRenderer before this renders), and optionally shows a
 * link-styled button under the body from `extra.link_text` + `extra.link_url`.
 */
export function NoticeControl({ control }: NoticeControlProps) {
  const status = String(control.extra?.status ?? 'info');
  const conf = STATUS_MAP[status] ?? STATUS_MAP.info;
  const linkUrl = typeof control.extra?.link_url === 'string' ? control.extra.link_url : '';
  const linkText = typeof control.extra?.link_text === 'string' ? control.extra.link_text : '';

  return (
    // A notice that OPENS a group has nothing above it to be separated from -
    // the card's own top edge is the separation - so it drops the top padding
    // along with the divider, the way a leading heading already does.
    <div className="py-5 border-t border-border first:border-t-0 first:pt-0">
      <Alert variant={conf.variant} icon={conf.icon}>
        {control.label && <AlertTitle>{control.label}</AlertTitle>}
        {control.description && (
          // Notice descriptions are authored in the theme's PHP registration
          // (trusted), and the Alert design tokens already style inline links
          // (`[&_a]:underline`), so render the description as HTML - otherwise an
          // `<a>` in the copy shows up as raw markup text.
          <AlertDescription dangerouslySetInnerHTML={{ __html: control.description }} />
        )}
        {linkUrl && (
          <Button asChild variant="link" size="sm" className="mt-1 h-auto justify-self-start p-0">
            <a href={linkUrl} target="_blank" rel="noopener noreferrer">
              {linkText || linkUrl}
            </a>
          </Button>
        )}
      </Alert>
    </div>
  );
}
