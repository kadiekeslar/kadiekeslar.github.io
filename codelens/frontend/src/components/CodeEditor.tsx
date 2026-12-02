import { useEffect, useRef, useState, type KeyboardEvent } from "react";

interface Props { source: string; onChange: (source: string) => void; line: number | null; error: boolean; readOnly?: boolean }

export function CodeEditor({ source, onChange, line, error, readOnly = false }: Props) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [scroll, setScroll] = useState(0);
  const lines = source.split("\n");
  useEffect(() => {
    const element = textarea.current;
    if (line === null || !element || !element.clientHeight) return;
    const top = 20 + (line - 1) * 28;
    if (top < element.scrollTop || top + 28 > element.scrollTop + element.clientHeight) {
      element.scrollTop = Math.max(0, top - element.clientHeight / 2);
      setScroll(element.scrollTop);
    }
  }, [line]);
  const indent = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Tab" || readOnly) return;
    event.preventDefault();
    const element = event.currentTarget;
    const start = element.selectionStart;
    onChange(source.slice(0, start) + "    " + source.slice(element.selectionEnd));
    requestAnimationFrame(() => textarea.current?.setSelectionRange(start + 4, start + 4));
  };
  return <div className={`editor ${error ? "editor-error" : ""}`}>
    <div className="gutter" aria-hidden="true"><div style={{ transform: `translateY(-${scroll}px)` }}>
      {lines.map((_, i) => <div key={i} className={line === i + 1 ? "active-number" : ""}>{i + 1}</div>)}
    </div></div>
    <div className="editor-input">
      {line !== null && <div className="line-highlight" data-testid="line-highlight" data-line={line} style={{ top: 20 + (line - 1) * 28 - scroll }} />}
      <textarea ref={textarea} aria-label="Code" readOnly={readOnly} spellCheck={false} autoCapitalize="off" autoCorrect="off"
        value={source} onChange={e => onChange(e.target.value)} onKeyDown={indent}
        onScroll={e => setScroll(e.currentTarget.scrollTop)} wrap="off" />
    </div>
  </div>;
}
