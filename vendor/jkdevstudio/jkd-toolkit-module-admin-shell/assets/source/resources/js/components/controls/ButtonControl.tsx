import { useEffect, useRef, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { Info, CircleCheck, TriangleAlert, CircleX, type LucideIcon } from 'lucide-react';
import { apiFetchData } from '@/api/client';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { HintLink } from '../ui/hint-link';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface ButtonControlProps {
  control: ControlDef;
}

type MessageType = 'info' | 'success' | 'warning' | 'error';

interface ActionMessage {
  type: MessageType;
  text: string;
}

// The state the server's ActionContext serializes back on every poll. `done`
// false means "poll again with this cursor"; a terminal `status` closes the run.
interface ActionResult {
  status: 'running' | 'success' | 'error';
  done: boolean;
  progress: number | null;
  messages: ActionMessage[];
  cursor: unknown;
  data: Record<string, unknown>;
}

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

const MESSAGE_ICON: Record<MessageType, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
};

// Message prose and its icon read on the tone tokens, not the Tailwind ramps -
// those are desaturated for chrome, which left a success line a washed sage and
// an info line indistinguishable from the label above it. Prose takes the `text`
// step, the icon the saturated one, same as an alert.
const MESSAGE_TONE: Record<MessageType, string> = {
  info: 'text-[var(--alert-info-text)] [&_svg]:text-[var(--alert-info-icon)]',
  success: 'text-[var(--alert-success-text)] [&_svg]:text-[var(--alert-success-icon)]',
  warning: 'text-[var(--alert-warning-text)] [&_svg]:text-[var(--alert-warning-icon)]',
  error: 'text-[var(--alert-error-text)] [&_svg]:text-[var(--alert-error-icon)]',
};

// A handler that never marks itself done would poll forever; cap the loop so a
// buggy handler surfaces as an error instead of hanging the tab.
const MAX_POLLS = 1000;

function resolveVariant(raw: unknown): ButtonVariant {
  return raw === 'secondary' || raw === 'destructive' ? raw : 'primary';
}

/**
 * A value-less action control: a button wired to an arbitrary server-side
 * handler. Pressing it POSTs to the action route and, while the handler reports
 * `done: false`, keeps polling with the returned cursor - accumulating the log
 * messages and progress the handler pushes, then showing the final result. It
 * stores nothing and reads nothing from the values map; it only runs the action.
 */
export function ButtonControl({ control }: ButtonControlProps) {
  const [running, setRunning] = useState(false);
  const [messages, setMessages] = useState<ActionMessage[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<ActionResult['status'] | null>(null);
  // Guards against a double-click starting a second concurrent poll loop.
  const runningRef = useRef(false);
  // The log scrolls inside a capped box; it follows new lines only while the
  // user is at the bottom, so scrolling up to read is not yanked away.
  const logRef = useRef<HTMLUListElement>(null);
  const followRef = useRef(true);

  useEffect(() => {
    const el = logRef.current;
    if (el && followRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const buttonLabel = String(
    control.extra?.button_label ?? control.label ?? __('Run', 'jkd-toolkit'),
  );
  const runningLabel =
    typeof control.extra?.running_label === 'string'
      ? control.extra.running_label
      : __('Working...', 'jkd-toolkit');
  const variant = resolveVariant(control.extra?.variant);

  const run = async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    followRef.current = true;
    setRunning(true);
    setMessages([]);
    setProgress(null);
    setStatus('running');

    let cursor: unknown = null;

    try {
      for (let i = 0; i < MAX_POLLS; i += 1) {
        const res = await apiFetchData<ActionResult>(
          'theme-options/action',
          {
            method: 'POST',
            body: JSON.stringify({ control: control.id, cursor }),
          },
          __('The action could not be completed.', 'jkd-toolkit'),
        );

        if (Array.isArray(res.messages) && res.messages.length > 0) {
          setMessages((prev) => [...prev, ...res.messages]);
        }
        if (typeof res.progress === 'number') {
          setProgress(res.progress);
        }
        setStatus(res.status);

        if (res.done) return;
        cursor = res.cursor;
      }

      // Fell out of the loop without a terminal `done` - treat as a failure.
      setMessages((prev) => [
        ...prev,
        { type: 'error', text: __('The action did not finish in time.', 'jkd-toolkit') },
      ]);
      setStatus('error');
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { type: 'error', text: err instanceof Error ? err.message : String(err) },
      ]);
      setStatus('error');
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  };

  const progressTone =
    status === 'error' ? 'destructive' : status === 'success' ? 'success' : 'default';

  return (
    <div className="border-t border-border py-5 first:border-t-0 first:pt-0">
      <div className="space-y-3">
        <div>
          {control.label && (
            <p className="text-sm font-medium leading-snug text-foreground">{control.label}</p>
          )}
          {control.description && (
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {control.description}
            </p>
          )}
          {control.hint_url && (
            <HintLink url={control.hint_url} text={control.hint_text} className="mt-2" />
          )}
        </div>

        <Button
          type="button"
          variant={variant === 'secondary' ? 'dark' : variant}
          loading={running}
          loadingText={runningLabel}
          onClick={run}
        >
          {buttonLabel}
        </Button>

        {progress !== null && (
          <Progress value={progress} tone={progressTone} className="max-w-md" />
        )}

        {/* The log is a slab like every other surface - border plus the hard
            bottom edge, no fill. A grey ground under prose that is already
            tone-coloured made the whole block read as disabled. */}
        {messages.length > 0 && (
          <ul
            ref={logRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
            }}
            className="jkd-slab max-h-72 space-y-1.5 overflow-y-auto rounded-lg p-3"
          >
            {messages.map((message, index) => {
              const Icon = MESSAGE_ICON[message.type] ?? Info;
              return (
                <li
                  key={index}
                  className={cn(
                    'flex items-start gap-2 text-sm leading-relaxed',
                    MESSAGE_TONE[message.type] ?? MESSAGE_TONE.info,
                  )}
                >
                  {/* The icon centres on the FIRST line, not on the whole row:
                      a box one line tall does that at any icon size, where a
                      hand-tuned margin drifts the moment the text wraps. */}
                  <span className="flex h-[1.625em] shrink-0 items-center">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span>{message.text}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
