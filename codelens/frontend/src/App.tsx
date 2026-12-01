import { useEffect, useRef, useState } from "react";
import { executeCode } from "./api/client";
import { CodeEditor } from "./components/CodeEditor";
import { ExecutionControls } from "./components/ExecutionControls";
import { ErrorPanel } from "./components/ErrorPanel";
import { examples } from "./examples";
import { usePlayback } from "./playback/usePlayback";
import type { ExecutionTrace } from "./types/trace";
import { Visualization } from "./visualization/Visualization";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export default function App() {
  const [source, setSource] = useState(examples[0].source);
  const [example, setExample] = useState(examples[0].id);
  const [trace, setTrace] = useState<ExecutionTrace | null>(null);
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const sequence = useRef(0);
  const request = useRef<AbortController | null>(null);
  const playback = usePlayback(trace);
  useEffect(() => () => { sequence.current++; request.current?.abort(); }, []);
  const changeSource = (text: string, id = "custom") => {
    sequence.current++; request.current?.abort();
    setSource(text); setExample(id); setTrace(null); setLoading(false); setRequestError(null);
  };
  const run = async () => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    const id = ++sequence.current;
    setLoading(true); setRequestError(null); setTrace(null);
    try {
      const result = await executeCode(source, API_BASE_URL, controller.signal);
      if (id === sequence.current) setTrace(result);
    } catch (error) {
      if (id === sequence.current && !(error instanceof Error && error.name === "AbortError"))
        setRequestError(error instanceof TypeError ? "Couldn't reach the Python backend. Start Flask on port 5001, then try again." : error instanceof Error ? error.message : "The request could not be completed.");
    } finally { if (id === sequence.current) setLoading(false); }
  };
  const snapshot = playback.snapshot;
  const eventLabel = !snapshot ? "Ready when you are" : snapshot.event === "initial" ? "Before execution" : snapshot.event === "complete" ? "Program complete" : snapshot.event === "error" ? `Stopped at line ${snapshot.line ?? "?"}` : `Line ${snapshot.line} completed`;
  return <main>
    <header className="site-header"><a className="brand" href="./"><span className="brand-mark">CL</span>CodeLens<span className="brand-label">EXECUTION LAB</span></a><span className="scope-tag">Python · Variables & arrays</span></header>
    <div className="intro"><div><p className="eyebrow">MAKE THE INVISIBLE VISIBLE</p><h1>See what your code does.</h1><p>Write a little Python. Follow every value, one step at a time.</p></div><div className="intro-note"><strong>Code. Run. Explore.</strong><span>Your program drives every visual.</span></div></div>
    <div className="workspace">
      <section className="panel code-panel" aria-label="Code editor">
        <div className="panel-heading"><h2>Your code</h2><span className="language-tag">Python</span></div>
        <div className="editor-toolbar"><label className="sr-only" htmlFor="examples">Example program</label><select id="examples" value={example} onChange={e => { const selected = examples.find(x => x.id === e.target.value); if (selected) changeSource(selected.source, selected.id); }}>
          {example === "custom" && <option value="custom">Your program</option>}{examples.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
          <button className="primary" disabled={loading} onClick={run}>{loading ? "Running…" : "Run code"}</button></div>
        <CodeEditor source={source} onChange={changeSource} line={snapshot?.line ?? null} error={snapshot?.event === "error"} />
        <div className="editor-footer"><span>{source.split("\n").length} lines</span><span>{trace ? "Edit to start a new run" : "Run your code to create a trace"}</span></div>
        <details className="syntax-help"><summary>What Python can I use?</summary><p>Variables, integers, booleans, strings, None, arithmetic (+ − * // %), lists, negative indexes, and assignments. Calls, loops, imports, and classes are not supported yet.</p><p>Example: <code>values[0] = values[1] + 2</code></p></details>
      </section>
      <section className="panel visualization-panel" aria-label="Visualization workspace">
        <div className="panel-heading"><h2>Watch it happen</h2><span className={`event-tag ${snapshot?.event === "error" ? "error-tag" : ""}`} aria-live="polite">{eventLabel}</span></div>
        <div className="legend"><span><i className="legend-read" />Read</span><span><i className="legend-write" />Changed</span><span><i className="legend-reference" />Reference</span><span className="legend-note">Select a box to inspect it</span></div>
        <Visualization snapshot={snapshot} />
        <ExecutionControls playback={playback} available={trace !== null} />
      </section>
    </div>
    {requestError && <section className="request-error" role="alert">{requestError}</section>}
    {trace?.diagnostic && <ErrorPanel diagnostic={trace.diagnostic} onInspect={() => playback.goTo(playback.last)} />}
    <footer className="page-footer"><span>Every frame comes from your Python execution.</span><span>Step backward anytime. Your earlier memory stays intact.</span></footer>
  </main>;
}
