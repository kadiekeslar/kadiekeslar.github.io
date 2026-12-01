import type { Diagnostic } from "../types/trace";

export function ErrorPanel({ diagnostic, onInspect }: { diagnostic: Diagnostic; onInspect: () => void }) {
  return <section className="error-panel" role="alert">
    <div><strong>{diagnostic.line ? `Stopped at line ${diagnostic.line}` : "Couldn't run this program"}</strong>
      <p>{diagnostic.message}</p><p className="hint">{diagnostic.hint}</p></div>
    <button onClick={onInspect}>Inspect error</button>
  </section>;
}
