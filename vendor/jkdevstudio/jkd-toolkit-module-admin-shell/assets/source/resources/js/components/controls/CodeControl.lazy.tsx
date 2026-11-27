import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface CodeControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

export function CodeControl({ value, onChange, control }: CodeControlProps) {
  const language = control.extra?.language === 'html' ? 'html' : 'css';
  const extensions = useMemo(() => (language === 'html' ? [html()] : [css()]), [language]);

  return (
    <div className="rounded-lg border border-border bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-border bg-muted px-3 py-1.5">
        <span className="text-2xs font-mono uppercase tracking-wider text-muted-foreground">
          {language}
        </span>
      </div>
      <CodeMirror
        value={typeof value === 'string' ? value : ''}
        height="240px"
        extensions={extensions}
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: false }}
        onChange={(v) => onChange(v)}
        theme="light"
      />
    </div>
  );
}
