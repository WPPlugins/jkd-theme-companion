import { useEffect, useId, useRef } from 'react';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface EditorControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

// Minimal shape of the global wp.editor API we touch (no @types/wordpress__editor).
interface WpEditor {
  initialize: (id: string, settings: Record<string, unknown>) => void;
  remove: (id: string) => void;
  getContent: (id: string) => string;
}
interface TinyMceEditor {
  getContent: () => string;
  setContent: (html: string) => void;
  on: (event: string, cb: () => void) => void;
}
interface TinyMceGlobal {
  get: (id: string) => TinyMceEditor | null;
}

/**
 * WYSIWYG control backed by the native WordPress editor (wp.editor / TinyMCE).
 *
 * TinyMCE owns its DOM once initialized, so the textarea is uncontrolled after
 * boot: edits flow out via the editor's change events, and an external value
 * change (e.g. a reset-to-default) is pushed back in via setContent only when it
 * actually differs from the live editor content. Falls back to a plain textarea
 * when wp.editor is unavailable (scripts not enqueued).
 */
export function EditorControl({ value, onChange, control }: EditorControlProps) {
  const reactId = useId();
  // wp.editor needs a DOM-id-safe handle (no colons from useId).
  const editorId = `jkd-editor-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastEmitted = useRef<string>('');

  const initial = typeof value === 'string' ? value : (typeof control.default === 'string' ? control.default : '');
  const initialRef = useRef(initial);

  // Boot wp.editor once on mount; tear it down on unmount.
  useEffect(() => {
    const wpEditor = (window as unknown as { wp?: { editor?: WpEditor } }).wp?.editor;
    if (!wpEditor) {
      return;
    }
    lastEmitted.current = initialRef.current;

    wpEditor.initialize(editorId, {
      tinymce: {
        wpautop: true,
        toolbar1:
          'formatselect,bold,italic,underline,bullist,numlist,blockquote,alignleft,aligncenter,alignright,link,unlink,forecolor,removeformat,undo,redo',
        setup: (editor: TinyMceEditor) => {
          const sync = () => {
            const html = editor.getContent();
            lastEmitted.current = html;
            onChangeRef.current(html);
          };
          editor.on('change keyup undo redo SetContent', sync);
        },
      },
      quicktags: { buttons: 'strong,em,link,ul,ol,li,block,close' },
      mediaButtons: true,
    });

    return () => {
      wpEditor.remove(editorId);
    };
    // editorId is stable for the component lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorId]);

  // Push external value changes (reset/import) into the live TinyMCE instance.
  useEffect(() => {
    const incoming = typeof value === 'string' ? value : '';
    if (incoming === lastEmitted.current) {
      return;
    }
    const tinymce = (window as unknown as { tinymce?: TinyMceGlobal }).tinymce;
    const instance = tinymce?.get(editorId);
    if (instance) {
      lastEmitted.current = incoming;
      instance.setContent(incoming);
    } else if (textareaRef.current) {
      // wp.editor unavailable: keep the fallback textarea in sync.
      textareaRef.current.value = incoming;
    }
  }, [value, editorId]);

  return (
    <textarea
      id={editorId}
      // WP's own class - `wp_editor()` emits it in PHP, `wp.editor.initialize`
      // does not. Without it core's editor.css never claims the textarea, so it
      // renders at the default <textarea> width instead of filling the container.
      className="wp-editor-area"
      ref={textareaRef}
      defaultValue={initial}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
