import { useEffect, useMemo, useRef, useState } from "react";
import { executeCode, LanguageChoiceError, type Language } from "./api/client";
import { CodeEditor } from "./components/CodeEditor";
import { ExecutionControls } from "./components/ExecutionControls";
import { explainStep } from "./learning/explainStep";
import { usePlayback } from "./playback/usePlayback";
import type { ExecutionTrace } from "./types/trace";
import { buildScene } from "./visualization/layout";
import { AiView, type AiDiagram, type AiCall } from "./visualization/AiView";
import { Visualization } from "./visualization/Visualization";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
// Wake the free backend without blocking the editor or sending source code.
async function waitForBackend(signal: AbortSignal) {
  if (!API_BASE_URL) return;
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(API_BASE_URL + "/api/health", {signal, cache:"no-store"});
      if (response.ok && ["ready","ok"].includes((await response.json()).status)) return;
    } catch (error) {
      if (signal.aborted) throw error;
    }
    await new Promise<void>((resolve,reject)=>{
      if(signal.aborted){reject(new DOMException("Aborted","AbortError"));return;}
      const stop=()=>{clearTimeout(timer);reject(new DOMException("Aborted","AbortError"));};
      const timer=setTimeout(()=>{signal.removeEventListener("abort",stop);resolve();},2000);
      signal.addEventListener("abort",stop,{once:true});
    });
  }
  throw new Error("The server is still waking up. Try Run again shortly.");
}
const initialCode = "values = [4, 8, 12]\nother = values\nother[1] = 10";

export default function App() {
  const [diagram,setDiagram] = useState<AiDiagram|null>(null);
  const [source, setSource] = useState(initialCode);
  const [trace, setTrace] = useState<ExecutionTrace | null>(null);
  const [loading, setLoading] = useState(false);
  const [waking,setWaking] = useState(false);
  const [starting,setStarting] = useState(Boolean(API_BASE_URL));
  const [language, setLanguage] = useState<Language | null>(null);
  const [choices, setChoices] = useState<Language[]>([]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const sequence = useRef(0);
  const request = useRef<AbortController | null>(null);
  const playback = usePlayback(trace);
  const scene = useMemo(() => buildScene(trace), [trace]);
  const story = useMemo(() => explainStep(source, trace, playback.index, scene.labels), [source, trace, playback.index, scene]);
  useEffect(() => {
    const warmup = new AbortController();
    if(API_BASE_URL) waitForBackend(warmup.signal).catch(()=>{}).finally(()=>{if(!warmup.signal.aborted)setStarting(false);});
    return () => { sequence.current++; request.current?.abort(); warmup.abort(); };
  }, []);
  const changeSource = (text: string) => {
    sequence.current++; request.current?.abort();
    setSource(text); setDiagram(null); setTrace(null); setLoading(false); setWaking(false); setRequestError(null); setChoices([]); setLanguage(null);
  };
  const run = async (selected?: Language) => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    const id = ++sequence.current;
    setLoading(true); setRequestError(null); setDiagram(null); setTrace(null); setChoices([]);
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    try {
      if(API_BASE_URL) {
        setWaking(true);
        await waitForBackend(controller.signal);
        if(id!==sequence.current)return;
        setWaking(false); setStarting(false);
      }
      // Bound the entire run after the server is awake, including network stalls.
      deadline = setTimeout(() => { timedOut = true; controller.abort(); if(id === sequence.current) { sequence.current++; setLoading(false); setWaking(false); setRequestError("The visualization is taking too long. Your code is saved in the editor. Click Run to retry."); } }, 75000);
      let verified: ExecutionTrace | undefined;
      if (!selected) {
        try {
          verified = await executeCode(source, API_BASE_URL, controller.signal, language ?? undefined);
          if (id !== sequence.current) return;
          if (verified.status === "completed" || (verified.diagnostic && !["UNSUPPORTED_SYNTAX","SYNTAX_ERROR"].includes(verified.diagnostic.code))) {
            const calls=(verified as ExecutionTrace & {calls?:AiCall[]}).calls;
            if(verified.language==="sml" && calls?.length){
              const steps:AiDiagram["steps"]=verified.snapshots.map((s,i)=>{
                const entered=calls.find(c=>c.enter===i),returned=calls.find(c=>c.exit===i);
                return {line:s.line??0,heading:returned?"Return "+returned.result:entered?"Evaluate "+entered.label:s.event==="complete"?"Final result":s.event==="initial"?"Before execution":"Prepare or bind a value",phase:s.event==="initial"?"setup":s.event==="complete"?"finished":"action",explanation:returned?returned.label+" returns "+returned.result+".":entered?"Evaluate "+entered.label+".":s.event==="initial"?"The program has not started yet.":s.event==="complete"?"All function calls have finished. The final bindings are shown.":"Evaluate the highlighted declaration or binding.",nodes:[],edges:[],collections:[],values:s.event==="complete"?Object.entries(s.environment).filter(([,v])=>v.kind==="int"||v.kind==="bool"||v.kind==="str").map(([name,v])=>({name,value:"value" in v?String(v.value):""})):[]};
              });
              setDiagram({title:"Recursive function evaluation",language:"Standard ML",assumptions:"Follow each function call and its returned value.",presentation:"recursion",calls,steps,verified:true});
            }
            setTrace(verified);
            setLanguage(verified.language ?? null);
            return;
          }
        } catch (error) {
          if (controller.signal.aborted || id !== sequence.current) return;
          if (error instanceof LanguageChoiceError) { setChoices(error.languages); return; }
          // Unrecognized languages can still be understood by AI.
        }
      }
      let result: ExecutionTrace;
      if (!selected) {
        const response = await fetch(`${API_BASE_URL}/api/visualize`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({source}),signal:controller.signal});
        if(response.ok){
          const data=await response.json() as AiDiagram;
          if(!Array.isArray(data.steps)||!data.steps.length) throw new Error("Invalid visualization response.");
          if(id!==sequence.current)return;
          setDiagram(data);
          const snapshots=data.steps.map((s,i)=>({step:i,event:(i===0?"initial":i===data.steps.length-1?"complete":"statement") as "initial"|"complete"|"statement",line:s.line||null,column:null,environment:{},heap:{},changes:[],stdout:"",diagnostic:null}));
          setTrace({schemaVersion:1,status:"completed",snapshots,diagnostic:null});
          return;
        }
        const body=await response.json().catch(()=>null);
        const reason=body?.error?.message??`AI visualization unavailable (HTTP ${response.status}).`;
        if(id!==sequence.current)return;
        if(verified?.diagnostic?.code==="UNSUPPORTED_SYNTAX"){
          setRequestError(reason+" Your program uses features outside the built-in interpreter. No visualization was generated; your code may still be valid.");
          return;
        }
        setRequestError(reason+" Showing the built-in interpreter result instead.");
      }
      result = verified ?? await executeCode(source, API_BASE_URL, controller.signal, selected ?? language ?? undefined);
      if (id === sequence.current) { setTrace(result); setLanguage(result.language ?? selected ?? null); }
    } catch (error) {
      if (!timedOut && id === sequence.current && !(error instanceof Error && error.name === "AbortError")) {
        if (error instanceof LanguageChoiceError) setChoices(error.languages);
        else setRequestError(error instanceof TypeError ? "The execution server isn't responding. "+(API_BASE_URL?"Try Run again shortly.":"Check that Flask is running on port 5001, then try again.") : error instanceof Error ? error.message : "This run couldn't be completed. Please try again.");
      }
    } finally { clearTimeout(deadline); if (id === sequence.current) {setLoading(false);setWaking(false);} }
  };
  const snapshot = playback.snapshot;
  return <main className="app-shell">
    <header className="app-header"><a className="brand" href="./">codelens<span>.</span></a><span className="header-caption">See your code happen.</span></header>
    <div className="workspace">
      <section className="code-panel" aria-label="Code editor">
        <div className="pane-heading"><h1>Code</h1><span className="language-status">{diagram ? diagram.language : language ? language === "cpp" ? "C++" : language === "python" ? "Python" : language.toUpperCase() : "Auto-detect language"}</span><button className="primary" disabled={loading} onClick={() => run()}>{loading ? waking ? "Connecting…" : "Analyzing…" : "Run"}</button></div>
        <CodeEditor source={source} onChange={changeSource} line={snapshot?.line ?? null} error={snapshot?.event === "error"} />
        {choices.length > 0 && <div className="language-question" role="group" aria-label="Choose language"><p>This code fits more than one language. Which did you write?</p>{choices.map(item => <button key={item} onClick={() => run(item)}>{item === "cpp" ? "C++" : item === "python" ? "Python" : item.toUpperCase()}</button>)}</div>}
        
        {requestError && <div className="request-error"><p role="alert">{requestError}</p><button type="button" disabled={loading} onClick={() => run()}>Retry</button></div>}
      </section>
      <section className="stage-panel" aria-label="Visualization workspace">
        {(starting || waking || loading) && <div role="status" className="backend-notice"><strong>{starting || waking ? "Waking up the backend…" : "Generating your visualization…"}</strong><span>{starting || waking ? "The free server may take a moment on the first visit. You can enter your code now; results will appear once the server is ready and your code runs." : "CodeLens is analyzing your code. AI simulations may take up to about a minute. You can edit your code to cancel this run."}</span></div>}
        {diagram ? <AiView diagram={diagram} index={playback.index}/> : <Visualization snapshot={snapshot} previous={playback.previous} scene={scene} language={trace?.language} />}
        <div className={`step-caption ${story.error ? "step-error" : ""}`} aria-live="polite"><span className="step-line">{snapshot?.line ? `Line ${snapshot.line}` : trace ? snapshot?.event === "complete" ? "Finished" : "Ready" : ""}</span><p>{diagram ? diagram.steps[playback.index]?.explanation : trace ? story.body : "Write code, run it, and step through what changes."}{story.error && <span className="error-hint">{snapshot?.diagnostic?.hint}</span>}</p>{trace?.diagnostic && snapshot?.event !== "error" && <button className="error-link" onClick={() => playback.goTo(playback.last)}>See error{trace.diagnostic.line ? ` on line ${trace.diagnostic.line}` : ""}</button>}</div>
        <ExecutionControls playback={playback} available={trace !== null} />
      </section>
    </div>
  </main>;
}
